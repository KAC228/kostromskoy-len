# -*- coding: utf-8 -*-
"""Properly replace title + QR slots (no sticker overlays)."""
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

assets = Path(r"C:\Users\Михаил\.cursor\projects\c-Users-OneDrive-Desktop\assets")
blank_path = assets / "otzyvy-flyer-blank-qr.png"
qr2gis_path = assets / (
    "c__Users________AppData_Roaming_Cursor_User_workspaceStorage_empty-window_images_"
    "OdLTmWlLG3m8hydWYfqSZXaPF2mI3q5YzNfgjsfkNOfdZuCZJqZdbIPE4_DU1QO0ehMw9Ot0EQh_"
    "XnSRWQ0hZqZd-9a82f74b-b650-4db8-800e-3548d83ca288.png"
)
qryandex_path = assets / (
    "c__Users________AppData_Roaming_Cursor_User_workspaceStorage_empty-window_images_"
    "image-72085652-86f5-4d32-a6a6-063dd55391e5.png"
)
out_dir = Path(r"C:\Users\Михаил\OneDrive\Desktop\Костромской Лен\public\print")
out_path = out_dir / "otzyvy-flyer-dom-da-len.png"
preview_path = out_dir / "otzyvy-flyer-dom-da-len-preview.png"

# Slots detected on blank flyer (include thin frame so QR replaces whole placeholder)
SLOTS = {
    "2gis": (179, 827, 243, 243),  # x, y, w, h
    "yandex": (599, 828, 245, 237),
}


def prepare_qr(path: Path, size: int, cream: tuple[int, int, int]) -> Image.Image:
    """Render QR modules onto card cream (not stark white)."""
    src = Image.open(path).convert("L")
    # Binarize modules
    arr = np.array(src)
    bw = (arr < 180).astype(np.uint8) * 255  # black modules = 255 mask
    # Crop to content bounding box (drop uneven margins)
    ys, xs = np.where(bw > 0)
    y0, y1 = int(ys.min()), int(ys.max()) + 1
    x0, x1 = int(xs.min()), int(xs.max()) + 1
    modules = bw[y0:y1, x0:x1]
    # Quiet zone: ~4 modules worth after resize — keep ~8% margin
    margin = max(8, size // 16)
    inner = size - 2 * margin
    # Scale to integer module grid for sharpness
    mh, mw = modules.shape
    # Nearest upscale of binary grid
    mod_img = Image.fromarray(255 - modules)  # white=1 area temporarily
    # Actually: black modules on cream
    mod_resized = Image.fromarray(modules).resize((inner, inner), Image.Resampling.NEAREST)
    canvas = Image.new("RGB", (size, size), cream)
    mod_rgb = Image.new("RGB", (inner, inner), (20, 20, 20))
    alpha = mod_resized  # 255 where black modules
    canvas.paste(mod_rgb, (margin, margin), alpha)
    return canvas


def sample_cream(img: Image.Image, box: tuple[int, int, int, int]) -> tuple[int, int, int]:
    x, y, w, h = box
    # Sample just outside slot (card face)
    patches = [
        img.crop((x - 12, y + h // 3, x - 2, y + h // 3 + 10)),
        img.crop((x + w + 2, y + h // 3, x + w + 12, y + h // 3 + 10)),
        img.crop((x + w // 3, y - 12, x + w // 3 + 10, y - 2)),
    ]
    colors = []
    for p in patches:
        if p.size[0] > 0 and p.size[1] > 0:
            a = np.array(p.convert("RGB"))
            colors.append(a.mean(axis=(0, 1)))
    mean = np.mean(colors, axis=0)
    return tuple(int(c) for c in mean)


def main() -> None:
    base = Image.open(blank_path).convert("RGB")
    # Upscale for print
    scale = 2
    W, H = base.size
    base = base.resize((W * scale, H * scale), Image.Resampling.LANCZOS)

    for key, (x, y, w, h) in SLOTS.items():
        box = (x * scale, y * scale, w * scale, h * scale)
        cream = sample_cream(base, box)
        # Slightly enlarge fill to cover placeholder frame completely
        pad = 2 * scale
        fx, fy, fw, fh = box[0] - pad, box[1] - pad, box[2] + 2 * pad, box[3] + 2 * pad
        side = min(fw, fh)
        # Center square in slot
        ox = fx + (fw - side) // 2
        oy = fy + (fh - side) // 2

        qr_path = qr2gis_path if key == "2gis" else qryandex_path
        qr = prepare_qr(qr_path, side, cream)
        base.paste(qr, (ox, oy))
        print(key, "cream", cream, "at", (ox, oy, side))

    # Verify decode
    arr = cv2.cvtColor(np.array(base), cv2.COLOR_RGB2BGR)
    det = cv2.QRCodeDetector()
    ok, infos, _, _ = det.detectAndDecodeMulti(arr)
    print("decode multi:", ok, infos)

    base.save(out_path, "PNG", optimize=True)
    preview = base.resize((W, H), Image.Resampling.LANCZOS)
    preview.save(preview_path, "PNG", optimize=True)
    print("saved", out_path, base.size)

    # cleanup debug
    for name in (
        "_dbg-qrL.png",
        "_dbg-qrR.png",
        "_dbg-title.png",
        "_blank-check.png",
        "_slot0.png",
        "_slots-annot.png",
        "_cardL.png",
        "_cardR.png",
    ):
        p = out_dir / name
        if p.exists():
            p.unlink()


if __name__ == "__main__":
    main()
