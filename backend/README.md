# ROADGUARD — Phase 2: Detection Microservice (FastAPI)

This is the "AI service" that your mobile app and municipal dashboard will call.
It wraps your trained YOLO model in a small HTTP API.

## What's here

```
backend/
├── main.py          <- FastAPI app (loads model, /predict, /health endpoints)
├── severity.py      <- turns a detection into a 0-100 severity score + label
├── static/index.html<- browser test page (drag & drop a photo)
└── requirements.txt
```

## Setup (one time)

Make sure your venv is active and you're in the `backend/` folder:

```
cd backend
venv\Scripts\activate
pip install -r requirements.txt
```

## Tell it where your model is

`main.py` automatically looks for `best.pt` in:
1. `../runs/detect/train/weights/best.pt`  (the default training output)
2. `backend/best.pt`  (if you copied it here)
3. `backend/best.onnx` (if you exported to ONNX)

**Easiest:** copy your trained weights into the backend folder:

```
copy ..\runs\detect\train\weights\best.pt .
```

## Run it

```
python main.py
```

Then open **http://localhost:8000** in your browser and drag a road photo onto
the page. You'll see each detection with class, confidence, and severity.

## Try the API directly (PowerShell)

```
curl.exe -X POST -F "file=@C:\path\to\photo.jpg" http://localhost:8000/predict
```

Response example:

```json
{
  "detections": [
    {
      "class": "pothole",
      "confidence": 0.45,
      "box": [395.0, 361.0, 560.0, 444.0],
      "severity": { "score": 62.0, "label": "HIGH", "size_ratio": 0.05 }
    }
  ],
  "count": 1,
  "image": { "width": 640, "height": 512 }
}
```

## What the severity score means

| Label    | Score  | Meaning                                |
|----------|--------|----------------------------------------|
| CRITICAL | 70-100 | Repair immediately (safety hazard)     |
| HIGH     | 50-69  | Repair soon                            |
| MEDIUM   | 30-49  | Schedule in current cycle              |
| LOW      | 0-29   | Monitor / low priority                 |

The score combines the damage *type* (pothole > crack > manhole), the *size*
of the damage, and the model's *confidence*.

You can tune the thresholds in `severity.py` after testing real photos.

## Next (Phase 3)

Once this runs, the mobile app (React Native) will POST photos to `/predict`
and show the result. We'll add GPS + duplicate detection in the Node backend.
