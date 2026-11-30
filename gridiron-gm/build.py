#!/usr/bin/env python3
"""Inline src/engine.js into src/ui.html -> dist/index.html (one self-contained file)."""
from pathlib import Path
root = Path(__file__).resolve().parent
ui = (root / "src/ui.html").read_text()
eng = (root / "src/engine.js").read_text()
cut = eng.rfind("if(typeof module")          # drop the Node-only export line
if cut != -1:
    eng = eng[:cut]
assert "/*ENGINE*/" in ui, "ui.html must contain the /*ENGINE*/ placeholder"
out = root / "dist/index.html"
out.write_text(ui.replace("/*ENGINE*/", eng))
print(f"built {out} ({out.stat().st_size//1024} KB)")
