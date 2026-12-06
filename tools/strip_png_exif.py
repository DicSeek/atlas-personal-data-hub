"""Strip metadata chunks from PNG files without touching image data.

Rewrites each PNG by copying every chunk except the metadata ones, so the
IDAT stream (and therefore every pixel) is preserved byte for byte.
"""

import struct
import sys
from pathlib import Path

PNG_SIG = b"\x89PNG\r\n\x1a\n"
DROP = {b"eXIf", b"tEXt", b"zTXt", b"iTXt", b"tIME"}


def strip(path: Path) -> list[tuple[bytes, int]]:
    data = path.read_bytes()
    if data[:8] != PNG_SIG:
        raise ValueError(f"{path}: not a PNG")

    out = bytearray(PNG_SIG)
    dropped = []
    offset = 8
    while offset < len(data):
        (length,) = struct.unpack(">I", data[offset : offset + 4])
        kind = data[offset + 4 : offset + 8]
        chunk = data[offset : offset + 12 + length]
        if kind in DROP:
            dropped.append((kind, length))
        else:
            out += chunk
        offset += 12 + length
        if kind == b"IEND":
            break

    path.write_bytes(bytes(out))
    return dropped


def main() -> int:
    targets = [Path(a) for a in sys.argv[1:]] or sorted(Path("design").glob("*.png"))
    for path in targets:
        before = path.stat().st_size
        dropped = strip(path)
        after = path.stat().st_size
        names = ", ".join(f"{k.decode()} ({n}B)" for k, n in dropped) or "none"
        print(f"{path}: {before} -> {after} bytes, dropped {names}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
