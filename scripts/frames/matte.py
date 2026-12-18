"""Step 2 of 3: make a raw matte for every photo frame. Existing mattes are kept, so it can resume.

Needs: onnxruntime 1.29+, opencv-python, numpy
Usage: python3 -I matte.py <smaller.onnx> <jpg folder> <matte folder>
"""
import os
import sys

import cv2
import numpy as np
import onnxruntime as ort

SIZE = 1024
MEAN, STD = np.array([0.485, 0.456, 0.406]), np.array([0.229, 0.224, 0.225])

model, jpgs, mattes = sys.argv[1:4]
os.makedirs(mattes, exist_ok=True)
options = ort.SessionOptions()
options.enable_cpu_mem_arena = False
options.enable_mem_pattern = False
options.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_BASIC
session = ort.InferenceSession(model, options)
name = session.get_inputs()[0].name

for n in range(1, 98):
    path = f"{mattes}/{n:03d}.png"
    if os.path.exists(path):
        continue
    photo = cv2.imread(f"{jpgs}/ezgif-frame-{n:03d}.jpg")[:, :, ::-1] / 255.0
    height, width = photo.shape[:2]
    tensor = ((cv2.resize(photo, (SIZE, SIZE)) - MEAN) / STD).transpose(2, 0, 1)[None]
    logits = session.run(None, {name: tensor.astype(np.float32)})[-1][0, 0]
    matte = cv2.resize(1 / (1 + np.exp(-logits)), (width, height), interpolation=cv2.INTER_CUBIC)
    cv2.imwrite(path, (matte.clip(0, 1) * 255).round().astype(np.uint8))
    print(n, flush=True)
