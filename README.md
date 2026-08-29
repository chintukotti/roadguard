# ROADGUARD — Model Training Guide (Local GPU)

Your setup: Lenovo LOQ, i7 13th gen, RTX 50-series GPU, Windows, Python 3.13, VS Code.

---

## YOUR FOLDER STRUCTURE (already done)

```
Desktop/RoadGaurd/
├── data/                  <-- your extracted Kaggle dataset
│   ├── images/
│   ├── labels-YOLO/
│   ├── labels/
│   └── annotations_coco.json
├── README.md
├── requirements.txt
├── check_gpu.py
├── prepare_dataset.py
├── train.py
└── test_model.py
```

---

## STEP 1 — Verify GPU + driver (one time)

Open a terminal (in VS Code: Terminal → New Terminal) and run:

```
nvidia-smi
```

You should see your GPU and a **CUDA Version of 12.8 or higher** (top-right).
For RTX 50-series (Blackwell) you need CUDA 12.8+.

If `nvidia-smi` says "not recognized", install/update the NVIDIA driver:
https://www.nvidia.com/download/index.aspx

---

## STEP 2 — Open the folder in VS Code and create a venv

1. Open VS Code → File → Open Folder → select `Desktop/RoadGaurd`.
2. Open the terminal (Terminal → New Terminal).
3. Run:

```
py -3.13 -m venv venv
venv\Scripts\activate
```

Your prompt should now show `(venv)`.

> Tip: if VS Code asks to select an interpreter, pick the one inside `venv`
> (`.venv` or `venv` → Scripts → python.exe).

---

## STEP 3 — Install GPU PyTorch (CRITICAL)

Do NOT run plain `pip install torch`. Use the CUDA 12.8 index:

```
pip install torch torchvision --index-url https://download.pytorch.org/whl/cu128
```

---

## STEP 4 — Install Ultralytics (YOLO)

```
pip install ultralytics
```

---

## STEP 5 — Verify GPU is detected

```
python check_gpu.py
```

You MUST see:
```
CUDA available: True
GPU name: NVIDIA GeForce RTX ...
```

If it says `False`, STOP — reinstall torch with the cu128 index (Step 3),
otherwise training will run on CPU and take many hours.

---

## STEP 6 — Prepare the dataset

```
python prepare_dataset.py
```

This reads your `data/` folder, splits it into train/val (85/15), and creates
`roadguard_dataset/` with a `data.yaml`. No editing needed — it finds `data/`
automatically.

---

## STEP 7 — Train the model

```
python train.py
```

- Default model: `yolov8s` (good balance of speed/accuracy).
- Best weights saved to: `runs/detect/train/weights/best.pt`
- Charts (mAP curves, confusion matrix) in: `runs/detect/train/`
- If you get an "out of memory" error, open `train.py` and change
  `BATCH = 16` to `BATCH = 8`.

---

## STEP 8 — Test on your own photo

```
python test_model.py --image C:\path\to\a\road\photo.jpg
```

It prints each detection (pothole / crack / manhole + confidence) and saves an
annotated image in `runs/detect/predict/`.

---

## Classes

| ID | Class   |
|----|---------|
| 0  | Pothole |
| 1  | Crack   |
| 2  | Manhole |

---

## FIXING MEMORY ERRORS (WinError 1455 / ArrayMemoryError) — IMPORTANT

Your model was training fine (mAP50 reached ~0.54) then crashed at epoch 58
with `MemoryError: Unable to allocate 4.69 MiB`. A 4.69 MB array should NEVER
fail — this means Windows ran out of VIRTUAL MEMORY (page file). It is not a
GPU or code problem.

Fix it with BOTH steps below.

### 1. Increase the page file — put it on D: (the real fix)

You have ~6 GB free on C: but ~20 GB free on D:, so set the page file on D:.

1. Press `Win`, type **"advanced system settings"**, press Enter.
2. Under **Performance**, click **Settings**.
3. Go to the **Advanced** tab → **Virtual memory** → **Change**.
4. Uncheck **"Automatically manage paging file size for all drives"**.
5. Click **C:** → select **"No paging file"** → **Set**.
6. Click **D:** → select **"Custom size"**:
   - Initial size (MB): **16384**
   - Maximum size (MB): **32768**
7. Click **Set**, then **OK**, and **restart your laptop**.

### 2. Train with low-memory settings (already done in train.py)

The updated `train.py` uses `batch=4` and `workers=0` (data loads in the main
process, no background workers). This minimises memory use.

### Resume instead of restarting (optional)

You already trained 57 epochs — don't waste that progress. After fixing the
page file, resume from the checkpoint instead of starting over:

```
python resume.py
```

This continues from epoch ~58 toward the full 100 epochs.

---

## Next step (after training works)

Export the model so the app can use it:

```
yolo export model=runs/detect/train/weights/best.pt format=onnx
```

Then we build the FastAPI service + mobile app.
