# Hướng dẫn thuyết trình bản đầy đủ 10 slide

Thời lượng đề xuất 10–12 phút. Không đọc nguyên văn slide; mỗi slide trình bày thông điệp, bằng chứng và câu chuyển ý.

## Slide 1 — Trang bìa

Thời lượng: 30 giây.

“Kính thưa giảng viên và hội đồng, nhóm em xin trình bày đồ án ‘Mô phỏng xe AI tự động kết hợp ADAS trong điều kiện giao thông Việt Nam’. Đồ án gồm môi trường mô phỏng web, bộ điều khiển ADAS, dataset tổng hợp và mô hình học máy dự báo va chạm.”

## Slide 2 — Bối cảnh, bài toán, mục tiêu và phạm vi

Thời lượng: 65 giây.

“Trong giao thông có nhiều xe máy, nguy cơ không chỉ đến từ xe phía trước mà còn từ cắt ngang, luồn lách, chui khe và điểm mù. Đồ án đặt mục tiêu xây dựng mô phỏng web, triển khai ACC, FCW, AEB, BSW, TTC, tạo dataset có seed và huấn luyện ML ngoại tuyến. Phạm vi hiện tại chỉ là mô phỏng tổng hợp, chưa dùng camera thật và chưa kiểm chứng trên xe thật.”

## Slide 3 — Kiến trúc hệ thống và sản phẩm

Thời lượng: 70 giây.

“Nhánh thành phố 3D phục vụ minh họa hành trình. Nhánh kịch bản ADAS dùng lõi build/step cho giao diện và chạy headless để sinh kết quả, dataset. Luồng chính là trạng thái, nhận thức hình học, quyết định ADAS, điều khiển rồi ghi dữ liệu để train và đánh giá. Dataset v1 chỉ đến từ nhánh kịch bản; ML chưa trực tiếp điều khiển AEB.”

## Slide 4 — Thành phố 3D và chức năng ADAS

Thời lượng: 70 giây.

“Thành phố tạo tuyến khác nhau, giữ xe bám đường, xử lý đèn, đường sắt, quyền ưu tiên và tránh chồng lấn. ACC giữ khoảng cách nhưng không giảm tốc quá sớm. FCW cảnh báo, AEB chuẩn bị và phanh, BSW tách trái phải, TTC hiển thị số giây. Mọi trạng thái đều có chữ và biểu tượng.”

## Slide 5 — Kịch bản và thiết kế thực nghiệm

Thời lượng: 70 giây.

“Bảy họ kịch bản gồm lead-brake, cut-in, weave, passby, blind, squeeze và oncoming-edge. Nhóm so sánh off, base và vn bằng cùng seed. Mỗi nhóm kết quả chính có 200 seed cho từng mode. Metric gồm tỷ lệ va chạm, vận tốc va chạm, FCW, AEB và chặn đổi làn. Base chỉ là baseline nội bộ.”

## Slide 6 — Kết quả ADAS và đánh đổi

Thời lượng: 90 giây.

“Ở cut-in, tỷ lệ va chạm là 100% ở off, 78,5% ở base và 0,5% ở vn. Với weave là 89%, 22,5% và 7%. Blind giảm từ 100% ở off và base xuống 0% ở vn. Oncoming-edge giảm từ 100% xuống 51,5% và 0%. Tuy nhiên, trong passby an toàn, vn vẫn kích hoạt FCW 0,954 giây và AEB 0,468 giây. Kết quả cho thấy lợi ích an toàn đi kèm nguy cơ can thiệp dư.”

## Slide 7 — Dataset và tái lập

Thời lượng: 70 giây.

“Dataset v1 có 4.200 episode, 383.405 frame và 1.296.293 actor-frame. Dữ liệu có seed, nhãn, split, manifest và hash SHA-256. Dataset được dùng cho đánh giá ADAS, dự báo quỹ đạo và dự báo va chạm. Artifact mở rộng ghi nhận 21.000 lượt trên một máy. Đây là dữ liệu tổng hợp, không thay thế dữ liệu giao thông thật.”

## Slide 8 — Pipeline huấn luyện ML

Thời lượng: 75 giây.

“Đặc trưng gồm vận tốc ego và trạng thái tương đối của tối đa ba đối tượng: vị trí, vận tốc, kích thước và gia tốc. Dữ liệu chia theo seed thành 30.185 mẫu train, 8.487 validation và 4.378 test. Nhóm train Logistic Regression và Random Forest, chọn ngưỡng trên validation, sau đó đánh giá test và lưu model, hash, report.”

## Slide 9 — Kết quả ML

Thời lượng: 90 giây.

“TTC tham chiếu đạt Precision 94,6%, Recall 95,2%, F1 94,9% và AP 90,5%. Logistic đạt F1 80,0% và AP 83,2%. Random Forest đạt Precision 93,3%, Recall 92,7%, F1 93,0% và AP 98,5%. Random Forest có AP cao nhất nhưng F1 tại ngưỡng hiện tại thấp hơn TTC. Vì vậy nhóm không kết luận ML vượt trội toàn diện. Mô hình vẫn chạy ngoại tuyến.”

## Slide 10 — Đóng góp, hạn chế và kết luận

Thời lượng: 80 giây.

“Đóng góp của đồ án là môi trường mô phỏng web, bộ tình huống có seed, dataset đa nhiệm và pipeline ML có artifact truy vết. Hạn chế là nhận thức dùng trạng thái mô phỏng, điều khiển dựa trên quy tắc, ML ngoại tuyến, chưa đánh giá ngoài miền và chưa kiểm chứng xe thật. Cấu hình vn giảm va chạm rõ trong nhiều kịch bản và Random Forest đạt AP 98,5% trên test hiện tại, nhưng vẫn còn phanh dư và thất bại. Sản phẩm phù hợp cho học tập, thực hành dữ liệu và kiểm thử thuật toán trong mô phỏng.”

## Câu hỏi hội đồng thường gặp

**Vì sao gọi là AI?** AI trong phạm vi đề tài là đọc trạng thái và tự ra quyết định trong mô phỏng; ML ngoại tuyến chưa điều khiển xe.

**Random Forest có tốt hơn TTC không?** Cao hơn về AP nhưng thấp hơn về F1 tại ngưỡng đã chọn; chưa vượt trội toàn diện.

**0% va chạm có chứng minh an toàn không?** Không; chỉ phản ánh số lượt và miền kịch bản đã kiểm tra.

**Dataset có phải dữ liệu thật không?** Không; đây là dữ liệu tổng hợp có seed và nhãn, thuận lợi cho tái lập nhưng không thay thế dữ liệu thật.
