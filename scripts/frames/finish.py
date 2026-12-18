"""Step 3 of 3: turn raw mattes into finished frames.

Steadies the mattes over time, rounds off the straight cuts made by the photo
edge, removes green spill from edges and hat weave, then crops and exports WebP.
Skin, face and clothing pixels are never recolored.

Usage: python3 -I finish.py <jpg folder> <matte folder> <work folder> <output folder|preview> [frame,frame,...]
"""
import json
import os
import sys

import cv2
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter1d
from pymatting import estimate_foreground_ml

COUNT, W, H = 97, 720, 1280
CROP_TOP = 190
REPAIR_REACH = 10
DESKTOP = dict(width=720, quality=54, alpha_quality=80)
MOBILE = dict(width=540, quality=55, alpha_quality=75)

jpgs, mattes, work, out = sys.argv[1:5]
only = [int(n) for n in sys.argv[5].split(",")] if len(sys.argv) > 5 else range(1, COUNT + 1)
os.makedirs(work, exist_ok=True)


def photo(n):
    return cv2.imread(f"{jpgs}/ezgif-frame-{n:03d}.jpg")


def matte(n):
    path = f"{mattes}/{n:03d}.png"
    if not os.path.exists(path):
        return None
    return cv2.imread(path, 0).astype(np.float32) / 255


def steady(n):
    """This matte, steadied by its neighbors and repaired where the model briefly lost the hat.

    Each neighbor is moved to line up with this frame. Its opinion counts only
    where its photo then matches this photo, so moving hands are left alone.
    """
    own = matte(n)
    here = cv2.cvtColor(photo(n), cv2.COLOR_BGR2GRAY)
    flow_engine = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
    gx, gy = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32))
    near, far = [own], [own]
    for m in range(max(1, n - REPAIR_REACH), min(COUNT, n + REPAIR_REACH) + 1):
        if m == n or not os.path.exists(f"{mattes}/{m:03d}.png"):
            continue
        there = cv2.cvtColor(photo(m), cv2.COLOR_BGR2GRAY)
        flow = flow_engine.calc(here, there, None)
        mx, my = gx + flow[..., 0], gy + flow[..., 1]
        moved = cv2.remap(matte(m), mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        if abs(m - n) <= 2:
            near.append(moved)
        seen = cv2.remap(there, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        error = cv2.GaussianBlur(cv2.absdiff(seen, here).astype(np.float32), (0, 0), 4)
        far.append(np.where(error < 14, moved, np.nan).astype(np.float32))
    steadied = np.median(np.stack(near), axis=0)
    agreed = np.nanmedian(np.stack(far), axis=0)
    # Repair whole lost patches only; hairline differences stay with the sharper matte.
    lost = ((agreed > 0.8) & (steadied < agreed - 0.06)).astype(np.uint8)
    lost = cv2.morphologyEx(lost, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    weight = cv2.GaussianBlur(cv2.dilate(lost, np.ones((11, 11), np.uint8)).astype(np.float32), (0, 0), 2)
    return np.maximum(steadied, steadied * (1 - weight) + agreed * weight).astype(np.float32)


def runs(column):
    rows = np.where(column > 0.5)[0]
    if not len(rows):
        return []
    parts = np.split(rows, np.where(np.diff(rows) > 12)[0] + 1)
    return [(p[0], p[-1]) for p in parts if len(p) > 25]


def edge_tracks(steadied):
    """Where hat and shoulder meet the left and right photo edge, smoothed over time."""
    tracks = {}
    for side, x in (("left", 1), ("right", W - 2)):
        raw = np.full((COUNT, 3), np.nan)
        for n in range(1, COUNT + 1):
            a = steadied.get(n)
            if a is None:
                continue
            found = runs(a[:, x])
            if not found:
                continue
            if found[0][0] < 850:
                raw[n - 1, 0] = found[0][0]
                if found[0][1] < 1000:
                    raw[n - 1, 1] = found[0][1]
            if found[-1][1] > 1250 and found[-1][0] > 900:
                raw[n - 1, 2] = found[-1][0]
        for k in range(3):
            known = np.where(~np.isnan(raw[:, k]))[0]
            filled = np.interp(np.arange(COUNT), known, raw[known, k])
            raw[:, k] = gaussian_filter1d(filled, 2.0, mode="nearest")
        tracks[side] = raw
    return tracks


def opened(solid, radius):
    """The shape with every convex corner rounded to this radius, as soft coverage."""
    inside = cv2.distanceTransform(solid, cv2.DIST_L2, cv2.DIST_MASK_PRECISE)
    core = (inside > radius).astype(np.uint8)
    if not core.any():
        return np.ones(solid.shape, np.float32)
    away = cv2.distanceTransform(1 - core, cv2.DIST_L2, cv2.DIST_MASK_PRECISE)
    return np.clip((radius - away) / 1.5 + 0.8, 0, 1)


def rounding(n, alpha, tracks):
    """Coverage that turns the straight photo-edge cuts into brim-like curves.

    Only corners that touch the left or right photo edge are trimmed.
    """
    pad = 200
    solid = (alpha > 0.5).astype(np.uint8)
    solid = cv2.copyMakeBorder(solid, 0, pad, 0, 0, cv2.BORDER_REPLICATE)
    solid = cv2.copyMakeBorder(solid, pad, 0, pad, pad, cv2.BORDER_CONSTANT, value=0)
    holes = cv2.connectedComponents(1 - solid)[1]
    solid = (holes != holes[0, 0]).astype(np.uint8)
    mask = np.ones((H, W), np.float32)
    for side in ("left", "right"):
        top, bottom, shoulder = tracks[side][n - 1]
        middle, split = int((top + bottom) / 2), int((bottom + shoulder) / 2)
        size = bottom - top
        corners = (
            # radius, how far in from the photo edge it may trim, rows
            (min(150.0, size * 0.46), 1.0, slice(0, middle)),
            (min(64.0, size * 0.46), 2.2, slice(middle, split)),
            (55.0, 1.0, slice(split, H)),
        )
        for radius, spread, rows in corners:
            cover = opened(solid, radius)[pad:pad + H, pad:pad + W]
            trimmed = np.zeros((H, W), np.uint8)
            trimmed[rows] = ((cover < 0.98) & (alpha > 0.02))[rows]
            reach = int(radius * spread)
            if side == "left":
                trimmed[:, reach:] = 0
                edge = slice(0, 3)
            else:
                trimmed[:, :W - reach] = 0
                edge = slice(W - 3, W)
            labels = cv2.connectedComponents(trimmed)[1]
            touching = np.setdiff1d(np.unique(labels[:, edge]), [0])
            mask = np.where(np.isin(labels, touching), np.minimum(mask, cover), mask)
    return mask


def fill_specks(alpha):
    """Close pinholes in the hat weave. The area around her hand has real gaps and is left out."""
    labels, stats = cv2.connectedComponentsWithStats((alpha < 0.95).astype(np.uint8))[1:3]
    small = [k for k in range(1, len(stats))
             if stats[k, cv2.CC_STAT_AREA] < 1500
             and (stats[k, 0] + stats[k, 2] < 200 or stats[k, 1] + stats[k, 3] < 560)]
    return np.where(np.isin(labels, small), 1.0, alpha).astype(np.float32)


def largest_piece(alpha):
    """Drop stray specks that are not joined to her."""
    labels, stats = cv2.connectedComponentsWithStats((alpha > 0.04).astype(np.uint8))[1:3]
    keep = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    return np.where(labels == keep, alpha, 0)


def neutralize_hat(image, alpha):
    """Pull leaf green seen through the weave back to straw. Teal and skin fall outside the range."""
    lab = cv2.cvtColor(image.astype(np.float32) / 255, cv2.COLOR_BGR2LAB)
    L, a, b = cv2.split(lab)
    straw_a = 1.0
    green = np.clip((straw_a - a) / 4, 0, 1) * np.clip((b - 1) / 4, 0, 1) * np.clip((L - 38) / 14, 0, 1)
    green = cv2.GaussianBlur(green, (0, 0), 1.2)
    a2 = a + (np.maximum(a, straw_a) - a) * green
    b2 = b + (np.minimum(b, 15.0) - b) * green * 0.8
    fixed = cv2.cvtColor(cv2.merge([L, a2, b2]), cv2.COLOR_LAB2BGR)
    return np.clip(fixed, 0, 1)


def finish(n, alpha, tracks):
    alpha = fill_specks(np.clip((alpha - 0.10) / 0.82, 0, 1))
    image = neutralize_hat(photo(n), alpha)
    colors = estimate_foreground_ml(image.astype(np.float64), alpha.astype(np.float64))
    colors = np.where(alpha[..., None] > 0.995, image, np.clip(colors, 0, 1))
    alpha = largest_piece(alpha * rounding(n, alpha, tracks))
    return (np.dstack([colors, alpha])[CROP_TOP:] * 255).round().astype(np.uint8)


def export(rgba, spec, path):
    height = round(rgba.shape[0] * spec["width"] / W)
    pre = rgba.astype(np.float32)
    pre[..., :3] *= pre[..., 3:] / 255
    small = cv2.resize(pre, (spec["width"], height), interpolation=cv2.INTER_AREA)
    small[..., :3] = np.where(small[..., 3:] > 0, small[..., :3] * 255 / np.maximum(small[..., 3:], 1), 0)
    small = small.clip(0, 255).round().astype(np.uint8)
    Image.fromarray(cv2.cvtColor(small, cv2.COLOR_BGRA2RGBA)).save(
        path, "WEBP", quality=spec["quality"], alpha_quality=spec["alpha_quality"], method=6)
    return height


def main():
    available = [n for n in range(1, COUNT + 1) if os.path.exists(f"{mattes}/{n:03d}.png")]
    steadied = {}
    for n in available:
        cache = f"{work}/steady-{n:03d}.png"
        if not os.path.exists(cache):
            cv2.imwrite(cache, (steady(n).clip(0, 1) * 255).round().astype(np.uint8))
        steadied[n] = cv2.imread(cache, 0).astype(np.float32) / 255
    tracks = edge_tracks(steadied)
    if out != "preview":
        for name in ("desktop", "mobile"):
            os.makedirs(f"{out}/{name}", exist_ok=True)
    manifest = {}
    for n in only:
        rgba = finish(n, steadied[n], tracks)
        cv2.imwrite(f"{work}/{n:03d}.png", rgba)
        if out == "preview":
            continue
        height = export(rgba, DESKTOP, f"{out}/desktop/{n:03d}.webp")
        manifest["desktop"] = dict(count=COUNT, width=DESKTOP["width"], height=height,
                                   pattern="/frames/desktop/{n}.webp")
        if n % 2:
            height = export(rgba, MOBILE, f"{out}/mobile/{(n + 1) // 2:03d}.webp")
            manifest["mobile"] = dict(count=(COUNT + 1) // 2, width=MOBILE["width"], height=height,
                                      pattern="/frames/mobile/{n}.webp")
    if out != "preview":
        with open(f"{out}/manifest.json", "w") as file:
            json.dump(manifest, file, indent=2)
            file.write("\n")


main()
