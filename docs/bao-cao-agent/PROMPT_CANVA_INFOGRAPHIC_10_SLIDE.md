# Prompt Canva — 10 slide thuyết trình dạng infographic

```text
Hãy tạo một bài thuyết trình đồ án học thuật bằng tiếng Việt với chủ đề:

“MÔ PHỎNG XE AI TỰ ĐỘNG KẾT HỢP ADAS TRONG ĐIỀU KIỆN GIAO THÔNG VIỆT NAM”

ĐỐI TƯỢNG VÀ ĐỊNH DẠNG
- Đối tượng: giảng viên và hội đồng chấm đồ án.
- Thời lượng trình bày: 10–12 phút.
- Tạo đúng 10 slide, tỷ lệ 16:9.
- Phong cách infographic công nghệ ô tô hiện đại, trang trọng, dễ đọc.
- Nền xanh đen; xanh ngọc biểu thị an toàn; vàng biểu thị cảnh báo; đỏ biểu thị nguy hiểm.
- Font Be Vietnam Pro, Inter hoặc Arial.
- Tiêu đề 30–36 pt; nội dung tối thiểu 20 pt.
- Mỗi slide có một thông điệp chính, tối đa 5 ý ngắn.
- Ưu tiên icon, timeline, flowchart, sơ đồ, thẻ số liệu và biểu đồ. Không dùng đoạn văn dài.
- Dùng ảnh thật từ giao diện dự án. Nếu chưa có ảnh, đặt khung “[CHÈN ẢNH THẬT CỦA ĐỒ ÁN]”, không tạo ảnh giả làm kết quả.
- Giữ cùng hệ màu, lưới bố cục, kiểu icon và vị trí số trang trên toàn bộ bài.

NGUYÊN TẮC NỘI DUNG
- Đây là hệ thống mô phỏng phục vụ học tập và kiểm thử, không phải xe tự hành thương mại.
- “AI” là khả năng đọc trạng thái và ra quyết định trong mô phỏng.
- Bộ điều khiển ADAS hiện tại dùng quy tắc.
- Mô hình ML được huấn luyện ngoại tuyến và chưa trực tiếp điều khiển AEB.
- Dataset là dữ liệu tổng hợp từ simulator, không phải dữ liệu giao thông thật.
- Chế độ base là baseline nội bộ, không đại diện cho sản phẩm của hãng xe.
- Không tự tạo thêm số liệu, nguồn, tên trường, giảng viên hoặc sinh viên.

SLIDE 1 — TRANG BÌA
Thông điệp: Một hệ thống thống nhất từ mô phỏng giao thông đến dữ liệu và ML.
Tiêu đề: Mô phỏng xe AI tự động kết hợp ADAS trong điều kiện giao thông Việt Nam.
Phụ đề: Thành phố 3D • ADAS • Dataset đa nhiệm • Machine Learning.
Thông tin: [Tên trường] • [Tên khoa] • [Giảng viên hướng dẫn] • [Sinh viên] • [Năm].
Infographic: đặt ảnh giao diện thành phố 3D toàn màn hình; phủ bốn thẻ nhỏ “Mô phỏng”, “ADAS”, “Dataset”, “ML”.
Ghi chú nói: Đồ án xây dựng chuỗi hoàn chỉnh từ mô phỏng trực quan, kiểm thử ADAS, xuất dữ liệu đến huấn luyện mô hình dự báo va chạm.

SLIDE 2 — BỐI CẢNH, BÀI TOÁN VÀ MỤC TIÊU
Thông điệp: Giao thông nhiều xe máy tạo ra tương tác ngang, luồn lách và điểm mù khó xử lý.
Bố cục infographic ba vùng:
1. Bối cảnh: xe máy cắt ngang, luồn lách, chui khe, lấn mép làn, đi vào điểm mù.
2. Bài toán: giảm va chạm nhưng hạn chế cảnh báo hoặc phanh không cần thiết.
3. Mục tiêu: xây dựng mô phỏng web; triển khai ACC, FCW, AEB, BSW, TTC; tạo dataset có seed; huấn luyện ML; bảo đảm tái lập.
Khung phạm vi: chưa dùng camera thật, chưa khảo sát thực địa, chưa kiểm chứng trên xe thật.
Hình đề xuất: ô tô ego ở giữa, các xe máy tiếp cận từ nhiều hướng, nối tới ba đầu ra “An toàn — Dữ liệu — Thực nghiệm”.

SLIDE 3 — KIẾN TRÚC VÀ WORKFLOW DỰ ÁN
Thông điệp: Cùng một trạng thái mô phỏng phục vụ giao diện, đánh giá và tạo dữ liệu.
Vẽ flowchart lớn:
Kịch bản + Seed → Simulator → Nhận thức hình học → Quyết định ADAS → Điều khiển xe → Log/Dataset → Train ML → Đánh giá.
Thêm hai nhánh:
- Thành phố 3D: bản đồ, xe nền, xe máy, đèn giao thông, đường sắt, HUD và điều khiển hành trình.
- Kịch bản ADAS headless: chạy hàng loạt, so sánh off/base/vn, xuất kết quả tái lập.
Ranh giới: dữ liệu thành phố 3D không nhập vào dataset v1; ML chưa nối trực tiếp với phanh.
Hình đề xuất: sơ đồ pipeline ở giữa, ảnh nhỏ city.html và index.html ở hai bên.

SLIDE 4 — SẢN PHẨM MÔ PHỎNG THÀNH PHỐ 3D
Thông điệp: Thành phố mô phỏng hành trình và quyết định an toàn trong môi trường giao thông động.
Infographic màn hình trung tâm với các callout:
- Tuyến đường thay đổi khi đặt lại.
- Nhiều xe máy và phương tiện nền bám đường, không tự biến mất.
- Xe tuân thủ đèn giao thông và dừng trước tàu hỏa.
- Tình huống ADAS xuất hiện ngẫu nhiên từ xa.
- Nút dừng khẩn cấp và nhật ký quyết định luôn dễ quan sát.
Thẻ chu kỳ đèn: xanh 10 giây → vàng 1 giây → tất cả đỏ 3 giây → đổi hướng.
Hình bắt buộc: ảnh thật city.html có HUD FCW/AEB/điểm mù/TTC.

SLIDE 5 — CHỨC NĂNG ADAS VÀ KỊCH BẢN KIỂM TRA
Thông điệp: Hệ thống đánh giá cả nguy cơ dọc, nguy cơ ngang và điểm mù.
Tạo năm thẻ icon lớn:
- ACC: giữ khoảng cách, tránh giảm tốc quá sớm.
- FCW: cảnh báo va chạm phía trước.
- AEB: bình thường / chuẩn bị / đang phanh.
- BSW: điểm mù trái và phải.
- TTC: thời gian đến va chạm hoặc “—” khi không có mục tiêu.
Tạo lưới bảy kịch bản:
lead_brake, cutin, weave, passby, blind, squeeze, oncoming_edge.
Ba chế độ: off; base; vn tối ưu cho tương tác với xe máy.
Ghi chú: trạng thái cảnh báo luôn có chữ và biểu tượng, không chỉ dựa vào màu.

SLIDE 6 — THIẾT KẾ THỰC NGHIỆM VÀ KẾT QUẢ ADAS
Thông điệp: Chế độ vn giảm va chạm rõ trong các tình huống xe máy trọng tâm.
Thiết kế infographic:
- 200 seed cho mỗi mode trong nhóm kết quả chính.
- Cùng seed tạo điều kiện ghép cặp giữa off/base/vn.
- Metric: tỷ lệ va chạm, vận tốc va chạm, thời gian FCW/AEB, số lần chặn đổi làn.
Biểu đồ cột nhóm cho điều kiện không phản ứng:
- cutin: off 100,0%; base 78,5%; vn 0,5%.
- weave: off 89,0%; base 22,5%; vn 7,0%.
- blind: off 100,0%; base 100,0%; vn 0,0%.
- oncoming_edge: off 100,0%; base 51,5%; vn 0,0%.
Khung đánh đổi: passby không va chạm ở cả ba mode, nhưng vn có FCW trung bình 0,954 giây và AEB 0,468 giây.
Chú thích: 0,0% nghĩa là không quan sát thấy va chạm trong số lượt đã chạy, không phải chứng nhận an toàn.

SLIDE 7 — DATASET ĐA NHIỆM VÀ KHẢ NĂNG SCALE
Thông điệp: Dataset có thể tái sử dụng cho đánh giá ADAS, dự báo quỹ đạo và dự báo va chạm.
Đặt ba thẻ số liệu lớn:
- 4.200 episode.
- 383.405 frame.
- 1.296.293 actor-frame.
Flow infographic: Simulator → Export CSV/JSONL → Validate → SHA-256 → Benchmark/Train.
Nội dung ngắn:
- Có scenario, mode, seed và split train/validation/test.
- Nhãn gồm collision, FCW, AEB, BSW, TTC và trạng thái actor.
- Chia tập theo seed để giảm rò rỉ giữa các tập.
- Artifact scale hiện có ghi nhận 21.000 lượt trên một máy.
Ba biểu tượng tái sử dụng: “Đánh giá ADAS”, “Dự báo quỹ đạo”, “Dự báo va chạm”.
Giới hạn: dữ liệu tổng hợp không thay thế dữ liệu giao thông thực.

SLIDE 8 — PIPELINE HUẤN LUYỆN MACHINE LEARNING
Thông điệp: Notebook gọi lại pipeline chính để kết quả nhất quán với script của dự án.
Vẽ pipeline ngang:
Dataset v1 → Làm sạch → Trích đặc trưng → Chia theo seed → Train → Chọn ngưỡng validation → Test một lần → Lưu model/report/hash.
Đặc trưng: ego_vx, ego_vy; cờ hiện diện; dx, dy; dvx, dvy; kích thước; ax, ay của tối đa ba đối tượng lân cận.
Ba thẻ dữ liệu:
- Train: 30.185 mẫu • 980 episode.
- Validation: 8.487 mẫu • 280 episode.
- Test: 4.378 mẫu • 140 episode.
Hai mô hình: Logistic Regression và Random Forest.
Hình bắt buộc: ảnh output thật khi chạy Notebook hoặc terminal; không ghi “output thật” như một nhãn trang trí.
Ghi chú: mô hình dự báo ngoại tuyến, chưa phát lệnh phanh.

SLIDE 9 — KẾT QUẢ VÀ SO SÁNH MÔ HÌNH ML
Thông điệp: Random Forest xếp hạng nguy cơ tốt, nhưng TTC vẫn có F1 cao hơn tại ngưỡng hiện tại.
Thiết kế ba cột infographic:
1. TTC tham chiếu:
Precision 94,6%; Recall 95,2%; F1 94,9%; AP 90,5%; phát hiện 98; bỏ sót 1; báo nhầm 1/41 episode an toàn.
2. Logistic Regression:
Precision 72,7%; Recall 88,9%; F1 80,0%; AP 83,2%; phát hiện 94; bỏ sót 5; báo nhầm 3/41.
3. Random Forest:
Precision 93,3%; Recall 92,7%; F1 93,0%; AP 98,5%; phát hiện 98; bỏ sót 1; báo nhầm 1/41.
Phần diễn giải phía dưới:
- Random Forest có AP cao nhất.
- TTC có F1 cao hơn tại ngưỡng hiện tại.
- Không tuyên bố ML vượt trội toàn diện.
Giới hạn: train và test đều đến từ cùng simulator và cùng họ kịch bản.

SLIDE 10 — ĐÓNG GÓP, HẠN CHẾ VÀ HƯỚNG PHÁT TRIỂN
Thông điệp: Đồ án đã tạo được nền tảng mô phỏng–dữ liệu–ML có thể tiếp tục mở rộng.
Chia thành ba cột infographic:
Đóng góp:
- Ứng dụng web có thành phố 3D và kịch bản ADAS.
- Bộ tình huống ô tô–xe máy có seed.
- Dataset đa nhiệm và pipeline ML.
- Artifact, test và hash hỗ trợ tái lập.
Hạn chế:
- Trạng thái mô phỏng thay cho cảm biến thật.
- Điều khiển theo quy tắc; ML ngoại tuyến.
- Chưa đánh giá ngoài miền hoặc trên xe thật.
- Còn va chạm ở weave và can thiệp dư ở passby.
Hướng phát triển:
- Camera/cảm biến mô phỏng thực tế hơn.
- Dữ liệu giao thông thật có quyền sử dụng.
- Đánh giá ngoài miền và hiệu chỉnh cảnh báo.
- Lớp giám sát an toàn trước khi nối ML với điều khiển.
Kết luận nổi bật: vn giảm va chạm trong nhiều kịch bản trọng tâm; Random Forest đạt AP 98,5% trên test hiện tại.
Dòng cuối: “Xin cảm ơn — Câu hỏi và thảo luận”.

YÊU CẦU KIỂM TRA CUỐI
1. Đúng 10 slide; không thêm slide mục lục hoặc cảm ơn riêng.
2. Mỗi slide tối đa 5 khối nội dung; không có đoạn văn dài.
3. Biểu đồ ghi rõ %, đơn vị, chú giải off/base/vn và nguồn “Artifact của đồ án”.
4. Giữ chính xác dấu phẩy thập phân và số liệu đã cung cấp.
5. Không dùng ảnh stock để giả làm kết quả thực nghiệm.
6. Không dùng hiệu ứng nhấp nháy; chỉ dùng chuyển cảnh nhẹ.
7. Đặt số slide ở góc dưới và giữ hệ màu nhất quán.
8. Dùng icon kèm chữ; không truyền đạt trạng thái chỉ bằng màu.
9. Tất cả nội dung hiển thị bằng tiếng Việt, trừ tên thuật toán và metric chuẩn.
10. Phần giải thích dài đưa vào speaker notes, không đưa lên mặt slide.

ẢNH CẦN TẢI LÊN CANVA
- Ảnh thành phố 3D từ city.html.
- Ảnh phòng mô phỏng ADAS từ index.html.
- Ảnh HUD FCW/AEB/BSW/TTC.
- Sơ đồ kiến trúc từ docs/diagrams.md.
- Ảnh output huấn luyện từ Notebook hoặc terminal.
- Ảnh hoặc biểu đồ kết quả ML từ ml.html.
```
