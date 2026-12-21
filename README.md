# Nam Việt Tu Tiên — Bản đồ Nam Việt Châu

[![Phiên bản](https://img.shields.io/badge/phiên%20bản-1.7.0-7a1f1a?style=flat-square)](https://github.com/yingchunbin/nam-viet-chau-map/releases)
[![CI](https://github.com/yingchunbin/nam-viet-chau-map/actions/workflows/ci.yml/badge.svg)](https://github.com/yingchunbin/nam-viet-chau-map/actions/workflows/ci.yml)
[![Release](https://github.com/yingchunbin/nam-viet-chau-map/actions/workflows/release.yml/badge.svg)](https://github.com/yingchunbin/nam-viet-chau-map/actions/workflows/release.yml)
[![API](https://img.shields.io/badge/mod%20api-v1-5b8fb9?style=flat-square)](mod.yaml)
[![Ngôn ngữ](https://img.shields.io/badge/ngôn%20ngữ-Tiếng%20Việt-f4a261?style=flat-square)](#)

**Nam Việt Tu Tiên** (`nam_viet`) là bản mở rộng quy mô lớn đưa người chơi vào thế giới **Nam Việt Châu** trải dài từ Ải Nam Quan tới Cà Mau, Hoàng Sa và Trường Sa — mang đậm phong vị đất Việt với 5 vùng miền liền mạch (**Đại Việt Cổ Quốc**, **Hoan Châu Thuận Hóa**, **Đại Ngàn Tây Nguyên**, **Gia Định Cửu Long**, **Nam Hải Hải Đảo**) và 12 tuyến hải trình kết nối lục địa với quần đảo xa.

---

## Cài đặt & Tự cập nhật trong game

### Cách khuyên dùng: Cài bằng link cố định (tự cập nhật)

Dán **1 lần duy nhất** đường link CORS-safe dưới đây vào ô **`"Dán link tới .zip / .js"`** trong mục **Mods** của game:

```text
https://yingchunbin.github.io/nam-viet-chau-map/nam_viet_tu_tien.zip
```

Sau khi cài bằng link này, mỗi khi có phiên bản mới bạn chỉ cần bấm **cập nhật** ngay trong game — game sẽ tự kiểm tra phiên bản (`version` trong `mod.yaml`) và tải bản mới nhất, không cần tải tay lại file `.zip`.

- Trang copy link nhanh & checksum: **[yingchunbin.github.io/nam-viet-chau-map](https://yingchunbin.github.io/nam-viet-chau-map/)**

### Cách dự phòng: Tải tay qua GitHub Releases

- **[Tải bản mới nhất trên GitHub Releases](https://github.com/yingchunbin/nam-viet-chau-map/releases/latest)**
- [Xem toàn bộ lịch sử phát hành](https://github.com/yingchunbin/nam-viet-chau-map/releases)
- [Nhật ký thay đổi chi tiết (CHANGELOG.md)](CHANGELOG.md)

1. Tải file `nam_viet_tu_tien.zip` từ GitHub Releases (có thể đối chiếu toàn vẹn bằng `nam_viet_tu_tien.zip.sha256`).
2. Nạp file `.zip` vào trình quản lý mod của trò chơi (hoặc giải nén đảm bảo 5 thành phần cốt lõi `mod.yaml`, `main.js`, `content/`, `img/`, `map/` nằm cùng cấp).
3. Bật mod **Nam Việt Tu Tiên** (`nam_viet`) và bắt đầu hành trình mới tại Nam Việt Châu.

> Gói phát hành chỉ gồm 5 thành phần cốt lõi của mod (`mod.yaml`, `main.js`, `content/`, `img/`, `map/`) để cài đặt gọn nhẹ và nhanh chóng.

---

## Kế thừa trò chơi & bản cập nhật gốc

Bản mở rộng giữ nguyên và tương thích đầy đủ với các tính năng sẵn có của trò chơi. Khi trò chơi có cập nhật nội dung hay tính năng mới, bạn vẫn tiếp tục tận hưởng trọn vẹn song song với toàn bộ thế giới **Nam Việt Châu**.

---

## 3 đại cảnh giới & 3 phẩm cấp mới

Bản mở rộng mở rộng con đường tu tiên với 3 đại cảnh giới mới (kèm công pháp, pháp khí, đan dược, yêu thú, bí cảnh và chuỗi sự kiện Thiên Kiếp Đại Thừa):

| Đại cảnh giới | Thọ nguyên | Tu vi mỗi tiểu cảnh | Tỷ lệ đột phá | Năm xung kích | Tốc độ / Tầm đi lại | Cách di chuyển |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **Luyện Hư** | 4.500 năm | 12.000 | 4% | 25 năm | 45 / 600 | Phá không độn |
| **Hợp Thể** | 9.000 năm | 32.000 | 3% | 50 năm | 80 / 850 | Xé rách hư không |
| **Đại Thừa** | 18.000 năm | 80.000 | 2% | 100 năm | 140 / 1.200 | Ngự đạo nhi hành |

Đi kèm 3 phẩm cấp mới tương ứng:

| Phẩm cấp | Cảnh giới | Hệ số | Hồi % | Giá tham khảo | Thời gian lĩnh ngộ |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Hư phẩm** (`#5b8fb9`) | Luyện Hư | 9 | 60% | 25.000 – 90.000 | 30 năm |
| **Đạo phẩm** (`#9b5de5`) | Hợp Thể | 14 | 70% | 80.000 – 250.000 | 50 năm |
| **Thượng Tiên phẩm** (`#f4a261`) | Đại Thừa | 22 | 80% | 220.000 – 700.000 | 80 năm |

---

## Điểm nhấn hệ thống & nội dung

### Thế giới & Địa danh
- **5 vùng miền liền mạch** và **12 tuyến hải trình** kết nối lục địa với các đảo, quần đảo Hoàng Sa – Trường Sa.
- **2.871 địa danh phong phú**: 3 kinh đô, 113 thành, 296 trấn, 317 thôn, 152 phường thị, 280 tông môn, 82 gia tộc riêng biệt, 142 bí cảnh trên bản đồ (214 bí cảnh tổng cộng), 28 di tích, 12 nơi ẩn cư, 115 quan ải, 243 linh mạch, 113 hòn đảo và 119 hải vực.
- Các vùng tân thủ được cân bằng an toàn, dễ tiếp cận.

### Hoạt động & Tính năng đặc sắc
- **Kênh Thế Giới (Giang Hồ)**: Truyền âm trò chuyện cùng đạo hữu Nam Việt ngay trong giao diện game; chạm vào tên đạo hữu để xem thông tin hồ sơ hoặc nhắn mật. Có thể bật/tắt tùy ý trong phần cài đặt bản mở rộng (chỉ áp dụng cho bản đồ Nam Việt Tu Tiên).
- **Mục Dã Lão Nhân (Thiên Cơ Lệnh)**: 207 nhiệm vụ (91 thu thập đặc sản, 48 cung ứng đan phù, 48 săn yêu, 10 dò la bí cảnh/địa danh, 5 mật thư đường biển, 5 hộ tống); 12 mốc thưởng chuỗi lớn + 2 mốc chu kỳ tăng dần theo cảnh giới; cửa hàng Đổi bảo vật (7 món); nhấn trực tiếp vào thanh tiến độ trên bản đồ để mở xem hướng dẫn ngay.
- **Cửu Trùng Huyền Tháp**: 3 bậc (Hạ – Trung – Thượng) cùng chế độ vượt tháp vô tận, 7 hệ hộ tháp, dùng Phá Ải Lệnh (thua hoàn trả 1 lệnh), tích Tinh Thạch đổi 15 bảo vật quý ngay trong giao diện tháp.
- **Sơn Hà Tàng Bảo Đồ**: 4 mảnh ghép chính + 3 mảnh vùng, 7 bản đồ chia 3 bậc, 90 điểm đào kho báu và 2 loại hạp bảo vật.
- **Boss Hoàng Kim & Giang hồ**: 104 Boss Hoàng Kim, 264 kẻ địch riêng, 81 NPC, 607 sự kiện/kỳ ngộ (274 sự kiện, 333 kỳ ngộ) và 113 chuỗi nhiệm vụ.

### Kho tàng vật phẩm, tu luyện & mỹ thuật
- **4.113 vật phẩm mới do mod thêm**: 1.844 công pháp, 1.632 pháp khí, 101 đan phương, 80 đan dược, 42 linh dược, 65 phù lục, 62 đặc sản vùng miền, 60 nguyên liệu, 39 yêu tài, 36 trận bàn, 30 trứng thú / ngự linh, 25 trận văn, 16 phương tiện di chuyển, cùng nhiều lệnh bài, dị hỏa, đồ trữ vật và dụng cụ.
- **117 bộ kinh mạch**, **70 chiêu thức mới**, **18 công thức lĩnh ngộ Mật Tịch**, **12 công thức phù/trận**, **89 đạo pháp & đan phương mở rộng**.
- **847 hình minh họa vật phẩm**, **6 ấn ký** và chân dung NPC vẽ riêng.

---

## Cấu trúc repository

```text
nam-viet-chau-map/
├── mod.yaml                    # Metadata mod, cảnh giới, phẩm cấp, hải trình, balance, overrides
├── main.js                     # Logic chính, giao diện, hệ thống Mục Dã / Huyền Tháp / Tàng Bảo Đồ
├── content/                    # Dữ liệu YAML (bí cảnh, chuỗi, chiêu, sự kiện, vật phẩm, NPC, ...)
├── img/                        # Ảnh vật phẩm, ấn ký, chân dung NPC, img/donate_qr.webp
├── map/                        # Dữ liệu bản đồ, tiles, nền bản đồ
├── scripts/
│   ├── check_mod.py            # Kiểm tra nhanh cấu trúc, YAML, cú pháp JS & ảnh trước khi push
│   └── pack_release.py         # Đóng gói sạch nam_viet_tu_tien.zip + SHA-256 checksum
├── .github/
│   ├── workflows/
│   │   ├── ci.yml              # Tự động chạy check_mod.py khi push / mở PR vào main
│   │   └── release.yml         # Tự động đóng gói & tạo GitHub Release khi push tag v*.*.*
│   ├── ISSUE_TEMPLATE/         # Mẫu báo lỗi & góp ý tính năng
│   └── pull_request_template.md
├── CHANGELOG.md                # Nhật ký thay đổi theo chuẩn Keep a Changelog
├── CONTRIBUTING.md             # Hướng dẫn đóng góp & mở rộng nội dung
├── RELEASE_GUIDE.md            # Cheat-sheet quy trình phát hành 3 bước
├── LICENSE                     # Bản quyền cộng đồng
├── .gitignore
└── .gitattributes
```

---

## Bạch Đằng Thủy Chiến (v1.7.0)

- Mở từ cảnh giới **Trúc Cơ** trở lên, diễn ra **2 đợt mỗi ngày** (`11:00–11:10` và `21:00–21:10` giờ Việt Nam).
- Giao chiến liên tiếp 10 phút với bóng người chơi phe đối lập và 3 hạng tướng sĩ hộ chiến; đua **Liên Trảm**, **Thưởng Đầu**, **Bảng Xếp Hạng**.
- Phát **Điểm Chiến Trường** cố định theo hạng (`300 / 220 / 170 / 110 / 50`) cùng `30` điểm thưởng cho phe thắng trận.
- Khai mở **Quân Nhu Doanh** với **49 bảo vật độc quyền** từ **Trúc Cơ đến Đại Thừa** (chỉ đổi trong chiến trường, không bày bán, không rơi và không đấu giá bên ngoài).
- Kèm đầy đủ các bản vá từ `v1.6.4`.

---

## Ủng hộ tác giả

Mọi sự ủng hộ đều hoàn toàn **tự nguyện**. Nếu bạn yêu thích **Nam Việt Châu** và muốn tiếp thêm động lực phát triển nội dung mới, bạn có thể ủng hộ qua mã QR bên dưới. Xin chân thành cảm ơn!

<p align="center">
  <img src="img/donate_qr.webp" alt="Mã QR ủng hộ tác giả Nam Việt Châu" width="240" />
</p>

- **Chủ tài khoản:** `BUI THIEN ANH TUAN`
- **Số tài khoản:** `109871407918`
- **Ngân hàng:** `VietinBank – CN Chợ Lớn – PGD Bình Tân`

---

## Tác giả & Bản quyền

- **Tác giả:** Nam Việt Modding
- **Mã mod:** `nam_viet`
- **Bản quyền:** Xem chi tiết tại [LICENSE](LICENSE).
