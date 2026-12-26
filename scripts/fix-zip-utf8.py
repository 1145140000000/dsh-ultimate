#!/usr/bin/env python3
"""Repackage a DSH source ZIP with correct UTF-8 entry-name flags.

Usage: python3 scripts/fix-zip-utf8.py INPUT.zip OUTPUT.zip
The input is never modified. SHA256SUMS.txt is regenerated from the payload.
"""
from __future__ import annotations

import hashlib
import sys
import zipfile
from pathlib import Path

UTF8_FLAG = 0x800


def recover_name(name: str) -> str:
    """Recover UTF-8 bytes that were decoded as CP437 when bit 11 was absent."""
    try:
        return name.encode("cp437").decode("utf-8")
    except (UnicodeEncodeError, UnicodeDecodeError):
        return name


def main() -> int:
    if len(sys.argv) != 3:
        print("usage: fix-zip-utf8.py INPUT.zip OUTPUT.zip", file=sys.stderr)
        return 2
    source = Path(sys.argv[1]).resolve()
    target = Path(sys.argv[2]).resolve()
    if source == target:
        print("refusing to overwrite input archive", file=sys.stderr)
        return 2
    if not source.is_file():
        print(f"input archive not found: {source}", file=sys.stderr)
        return 2
    if target.exists():
        print(f"output already exists: {target}", file=sys.stderr)
        return 2

    payload: list[tuple[zipfile.ZipInfo, str, bytes]] = []
    with zipfile.ZipFile(source, "r") as zin:
        for original in zin.infolist():
            name = recover_name(original.filename)
            if name.endswith("/"):
                payload.append((original, name, b""))
            elif name.rsplit("/", 1)[-1] == "SHA256SUMS.txt":
                continue
            else:
                payload.append((original, name, zin.read(original)))

    # Regenerate checksums using paths relative to the package root directory.
    sums = []
    for _info, name, data in payload:
        if name.endswith("/"):
            continue
        relative = name.split("/", 1)[1] if "/" in name else name
        sums.append(f"{hashlib.sha256(data).hexdigest()}  ./{relative}")
    sums.sort(key=lambda line: line.split("  ", 1)[1])
    checksum_bytes = ("\n".join(sums) + "\n").encode("utf-8")

    target.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(target, "w", allowZip64=True) as zout:
        zout.comment = b""
        for original, name, data in payload:
            info = zipfile.ZipInfo(name, date_time=original.date_time)
            info.compress_type = original.compress_type
            info.comment = original.comment
            info.extra = original.extra
            info.create_system = original.create_system
            info.external_attr = original.external_attr
            info.internal_attr = original.internal_attr
            info.flag_bits = original.flag_bits | UTF8_FLAG
            zout.writestr(info, data)
        sums_info = zipfile.ZipInfo("DSH-Ultimate-2.0/SHA256SUMS.txt")
        sums_info.compress_type = zipfile.ZIP_DEFLATED
        sums_info.flag_bits |= UTF8_FLAG
        zout.writestr(sums_info, checksum_bytes)

    with zipfile.ZipFile(target, "r") as check:
        bad = [entry.filename for entry in check.infolist() if any(ord(ch) > 127 for ch in entry.filename) and not (entry.flag_bits & UTF8_FLAG)]
        if bad:
            target.unlink(missing_ok=True)
            print("UTF-8 flag verification failed: " + ", ".join(bad), file=sys.stderr)
            return 1
        bad_crc = check.testzip()
        if bad_crc:
            target.unlink(missing_ok=True)
            print(f"ZIP CRC verification failed: {bad_crc}", file=sys.stderr)
            return 1
    digest = hashlib.sha256(target.read_bytes()).hexdigest()
    print(f"created={target}")
    print(f"entries={len(payload) + 1}")
    print(f"utf8_name_flags=verified")
    print(f"sha256={digest}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
