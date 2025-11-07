from ultralytics import YOLO
import os, uuid

model = YOLO("yolov8n.pt")  # load a pretrained YOLOv8n model