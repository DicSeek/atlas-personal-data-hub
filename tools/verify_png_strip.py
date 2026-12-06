"""Verify stripped PNGs are pixel-identical to the pre-strip backups."""

import hashlib
import os
import struct
import sys
from pathlib import Path

from PIL import Image, ImageChops


def idat_digest(path: Path) -> str:
    data = path.read_bytes()
    digest = hashlib.sha256()
    offset = 8
    while offset < len(data):
        (length,) = struct.unpack(">I", data[offset : offset + 4])
        kind = data[offset + 4 : offset + 8]
        if kind == b"IDAT":
            digest.update(data[offset + 8 : offset + 8 + length])
        offset += 12 + length
        if kind == b"IEND":
            break
    return digest.hexdigest()


def main() -> int:
    backup = Path(sys.argv[1])
    ok = True
    for path in sorted(Path("design").glob("*.png")):
        original = backup / path.name
        old = Image.open(original)
        new = Image.open(path)

        size_same = old.size == new.size
        mode_same = old.mode == new.mode
        pixels_same = ImageChops.difference(
            old.convert("RGB"), new.convert("RGB")
        ).getbbox() is None
        idat_same = idat_digest(original) == idat_digest(path)
        exif_bytes = len(new.info.get("exif", b""))

        passed = size_same and mode_same and pixels_same and idat_same and exif_bytes == 0
        ok = ok and passed
        print(
            f"{path.name}: size={new.size} mode={new.mode} "
            f"pixels_identical={pixels_same} idat_identical={idat_same} "
            f"exif={exif_bytes}B -> {'PASS' if passed else 'FAIL'}"
        )

    print("ALL_CHECKS_PASS" if ok else "CHECK_FAILED")
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
