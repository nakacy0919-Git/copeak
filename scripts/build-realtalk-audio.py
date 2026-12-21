"""Generate same-origin English rehearsal clips with FFmpeg's Flite filter."""
import hashlib
import json
import subprocess
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data/realtalk"
OUT = DATA / "speech"
OUT.mkdir(exist_ok=True)
manifest = json.loads((DATA / "manifest.json").read_text())
packs = [p["file"] for p in manifest["packs"]] + ["encounters-v2.json"]
voices = {}
for pack in packs:
    for scene in json.loads((DATA / pack).read_text())["scenes"]:
        for turn in scene["turns"]:
            voices.setdefault(turn["en"], "slt" if turn["speakerId"] == "A" else "rms")


def render(line):
    with tempfile.TemporaryDirectory() as temp:
        source = Path(temp) / "line.txt"
        source.write_text(line.replace("’", "'"), encoding="utf-8")
        return subprocess.check_output([
            "ffmpeg", "-v", "error", "-nostdin", "-f", "lavfi", "-i",
            f"flite=textfile={source}:voice={voices[line]}", "-ac", "1",
            "-ar", "16000", "-c:a", "libmp3lame", "-b:a", "32k",
            "-write_xing", "0", "-id3v2_version", "0", "-f", "mp3", "pipe:1"
        ])


def save_bank(data, offsets, index):
    name = hashlib.sha256(data).hexdigest()[:16] + ".mp3"
    (OUT / name).write_bytes(data)
    for line, start, length in offsets:
        index[line] = [name, start, length]


if __name__ == "__main__":
    index = {}
    bank = bytearray()
    offsets = []
    with ThreadPoolExecutor(max_workers=4) as pool:
        for line, clip in zip(voices, pool.map(render, voices)):
            if len(bank) + len(clip) > 256_000 and offsets:
                save_bank(bank, offsets, index)
                bank, offsets = bytearray(), []
            offsets.append((line, len(bank), len(clip)))
            bank.extend(clip)
    if offsets:
        save_bank(bank, offsets, index)
    (OUT / "index.json").write_text(json.dumps(index, ensure_ascii=False, separators=(",", ":")) + "\n")
    print(f"{len(index)} distinct English lines rendered")
