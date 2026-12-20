#!/usr/bin/env python3
"""Kiểm tra nhanh cấu trúc và tính hợp lệ của mod Nam Việt Tu Tiên trước khi push/release."""

from __future__ import annotations

import argparse
import shutil
import subprocess
import sys
from pathlib import Path

try:
    import yaml
except ImportError:
    print("LỖI: Chưa cài pyyaml. Chạy: pip install pyyaml", file=sys.stderr)
    sys.exit(2)

REQUIRED_FILES = ("mod.yaml", "main.js")
REQUIRED_DIRS = ("content", "img", "map")
DONATE_QR_REL = Path("img") / "donate_qr.webp"


def parse_yaml_file(path: Path) -> object:
    with path.open("r", encoding="utf-8") as fh:
        return yaml.safe_load(fh)


def check_structure(root: Path, errors: list[str]) -> None:
    for name in REQUIRED_FILES:
        p = root / name
        if not p.is_file():
            errors.append(f"Thiếu file bắt buộc: {name}")
    for name in REQUIRED_DIRS:
        p = root / name
        if not p.is_dir():
            errors.append(f"Thiếu thư mục bắt buộc: {name}/")


def check_mod_yaml(root: Path, errors: list[str]) -> None:
    mod_yaml = root / "mod.yaml"
    if not mod_yaml.is_file():
        return
    try:
        data = parse_yaml_file(mod_yaml)
    except Exception as exc:
        errors.append(f"mod.yaml parse lỗi: {exc}")
        return
    if not isinstance(data, dict):
        errors.append("mod.yaml phải là object/mapping ở cấp gốc.")
        return
    for key in ("id", "name", "author"):
        if not data.get(key):
            errors.append(f"mod.yaml thiếu trường bắt buộc: {key}")
    print(
        f"[OK] mod.yaml: id={data.get('id')}, name={data.get('name')}, "
        f"version={data.get('version', 'N/A')}, author={data.get('author')}"
    )


def check_main_js(root: Path, errors: list[str]) -> None:
    main_js = root / "main.js"
    if not main_js.is_file():
        return
    node_bin = shutil.which("node")
    if not node_bin:
        errors.append("Không tìm thấy 'node' trong PATH để chạy node --check main.js.")
        return
    proc = subprocess.run(
        [node_bin, "--check", str(main_js)],
        capture_output=True,
        text=True,
        check=False,
    )
    if proc.returncode != 0:
        detail = (proc.stderr or proc.stdout).strip()
        errors.append(f"node --check main.js thất bại:\n{detail}")
    else:
        print(f"[OK] main.js: cú pháp JS hợp lệ ({main_js.stat().st_size:,} bytes)")


def check_donate_qr(root: Path, errors: list[str]) -> None:
    qr = root / DONATE_QR_REL
    if not qr.is_file():
        errors.append(f"Thiếu ảnh QR ủng hộ: {DONATE_QR_REL.as_posix()}")
    elif qr.stat().st_size == 0:
        errors.append(f"File ảnh QR rỗng: {DONATE_QR_REL.as_posix()}")
    else:
        print(f"[OK] {DONATE_QR_REL.as_posix()}: {qr.stat().st_size:,} bytes")


def check_content_yaml(root: Path, errors: list[str]) -> None:
    content_dir = root / "content"
    if not content_dir.is_dir():
        return
    yaml_files = sorted(
        p for p in content_dir.rglob("*") if p.is_file() and p.suffix.lower() in {".yaml", ".yml"}
    )
    if not yaml_files:
        errors.append("Không tìm thấy file YAML nào trong content/.")
        return
    failed = 0
    for path in yaml_files:
        try:
            parse_yaml_file(path)
        except Exception as exc:
            failed += 1
            rel = path.relative_to(root).as_posix()
            errors.append(f"YAML lỗi tại {rel}: {exc}")
    if failed == 0:
        print(f"[OK] content/: đã parse thành công {len(yaml_files)} file YAML")


def main() -> int:
    parser = argparse.ArgumentParser(description="Kiểm tra nhanh mod Nam Việt Tu Tiên.")
    parser.add_argument(
        "--root",
        type=Path,
        default=Path(__file__).resolve().parent.parent,
        help="Thư mục gốc chứa mod (mặc định: thư mục gốc repository).",
    )
    args = parser.parse_args()
    root = args.root.resolve()

    if not root.is_dir():
        print(f"LỖI: Thư mục không tồn tại: {root}", file=sys.stderr)
        return 1

    print(f"Đang kiểm tra mod tại: {root}")
    errors: list[str] = []

    check_structure(root, errors)
    check_mod_yaml(root, errors)
    check_main_js(root, errors)
    check_donate_qr(root, errors)
    check_content_yaml(root, errors)

    if errors:
        print("\n=== KẾT QUẢ: FAIL ===", file=sys.stderr)
        for err in errors:
            print(f"- {err}", file=sys.stderr)
        return 1

    print("\n=== KẾT QUẢ: PASS ===")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
