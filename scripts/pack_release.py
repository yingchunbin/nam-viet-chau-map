#!/usr/bin/env python3
"""Đóng gói sạch nam_viet_tu_tien.zip (chỉ gồm 5 thành phần cốt lõi) và xuất SHA-256."""

from __future__ import annotations

import argparse
import hashlib
import sys
import zipfile
from pathlib import Path

CORE_FILES = ("mod.yaml", "main.js")
CORE_DIRS = ("content", "img", "map")
DEFAULT_ZIP_NAME = "nam_viet_tu_tien.zip"


def collect_entries(root: Path) -> list[tuple[Path, str]]:
    entries: list[tuple[Path, str]] = []
    for name in CORE_FILES:
        path = root / name
        if not path.is_file():
            raise FileNotFoundError(f"Thiếu file cốt lõi: {name}")
        entries.append((path, name))

    for name in CORE_DIRS:
        base = root / name
        if not base.is_dir():
            raise FileNotFoundError(f"Thiếu thư mục cốt lõi: {name}/")
        for path in sorted(base.rglob("*")):
            if path.is_file():
                rel = path.relative_to(root).as_posix()
                entries.append((path, rel))

    return entries


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def human_size(num_bytes: int) -> str:
    if num_bytes < 1024:
        return f"{num_bytes} B"
    if num_bytes < 1024 * 1024:
        return f"{num_bytes / 1024:.2f} KiB"
    return f"{num_bytes / (1024 * 1024):.2f} MiB"


def main() -> int:
    parser = argparse.ArgumentParser(description="Đóng gói bản phát hành nam_viet_tu_tien.zip.")
    parser.add_argument(
        "--root",
        type=Path,
        default=Path(__file__).resolve().parent.parent,
        help="Thư mục gốc chứa mod (mặc định: thư mục gốc repository).",
    )
    parser.add_argument(
        "--out",
        type=Path,
        default=Path(__file__).resolve().parent.parent / "dist",
        help="Thư mục xuất file zip và sha256 (mặc định: ./dist).",
    )
    parser.add_argument(
        "--name",
        default=DEFAULT_ZIP_NAME,
        help=f"Tên file zip đầu ra (mặc định: {DEFAULT_ZIP_NAME}).",
    )
    args = parser.parse_args()

    root = args.root.resolve()
    out_dir = args.out.resolve()
    out_dir.mkdir(parents=True, exist_ok=True)

    zip_path = out_dir / args.name
    sha_path = out_dir / f"{args.name}.sha256"

    try:
        entries = collect_entries(root)
    except FileNotFoundError as exc:
        print(f"LỖI: {exc}", file=sys.stderr)
        return 1

    with zipfile.ZipFile(zip_path, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for src, arcname in entries:
            zf.write(src, arcname=arcname)

    with zipfile.ZipFile(zip_path, "r") as zf:
        bad_file = zf.testzip()
        if bad_file is not None:
            print(f"LỖI: testzip() phát hiện file hỏng: {bad_file}", file=sys.stderr)
            return 1
        packed_count = len(zf.namelist())

    checksum = sha256_file(zip_path)
    sha_path.write_text(f"{checksum}  {zip_path.name}\n", encoding="utf-8")

    size_bytes = zip_path.stat().st_size
    print(f"[OK] Đã tạo: {zip_path}")
    print(f"[OK] Số file: {packed_count}")
    print(f"[OK] Dung lượng: {size_bytes:,} bytes ({human_size(size_bytes)})")
    print(f"[OK] testzip(): None")
    print(f"[OK] SHA-256: {checksum}")
    print(f"[OK] Checksum file: {sha_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
