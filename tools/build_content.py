"""Rebuild the original mint frames and/or Godot encounter catalog."""
from argparse import ArgumentParser
from base64 import b64encode
import json
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]

def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--blender", help="Path to the Blender 2.79b executable")
    parser.add_argument("--godot", help="Path to the Godot 4.4+ executable")
    args = parser.parse_args()
    if not args.blender and not args.godot:
        parser.error("Provide --blender, --godot, or both.")
    if args.blender:
        executable = Path(args.blender).resolve()
        subprocess.run([str(executable), "-b", "-noaudio", "--python-exit-code", "1",
                        "-P", str(ROOT / "tools/mint_token.py"), "--", str(ROOT)], check=True)
        frames = [ROOT / "assets/mint" / ("token-%d.png" % frame) for frame in range(1, 9)]
        uris = ["data:image/png;base64," + b64encode(frame.read_bytes()).decode("ascii") for frame in frames]
        (ROOT / "data/tokens.js").write_text("window.TokenImages = " + json.dumps(uris) + ";\n", encoding="utf-8")
    if args.godot:
        subprocess.run([str(Path(args.godot).resolve()), "--headless", "--path", str(ROOT / "godot"),
                        "--script", "res://bake.gd"], check=True)

if __name__ == "__main__":
    main()

