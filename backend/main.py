"""
ROADGUARD — Detection microservice (FastAPI)

Phase 2 backend. This is the "AI service" that your mobile app and
municipal dashboard will call.

Run it:
    cd backend
    python main.py

Then open http://localhost:8000  to test it in the browser
(drag & drop a road photo), or POST an image to /predict.

Endpoints:
    GET  /          -> simple web test page
    GET  /health    -> service + model status
    POST /predict   -> upload an image, get detections + severity as JSON
"""

import io
import base64
from pathlib import Path

import numpy as np
from PIL import Image
import uvicorn
from fastapi import FastAPI, File, UploadFile
from fastapi.responses import FileResponse, JSONResponse
from fastapi.middleware.cors import CORSMiddleware

from ultralytics import YOLO
from severity import compute_severity

# ---------------------------------------------------------------------------
# CONFIG — edit these paths if your files are elsewhere
# ---------------------------------------------------------------------------
# Path to your trained weights. Works with .pt or .onnx.
# If you put best.onnx next to this file, change this to "best.onnx".
MODEL_PATH = Path(__file__).parent.parent / "runs" / "detect" / "train" / "weights" / "best.pt"

# Fallback: also look for best.pt / best.onnx in the backend folder
if not MODEL_PATH.exists():
    for candidate in [Path(__file__).parent / "best.pt",
                      Path(__file__).parent / "best.onnx"]:
        if candidate.exists():
            MODEL_PATH = candidate
            break

CONFIDENCE_THRESHOLD = 0.25
STATIC_DIR = Path(__file__).parent / "static"

# ---------------------------------------------------------------------------

app = FastAPI(title="ROADGUARD Detection Service", version="1.0")

# Allow the mobile app / dashboard (React Native, localhost, etc.) to call us
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],   # tighten this before any public deployment
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load the model once at startup
model = None
if MODEL_PATH.exists():
    model = YOLO(str(MODEL_PATH))
    print(f"Loaded model: {MODEL_PATH}")
else:
    print(f"WARNING: model not found at {MODEL_PATH}")
    print("         Put best.pt (or best.onnx) next to main.py, or update MODEL_PATH.")


@app.get("/")
def index():
    """Simple browser test page (drag & drop a photo)."""
    index_file = STATIC_DIR / "index.html"
    if index_file.exists():
        return FileResponse(index_file)
    return {"message": "ROADGUARD detection service is running. POST an image to /predict."}


@app.get("/health")
def health():
    return {
        "status": "ok",
        "model_loaded": model is not None,
        "model_path": str(MODEL_PATH),
    }


@app.post("/predict")
async def predict(file: UploadFile = File(...)):
    """
    Accept an uploaded image, run detection, return JSON.

    Response shape:
    {
      "detections": [
        {
          "class": "pothole",
          "confidence": 0.45,
          "box": [x1, y1, x2, y2],
          "severity": {"score": 62.0, "label": "HIGH", ...}
        },
        ...
      ],
      "count": 1,
      "image": {"width": 640, "height": 512}
    }
    """
    if model is None:
        return JSONResponse(
            status_code=503,
            content={"error": "Model not loaded. Place best.pt next to main.py."},
        )

    contents = await file.read()
    if not contents:
        return JSONResponse(status_code=400, content={"error": "Empty file."})

    # Decode the uploaded bytes into an image array.
    # Ultralytics does not accept raw bytes directly — we must open them first.
    try:
        img = Image.open(io.BytesIO(contents))
        img = img.convert("RGB")  # drop alpha channel (e.g. PNG/webp with transparency)
        img_array = np.array(img)
    except Exception:
        return JSONResponse(
            status_code=400,
            content={"error": "Could not decode the uploaded image."},
        )

    # Run inference on the decoded image array
    results = model.predict(img_array, conf=CONFIDENCE_THRESHOLD, verbose=False)
    r = results[0]

    img_h, img_w = r.orig_shape[:2] if r.orig_shape else (0, 0)

    detections = []
    boxes = r.boxes
    if boxes is not None and len(boxes) > 0:
        for box in boxes:
            cls_id = int(box.cls[0])
            cls_name = model.names.get(cls_id, str(cls_id))
            conf = float(box.conf[0])
            x1, y1, x2, y2 = [float(v) for v in box.xyxy[0]]

            detections.append({
                "class": cls_name,
                "confidence": round(conf, 4),
                "box": [round(x1, 1), round(y1, 1), round(x2, 1), round(y2, 1)],
                "severity": compute_severity(cls_name, conf, (x1, y1, x2, y2), img_w, img_h),
            })

    # Sort most severe first (useful for the dashboard)
    detections.sort(key=lambda d: d["severity"]["score"], reverse=True)

    # Draw bounding boxes + labels on a copy of the image and return it
    # as a base64 data URL, so the app can show "original vs predicted".
    annotated_b64 = None
    try:
        annotated = r.plot()  # numpy array (BGR) with boxes drawn
        annotated_rgb = annotated[..., ::-1]  # BGR -> RGB
        buf = io.BytesIO()
        Image.fromarray(annotated_rgb).save(buf, format="JPEG", quality=85)
        annotated_b64 = "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode()
    except Exception as e:
        print("Could not generate annotated image:", e)

    return {
        "detections": detections,
        "count": len(detections),
        "image": {"width": img_w, "height": img_h},
        "annotated_image": annotated_b64,
    }


if __name__ == "__main__":
    # reload=True auto-restarts when you edit code (dev only)
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=False)
