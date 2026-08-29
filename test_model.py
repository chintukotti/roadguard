"""
ROADGUARD — Test the trained model on a new photo

USAGE:
  python test_model.py --image C:\path\to\your_photo.jpg
  python test_model.py --weights runs/detect/train/weights/best.pt --image C:\path\to\photo.jpg

It prints each detection (class, confidence, bounding box) and saves an
annotated image to runs/detect/predict/.
"""

import argparse
from ultralytics import YOLO


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--image", required=True, help="Path to an image to test")
    parser.add_argument(
        "--weights",
        default="runs/detect/train/weights/best.pt",
        help="Path to trained weights (default: best.pt)",
    )
    parser.add_argument("--conf", type=float, default=0.25, help="Confidence threshold")
    args = parser.parse_args()

    model = YOLO(args.weights)

    results = model.predict(args.image, conf=args.conf, save=True)

    names = model.names  # {0: 'pothole', 1: 'crack', 2: 'manhole'}

    print("\n--- Detections ---")
    r = results[0]
    boxes = r.boxes
    if boxes is None or len(boxes) == 0:
        print("No damage detected.")
    else:
        for i, box in enumerate(boxes):
            cls_id = int(box.cls[0])
            conf = float(box.conf[0])
            x1, y1, x2, y2 = [float(v) for v in box.xyxy[0]]
            print(
                f"  [{i+1}] {names[cls_id]:<8} "
                f"conf={conf:.2f}  box=({x1:.0f},{y1:.0f},{x2:.0f},{y2:.0f})"
            )
    print("\nAnnotated image saved to: runs/detect/predict/")


if __name__ == "__main__":
    main()
