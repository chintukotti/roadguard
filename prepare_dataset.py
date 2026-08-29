"""
ROADGUARD — Dataset preparation

This script:
  1. Reads the Kaggle "Road Damage Dataset" (images/ + labels-YOLO/).
  2. Splits it into train (85%) / validation (15%).
  3. Copies files into the structure Ultralytics expects:
        roadguard_dataset/
          images/  train/  val/
          labels/  train/  val/
  4. Generates data.yaml pointing to the classes.

USAGE:
  1. Edit DATASET_DIR below to point to your extracted Kaggle folder
     (the folder that CONTAINS the `images` and `labels-YOLO` folders).
  2. Run:  python prepare_dataset.py
"""

import random
import shutil
from pathlib import Path

# ============================================================
# DATASET FOLDER
# This script expects the extracted Kaggle dataset to be inside a
# folder named "data" NEXT TO this script, i.e.:
#
#   RoadGaurd/
#     prepare_dataset.py   <-- this file
#     train.py
#     ...
#     data/                <-- your dataset folder
#       images/
#       labels-YOLO/
#       labels/
#       annotations_coco.json
#
# If your data folder has a different name, edit DATA_FOLDER below.
# ============================================================
DATA_FOLDER = "data"

DATASET_DIR = Path(__file__).parent / DATA_FOLDER

# Output folder (created next to this script)
OUTPUT_DIR = Path(__file__).parent / "roadguard_dataset"

# Train/validation split ratio
VAL_RATIO = 0.15
SEED = 42

# Classes in this dataset (fixed)
CLASSES = ["pothole", "crack", "manhole"]
# ============================================================


def main():
    images_dir = DATASET_DIR / "images"
    labels_dir = DATASET_DIR / "labels-YOLO"   # use YOLO format, NOT /labels (polygons)

    if not images_dir.exists():
        print(f"ERROR: images folder not found at {images_dir}")
        print("Make sure the 'data' folder (containing 'images' and 'labels-YOLO')")
        print("is next to this script.")
        return
    if not labels_dir.exists():
        print(f"ERROR: labels-YOLO folder not found at {labels_dir}")
        print("This dataset needs the 'labels-YOLO' folder (standard YOLO format).")
        print("If your dataset only has 'labels' (polygons), re-download it from Kaggle")
        print("— the full archive includes 'labels-YOLO'.")
        return

    images = sorted(images_dir.glob("*.*"))
    # keep only real image files
    images = [p for p in images if p.suffix.lower() in {".jpg", ".jpeg", ".png"}]

    if not images:
        print(f"ERROR: no images found in {images_dir}")
        return

    # match each image to its label; skip images without a label file
    pairs = []
    missing = 0
    for img in images:
        lbl = labels_dir / (img.stem + ".txt")
        if lbl.exists():
            pairs.append((img, lbl))
        else:
            missing += 1

    print(f"Found {len(pairs)} image/label pairs ({missing} images had no label, skipped).")

    random.seed(SEED)
    random.shuffle(pairs)

    n_val = int(len(pairs) * VAL_RATIO)
    val_pairs = pairs[:n_val]
    train_pairs = pairs[n_val:]

    # build output structure
    for split in ("train", "val"):
        (OUTPUT_DIR / "images" / split).mkdir(parents=True, exist_ok=True)
        (OUTPUT_DIR / "labels" / split).mkdir(parents=True, exist_ok=True)

    def copy_set(pair_list, split):
        for img, lbl in pair_list:
            shutil.copy2(img, OUTPUT_DIR / "images" / split / img.name)
            shutil.copy2(lbl, OUTPUT_DIR / "labels" / split / lbl.name)

    print(f"Copying {len(train_pairs)} train + {len(val_pairs)} val files ...")
    copy_set(train_pairs, "train")
    copy_set(val_pairs, "val")

    # write data.yaml
    yaml_path = OUTPUT_DIR / "data.yaml"
    with open(yaml_path, "w") as f:
        f.write(f"path: {OUTPUT_DIR.as_posix()}\n")
        f.write("train: images/train\n")
        f.write("val: images/val\n\n")
        f.write(f"nc: {len(CLASSES)}\n")
        f.write("names:\n")
        for i, c in enumerate(CLASSES):
            f.write(f"  {i}: {c}\n")

    print(f"\nDone! Dataset ready at: {OUTPUT_DIR}")
    print(f"data.yaml written at:  {yaml_path}")
    print("Now run:  python train.py")


if __name__ == "__main__":
    main()
