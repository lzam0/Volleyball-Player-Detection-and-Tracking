import torch, torchvision, os, sys
from huggingface_hub import login
from sam3.model_builder import build_sam3_image_model
from sam3.model.sam3_image_processor import Sam3Processor

print("PyTorch version:", torch.__version__)
print("Torchvision version:", torchvision.__version__)
print("CUDA is available:", torch.cuda.is_available())

# Hugging Face Authentication
HF_TOKEN = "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"
login(token=HF_TOKEN)
print("Logged in to Hugging Face successfully!")

# Ensure SAM3 repo is in Python path
sys.path.append(os.getcwd())  

# Enable TF32 for Ampere+ GPUs
if torch.cuda.is_available() and torch.cuda.get_device_properties(0).major >= 8:
    torch.backends.cuda.matmul.allow_tf32 = True
    torch.backends.cudnn.allow_tf32 = True

# Load model in autocast context
with torch.autocast(device_type="cuda", dtype=torch.bfloat16):
    model = build_sam3_image_model()
    processor = Sam3Processor(model, confidence_threshold=0.3)

print("SAM3 model and processor loaded successfully.")
