import zlib, struct, os

os.makedirs("icons", exist_ok=True)
w, h = 128, 128
raw = bytearray()
for y in range(h):
    raw.append(0)
    for x in range(w):
        dx, dy = (x - 64) / 64.0, (y - 64) / 64.0
        r = (dx * dx + dy * dy) ** 0.5
        # Dark navy bg with crimson-amber security shield emblem
        in_shield = (abs(dx) < 0.58 * (1.0 - max(0, dy - 0.1) * 0.9)) and (-0.65 < dy < 0.68)
        border = in_shield and not ((abs(dx) < 0.46 * (1.0 - max(0, dy - 0.1) * 0.9)) and (-0.53 < dy < 0.54))
        mark = (abs(dx) < 0.08 and -0.32 < dy < 0.12) or (abs(dx) < 0.08 and 0.24 < dy < 0.36)
        if mark:
            raw.extend((254, 243, 199, 255))
        elif border:
            raw.extend((244, 63, 94, 255))
        elif in_shield:
            raw.extend((30, 41, 59, 255))
        elif r < 0.96:
            raw.extend((15, 23, 42, 255))
        else:
            raw.extend((7, 13, 25, 255))

def chunk(tag, data):
    return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xffffffff)

png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(bytes(raw), 9)) + chunk(b"IEND", b"")
with open("icons/icon128.png", "wb") as f:
    f.write(png)
print("Generated icons/icon128.png", len(png), "bytes")
