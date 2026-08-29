"""
ROADGUARD — Resume training from where it crashed

Your training already ran 57+ epochs before the memory error, and those
checkpoints are saved. This script resumes from the last checkpoint instead
of starting over from epoch 0.

USAGE:
  python resume.py

It automatically finds the latest checkpoint in runs/detect/train/weights/.
"""

from pathlib import Path
from ultralytics import YOLO

# Find the latest checkpoint
weights_dir = Path("runs/detect/train/weights")
last = weights_dir / "last.pt"

if not last.exists():
    print("No last.pt found. Searching for any checkpoint...")
    checkpoints = sorted(weights_dir.glob("*.pt"))
    if not checkpoints:
        print("No checkpoints found — run train.py instead (fresh start).")
        raise SystemExit(1)
    last = checkpoints[-1]

print(f"Resuming from: {last}")

model = YOLO(str(last))

results = model.train(
    data="roadguard_dataset/data.yaml",
    epochs=100,           # continue up to 100 total epochs
    imgsz=640,
    batch=4,
    workers=0,            # low memory settings (same as train.py)
    device=0,
    resume=True,          # <-- continue from the checkpoint's epoch
)

print("\nTraining complete!")
print("Best weights :", model.trainer.best)
print("Save dir     :", model.trainer.save_dir)
print("Next: python test_model.py --image path/to/photo.jpg")
