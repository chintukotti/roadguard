"""
ROADGUARD — Severity scoring

Turns a raw YOLO detection (class + confidence + bounding box) into a
0-100 severity score and a Low/Medium/High/Critical label.

This is the feature that makes ROADGUARD useful to municipalities:
they don't just see "a pothole", they see "a CRITICAL pothole that must
be repaired first".
"""


# Weight of each damage class in the severity score.
# A pothole is more dangerous than a crack; a manhole is reported
# separately (usually a "missing cover" hazard) but scored low here
# because an ordinary visible manhole is NOT damage.
CLASS_WEIGHT = {
    "pothole": 1.0,
    "crack": 0.55,
    "manhole": 0.15,
}

# Confidence below this is treated as "not a reliable detection"
MIN_CONFIDENCE = 0.25


def classify_size(size_ratio: float) -> float:
    """
    Map the bounding-box area (as a fraction of the whole image) to a 0-1
    size score. Larger damage = higher score.
    """
    # Tune these thresholds as you test real photos.
    if size_ratio < 0.02:
        return 0.2      # tiny
    if size_ratio < 0.08:
        return 0.45     # small
    if size_ratio < 0.2:
        return 0.7      # medium
    if size_ratio < 0.4:
        return 0.9      # large
    return 1.0          # very large


def severity_label(score: float) -> str:
    if score >= 70:
        return "CRITICAL"
    if score >= 50:
        return "HIGH"
    if score >= 30:
        return "MEDIUM"
    return "LOW"


def compute_severity(cls_name: str, confidence: float, box, img_w: int, img_h: int):
    """
    Compute a severity score (0-100) for a single detection.

    Args:
        cls_name:   class name ("pothole", "crack", "manhole")
        confidence: model confidence (0-1)
        box:        (x1, y1, x2, y2) pixel bounding box
        img_w, img_h: image dimensions in pixels

    Returns:
        dict with score (0-100), label, and a short explanation.
    """
    x1, y1, x2, y2 = box
    bw = max(x2 - x1, 0)
    bh = max(y2 - y1, 0)
    area = bw * bh
    img_area = max(img_w * img_h, 1)
    size_ratio = area / img_area

    size_score = classify_size(size_ratio)
    class_weight = CLASS_WEIGHT.get(cls_name, 0.5)
    conf_weight = min(max(confidence, 0.0), 1.0)

    # Combined score: class importance * size, scaled by confidence.
    # Confidence of 1.0 keeps the raw score; lower confidence lowers it.
    raw = 100 * class_weight * size_score
    score = round(raw * (0.5 + 0.5 * conf_weight), 1)

    return {
        "score": score,
        "label": severity_label(score),
        "size_ratio": round(size_ratio, 4),
        "box_width": round(bw, 1),
        "box_height": round(bh, 1),
    }
