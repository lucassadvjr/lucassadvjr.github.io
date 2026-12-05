"""Gera as fontes auto-hospedadas (WOFF, subconjunto latino) a partir dos TTF OFL.

Uso: python tools/build_fonts.py <pasta-com-os-ttf>
Exemplo: python tools/build_fonts.py /usr/share/fonts/truetype/google-fonts
"""
import sys
from pathlib import Path
from fontTools import subset

SRC = Path(sys.argv[1] if len(sys.argv) > 1 else ".")
OUT = Path(__file__).resolve().parent.parent / "assets" / "fonts"
UNICODES = "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2190-2199,U+2212,U+2713-2717"
FONTS = {
    "ofl/anton/Anton-Regular.ttf": "anton-400.woff",
    "../../opentype/inter/Inter-Regular.otf": "inter-400.woff",
    "../../opentype/inter/Inter-Medium.otf": "inter-500.woff",
    "../../opentype/inter/Inter-SemiBold.otf": "inter-600.woff",
    "ofl/anonymouspro/AnonymousPro-Regular.ttf": "anonymous-pro-400.woff",
    "ofl/anonymouspro/AnonymousPro-Bold.ttf": "anonymous-pro-700.woff",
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
