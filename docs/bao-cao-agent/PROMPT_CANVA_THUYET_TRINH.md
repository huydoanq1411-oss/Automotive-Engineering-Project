# Prompt Canva hoàn chỉnh — 10 slide

```text
Hãy tạo một bài thuyết trình đồ án học thuật bằng tiếng Việt với chủ đề:

“MÔ PHỎNG XE AI TỰ ĐỘNG KẾT HỢP ADAS TRONG ĐIỀU KIỆN GIAO THÔNG VIỆT NAM”

Đối tượng nghe là giảng viên và hội đồng chấm đồ án. Thời lượng 10–12 phút. Tạo đúng 10 slide, tỷ lệ 16:9. Phong cách kỹ thuật ô tô hiện đại, trang trọng, nền xanh đen; xanh ngọc biểu thị an toàn, vàng biểu thị cảnh báo và đỏ biểu thị nguy hiểm. Dùng font Be Vietnam Pro, Inter hoặc Arial; tiêu đề 30–36 pt, nội dung tối thiểu 20 pt. Mỗi slide chỉ hiển thị một thông điệp chính, 3–5 ý ngắn, ưu tiên sơ đồ, biểu đồ và ảnh giao diện thật. Phần giải thích dài đưa vào ghi chú thuyết trình, không nhồi chữ lên slide.

NGUYÊN TẮC NỘI DUNG BẮT BUỘC
Không mô tả đây là xe tự hành thương mại hoặc hệ thống đã kiểm chứng trên xe thật. “AI” trong đề tài chỉ khả năng đọc trạng thái và ra quyết định trong mô phỏng. Bộ điều khiển ADAS hiện tại dùng quy tắc. Mô hình ML được huấn luyện ngoại tuyến và chưa trực tiếp phát lệnh phanh. Chế độ base là baseline nội bộ, không đại diện cho ADAS của hãng xe. Dataset là dữ liệu tổng hợp từ simulator. Không tự tạo logo, tên trường, tên giảng viên, tên sinh viên, nguồn hoặc số liệu ngoài nội dung dưới đây.

SLIDE 1 — TRANG BÌA
Thông điệp: Giới thiệu ngắn gọn đề tài và ba trụ cột chính.
Tiêu đề: Mô phỏng xe AI tự động kết hợp ADAS trong điều kiện giao thông Việt Nam.
Phụ đề: Mô phỏng web — Dataset đa nhiệm — Huấn luyện ML — Thực nghiệm tái lập.
Thông tin: [Tên trường], [Tên khoa], [Giảng viên hướng dẫn], [Tên sinh viên], [Năm].
Hình đề xuất: ảnh toàn cảnh giao diện thành phố 3D, có xe ego, tuyến đường và HUD FCW/AEB/BSW/TTC.
Ghi chú nói: Đồ án gồm sản phẩm mô phỏng trực quan, lõi kịch bản ADAS chạy hàng loạt, dataset tổng hợp và mô hình dự báo va chạm ngoại tuyến.

SLIDE 2 — BỐI CẢNH, BÀI TOÁN, MỤC TIÊU VÀ PHẠM VI
Thông điệp: Giao thông có nhiều xe máy tạo ra tương tác ngang và điểm mù mà theo dõi dọc đơn giản có thể nhận biết quá muộn.
Hiển thị theo bố cục hai cột:
Cột “Bài toán”: xe máy cắt ngang; luồn lách; chui khe; đi vào điểm mù; ngược chiều lấn làn; cần giảm va chạm nhưng không cảnh báo/phanh dư.
Cột “Mục tiêu”: xây dựng ứng dụng web mô phỏng xe tự vận hành; triển khai ACC, FCW, AEB, BSW, TTC; so sánh off/base/vn; tạo dataset có seed; huấn luyện ML dự báo va chạm; kiểm tra khả năng tái lập.
Khung phạm vi phía dưới: chưa dùng camera thật; chưa khảo sát thực địa; chưa kiểm chứng trên xe thật; chưa chứng minh thuật toán mới.
Hình đề xuất: ô tô ở trung tâm, các hướng xe máy xung quanh, nối tới ba đầu ra “Mô phỏng — Dataset — ML”.
Ghi chú nói: Các kịch bản hướng đến giao thông có nhiều xe máy nhưng chưa được khẳng định đại diện thống kê cho toàn bộ giao thông Việt Nam.

SLIDE 3 — KIẾN TRÚC HỆ THỐNG VÀ SẢN PHẨM
Thông điệp: Hệ thống có hai nhánh tách biệt về mục đích nhưng cùng dựa trên trạng thái mô phỏng.
Nhánh thành phố 3D: bản đồ, định tuyến ngẫu nhiên, xe nền, đèn giao thông, đường sắt và rào chắn, HUD, điều khiển hành trình, dừng khẩn cấp.
Nhánh kịch bản ADAS: lõi build/step dùng chung cho giao diện và chạy headless, sinh kết quả và dataset v1.
Workflow chính: Trạng thái mô phỏng → Nhận thức hình học → Quyết định ADAS → Điều khiển → Log/Dataset → Train/Evaluate ML.
Ranh giới dữ liệu: dữ liệu thành phố 3D không nhập vào dataset v1; Python chỉ đọc dữ liệu đã xuất; ML chưa nối trực tiếp với AEB.
Hình đề xuất: flowchart hai nhánh, kèm ảnh nhỏ city.html và index.html.
Ghi chú nói: Thành phố dùng để minh họa hành trình; nhánh kịch bản dùng điều kiện kiểm soát và seed để tạo bằng chứng thực nghiệm.

SLIDE 4 — MÔ PHỎNG THÀNH PHỐ VÀ CHỨC NĂNG ADAS
Thông điệp: Sản phẩm vừa minh họa hành trình, vừa thể hiện rõ quyết định an toàn của xe.
Khối “Thành phố 3D”: mỗi lần mở/đặt lại có tuyến khác; xe bám đường, không biến mất; tuân thủ đèn; dừng trước tàu; nhường khi quỹ đạo giao nhau; không dừng vì xe ở làn đối diện; tránh chồng lấn thân xe.
Khối “ADAS”: ACC giữ khoảng cách và không giảm tốc quá sớm; FCW cảnh báo; AEB có ba mức; BSW tách trái/phải; TTC hiển thị số giây hoặc dấu gạch.
Trạng thái cảnh báo luôn có chữ và biểu tượng, không chỉ dùng màu.
Ghi chú kỹ thuật nhỏ: lõi xét dự báo hình học hai chiều, không chỉ TTC một chiều.
Hình đề xuất: ảnh city.html lớn bên trái, năm thẻ ADAS bên phải.

SLIDE 5 — KỊCH BẢN VÀ THIẾT KẾ THỰC NGHIỆM
Thông điệp: Bộ thử nghiệm đo cả lợi ích an toàn và can thiệp không mong muốn.
Bảy kịch bản: lead_brake — xe trước phanh; cutin — xe máy cắt ngang; weave — luồn lách; passby — đi ngang an toàn; blind — điểm mù; squeeze — chui khe; oncoming_edge — ngược chiều lấn làn.
Ba chế độ: off không dùng cảnh báo/phanh ADAS; base là baseline nội bộ; vn bổ sung xử lý xe máy, chuyển động ngang, vùng đệm và điểm mù.
Thiết kế: mỗi nhóm kết quả chính dùng seed 1–200 cho từng mode; cùng seed tạo điều kiện tương ứng; điều kiện người lái gồm không phản ứng, phản ứng sau 1 giây và sau 1,5 giây.
Metric: tỷ lệ lượt có va chạm; vận tốc va chạm trung bình khi có va chạm; thời gian FCW/AEB; chặn đổi làn.
Hình đề xuất: lưới bảy kịch bản phía trên, sơ đồ off/base/vn và seed ghép cặp phía dưới.
Ghi chú nói: Thời gian FCW/AEB trong passby chỉ là chỉ báo can thiệp dư, không phải false-positive rate chuẩn hóa.

SLIDE 6 — KẾT QUẢ ADAS VÀ ĐÁNH ĐỔI
Thông điệp: Vn giảm va chạm rõ trong nhiều tình huống xe máy nhưng vẫn còn thất bại và phanh dư.
Tạo biểu đồ cột nhóm cho điều kiện “không phản ứng”, 200 lượt mỗi mode:
cutin: off 100,0%; base 78,5%; vn 0,5%.
weave: off 89,0%; base 22,5%; vn 7,0%.
blind: off 100,0%; base 100,0%; vn 0,0%.
oncoming_edge: off 100,0%; base 51,5%; vn 0,0%.
Khung đánh đổi: passby có 0,0% va chạm ở cả ba mode, nhưng vn vẫn kích hoạt FCW trung bình 0,954 giây và AEB 0,468 giây.
Kết luận ngắn: tăng độ nhạy giúp tránh nguy hiểm nhưng cần hiệu chỉnh để giảm can thiệp dư.
Ghi chú dưới biểu đồ: 0,0% chỉ có nghĩa không quan sát thấy va chạm trong số lượt đã chạy, không phải chứng nhận an toàn.

SLIDE 7 — DATASET ĐA NHIỆM VÀ KHẢ NĂNG TÁI LẬP
Thông điệp: Dataset được tổ chức để truy vết, kiểm tra chất lượng và tái sử dụng cho nhiều bài toán.
Số liệu thật: 4.200 episode; 383.405 frame; 1.296.293 actor-frame; báo cáo chất lượng có trạng thái passed.
Cấu trúc: CSV/JSONL, manifest, scenario, mode, seed, split train/validation/test, nhãn va chạm/FCW/AEB/BSW/TTC và hash SHA-256.
Ba hướng sử dụng: đánh giá bộ điều khiển ADAS; dự báo quỹ đạo; dự báo va chạm bằng ML.
Scale: artifact hiện có ghi nhận 21.000 lượt trên một máy; đây là kết quả được tái sử dụng, không phải thí nghiệm mới chạy khi tạo slide.
Hình đề xuất: Simulator → Export → Validate/Hash → Benchmark/Train → Report.
Ghi chú nói: Dataset tổng hợp có lợi thế về nhãn và tái lập nhưng không thay thế dữ liệu giao thông thật.

SLIDE 8 — PIPELINE HUẤN LUYỆN MÔ HÌNH ML
Thông điệp: Mô hình học từ trạng thái tương đối của ego và tối đa ba đối tượng lân cận.
Đặc trưng: ego_vx, ego_vy; cờ hiện diện; dx, dy; dvx, dvy; chiều dài, chiều rộng; ax, ay của từng đối tượng.
Chia theo seed, không chia ngẫu nhiên từng frame:
Train: 30.185 mẫu, 980 episode.
Validation: 8.487 mẫu, 280 episode.
Test: 4.378 mẫu, 140 episode.
Quy trình: làm sạch/trích đặc trưng → train Logistic Regression và Random Forest → chọn ngưỡng trên validation → đánh giá một lần trên test → lưu models.pkl, model hash và report.json.
Hình đề xuất: pipeline ML có ba tập tách biệt; biểu tượng khóa ở test để thể hiện không dùng test chọn ngưỡng.
Ghi chú nói: Mô hình hiện dự báo ngoại tuyến, chưa phát lệnh phanh; việc chia theo seed giúp giảm rò rỉ giữa các tập.

SLIDE 9 — KẾT QUẢ VÀ SO SÁNH MÔ HÌNH ML
Thông điệp: Random Forest xếp hạng nguy cơ tốt nhưng chưa vượt TTC ở mọi metric.
Tạo bảng hoặc biểu đồ so sánh trên test toàn bộ kịch bản:
TTC tham chiếu: Precision 94,6%; Recall 95,2%; F1 94,9%; AP 90,5%; phát hiện 98 sự kiện, bỏ sót 1, báo nhầm 1/41 episode an toàn.
Logistic Regression: Precision 72,7%; Recall 88,9%; F1 80,0%; AP 83,2%; phát hiện 94, bỏ sót 5, báo nhầm 3/41.
Random Forest: Precision 93,3%; Recall 92,7%; F1 93,0%; AP 98,5%; phát hiện 98, bỏ sót 1, báo nhầm 1/41.
Diễn giải: Random Forest có AP cao nhất, cho thấy khả năng xếp hạng tốt; TTC có F1 cao hơn tại ngưỡng hiện tại; không tuyên bố ML vượt trội toàn diện.
Giới hạn: train và test đều đến từ cùng simulator và cùng họ kịch bản; cần đánh giá ngoài miền và trên dữ liệu thực.
Hình đề xuất: biểu đồ F1/AP và bảng sự kiện detected/missed/false alarm.

SLIDE 10 — ĐÓNG GÓP, HẠN CHẾ, HƯỚNG PHÁT TRIỂN VÀ KẾT LUẬN
Chia slide thành ba vùng rõ ràng.
Đóng góp: ứng dụng web có thành phố 3D và kịch bản ADAS; bộ tình huống ô tô–xe máy có seed; dataset đa nhiệm; pipeline train ML; artifact và hash hỗ trợ tái lập.
Hạn chế: trạng thái mô phỏng thay cảm biến thật; điều khiển theo quy tắc; ML ngoại tuyến; chưa khảo sát thực địa; chưa đánh giá ngoài miền; chưa kiểm chứng trên xe thật; còn va chạm ở weave và can thiệp dư ở passby.
Hướng phát triển: camera/cảm biến mô phỏng thực tế hơn; dữ liệu giao thông thật có quyền sử dụng; test ngoài miền; hiệu chỉnh cảnh báo; lớp giám sát an toàn trước khi nối ML với điều khiển; HIL hoặc xe mô hình trước xe thật.
Kết luận nổi bật: vn giảm va chạm rõ trong nhiều kịch bản trọng tâm; Random Forest đạt AP 98,5% trên test hiện tại; sản phẩm phù hợp cho học tập, thực hành dữ liệu và kiểm thử thuật toán trong mô phỏng.
Cuối slide: “Xin cảm ơn — Câu hỏi và thảo luận”.
Ghi chú nói: Không kết luận sản phẩm đã sẵn sàng triển khai thực tế.

YÊU CẦU THIẾT KẾ VÀ KIỂM TRA
1. Đúng 10 slide, không tự thêm slide mục lục hoặc slide cảm ơn riêng.
2. Không dùng đoạn văn dài trên slide; đưa giải thích vào speaker notes.
3. Biểu đồ phải có nhãn phần trăm, đơn vị, chú giải off/base/vn và nguồn “Artifact của đồ án”.
4. Không dùng hiệu ứng nhấp nháy; chỉ dùng chuyển cảnh nhẹ.
5. Đặt số slide ở góc dưới và giữ phong cách nhất quán.
6. Giữ chính xác dấu phẩy thập phân và không làm tròn khác số đã cung cấp.
7. Không dùng ảnh stock để giả làm kết quả thực nghiệm.

ẢNH NGƯỜI DÙNG CẦN TẢI LÊN CANVA
1. Ảnh thành phố 3D từ city.html.
2. Ảnh giao diện ADAS từ index.html, ưu tiên cutin và passby.
3. Ảnh HUD FCW/AEB/BSW/TTC.
4. Sơ đồ kiến trúc được xuất từ docs/diagrams.md.
5. Biểu đồ hoặc ảnh giao diện kết quả ML.

Canva không đọc được đường dẫn local. Nếu thiếu ảnh, dùng khung “[Chèn ảnh thật của đồ án]”, không tạo ảnh giả làm bằng chứng.
```
