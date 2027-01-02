# Nam Việt Tu Tiên — Bản đồ Nam Việt Châu

[![Phiên bản](https://img.shields.io/badge/phiên%20bản-1.7.63-7a1f1a?style=flat-square)](https://github.com/yingchunbin/nam-viet-chau-map/releases)
[![CI](https://github.com/yingchunbin/nam-viet-chau-map/actions/workflows/ci.yml/badge.svg)](https://github.com/yingchunbin/nam-viet-chau-map/actions/workflows/ci.yml)
[![Release](https://github.com/yingchunbin/nam-viet-chau-map/actions/workflows/release.yml/badge.svg)](https://github.com/yingchunbin/nam-viet-chau-map/actions/workflows/release.yml)
[![API](https://img.shields.io/badge/mod%20api-v1-5b8fb9?style=flat-square)](mod.yaml)
[![Ngôn ngữ](https://img.shields.io/badge/ngôn%20ngữ-Tiếng%20Việt-f4a261?style=flat-square)](#)

**Nam Việt Tu Tiên** (`nam_viet`) là bản mở rộng quy mô lớn đưa người chơi vào thế giới **Nam Việt Châu** trải dài từ Ải Nam Quan tới Cà Mau, Hoàng Sa và Trường Sa — mang đậm phong vị đất Việt với 5 vùng miền liền mạch (**Đại Việt Cổ Quốc**, **Hoan Châu Thuận Hóa**, **Đại Ngàn Tây Nguyên**, **Gia Định Cửu Long**, **Nam Hải Hải Đảo**) và 12 tuyến hải trình kết nối lục địa với quần đảo xa.

---

## Cài đặt & Tự cập nhật trong game

### Cách khuyên dùng: Cài bằng đường dẫn tự cập nhật

Dán **1 lần duy nhất** đường dẫn dưới đây vào ô **`"Dán link tới .zip / .js"`** trong mục **Mods** của game:

```text
https://yingchunbin.github.io/nam-viet-chau-map/nam_viet_tu_tien.zip
```

Sau khi cài bằng đường dẫn này, mỗi khi có phiên bản mới bạn chỉ cần bấm **cập nhật** ngay trong game — trò chơi sẽ tự kiểm tra và tải bản mới nhất, không cần tải tay lại.

- Trang lấy nhanh đường dẫn & kiểm tra tệp tải: **[yingchunbin.github.io/nam-viet-chau-map](https://yingchunbin.github.io/nam-viet-chau-map/)**

### Cách dự phòng: Tải tay qua GitHub Releases

- **[Tải bản mới nhất trên GitHub Releases](https://github.com/yingchunbin/nam-viet-chau-map/releases/latest)**
- [Xem toàn bộ lịch sử phát hành](https://github.com/yingchunbin/nam-viet-chau-map/releases)
- [Nhật ký thay đổi chi tiết (CHANGELOG.md)](CHANGELOG.md)

1. Tải tệp `nam_viet_tu_tien.zip` từ GitHub Releases.
2. Nạp tệp `.zip` vào mục **Mods** của trò chơi (hoặc giải nén giữ nguyên 5 thư mục/tệp chính nằm cùng cấp).
3. Bật bản mở rộng **Nam Việt Tu Tiên** và bắt đầu hành trình mới tại Nam Việt Châu.

> Lưu ý trên máy tính: giải nén thẳng vào thư mục `mods`, đừng để file `.zip`. Gói cài đặt từ **v1.7.41** gọn nhẹ (~**4,0 MiB**, tiết kiệm **85%**): vẫn giữ nguyên toàn bộ bản đồ trong gói cài và tự động đồng bộ kho hình vật phẩm ở nền (an toàn khi mất mạng).

---

## Kế thừa trò chơi & bản cập nhật gốc

Bản **`v1.7.63`** tương thích đầy đủ với trò chơi gốc **`0.3.7d`** (khôi phục patch `validateContent` remap Nam Việt với hash `a59ff12d`, truyền `scope` vào `isRuneIdle` trong `NatalModal · BodyTab`, và đồng bộ 8 hook cảnh báo), kế thừa đầy đủ bản **`v1.7.62`** (khảo hạch thăng bậc & Kết thủ ấn cho cả 4 nghề: Luyện đan, Chế phù, Luyện bảo, Trận pháp, vòng đệm an toàn quanh các trấn khởi đầu và tab **Địa Danh**).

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
- **Kênh Giang Hồ & Báo tin chưa đọc**: Truyền âm trò chuyện kênh chung hoặc nhắn mật riêng cùng đạo hữu Nam Việt ngay trong game; chạm vào tên đạo hữu để xem hồ sơ hoặc mở lời mời. Khi chưa mở bảng mà có tin mới, nút **Giang Hồ** sẽ hiện số tin chưa đọc (tối đa `99+`) và tự xóa khi bạn mở xem. Có thể bật/tắt tùy ý trong cài đặt bản mở rộng.
- **Bách Bảo Giám**: Nút **Bách Bảo Giám** nằm gọn ngay trong hàng tab **Thế cục** kế bên **Boss Hoàng Kim** giúp tra cứu nhanh toàn bộ vật phẩm trong trò chơi, lọc đa chiều theo loại, phẩm cấp, cảnh giới, hệ, nguồn và công dụng, gợi ý nơi tìm, chạm thẳng vào vật phẩm để xem chi tiết và khoe đồ đang sở hữu, cuộn mượt không giật lag.
- **Tỉ thí giao hữu**: Chạm tên đạo hữu trong *Giang Hồ* để mời so tài trực tiếp trên lôi đài gốc của game — có nút **Tự** đánh từng lượt (không có tốc chiến), an toàn hoàn toàn không mất đồ, khí huyết hay thọ nguyên thật.
- **Mời đội**: Lập đội tối đa **3 đồng hành** cùng đạo hữu khác để sát cánh trong các trận chiến đơn; thanh đội hình hiện rõ khí huyết từng thành viên.
- **Trao đổi**: Giao dịch linh thạch và vật phẩm an toàn qua 2 bước cùng xác nhận (**Sẵn sàng** → **Trao đổi**), tự mở khóa lại nếu có chỉnh sửa. **Cấm giao dịch vật phẩm Bất diệt** (vật mang sang kiếp mới) để giữ sự công bằng giữa các kiếp tu luyện.
- **Hồ Sơ đạo hữu (Căn cơ & Kinh mạch)**: Chạm tên đạo hữu để xem cảnh giới, tư chất, chỉ số gốc, trang bị và lưới **Kinh mạch** đồng bộ đúng hình nhân ngồi thiền, chấm huyệt vàng và hình dạng mảnh pháp khí như trong game.
- **Mục Dã Lão Nhân (Thiên Cơ Lệnh)**: 207 nhiệm vụ (91 thu thập đặc sản, 48 cung ứng đan phù, 48 săn yêu, 10 dò la bí cảnh/địa danh, 5 mật thư đường biển, 5 hộ tống); 12 mốc thưởng chuỗi lớn + 2 mốc chu kỳ tăng dần theo cảnh giới; cửa hàng Đổi bảo vật (7 món); nhấn trực tiếp vào thanh tiến độ trên bản đồ để mở xem hướng dẫn ngay.
- **Cửu Trùng Huyền Tháp**: 3 bậc (Hạ – Trung – Thượng) cùng chế độ vượt tháp vô tận, 7 hệ hộ tháp, dùng Phá Ải Lệnh (thua hoàn trả 1 lệnh), tích Tinh Thạch đổi 15 bảo vật quý ngay trong giao diện tháp.
- **Sơn Hà Tàng Bảo Đồ**: 4 mảnh ghép chính + 3 mảnh vùng, 7 bản đồ chia 3 bậc, 90 điểm đào kho báu và 2 loại hạp bảo vật.
- **Boss Hoàng Kim & Giang hồ**: 104 Boss Hoàng Kim, 278 kẻ địch riêng, 104 NPC, 607 sự kiện/kỳ ngộ (274 sự kiện, 333 kỳ ngộ) và 113 chuỗi nhiệm vụ.

### Kho tàng vật phẩm, tu luyện & mỹ thuật
- **4.285 vật phẩm mới do mod thêm**: 1.851 công pháp, 1.646 pháp khí, 101 đan phương, 94 đan dược, 42 linh dược, 72 phù lục, 62 đặc sản vùng miền, 67 nguyên liệu, 39 yêu tài, 36 trận bàn, 30 trứng thú / ngự linh, 25 trận văn, 16 phương tiện di chuyển, 15 dị hỏa, 6 linh kiện khôi lỗi bậc cao, cùng nhiều lệnh bài, đồ trữ vật và dụng cụ.
- **117 bộ kinh mạch**, **70 chiêu thức mới**, **18 công thức lĩnh ngộ Mật Tịch**, **12 công thức phù/trận**, **89 đạo pháp & đan phương mở rộng**.
- **847 hình minh họa vật phẩm**, **1.485 hình *Pháp khí* riêng biệt** (từ `v1.7.5`, tối ưu gọn nhẹ & chỉ nạp khi cần hiển thị), **14 ấn triện bản đồ** (6 ấn nâng cấp + 8 ấn mới từ `v1.7.42`) và chân dung NPC vẽ riêng.

---

## Tổng quan tính năng & cách chơi

Tóm gọn các hoạt động chính tại **Nam Việt Châu** theo từng chủ đề. Hướng dẫn **Cách chơi** chi tiết của từng bản cập nhật nằm ngay dưới mỗi phiên bản trong [Nhật ký cập nhật (CHANGELOG.md)](CHANGELOG.md).

### 1. Bản đồ Nam Việt & Khởi đầu (từ `v1.0.0`)
- Thế giới **Nam Việt Châu** gồm **5 vùng liền mạch** (*Đại Việt Cổ Quốc*, *Hoan Châu Thuận Hóa*, *Đại Ngàn Tây Nguyên*, *Gia Định Cửu Long*, *Nam Hải Hải Đảo*) nối liền qua **12 tuyến hải trình** tới Hoàng Sa – Trường Sa.
- Từ bản `v1.7.0`, các điểm xuất phát **Phàm Nhân** đã được cân bằng thông thoáng hơn (hạ độ nguy hiểm ở các điểm khởi đầu và nới thoáng các ô lân cận), giúp đạo hữu mới yên tâm dạo quanh *thôn, trấn, thành, kinh đô* để làm quen, rèn luyện và tích lũy **Linh thạch**. Từ `v1.7.5`, bản đồ Nam Việt **kế thừa trực tiếp cơ chế chọn điểm xuất phát và phân tầng độ khó** (*Thuận Thiên*, *Trung Đạo*, *Nghịch Thiên*, *Tuyệt Mệnh*) từ bản gốc để tự động áp dụng các cập nhật sau này; riêng các ô *tử địa vượt trần* hay *vùng biển đảo cô lập* sẽ tự chuyển về khu vực định cư phù hợp hơn trong đất liền.
- Để đi xa qua các vùng khác nhau, hãy mở bản đồ lớn, chọn địa danh hoặc tuyến hải trình khi đạt đủ tu vi và tốc độ di chuyển.

### 2. Nhiệm vụ, Kỳ ngộ & Chuỗi cốt truyện
- **Nam Việt Châu** quy tụ **607 sự kiện/kỳ ngộ** (**274** sự kiện, **333** kỳ ngộ) và **113 chuỗi nhiệm vụ** đan xen khắp các kinh đô, phường thị, tông môn, bí cảnh, di tích và hải đảo.
- Trong quá trình du ngoạn, bế quan hay ghé *phường thị*, bạn sẽ tự nhiên gặp các kỳ ngộ mở ra *Linh thạch, Tu vi, đan dược, phù lục, công pháp* hoặc dẫn vào mạch truyện dài kỳ.
- Nhiều sự kiện thế giới và lễ hội đặc trưng từng vùng (như *Đêm Dài*, *Đăng hội Lưu Liên*, *Hội Rước Thần*, *Triều Khư*) tạo điểm nhấn khám phá liên tục suốt nhiều kiếp tu luyện.

### 3. Boss Hoàng Kim & Săn bảo vật
- Khắp 5 vùng đất và hải vực xuất hiện **104 Boss Hoàng Kim** cùng **278 kẻ địch riêng**.
- Trước khi khiêu chiến Boss, hãy xem kỹ cảnh giới khu vực và chuẩn bị sẵn *pháp khí, đan dược hồi phục, phù lục* cùng *công pháp/kinh mạch* phù hợp.
- Hạ gục Boss và quái tinh anh đem lại nguyên liệu hiếm, yêu tài, bí tịch, đan phương và bảo vật giá trị cao để luyện chế hoặc nâng sức mạnh nhân vật.

### 4. Mục Dã Lão Nhân (Thiên Cơ Lệnh)
- Hệ thống gồm **207 nhiệm vụ** đa dạng: *thu thập đặc sản (91), cung ứng đan phù (48), săn yêu (48), dò la bí cảnh/địa danh (10), mật thư đường biển (5) và hộ tống (5)*.
- Nhấn trực tiếp vào **thanh tiến độ trên bản đồ** để xem nhanh yêu cầu, tiến trình và hướng dẫn làm nhiệm vụ.
- Hoàn thành nhiệm vụ để nhận thưởng theo **12 mốc chuỗi lớn** cùng **2 mốc chu kỳ** tăng dần theo cảnh giới, đồng thời tích điểm đổi **7 món bảo vật** trong cửa hàng riêng của lão nhân.
- **Lĩnh ngộ & Hợp đồ (`v1.7.4`):** Tại **Mục Dã Lão Nhân** ở mọi *thôn, trấn, thành, kinh đô* và *phường thị*, bạn có thể **Lĩnh ngộ Tàn Quyển** (`1 Tàn Quyển + 1 Ngộ Đạo Thanh Tâm Trà → Mật Tịch hoàn chỉnh`, đủ `18 bộ`) và **hợp/nâng cấp Sơn Hà Tàng Bảo Đồ** (`4 mảnh chính → bản đồ Sơ`, `3 mảnh vùng → bản đồ Trung`, `3 Sơ + 200 Linh thạch → 1 Trung`, `5 Trung + 5.000 Linh thạch → 1 Thượng Cổ Bí Đồ`).

### 5. Cửu Trùng Huyền Tháp
- Gồm **3 bậc** (*Hạ – Trung – Thượng*) cùng chế độ **vượt tháp vô tận** với **7 hệ hộ tháp**.
- Khiêu chiến từng tầng bằng **Phá Ải Lệnh** (thua trận được hoàn trả **1 lệnh** để chuẩn bị thử lại).
- Vượt các tầng **Tinh Anh lẻ** (*5, 15, 25…*) có cơ hội nhận thêm **Phá Ải Lệnh**; sau mỗi lần vượt ải **Thủ Lĩnh**, bạn được chọn **1 trong 3 đạo vận** (**Kiếm Tâm** / **Huyền Giáp** / **Tụ Bảo**) hỗ trợ leo tầng.
- Tích **Tinh Thạch** để đổi **15 bảo vật quý** ngay trong giao diện tháp.

### 6. Sơn Hà Tàng Bảo Đồ
- Thu thập **4 mảnh ghép chính** và **3 mảnh vùng** để hợp thành **7 bản đồ kho báu** chia làm **3 bậc**.
- Sử dụng đúng bản đồ từ **hành trang** để mở chỉ dẫn tới **90 điểm đào kho báu** (nhận vật phẩm quý và **2 loại hạp bảo vật**).
- Cứ mỗi **10 lần khai quật** sẽ kích hoạt **Cơ duyên địa mạch**, đi kèm phúc duyên riêng theo địa vực **5 vùng Nam Việt**. Quái hộ bảo bậc sơ cũng tự điều chỉnh sức mạnh tương xứng khi đạo hữu đạt cảnh giới cao.

### 7. Ba Đại Cảnh Giới mới & Ba Phẩm Cấp mới
- **Luyện Hư** (*thọ nguyên 4.500 năm*, *12.000 tu vi/tiểu cảnh*, tỷ lệ đột phá *4%*) — mở khóa **Hư phẩm**.
- **Hợp Thể** (*thọ nguyên 9.000 năm*, *32.000 tu vi/tiểu cảnh*, tỷ lệ đột phá *3%*) — mở khóa **Đạo phẩm**.
- **Đại Thừa** (*thọ nguyên 18.000 năm*, *80.000 tu vi/tiểu cảnh*, tỷ lệ đột phá *2%*) — mở khóa **Thượng Tiên phẩm**.
- Để tiến xa ở 3 cảnh giới này, hãy tích lũy đủ tu vi, chuẩn bị *đan đột phá* đúng phẩm cấp, đồng thời mở rộng lưới **Kinh mạch** (hơn **117 bộ kinh mạch**, *dị hỏa*, *pháp bảo bản mệnh* và **70 chiêu thức mới**) để đủ sức vượt **Thiên Kiếp Đại Thừa**.
- **Hướng dẫn *Bản mệnh pháp bảo* (4 bước dễ hiểu):**
  1. **Nhận bản mệnh (từ *Trúc Cơ*):** chọn 1 pháp khí mình ưng ý (*Hoàng* đến *Tiên phẩm*) để gắn bó lâu dài; sau này vẫn đổi món khác được *(tốn thọ nguyên, thương nhẹ, vẫn giữ nguyên **Văn** đã học)*.
  2. **Nuôi lớn (*Huyết luyện* & *Thôn phệ*):** mỗi lần *Huyết luyện* (tối đa **3 lần/cảnh giới**) hoặc *Thôn phệ* đồ thừa (tối đa **5 món/năm**) tăng **Tâm huyết** — đầy thì lên tầng và mở thêm ô gắn **Văn**.
  3. **Gắn *Văn* cho mạnh:** bản gốc có **4 ô (*Văn cấp 4*)**; bản mod mở rộng thành **6 ô (*Văn cấp 7*)** và thêm **7 *Văn* Nam Việt**.
  4. **Lên đời (*Dưỡng giai / Thăng phẩm*):** đạt **Viên mãn** thì kết ấn qua **Thủ Pháp Kết Ấn (45 thủ ấn cổ thư)** để lên phẩm mới (*Hoàng → Huyền → Địa → Thiên → Tiên → Thần → Hư → Đạo → Thượng Tiên*). Bậc đầu phạt rất nhẹ để làm quen, rời màn hình được nhắc **3 lần**, và thua không bị tụt xuống dưới mốc tầng hiện tại.

### 8. Kênh Giang Hồ & Tương tác đạo hữu (từ `v1.2.0` → `v1.7.8`)
- **Kênh chung, Đạo hữu trực tuyến, thẻ tin Mật & báo tin chưa đọc:** Nhấn nút **Giang Hồ** để truyền âm với đạo hữu Nam Việt; thanh tiêu đề **gọn 1 hàng** trên cả máy tính lẫn điện thoại (gồm **Bạch Đằng**, **Báo lỗi** và nút **`● N`** số người trực tuyến), đã bỏ dòng ghi chú lưu số liệu cũ để bảng tin trải dài thoáng đãng. Bấm **`● N`** để mở bảng **Đạo hữu trực tuyến** — từ `v1.7.8` chỉ hiển thị đúng những đạo hữu **đang trực tuyến (chấm xanh)** khớp **1-1** với con số trên nút (đã bỏ mục *Vừa rời mạng / Đã thấy gần đây* và loại bỏ bóng ma khi thoát game); chạm tên đạo hữu để mở menu tương tác (*Xem thông tin, Nhắn mật, Tỉ thí, Mời đội, Trao đổi*) trên cả điện thoại lẫn máy tính. Khi nhắn riêng, mở nhanh **thẻ tin Mật (`Tên#xxx`)** tách biệt khỏi **Thế Giới** để không trôi tin, có báo tin mới và dễ đóng thẻ khi xong. Khi chưa mở bảng mà có tin mới, nút **Giang Hồ** hiện **số tin chưa đọc (tối đa `99+`)** và tự xóa khi bạn mở xem.
- **48 biểu cảm động (`v1.7.5`):** Nâng cấp từ `24` lên **`48` biểu cảm động**, chia làm **3 nhóm rõ ràng** (*Mặt biểu cảm chính*, *Biểu cảm tấu hài & đặc biệt*, *Bàn tay – thú – biểu tượng*) với chuyển động riêng cho từng biểu cảm; bảng chọn gọn gàng trên cả điện thoại lẫn máy tính và nhận diện mã gõ tắt an toàn, không ảnh hưởng đến thẻ khoe vật phẩm hay chữ viết thường.
- **Khoe vật phẩm lên kênh Giang Hồ (`v1.7.2`–`v1.7.4`):** Nút **Khoe lên kênh** / **Khoe** chỉ hiện cho vật phẩm **trong túi hoặc đang trang bị** (ẩn trong tiệm) và xếp **ngang hàng** với dãy nút mặc định (*Khóa, Tháo, Vứt…*). Khi gửi lên kênh chung, chỉ hiện gọn tên bảo vật theo màu phẩm cấp; đạo hữu khác chạm vào thẻ sẽ xem được trọn vẹn thông tin như trong hành trang.
- **Sao chép báo lỗi nhanh (`v1.7.2`):** Nút gọn gắn sẵn trong thẻ **Nam Việt** và thanh đầu bảng **Giang Hồ** — bấm 1 lần để sao chép bản tóm tắt lỗi ngắn gọn 3 dòng, tiện gửi báo lỗi trên điện thoại.
- **Tỉ thí giao hữu:** Mời đạo hữu so tài trên **lôi đài gốc** của trò chơi với nút **Tự** đánh từng lượt và **Kết lượt** (không có tốc chiến). Hoàn toàn an toàn — không làm mất đồ, khí huyết hay thọ nguyên thật.
- **Mời đội:** Rủ đạo hữu lập đội tối đa **3 đồng hành** để sát cánh trong các trận chiến đơn; thanh đội hình hiển thị rõ khí huyết của từng thành viên.
- **Trao đổi:** Đổi *Linh thạch* và vật phẩm qua 2 bước xác nhận **Sẵn sàng** → **Trao đổi** (tự mở khóa lại nếu có chỉnh sửa). **Cấm giao dịch vật phẩm Bất diệt** (vật mang sang kiếp mới) để giữ sự công bằng giữa các kiếp tu luyện.
- **Hồ Sơ đạo hữu (*Căn cơ* & *Kinh mạch*):** Chạm tên đạo hữu để xem cảnh giới, tư chất, 7 chỉ số gốc, trang bị và lưới **Kinh mạch** đồng bộ y như trong game (hình nhân ngồi thiền, chấm huyệt vàng và đúng hình dạng mảnh pháp khí).

### 9. Bạch Đằng Thủy Chiến & Quân Nhu Doanh (`v1.7.0`–`v1.7.9`)
- **Điều kiện & lịch mở:** Dành cho đạo hữu từ **Trúc Cơ** trở lên, diễn ra **2 đợt mỗi ngày**, mỗi đợt **10 phút** theo giờ Việt Nam — **`11:00–11:10`** (mở báo danh từ `10:55`) và **`21:00–21:10`** (mở báo danh từ `20:55`). Hết giờ giao tranh, nút vào trận tự khóa thành **Chờ đợt kế**.
- **Cách chơi & lôi đài:** Trong khung giờ, bấm báo danh để được chia vào phe *Đại Việt* hoặc *Nam Hải*. Từ `v1.7.9`, mỗi trận vận hành theo đúng cơ chế chiến đấu dã ngoại của trò chơi — đối thủ tự ra chiêu, dùng đan/ngự linh và hiển thị ý định bình thường; thanh **Tự động đánh** và **Tốc độ ×** hoạt động nguyên bản ngay khi vào trận mà vẫn bảo toàn an toàn *khí huyết, linh lực, thương thế, thọ nguyên* và *túi đồ* kiếp thật. Danh sách đối thủ bắt buộc có ***NPC bản đồ*** và được **bốc ngẫu nhiên hoàn toàn** giữa đạo hữu đang trực tuyến, tàn ảnh đạo hữu đã rời mạng và *NPC bản đồ* (chỉ tránh lặp lại đúng người vừa đánh), gắn nhãn rõ **Đạo hữu · Online**, **Tàn ảnh đạo hữu · Offline** hoặc **NPC bản đồ**.
- **7 chiến trường đồng thời, đội hình `25 vs 25` & Xếp hạng:** Từ `v1.7.9`, chia **7 chiến trường đồng thời theo đúng đại cảnh giới** (*Trúc Cơ, Kết Đan, Nguyên Anh, Hóa Thần, Luyện Hư, Hợp Thể, Đại Thừa* — không tính tiểu cảnh giới), tự xếp người chơi và đối thủ vào đúng bậc. Mỗi chiến trường đủ **25 đấu 25** (ưu tiên người chơi cùng đại cảnh giới và **NPC bản đồ** thật, thiếu chỗ tự bổ sung **Tu sĩ dự bị (Bot)** cùng đại cảnh giới). **Bảng xếp hạng tách riêng theo từng đại cảnh giới** (tối đa **20 vị trí** kèm huy hiệu *Thưởng Đầu*), có thanh chuyển nhanh **7 cảnh giới** và mặc định mở đúng cảnh giới của nhân vật.
- **Thưởng & Quân Nhu Doanh:** Phát **Điểm Chiến Trường** theo hạng (`300 / 220 / 170 / 110 / 50`) cùng **`30` điểm thưởng** cho phe thắng trận. Dùng điểm đổi **49 bảo vật độc quyền** từ **Trúc Cơ đến Đại Thừa** ngay tại **Quân Nhu Doanh** (không bày bán, không rơi và không đấu giá ở bên ngoài).

### 10. Tóm tắt nhanh theo từng giai đoạn phiên bản (`v1.0.x` → `v1.7.60`)

| Giai đoạn | Điểm nhấn chính cho người chơi |
| :--- | :--- |
| **`v1.0.0 – v1.0.1`** | Tích hợp *Mục Dã Lão Nhân*, *Cửu Trùng Huyền Tháp*, *Sơn Hà Tàng Bảo Đồ*; cân bằng từ Phàm Nhân đến Đại Thừa và kinh tế 5 vùng. |
| **`v1.1.0 – v1.1.2`** | Khai mở **Kênh Thế Giới (Giang Hồ)**, nhắn mật, xem hồ sơ đạo hữu cơ bản. |
| **`v1.2.0 – v1.4.1`** | Ra mắt **Tỉ thí giao hữu**, nâng cấp **Hồ Sơ** giấy cổ 2 thẻ (*Căn cơ* \| *Kinh mạch*) và nối thẳng lôi đài gốc. |
| **`v1.5.0 – v1.5.3`** | Hoàn thiện lưới **Kinh mạch** co giãn đa cảnh giới, nút **Tự** giao đấu (không tốc chiến), sửa tên tiếng Việt phần Căn cơ. |
| **`v1.6.0 – v1.6.4`** | Thêm **Mời đội**, **Trao đổi** 2 bước xác nhận, đồng bộ game gốc, nâng cấp **Huyền Tháp** (đạo vận, Phá Ải Lệnh) & **Tàng Bảo Đồ** (cơ duyên địa mạch). |
| **`v1.7.0`** | Ra mắt **Bạch Đằng Thủy Chiến** (`11:00–11:10` & `21:00–21:10`), **Quân Nhu Doanh** (**49 bảo vật độc quyền**), cân bằng vùng xuất phát tân thủ Phàm Nhân. |
| **`v1.7.1`** | Đưa **Bạch Đằng** lên **lôi đài Tỉ thí gốc**, bóng đối thủ đủ chiến lực thật, đồng bộ **Kinh mạch** người khác, quần hùng `25 vs 25`, BXH 20 vị trí, **nút Giang Hồ báo tin chưa đọc (`99+`)** và **cấm giao dịch vật phẩm Bất diệt**. |
| **`v1.7.2`** | Thêm **Khoe vật phẩm lên kênh Giang Hồ** (thẻ `[Tên vật phẩm]` theo màu phẩm cấp, chạm để xem chi tiết) và **nút Sao chép báo lỗi nhanh** trong thẻ *Nam Việt* & thanh trên bảng *Giang Hồ*. |
| **`v1.7.3`** | Sửa thẻ *Khoe lên kênh*, huy hiệu `99+` máy tính, vị trí nút *Sao chép báo lỗi*; cân bằng giá đổi **Quân Nhu Doanh** (`220–4.700` điểm). |
| **`v1.7.4`** | Việt hóa đầy đủ loại vật phẩm/thuộc tính, chuẩn màu phẩm cấp **Hư / Đạo / Thượng Tiên phẩm**, **Giang Hồ** gọn 1 hàng mới, **Đạo hữu trực tuyến**, **24 biểu cảm động**, **Khoe lên kênh** ngang hàng nút mặc định, **Lĩnh ngộ & Hợp đồ** tại **Mục Dã Lão Nhân** và tối ưu hiển thị hình ảnh. |
| **`v1.7.5`** | Nâng cấp **48 biểu cảm động** trong **Giang Hồ** (3 nhóm rõ ràng, bảng chọn gọn, nhận diện mã gõ tắt an toàn); thay mới **1.485 hình *Pháp khí* riêng biệt** tối ưu gọn nhẹ (dọn nhóm trống, gỡ trùng *Hoàng Kim*); sửa bảng **Đạo hữu trực tuyến** tách rõ chấm xanh / vừa rời mạng và mở mượt menu tương tác; đồng bộ điểm xuất phát khi luân hồi theo cơ chế ***Đạo lộ* gốc** (*Thuận Thiên, Trung Đạo, Nghịch Thiên, Tuyệt Mệnh*). |
| **`v1.7.6`** | Sửa thông báo ***Hoàng Kim xuất thế*** không che bảng *Nhân vật* / *Túi đồ* (tự nhường chỗ, bấm tắt gọn); tối ưu độ mượt & giảm dung lượng (`~1.4 MB`, dọn `89` hình dùng chung thừa); cân bằng giá **6 cổ bảo *Phẩm 8*** (`32.000–42.000` linh thạch) và phí **Trận Bạch Đằng Thủy** (`3.493 → 5.200` linh thạch). |
| **`v1.7.7`** | Hiển thị đầy đủ danh sách ***Đạo hữu trực tuyến*** (chấm xanh chung danh sách, khớp đúng nút **`● N`**); giữ nhãn **DevPanel** suốt kiếp hiện tại (tự làm mới khi luân hồi); gắn nhãn **DevPanel-F2** khi giao dịch thành công với người mang nhãn **DevPanel**. |
| **`v1.7.8`** | Gọn gàng bảng ***Đạo hữu trực tuyến*** (bỏ mục *Vừa rời mạng / Đã thấy gần đây*, chỉ hiện người đang chơi chấm xanh); loại bỏ người chơi *"bóng ma"* khi thoát game để nút **`● N`** và danh sách khớp **1-1**. |
| **`v1.7.9`** | Sửa đứng trận ***Bạch Đằng*** & mở lại **Tự động đánh** / **Tốc độ ×** nguyên bản (bảo toàn kiếp thật); chia **7 chiến trường đồng thời theo đại cảnh giới** (*Trúc Cơ → Đại Thừa*, đội hình đủ **`25 vs 25`** gồm đạo hữu, **NPC bản đồ** và **Tu sĩ dự bị (Bot)**); **bảng xếp hạng tách riêng 7 đại cảnh giới**; bắt buộc có **NPC bản đồ** và bốc ngẫu nhiên hoàn toàn đối thủ (tránh lặp người vừa đánh); gắn nhãn **Đạo hữu · Online** / **Tàn ảnh đạo hữu · Offline** / **NPC bản đồ**; chống treo trận tỉ thí trực tiếp; hiện danh sách mod đang dùng trong ***Xem thông tin*** đạo hữu (đánh dấu nổi bật khi có mod khác ngoài *Nam Việt*). |
| **`v1.7.10`** | Đồng bộ thẻ xem vật phẩm trên ***Kinh mạch*** khi ***Xem thông tin*** đạo hữu (đủ mô tả, bố cục, *Hoạt động / Thông*, *Hệ số*, *Tác dụng*, *Phí · hồi*, *Hiệu ứng*, *Hợp màu ô / Huyệt / Sinh khắc / Kinh lộ* và định dạng phần trăm chuẩn); đổi nhãn mục *Mod đang dùng* sang **`Chưa cập nhật bản mới`**. |
| **`v1.7.11`** | Ra mắt **Thủ Pháp Kết Ấn** (**45 thủ ấn cổ thư mực tàu**, *Ghi nhớ → Ẩn đi → Chọn lại*, nới lỏng phạt 3 bậc đầu, **3 lần nhắc nhở** rời màn hình) cho mọi bậc *Dưỡng giai / Thăng phẩm*; sửa lỗi kẹt thăng phẩm ***Bản mệnh pháp bảo*** ở *Hóa Thần / Luyện Hư*; khóa nút *Huyết luyện* khi chạm trần tâm huyết; đồng bộ thẻ *Thân* trên điện thoại; chuẩn hóa nhãn *Thần / Hư / Đạo / Thượng Tiên phẩm* & phí *linh thạch*; đồng bộ mô tả *"văn cấp bảy"*. |
| **`v1.7.12`** | Vượt qua ***Thủ Pháp Kết Ấn*** là thăng phẩm thành công chắc chắn; sửa lỗi phát dư phụ phẩm bậc *Đạo / Thượng Tiên phẩm*; hiển thị đúng lời nhắc khi đạt đỉnh *Đạo Thành*; sửa chính tả tên văn ***"Đông Sơn"***; dọn sạch khóa tế luyện đã hết hạn; ghi nhớ tùy chọn bật/tắt âm thanh kết ấn. |
| **`v1.7.13`** | Sửa tên & nơi rơi *Hư Không Linh Châu*; siết luật bày bán ở tiệm thường; nối đủ nguồn rơi cho nguyên liệu, đan dược, 30 trứng linh thú và 52 dụng cụ bậc cao; đồng bộ đường đột phá phụ cho cả 3 cảnh giới *Luyện Hư, Hợp Thể, Đại Thừa*. |
| **`v1.7.14`** | Chặn trứng thú & vật phẩm bậc cao tại đơn đặt hàng tiệm thường; bổ sung nơi tìm 14 nguyên liệu *Hợp Thể – Đại Thừa*; chỉnh phẩm cấp 6 dị bảo *Trúc Cơ*; bảo vệ người chơi cận thọ khi *Kết Ấn* thất bại. |
| **`v1.7.15`** | Giảm giật lag bản đồ di động; nâng cấp chỉ số & bản sắc theo 8 lối tu cho toàn bộ công pháp, pháp khí; cân bằng 15 dị hỏa; tự nới trần chiến đấu & thực thể phụ trợ ở *Luyện Hư – Đại Thừa*; thêm 6 thiên kiêu, 5 linh trùng, 3 khôi lỗi & 6 linh kiện khôi lỗi bậc cao. |
| **`v1.7.16`** | Thống nhất tính kinh nghiệm & trần tư chất linh thú ở cảnh giới cao; đảm bảo tự áp dụng lại ngưỡng chỉ số bậc cao khi tải lần đầu; giải phóng gọn dữ liệu địa hình khi đóng bản đồ; chuẩn hóa tên thuần Việt cho 5 thế lực lớn; chỉnh giá & gắn đủ nguồn rơi cho trọn bộ 6 linh kiện khôi lỗi bậc cao; đồng bộ tài liệu & nhật ký trong bảng *Nam Việt*. |
| **`v1.7.17`** | Chuẩn hóa triệt để uy lực và mức tiêu hao linh lực cho `701` công pháp, pháp khí bậc *Luyện Hư – Đại Thừa* (*Hư / Đạo / Thượng Tiên phẩm*), khôi phục đầy đủ toàn bộ bộ kinh mạch, bảo vật Hoàng Kim, bí cảnh, sự kiện và NPC bị bỏ qua khi tải. |
| **`v1.7.18`** | Hoàn thiện `883` dòng nội tại kích hoạt trên công pháp và pháp khí (bổ sung số lần cộng dồn *giải phóng kiếm khí*, tỉ lệ *kích nổ ấn ký*, gỡ cờ thừa và chuyển đổi mượt `82` nội tại cộng dồn), khôi phục trọn vẹn chuỗi *Hoàng Kim*, công thức *bản mệnh*, *NPC*, *trứng thú* và *bí cảnh*. |
| **`v1.7.19`** | Hoàn thiện nốt `14` dòng nội tại kích hoạt khi dùng phù lục trên công pháp, pháp khí và dị bảo để tương thích trọn vẹn với bản mới nhất của trò chơi. |
| **`v1.7.22`** | Sửa tận gốc hơn `800` lỗi hiệu ứng chiêu thức, ấn ký, thời gian hồi chiêu và `6` dị bảo Nghịch Thiên trên `26` tệp vật phẩm, chấm dứt lỗi loại bỏ dây chuyền. |
| **`v1.7.23`** | Cân chỉnh lại phí linh lực của `1.038` chiêu thức cảnh giới cao (Luyện Hư – Đại Thừa), điều chỉnh công dụng Kỳ Nam Thủy Ngọc và Ngưng Đạo Bảo Đan, sửa thuộc tính thủ lĩnh, thân pháp quái và phân loại thể tu cho hai vị thiên kiêu. |
| **`v1.7.24`** | Sửa nốt `2` mục bị loại khi nạp (Thiên Liên Hoàng Liên Sơn, Thiên Hỏa Kim Tằm Mẫu), cân chỉnh chỉ số bị động của `463` tâm pháp và bảo vật, hạ linh lực của `533` công pháp đấu pháp và pháp khí có chiêu, chỉnh tốc độ tu luyện của `9` món và đưa giá của `15` vật phẩm về đúng khung từng phẩm cấp. |
| **`v1.7.25`** | Cân chỉnh chỉ số bị động của `289` tâm pháp và bảo vật bậc Hư phẩm, Đạo phẩm và Thượng Tiên phẩm về đúng ngưỡng cân bằng, đồng thời đưa giá của `17` pháp khí Hoàng Kim và tốc độ tu luyện của `2` bảo vật Phong Pháp về đúng chuẩn từng phẩm cấp. |
| **`v1.7.26`** | Nâng cấp `104` Thủ lĩnh Hoàng Kim (bổ sung đặc tính riêng, tăng hộ thể, phân hóa sức mạnh theo lối đánh, mở rộng chiêu thức bậc Đại Thừa và cho `6` vị đỉnh phong hành động `2` lần mỗi lượt), cân lại `60` yêu thú *Luyện Hư – Đại Thừa* và chỉnh thời gian luyện hóa, nâng bậc bản mệnh pháp bảo ở ba bậc cao nhất tăng dần đều. |
| **`v1.7.27`** | Bổ sung mã ấn ký hợp lệ cho `4` pháp khí Hoàng Kim bậc *Hợp Thể – Đại Thừa* thuộc hệ *Âm Pháp* và *Phù Lục*, chấm dứt lỗi loại bỏ dây chuyền sang thủ lĩnh và sự kiện liên quan. |
| **`v1.7.28`** | Sửa lỗi chặn oan khi thăng phẩm bản mệnh pháp bảo từ *Luyện Hư* trở lên (mốc lên *Hư phẩm* và các bậc thấp); sửa lỗi truyền thiếu cảnh giới khi nuốt pháp khí lấy điểm và bồi văn cấp cao. |
| **`v1.7.29`** | Sửa lỗi thiếu dữ liệu khi tính phạt thất bại, đốt thọ nguyên và nguy cơ vẫn lạc lúc đột phá ở *Luyện Hư, Hợp Thể, Đại Thừa*; cân lại giá trị và hiệu quả *Luyện Hư Phá Giới Đan* tương xứng bậc *Hợp Thể*. |
| **`v1.7.30`** | Bổ sung `12` đan dược mới (*3* đan phá bình cảnh, *3* đan chữa vết rạn đột phá, *6* đan dưỡng phẩm từ *Kết Đan* đến *Đại Thừa*); thêm `3` kỳ ngộ trùng kết cho *Luyện Hư, Hợp Thể, Đại Thừa*; mở rộng đấu giá hội bậc cao cho đan dưỡng phẩm thượng hạng và ghi rõ nguy cơ tẩu hỏa khi trùng kết bậc cao. |
| **`v1.7.31`** | Tăng độ ổn định khi trò chơi gốc có bản cập nhật mới: các điều chỉnh mở rộng tự động bỏ qua an toàn nếu có thay đổi từ trò chơi gốc và đồng bộ cách nạp kiểm tra quốc gia khi khởi động. |
| **`v1.7.32 – v1.7.46`** | Tách nhẹ kho hình ảnh (~`4,0 MiB`, tự đồng bộ nền từ `v1.7.41`), tối ưu mượt bản đồ, thêm `14` ấn triện bản đồ, mở rộng 3 bậc nghề **Tôn / Đế / Tổ**, nghi thức **Kết thủ ấn**, **Kết ấn trợ luyện** và **Vấn Đạo Tam Kiếp**. |
| **`v1.7.47 – v1.7.53`** | Cân bằng yêu thú bậc Lục–Thất–Bát, khảo hạch nghề và `104` Boss Hoàng Kim; bổ sung lịch sử cập nhật ngay trong game; sửa lỗi hồ sơ Đạo hữu trực tuyến và hiển thị đạo văn bản mệnh. |
| **`v1.7.54`** | Tương thích đầy đủ bản game **`0.3.6a`**, sửa lỗi khi cài mới và giữ trọn hiệu ứng sự kiện mới của trò chơi gốc. |
| **`v1.7.55`** | Đồng bộ trọn vẹn nội dung Thiên Môn, hiệp ước, thú triều, miếu thần, rùa thần và kết cục mới của **`0.3.6a`** sang đất Nam Việt; sửa lỗi gọi tên nước/tông môn cũ; dọn tệp giao diện thử nghiệm thừa và tăng độ ổn định lâu dài. |
| **`v1.7.56`** | Tương thích đầy đủ bản game **`0.3.6d`**; gia cố bảo vệ an toàn các điểm kết nối cũ và đảm bảo toàn bộ tính năng mở rộng Nam Việt vận hành ổn định khi trò chơi nâng cấp. |
| **`v1.7.58`** | Đồng bộ chỉ đường của **Mục Dã Lão Nhân**, **Sơn Hà Tàng Bảo Đồ**, thanh theo dõi nổi và tab **Địa Danh** với chỉ đường gốc của game `0.3.6d` — tắt ở đâu cũng gỡ sạch một lượt, bỏ lớp đường nét đứt vẽ riêng. |
| **`v1.7.57`** | Thêm tab **Địa Danh** ngay cạnh Bách Bảo Giám: tra cứu địa điểm có dấu/không dấu, lọc 6 nhóm, bấm tên xem bản đồ, bật/tắt chỉ đường và nút *Tắt chỉ đường* nhanh; bổ sung 3 dòng tiểu sử nhân vật. |
| **`v1.7.59`** | Tương thích đầy đủ bản game **`0.3.6f`**, hết cảnh báo sau khi cập nhật game; giữ nguyên đầy đủ hiển thị thời gian của lựa chọn sự kiện và cảnh báo nguy cơ khi đột phá. |
| **`v1.7.60`** | Nâng cấp tab **Địa Danh**: 11 nhóm phân loại chuẩn xác (bỏ *Địa danh khác*), hiển thị chi tiết **Tông môn** (đạo phái, cấp bậc, phái tu, hệ, tính cách) có lọc con & tìm không dấu, kèm quãng đường (dặm), thời gian di chuyển và tự động xếp gần nhất lên đầu. |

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
├── .gitignore
└── .gitattributes
```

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
- **Bản quyền:** Phát hành phi thương mại cho cộng đồng người chơi **Nam Việt Tu Tiên**.
