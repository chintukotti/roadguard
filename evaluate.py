"""
ROADGUARD — Model evaluation script

Prints a clean, report-friendly summary of your trained model's accuracy:
precision, recall, mAP50, mAP50-95, and per-class breakdown.

USAGE:
  python evaluate.py

(You can also use the built-in CLI:
  yolo val model=runs/detect/train/weights/best.pt data=roadguard_dataset/data.yaml
This script is the same thing but with a nicer printed summary for your report.)
"""

from ultralytics import YOLO

WEIGHTS = "runs/detect/train/weights/best.pt"
DATA_YAML = "roadguard_dataset/data.yaml"


def main():
    model = YOLO(WEIGHTS)

    # Validate on the validation split
    metrics = model.val(data=DATA_YAML, verbose=False)

    print("\n" + "=" * 60)
    print("ROADGUARD — Model Evaluation Summary")
    print("=" * 60)

    # Overall (all classes)
    print("\n[Overall]")
    print(f"  Precision (P)      : {metrics.box.mp:.4f}")
    print(f"  Recall (R)         : {metrics.box.mr:.4f}")
    print(f"  mAP@0.5            : {metrics.box.map50:.4f}")
    print(f"  mAP@0.5:0.95       : {metrics.box.map:.4f}")
    print(f"  F1 score           : {2 * metrics.box.mp * metrics.box.mr / (metrics.box.mp + metrics.box.mr + 1e-9):.4f}")

    # Per-class (from the confusion matrix / per-class metrics)
    print("\n[Per-class mAP@0.5]")
    names = model.names  # {0: pothole, 1: crack, 2: manhole}

    # Access per-class mAP50 (ap50 is an array in metrics.box.ap50 or via results)
    ap50 = metrics.box.ap50 if hasattr(metrics.box, "ap50") else None
    per_class = metrics.box.maps if hasattr(metrics.box, "maps") else None

    if ap50 is not None and len(ap50) > 0:
        for i, v in enumerate(ap50):
            name = names.get(i, f"class_{i}")
            print(f"  {name:<10}: {float(v):.4f}")
    elif per_class is not None and len(per_class) > 0:
        for i, v in enumerate(per_class):
            name = names.get(i, f"class_{i}")
            print(f"  {name:<10}: {float(v):.4f}")
    else:
        print("  (run the CLI 'yolo val' to see the per-class table)")

    # Speed (useful for the report)
    print("\n[Speed]")
    print(f"  Preprocess : {metrics.speed['preprocess']:.1f} ms")
    print(f"  Inference  : {metrics.speed['inference']:.1f} ms")
    print(f"  Postprocess: {metrics.speed['postprocess']:.1f} ms")

    print("\n" + "=" * 60)
    print("Done. Charts are in runs/detect/val/")
    print("(confusion_matrix.png, PR_curve.png, F1_curve.png)")


if __name__ == "__main__":
    main()
