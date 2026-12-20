# Hướng dẫn đóng góp

Cảm ơn bạn đã quan tâm tới việc đóng góp và mở rộng nội dung cho **Nam Việt Tu Tiên** (`nam_viet`).

## Mở rộng nội dung (YAML & sự kiện)

- Dữ liệu nằm trong `content/` (`bi_canh/`, `chains/`, `chieu/`, `dp/`, `encounters/`, `enemies/`, `events/`, `items/`, `loot/`, `npc/`, `overrides/`, `recipes/`, `world/`).
- Giữ định dạng **UTF-8**, xuống dòng **LF** (đã cấu hình trong `.gitattributes`).
- Khi ghi đè ID của trò chơi gốc, nhớ khai báo đầy đủ trong mục `overrides:` của `mod.yaml`.
- Trước khi tạo Pull Request, luôn chạy:

```bash
python3 scripts/check_mod.py
```

## Thêm gói ảnh Công pháp / Pháp khí / NPC sau này

- Ảnh vật phẩm đặt trong `img/vat/` (ưu tiên định dạng **`.webp`** nhẹ, nền trong suốt hoặc sạch viền).
- Ảnh ấn ký đặt trong `img/an/`, chân dung NPC đặt trong `img/npc/`.
- Không thay đổi hoặc xóa `img/donate_qr.webp`.
- Đặt tên file theo ID vật phẩm/NPC tương ứng trong YAML (chữ thường, gạch dưới `snake_case`, không dấu tiếng Việt).
- Tránh commit file gốc dung lượng lớn (`.psd`, `.kra`, ảnh chưa nén); chỉ commit file đã tối ưu dùng trực tiếp trong mod.

## Quy ước nhánh (Branch) & Commit

- **Nhánh:**
  - `main`: nhánh ổn định, sẵn sàng phát hành.
  - `feat/<ten-tinh-nang>`: thêm nội dung, sự kiện, gói ảnh, tính năng mới.
  - `fix/<ten-loi>`: sửa lỗi hiển thị, cân bằng, YAML, script.
  - `docs/<noi-dung>`: cập nhật tài liệu, README, CHANGELOG.
- **Commit** (Conventional Commits ngắn gọn, rõ nghĩa):
  - `feat: thêm gói ảnh pháp khí thượng tiên phẩm`
  - `fix: sửa lỗi tràn khung tab bản đồ trên màn hình nhỏ`
  - `balance: điều chỉnh thưởng Thiên Cơ Lệnh`
  - `docs: cập nhật CHANGELOG cho v1.0.1`
  - `chore(release): phát hành v1.0.1`

## Kiểm tra trước khi gửi PR

- [ ] Đã chạy `python3 scripts/check_mod.py` không có lỗi.
- [ ] Không commit file tạm, log, hoặc file `.zip` đóng gói sẵn.
- [ ] Nếu có thay đổi hiển thị cho người chơi, đã cập nhật `NV_MAP_CHANGELOG` trong `main.js` và/hoặc `CHANGELOG.md`.
