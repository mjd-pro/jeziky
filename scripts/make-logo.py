"""Renders the Jeziky logo (Logo.pdf: light version on top, dark below) to transparent PNGs in public/.
The artwork is used as provided; only its background is made transparent.

    python scripts/make-logo.py [path/to/Logo.pdf]     (needs PyMuPDF, Pillow, numpy)
"""
import sys
from pathlib import Path

import numpy as np
import pymupdf
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
PDF = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT.parent / "Logo.pdf"
HEIGHT = 176  # px; shown at 44 px in the app header (4x for sharp screens)


def to_alpha(part: np.ndarray, bg: np.ndarray) -> Image.Image:
    """Crop to the artwork and turn the flat background colour into transparency (colour-to-alpha)."""
    ys, xs = np.where(np.abs(part - bg).max(axis=2) > 6)
    crop = part[ys.min() - 10 : ys.max() + 10, xs.min() - 10 : xs.max() + 10]
    diff = crop - bg
    lim = np.where(diff > 0, 255 - bg, bg)
    lim[lim == 0] = 1
    alpha = np.clip(np.max(np.abs(diff) / lim, axis=2), 0, 1)
    colour = bg + diff / np.where(alpha[..., None] > 0, alpha[..., None], 1)
    img = Image.fromarray(np.dstack([np.clip(colour, 0, 255), alpha * 255]).astype(np.uint8), "RGBA")
    return img.resize((round(img.width * HEIGHT / img.height), HEIGHT), Image.LANCZOS)


pix = pymupdf.open(PDF)[0].get_pixmap(dpi=400)
page = np.asarray(Image.frombytes("RGB", (pix.width, pix.height), pix.samples)).astype(float)

# light version: top half on white
light = page[: int(page.shape[0] * 0.49)]
to_alpha(light, light[5, 5]).save(ROOT / "public" / "logo-light.png", optimize=True)

# dark version: inside the dark panel (its edge is not part of the logo)
dark_bg = np.array([34.0, 31.0, 31.0])
is_dark = np.abs(page - dark_bg).max(axis=2) < 4
rows = np.where(is_dark.mean(axis=1) > 0.5)[0]
cols = np.where(is_dark[rows].mean(axis=0) > 0.5)[0]
panel = page[rows.min() + 30 : rows.max() - 30, cols.min() + 30 : cols.max() - 30]
to_alpha(panel, dark_bg).save(ROOT / "public" / "logo-dark.png", optimize=True)
print("logo written")
