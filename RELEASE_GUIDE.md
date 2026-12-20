# Quy trình phát hành & cập nhật mod

Nhánh `main` luôn giữ sạch (không commit `.zip` vào `main`).

## Thiết lập 1 lần duy nhất

Trên GitHub repository `yingchunbin/nam-viet-chau-map`:
1. Vào **Settings → Pages → Build and deployment → Source**.
2. Chọn **GitHub Actions**.

Sau đó, mỗi lần phát hành tag `vX.Y.Z`, hệ thống sẽ tự động xuất bản:
- Link tự cập nhật cố định (CORS-safe): `https://yingchunbin.github.io/nam-viet-chau-map/nam_viet_tu_tien.zip`
- Trang copy link nhanh: `https://yingchunbin.github.io/nam-viet-chau-map/`
- Bản lưu trữ + đếm lượt tải: **GitHub Releases** (`nam_viet_tu_tien.zip` + `nam_viet_tu_tien.zip.sha256`)

---

## Mỗi lần cập nhật chỉ làm 3 bước

### Bước 1: Sửa mod & tăng `version`
- Tăng `version` trong `mod.yaml` (ví dụ `1.0.1`).
- Thêm mục thay đổi vào đầu mảng `NV_MAP_CHANGELOG` trong `main.js` và đồng bộ `CHANGELOG.md`.
- Kiểm tra nhanh local:

```bash
python3 scripts/check_mod.py
```

### Bước 2: Đẩy lên nhánh `main`

```bash
git add .
git commit -m "chore(release): phát hành v1.0.1"
git push origin main
```

### Bước 3: Gắn tag `vX.Y.Z`

```bash
git tag v1.0.1
git push origin v1.0.1
```

Workflow `release.yml` sẽ tự động kiểm tra, đóng gói sạch 5 thành phần cốt lõi, tạo GitHub Release và cập nhật GitHub Pages.

> Có thể chạy tay trong tab **Actions → Release → Run workflow**.

---

## Cách làm tạm trên điện thoại (nếu chưa đẩy source lên máy tính)

Nếu chưa đưa toàn bộ source mod lên GitHub, có thể upload tạm file `nam_viet_tu_tien.zip` lên gốc repo nhánh `main` để dùng link trực tiếp:

```text
https://raw.githubusercontent.com/yingchunbin/nam-viet-chau-map/main/nam_viet_tu_tien.zip
```

Khi đã đẩy source đầy đủ và bật GitHub Pages, nên xóa file `.zip` tạm khỏi `main` và chuyển sang link cố định `https://yingchunbin.github.io/nam-viet-chau-map/nam_viet_tu_tien.zip`.
