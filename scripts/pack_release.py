#!/usr/bin/env python3
"""Đóng gói nam_viet_tu_tien.zip (mặc định tách img/vat/ ra assets CDN), xuất SHA-256 và assets_manifest.json."""

from __future__ import annotations

import argparse
import hashlib
import json
import shutil
import sys
import zipfile
from pathlib import Path

CORE_FILES = ("mod.yaml", "main.js")
CORE_DIRS = ("content", "img", "map", "theme")
EXCLUDED_DIRS = {"specs", "reports", "tools", "planner", "__pycache__"}
EXCLUDED_SUFFIXES = {".py", ".pyc", ".md"}
SPLIT_PREFIX = "img/vat/"
DEFAULT_ZIP_NAME = "nam_viet_tu_tien.zip"
DEFAULT_BASE_URL = "https://yingchunbin.github.io/nam-viet-chau-map/assets/"
MANIFEST_NAME = "assets_manifest.json"


def _is_excluded(rel: str, path: Path, split_vat: bool) -> bool:
    if any(part in EXCLUDED_DIRS for part in path.parts):
        return True
    if path.suffix.lower() in EXCLUDED_SUFFIXES:
        return True
    if split_vat and rel.startswith(SPLIT_PREFIX):
        return True
    return False


def collect_entries(root: Path, split_vat: bool) -> tuple[list[tuple[Path, str]], list[tuple[Path, str]]]:
    """Trả về (entries_in_zip, split_vat_entries)."""
    zip_entries: list[tuple[Path, str]] = []
    vat_entries: list[tuple[Path, str]] = []

    for name in CORE_FILES:
        path = root / name
        if not path.is_file():
            raise FileNotFoundError(f"Thiếu file cốt lõi: {name}")
        zip_entries.append((path, name))

    for name in CORE_DIRS:
        base = root / name
        if not base.is_dir():
            raise FileNotFoundError(f"Thiếu thư mục cốt lõi: {name}/")
        for path in sorted(base.rglob("*")):
            if not path.is_file():
                continue
            rel = path.relative_to(root).as_posix()
            if split_vat and rel.startswith(SPLIT_PREFIX) and path.suffix.lower() == ".webp":
                vat_entries.append((path, rel))
                continue
            if _is_excluded(rel, path, split_vat):
                continue
            zip_entries.append((path, rel))

    return zip_entries, vat_entries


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


def build_vat_assets(vat_entries: list[tuple[Path, str]], out_dir: Path, base_url: str) -> tuple[Path, int, int]:
    """Copy img/vat/*.webp vào dist/assets/img/vat/ và tạo assets_manifest.json."""
    assets_dir = out_dir / "assets"
    assets_vat_dir = assets_dir / "img" / "vat"
    if assets_vat_dir.exists():
        shutil.rmtree(assets_vat_dir)
    assets_vat_dir.mkdir(parents=True, exist_ok=True)

    manifest_files: list[list[str | int]] = []
    for src, rel in vat_entries:
        digest = sha256_file(src)[:10]
        size_bytes = src.stat().st_size
        manifest_files.append([rel, digest, size_bytes])

        dst = assets_dir / rel
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(src, dst)

    normalized_base = base_url if base_url.endswith("/") else f"{base_url}/"
    manifest = {
        "v": 1,
        "baseUrl": normalized_base,
        "files": manifest_files,
    }
    manifest_text = json.dumps(manifest, ensure_ascii=False, separators=(",", ":"))

    manifest_path = out_dir / MANIFEST_NAME
    manifest_path.write_text(manifest_text, encoding="utf-8")

    assets_manifest_path = assets_dir / MANIFEST_NAME
    shutil.copy2(manifest_path, assets_manifest_path)

    return manifest_path, len(manifest_files), manifest_path.stat().st_size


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
        help="Thư mục xuất file zip, sha256 và assets (mặc định: ./dist).",
    )
    parser.add_argument(
        "--name",
        default=DEFAULT_ZIP_NAME,
        help=f"Tên file zip đầu ra (mặc định: {DEFAULT_ZIP_NAME}).",
    )
    parser.add_argument(
        "--split-vat",
        action=argparse.BooleanOptionalAction,
        default=True,
        help="Tách img/vat/*.webp ra dist/assets/img/vat/ và tạo assets_manifest.json (mặc định: bật).",
    )
    parser.add_argument(
        "--base-url",
        default=DEFAULT_BASE_URL,
        help=f"baseUrl trong assets_manifest.json (mặc định: {DEFAULT_BASE_URL}).",
    )
    args = parser.parse_args()

    root = args.root.resolve()
    out_dir = args.out.resolve()
    out_dir.mkdir(parents=True, exist_ok=True)

    zip_path = out_dir / args.name
    sha_path = out_dir / f"{args.name}.sha256"

    try:
        zip_entries, vat_entries = collect_entries(root, split_vat=args.split_vat)
    except FileNotFoundError as exc:
        print(f"LỖI: {exc}", file=sys.stderr)
        return 1

    with zipfile.ZipFile(zip_path, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for src, arcname in zip_entries:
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
    print(f"[OK] Số file trong zip: {packed_count}")
    print(f"[OK] Dung lượng zip: {size_bytes:,} bytes ({human_size(size_bytes)})")
    print(f"[OK] testzip(): None")
    print(f"[OK] SHA-256: {checksum}")
    print(f"[OK] Checksum file: {sha_path}")

    if args.split_vat:
        manifest_path, vat_count, manifest_bytes = build_vat_assets(
            vat_entries=vat_entries,
            out_dir=out_dir,
            base_url=args.base_url,
        )
        print(f"[OK] Số file ảnh tách ra (img/vat/): {vat_count:,}")
        print(f"[OK] Đã tạo manifest: {manifest_path}")
        print(f"[OK] Dung lượng assets_manifest.json: {manifest_bytes:,} bytes ({human_size(manifest_bytes)})")
        print(f"[OK] Thư mục assets: {out_dir / 'assets'}")
    else:
        print("[OK] --no-split-vat: giữ nguyên img/vat/ trong zip.")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
