"""Gera as fontes auto-hospedadas (WOFF, subconjunto latino) a partir dos TTF OFL.

Uso: python tools/build_fonts.py <pasta-com-os-ttf>
A pasta deve conter Bitter[wght].ttf, FiraSans-*.ttf e AnonymousPro-Regular.ttf.
"""
import sys
from pathlib import Path
from fontTools import subset

SRC = Path(sys.argv[1] if len(sys.argv) > 1 else ".")
OUT = Path(__file__).resolve().parent.parent / "assets" / "fonts"
UNICODES = "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2190-2199,U+2212,U+2713-2717"
FONTS = {
    "bitter/Bitter[wght].ttf": "bitter-var.woff",
    "bitter/Bitter-Italic[wght].ttf": "bitter-italic-var.woff",
    "firasans/FiraSans-Regular.ttf": "fira-sans-400.woff",
    "firasans/FiraSans-Medium.ttf": "fira-sans-500.woff",
    "firasans/FiraSans-SemiBold.ttf": "fira-sans-600.woff",
    "anonymouspro/AnonymousPro-Regular.ttf": "anonymous-pro-400.woff",
    "anonymouspro/AnonymousPro-Bold.ttf": "anonymous-pro-700.woff",
}

for src, out in FONTS.items():
    opts = subset.Options()
    opts.flavor = "woff"
    opts.layout_features = ["kern", "liga", "calt", "tnum", "lnum", "onum", "case"]
    opts.name_IDs = ["*"]
    font = subset.load_font(str(SRC / src), opts)
    sub = subset.Subsetter(opts)
    sub.populate(unicodes=subset.parse_unicodes(UNICODES))
    sub.subset(font)
    subset.save_font(font, str(OUT / out), opts)
    print(out, (OUT / out).stat().st_size // 1024, "KB")
