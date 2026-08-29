"""
ROADGUARD — GPU check
Run this BEFORE training to confirm PyTorch can see your RTX GPU.

Expected output:
    CUDA available: True
    GPU name: NVIDIA GeForce RTX ...
"""

import sys

def main():
    try:
        import torch
    except ImportError:
        print("ERROR: PyTorch is not installed.")
        print("Run: pip install torch torchvision --index-url https://download.pytorch.org/whl/cu128")
        sys.exit(1)

    print("PyTorch version :", torch.__version__)
    print("Python version  :", sys.version.split()[0])
    print("CUDA available  :", torch.cuda.is_available())

    if not torch.cuda.is_available():
        print()
        print("WARNING: CUDA is not available. Training will run on CPU (very slow).")
        print("Reinstall torch with the CUDA index:")
        print("  pip uninstall torch torchvision -y")
        print("  pip install torch torchvision --index-url https://download.pytorch.org/whl/cu128")
        sys.exit(1)

    print("CUDA version    :", torch.version.cuda)
    print("GPU name        :", torch.cuda.get_device_name(0))
    print("GPU count       :", torch.cuda.device_count())
    print()
    print("All good! You can now run prepare_dataset.py, then train.py.")

if __name__ == "__main__":
    main()
