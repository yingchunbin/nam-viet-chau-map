# Nhật ký thay đổi (Changelog)

Tất cả các thay đổi đáng chú ý của mod **Nam Việt Tu Tiên** (`nam_viet`) sẽ được ghi nhận tại đây.

Định dạng tuân theo chuẩn [Keep a Changelog](https://keepachangelog.com/vi/1.1.0/) và đánh số phiên bản theo [Semantic Versioning](https://semver.org/lang/vi/).

## [Unreleased]

### Chưa phát hành
- Không có thay đổi nào đang chờ.

## [1.7.1]

### Thêm mới
- **Nút Giang Hồ báo số tin nhắn chưa đọc**: khi có đạo hữu gửi lời truyền âm trên kênh chung hoặc mật đàm trong lúc bạn chưa mở bảng, nút **Giang Hồ** sẽ hiển thị số tin chưa đọc (tối đa `99+`) và tự xóa khi bạn mở vào xem.
- **Cấm giao dịch vật phẩm Bất diệt**: không thể đưa vật phẩm **Bất diệt** (vật mang sang kiếp mới) vào bàn trao đổi hoặc nhận từ đối phương để giữ sự công bằng giữa các kiếp tu luyện.

### Thay đổi
- **Giao tranh trên lôi đài Tỉ thí gốc**: **Bạch Đằng Thủy Chiến** bước thẳng vào màn hình giao tranh gốc của game với đầy đủ *công pháp, pháp khí, pháp bảo, kinh mạch, dị hỏa, pháp bảo bản mệnh, ngự thú, khôi lỗi, trùng thú, đan dược và phù lục*, kèm nút **Tự** đánh từng lượt và **Kết lượt** — không làm mất đồ, khí huyết hay thọ nguyên thật (không có tốc chiến).
- **Bóng đối thủ mang đủ chiến lực thật**: khi gặp bóng của đạo hữu khác, đối thủ giữ đúng trang bị, đồ dùng, linh thú xuất trận và túi đan dược/phù lục đang mang, giúp giao tranh công bằng hơn.
- **Quần hùng `25 vs 25` tự giao tranh & Bảng xếp hạng gộp**: cả hai phe *Đại Việt* và *Nam Hải* đều có quần hùng tự giao chiến cộng điểm phe sống động; Bảng xếp hạng gộp tối đa **20 vị trí** kèm huy hiệu *Thưởng Đầu*.
- **Lịch mở Bạch Đằng Thủy Chiến**: diễn ra **2 đợt mỗi ngày** theo giờ Việt Nam — **`11:00–11:10`** (mở báo danh `10:55`) và **`21:00–21:10`** (mở báo danh `20:55`).

### Sửa lỗi
- **Đồng bộ hiển thị Kinh mạch người chơi khác**: hồ sơ đạo hữu giờ hiển thị đúng hình nhân ngồi thiền, lưới ô vuông, chấm huyệt vàng và đúng hình dạng các mảnh pháp khí (không còn phóng to hay che khuất ô Đan điền).
- **Tên môn phái tiếng Việt rõ ràng & khóa nút ngoài giờ**: hiển thị đầy đủ tên môn phái, thế lực, không lộ mã lạ; tự khóa nút thành **Chờ đợt kế** khi hết giờ giao tranh, đồng thời chống gửi trùng và giữ an toàn kết quả trận khi mạng chập chờn.

## [1.7.0]

### Thêm mới
- Ra mắt **Bạch Đằng Thủy Chiến**: mở từ cảnh giới **Trúc Cơ** trở lên, diễn ra **2 đợt mỗi ngày**, mỗi đợt **10 phút** theo giờ Việt Nam — **`11:00–11:10`** (mở báo danh từ `10:55`) và **`21:00–21:10`** (mở báo danh từ `20:55`). Tu sĩ tranh tài **Liên Trảm**, **Thưởng Đầu** và **Bảng Xếp Hạng**; nhận **Điểm Chiến Trường** cố định theo hạng (`300 / 220 / 170 / 110 / 50`) cùng `30` điểm thưởng cho phe thắng trận.
- Khai mở **Quân Nhu Doanh** với **49 bảo vật độc quyền** trải đều từ **Trúc Cơ đến Đại Thừa** (chỉ đổi bằng Điểm Chiến Trường trong chiến trường, không bày bán, không rơi và không đấu giá bên ngoài).

### Thay đổi
- Kế thừa đầy đủ toàn bộ các bản sửa lỗi, cân bằng **Cửu Trùng Huyền Tháp**, **Sơn Hà Tàng Bảo Đồ** và đồng bộ 5 vùng Nam Việt từ bản `v1.6.4`.

### Sửa lỗi
- Cân bằng lại vùng xuất phát tân thủ Phàm Nhân: hạ độ nguy hiểm ở các điểm khởi đầu và nới thoáng các ô lân cận để đạo hữu mới không bị vây kín trong tử địa.

## [1.6.4]

### Thay đổi
- Đồng bộ **24 mục** vật phẩm, sự kiện và vùng đất với bản cập nhật mới nhất của game gốc (giữ nguyên toàn bộ địa danh và thế lực Nam Việt).
- Tự động kế thừa hiệu ứng không khí bản đồ mới (**Đêm Dài**), cân bằng bị động 5 bộ công pháp, nhãn chướng ngại ở 12 kỳ ngộ và nhánh dự phòng khi công phá tông môn.
- Kiểm chứng toàn bộ tính năng **Giang Hồ**, **Tỉ thí**, **Mời đội**, **Trao đổi** và nhãn **DevPanel / Cheat** hoạt động ổn định trên bản game mới.

### Sửa lỗi
- Cân bằng lại **Cửu Trùng Huyền Tháp** (sức mạnh thủ vệ từng tầng, thần pháp và phần thưởng Linh thạch, Tu vi theo cảnh giới), đảm bảo khiêu chiến và leo tầng mượt mà.
- Khắc phục lỗi khi mở và khai quật **Sơn Hà Tàng Bảo Đồ**: chỉ cho phép mở kho báu khi sử dụng đúng bản đồ từ hành trang, tránh nhận thưởng trùng lặp và đồng bộ phần thưởng kỳ ngộ địa mạch.
- Tự động đồng bộ tên vùng cũ ở các sự kiện và vật phẩm mới sang **5 vùng Nam Việt** khi khởi động bản đồ.

### Thêm mới
- **Cửu Trùng Huyền Tháp**: bổ sung thưởng **Phá Ải Lệnh** ở các tầng Tinh Anh lẻ (5, 15, 25...) và mở chọn **3 đạo vận** (**Kiếm Tâm** / **Huyền Giáp** / **Tụ Bảo**) sau mỗi lần vượt ải Thủ Lĩnh.
- **Sơn Hà Tàng Bảo Đồ**: bổ sung **Cơ duyên địa mạch** mỗi 10 lần khai quật, phúc duyên riêng theo địa vực 5 nước Nam Việt, và tự động điều chỉnh sức mạnh quái hộ bảo bậc sơ khi tu sĩ đạt cảnh giới cao.

## [1.6.3]

### Sửa lỗi
- Sửa lỗi đứng trận khi vào giao tranh cùng đồng đội ở tính năng **Mời đội**.
- Hiển thị đúng chân dung thủy mặc và hình tượng tu sĩ của đồng đội trên thanh lượt và sân đấu.
- Khắc phục cảnh báo nạp dữ liệu địa điểm khi khởi động bản đồ.

## [1.6.2]

### Thêm mới
- Hiển thị nhãn **DevPanel** (khi nhân vật từng mở bảng thử nghiệm) và **Cheat** (khi phát hiện tài nguyên, vật phẩm hoặc chỉ số biến động bất thường trong cùng năm) ngay kế tên ở Giang Hồ và Hồ Sơ.

### Sửa lỗi
- Sửa lỗi thanh lời mời **Mời đội** và **Trao đổi** không hiển thị cho đối phương — tự mở khung Giang Hồ và không làm mất lời mời **Tỉ thí**.

## [1.6.1]

### Thay đổi
- Hiển thị thêm Khí huyết của đồng đội trên thanh **Đội hình**, tự động từ chối lời mời trùng khi đã lập đủ đội hoặc đang ở trong đội khác.
- Bổ sung kiểm tra tính hợp lệ cho vật phẩm, số lượng và Linh thạch khi giao dịch.

### Sửa lỗi
- Sửa lỗi khung **Trao đổi** không hiển thị danh sách vật phẩm và không thể xác nhận khi túi có đồ.

## [1.6.0]

### Thêm mới
- Bổ sung tính năng **Mời đội** trong Kênh Thế Giới Giang Hồ — rủ đạo hữu khác cùng lập đội (tối đa 3 đồng hành) để sát cánh trong các trận chiến đơn.
- Bổ sung tính năng **Trao đổi** vật phẩm và Linh thạch giữa hai đạo hữu với 2 bước xác nhận **Sẵn sàng** và **Trao đổi**, tự động khóa lại khi có chỉnh sửa.

## [1.5.3]

### Thay đổi
- Mở rộng khung Hồ Sơ và lưới Kinh mạch trên máy tính cho thoáng hơn, đồng thời căn chỉnh gọn gàng hàng 4 nút hành động góc trái.

### Sửa lỗi
- Sửa lỗi nút **Tự** (tự động giao đấu) bị ẩn trên màn hình máy tính khi vào Tỉ thí giao hữu.

## [1.5.2]

### Thay đổi
- Lưới Kinh mạch tự động co giãn theo từng thể chất và cảnh giới (kể cả Luyện Hư, Hợp Thể, Đại Thừa) trên màn hình điện thoại.
- Mặc định bật sẵn **Tự** (tự động giao đấu) khi vào Tỉ thí giao hữu — có thể bật/tắt bất cứ lúc nào; không có Tốc chiến.

### Sửa lỗi
- Sửa hiển thị biểu tượng cho các công pháp, tâm pháp như Dẫn Khí Quyết trong lưới Kinh mạch của Hồ Sơ.
- Hiển thị đúng tên tiếng Việt của Xuất thân, Thể chất, Linh căn, Đạo thống và Đạo lộ trong mục Căn cơ.

## [1.5.1]

### Thêm mới
- Bổ sung nút **Tự** (tự động ra chiêu) trong màn hình Tỉ thí giao hữu; không có Tốc chiến.

### Sửa lỗi
- Sửa lỗi hiển thị lưới Kinh mạch 9×9 trong Hồ Sơ — hiện đủ ô màu hệ, huyệt **丹** trung tâm, vị trí và biểu tượng từng món đồ đã khảm.

## [1.5.0]

### Thêm mới
- Nâng cấp **Hồ Sơ → Căn cơ** với đầy đủ thông tin cơ bản, tư chất và 7 chỉ số gốc theo phong cách giấy cổ.
- Nâng cấp **Hồ Sơ → Kinh mạch** thành lưới huyệt đạo trực quan kèm dải **Trang bị** chỉ xem — chạm vào từng bảo vật để xem thẻ chi tiết.

### Sửa lỗi
- Khắc phục lỗi nút **Bắt đầu** không sáng khi đối phương đã bấm **Sẵn sàng** trong lôi đài **Tỉ thí giao hữu**.

## [1.4.1]

### Thay đổi
- Mở thẳng lôi đài **Tỉ thí giao hữu** theo đúng màn giao chiến thủy mặc của trò chơi gốc (giữ trọn hiệu ứng chiêu thức, lượt đánh và không mất đồ hay thương thế).
- Tự động thu gọn khung truyền âm khi bước vào lôi đài để quan sát trọn vẹn trận đấu.

## [1.4.0]

### Thêm mới
- Nâng cấp **Hồ Sơ** đạo hữu theo giao diện giấy cổ 2 thẻ (**Căn cơ** | **Kinh mạch**) chỉ xem: hiển thị đầy đủ chỉ số, lưới huyệt đạo và thẻ chi tiết bảo vật khi chạm vào mảnh đã khảm.
- Mở đường kết nối lôi đài **Tỉ thí giao hữu** theo chuẩn giao chiến gốc của trò chơi (giữ nguyên độ an toàn không mất đồ hay thương thế).

### Sửa lỗi
- Sửa hiển thị phẩm cấp bảo vật (**Phàm**, **Hoàng**, **Huyền**, **Địa**, **Thiên**, **Tiên**, **Hư**, **Đạo**, **Thượng Tiên phẩm**) cho chính xác.

## [1.3.0]

### Thêm mới
- Nâng cấp **Hồ Sơ** đạo hữu: chạm trực tiếp vào từng **Mảnh đã khảm** trong **Kinh mạch** để xem nhanh phẩm cấp, hệ, thuộc tính thực tế và mô tả.
- Cải tiến **Tỉ thí giao hữu** bám sát chỉ số thực chiến và bổ sung chế độ **Tự động** theo nhịp để vừa giao đấu vừa theo dõi trọn vẹn diễn biến.

## [1.2.0]

### Thêm mới
- Mở tính năng **Tỉ thí giao hữu** theo lượt trong **Kênh Thế Giới (Giang Hồ)** — không ảnh hưởng sinh tử hay hành trang chính.
- Nâng cấp **Hồ Sơ** đạo hữu: hiển thị đầy đủ tiểu cảnh giới, toàn bộ chiêu thức, các vật phẩm đã khảm trong **Kinh mạch**, **Ngự linh** và chiến tích tỉ thí.
- Ẩn nhãn cảnh giới trên dòng trò chuyện để khung truyền âm gọn gàng; xem cảnh giới đầy đủ trong **Hồ Sơ**.

## [1.1.2]

### Sửa lỗi
- Khắc phục lỗi hồ sơ đạo hữu hiển thị thiếu chỉ số khi xem thông tin trong **Kênh Thế Giới (Giang Hồ)**.
- Hiển thị đầy đủ **Khí huyết**, **Pháp lực**, **Tốc độ**, **Hộ thể**, **Linh lực**, **Chiêu thức**, **Kinh mạch** và **Ngự linh**.

## [1.1.1]

### Sửa lỗi
- Sửa lỗi xem thông tin đạo hữu và nhắn mật trong **Kênh Thế Giới (Giang Hồ)**.
- Hỗ trợ trọn vẹn nhắn mật với tên đạo hữu có khoảng trắng và xem nhanh hồ sơ bản thân.
- Chuyển nút **Giang Hồ** lên cùng hàng với **Bế quan**, **Đột phá**, **Luyện chế** để không che thanh thao tác bản đồ.
- Khắc phục lỗi hiển thị nhầm tên "Đạo hữu" và thêm mã định danh `#XXXX` cố định bên cạnh tên để tránh trùng đạo hiệu.

## [1.1.0]

### Thêm mới
- Khai mở **Kênh Thế Giới (Giang Hồ)** — các đạo hữu Nam Việt nay có thể truyền âm trò chuyện, xem thông tin và nhắn mật ngay trong giao diện game.
- Chạm vào tên đạo hữu trong khung truyền âm để **Xem thông tin** hồ sơ hoặc **Nhắn mật**.
- Có thể bật hoặc tắt tùy ý trong phần cài đặt bản mở rộng. Chỉ áp dụng riêng cho bản đồ **Nam Việt Tu Tiên**.

## [1.0.1]

### Thay đổi
- Tối ưu cân bằng toàn diện từ **Phàm Nhân** đến **Đại Thừa**, chỉnh mượt sức mạnh yêu thú và thủ lĩnh ở 3 đại cảnh giới mới (**Luyện Hư**, **Hợp Thể**, **Đại Thừa**).
- Điều chỉnh tỷ lệ đột phá 3 đại cảnh giới mới thành **4% / 3% / 2%**, đồng thời cân đối lại đan phương và đan đột phá.
- Đóng chênh lệch mua – bán bất hợp lý giữa các vùng miền và **Hắc Thị**, vẫn giữ đặc trưng sản vật từng nơi.
- Đồng bộ lại phần thưởng **Thiên Cơ Lệnh**, **Cửu Trùng Huyền Tháp** và giá trị ghép mảnh **Sơn Hà Tàng Bảo Đồ**.

## [1.0.0]

### Thêm mới
- Tích hợp trọn vẹn **Mục Dã Lão Nhân**, **Cửu Trùng Huyền Tháp** và **Sơn Hà Tàng Bảo Đồ** theo giao diện gốc của game.
- Bổ sung thanh tiến độ nhiệm vụ ngay trên bản đồ, bấm vào để xem nhanh chi tiết và hướng dẫn.

### Thay đổi
- Cân bằng lại thưởng **Thiên Cơ Lệnh** và mở rộng cửa hàng **Đổi bảo vật**.

### Sửa lỗi
- Khắc phục các lỗi hiển thị trên điện thoại.
