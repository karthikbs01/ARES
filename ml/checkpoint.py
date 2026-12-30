"""Frozen inference definitions from the M2 notebook, independent of Colab."""
import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F

classes = ["soil", "bedrock", "sand", "large_rock"]


def up_block(i, o):
    return nn.Sequential(
        nn.Conv2d(i, o, 3, padding=1, bias=False), nn.BatchNorm2d(o), nn.ReLU(inplace=True),
        nn.Conv2d(o, o, 3, padding=1, bias=False), nn.BatchNorm2d(o), nn.ReLU(inplace=True))

class RoverUNet(nn.Module):
    def __init__(self, enc):
        super().__init__()
        self.encoder = nn.Sequential(
            nn.Sequential(enc.conv1, enc.bn1, enc.relu),
            nn.Sequential(enc.maxpool, enc.layer1),
            enc.layer2, enc.layer3, enc.layer4)
        self.decoder = nn.ModuleList([
            up_block(768, 128), up_block(256, 64), up_block(128, 48), up_block(112, 32)])
        self.head = nn.Conv2d(32, 4, 1)
        self.register_buffer("mean", torch.tensor([0.485, 0.456, 0.406]).view(1, 3, 1, 1))
        self.register_buffer("std", torch.tensor([0.229, 0.224, 0.225]).view(1, 3, 1, 1))

    def forward(self, gray):
        x = (gray[:, None].float() / 255 - self.mean) / self.std
        features = []
        for stage in self.encoder:
            x = stage(x)
            features.append(x)
        for layer, skip in zip(self.decoder, reversed(features[:-1])):
            x = F.interpolate(x, size=skip.shape[-2:], mode="nearest")
            x = layer(torch.cat([x, skip], dim=1))
        return F.interpolate(self.head(x), size=gray.shape[-2:],
                             mode="bilinear", align_corners=False)

def report(truth, pred):
    m = truth != 255
    cm = np.bincount(truth[m].astype(int) * 4 + pred[m], minlength=16).reshape(4, 4)
    tp, actual, predicted = np.diag(cm), cm.sum(1), cm.sum(0)
    iou = tp / np.maximum(actual + predicted - tp, 1)
    return {"mean_iou": float(iou.mean()), "pixel_accuracy": float(tp.sum() / cm.sum()),
            "iou": dict(zip(classes, iou.tolist())),
            "precision": dict(zip(classes, (tp / np.maximum(predicted, 1)).tolist())),
            "recall": dict(zip(classes, (tp / np.maximum(actual, 1)).tolist())),
            "pixels": dict(zip(classes, actual.tolist())),
            "images": {c: int((truth == k).any((1, 2)).sum()) for k, c in enumerate(classes)},
            "confusion": cm.tolist()}
