"""
ROADGUARD — YOLOv8 training script

Run this AFTER prepare_dataset.py has created roadguard_dataset/.

Trained weights are saved to runs/detect/train/weights/best.pt
(the exact path is printed at the end of training).

To change model size, edit MODEL below:
  - yolov8n  (nano,  fastest, lowest accuracy)
  - yolov8s  (small,  good balance)          <-- default
  - yolov8m  (medium, higher accuracy, slower)

NOTE on memory errors (WinError 1455 / ArrayMemoryError):
  These are Windows "virtual memory / page file" errors, NOT GPU problems.
  Fix them by:
    1. Increasing the page file (see README, "Fixing memory errors").
    2. The settings below (workers=0, batch=4) already minimise memory use.
"""

from ultralytics import YOLO

# ============================================================
# CONFIG
# ============================================================
MODEL = "yolov8s.pt"          # pretrained checkpoint (auto-downloads on first run)
DATA_YAML = "roadguard_dataset/data.yaml"
EPOCHS = 100
IMG_SIZE = 640
BATCH = 4                     # low batch = low memory (safe on 8GB RAM laptop)
WORKERS = 0                   # 0 = load data in main process (avoids memory errors)
                              # set to 2 AFTER you fix the page file for more speed
# ============================================================


def main():
    model = YOLO(MODEL)

    results = model.train(
        data=DATA_YAML,
        epochs=EPOCHS,
        imgsz=IMG_SIZE,
        batch=BATCH,
        workers=WORKERS,
        device=0,               # 0 = first GPU (your RTX 5050)
        name="train",
        exist_ok=True,
        patience=20,            # early stop if no improvement for 20 epochs
        seed=42,
    )

    # Print the REAL locations (don't guess the path)
    print("\nTraining complete!")
    print("Best weights :", model.trainer.best)
    print("Save dir     :", model.trainer.save_dir)
    print("Next: python test_model.py --image path/to/photo.jpg")


if __name__ == "__main__":
    main()
