# Kiểm chứng dữ liệu và thực nghiệm tách biệt

Ngày 27/10/2026. Phân biệt rõ ba mức: **chương trình kiểm tra viết riêng**, **seed thử nghiệm tách biệt**, và **đánh giá bởi người/đơn vị ngoài nhóm**. Hai mức đầu đã thực hiện; mức thứ ba chưa có.

## 1. Kiểm tra artifact bằng triển khai khác

`tools/audit_dataset.py` dùng Python chuẩn, không import/chạy `src/adas/sim.js`, không gọi hàm overlap hoặc đọc nhãn từ controller để kết luận hình học. Chương trình đọc tuần tự dữ liệu, kiểm hash, đủ tổ hợp scenario/seed/mode, chia tập theo seed, ID actor, thời gian tăng, giá trị hữu hạn và kích thước hợp lệ. Tự tính giao nhau hộp xe từ vị trí/kích thước, đối chiếu nhãn va chạm ở frame đã lưu và khớp frame cuối với CSV.

Kết quả thực tế: **đạt 4.200 lượt, 383.405 frame, 1.514 lượt có va chạm**; báo cáo tại `dataset-audit.json`. Ba kiểm thử với fixture viết tay đều đạt: dữ liệu hợp lệ; phát hiện sửa nội dung qua hash; phát hiện nhãn va chạm sai ngay cả khi hash đã tính lại. Kiểm thử exporter hiện có cũng đạt.

Giới hạn: cùng giả định hộp chữ nhật song song trục của mô phỏng; không chứng minh mô hình vật lý đúng. Dữ liệu lấy mẫu không phát hiện được xuyên vật giữa hai frame. Kiểm tra thời gian FCW/AEB chỉ kiểm phạm vi, không tái tính chính xác tích phân từ frame lấy mẫu. Đây là triển khai kiểm tra khác trong cùng dự án, không phải chứng nhận bên thứ ba.

## 2. Thử nghiệm seed tách biệt và độ nhạy

Giao thức tại `validation-protocol.json` được viết trước khi chạy lần này. Lõi/controller không chỉnh sửa. Seed 10001–10200 khác dải 1–200 trong dataset v1 và ablation; không có lịch sử đầy đủ để chứng minh dải này chưa từng được dùng ở nơi khác. Giao thức này lưu cục bộ, không phải đăng ký nghiên cứu có bên thứ ba đóng dấu thời gian.

Chạy 7 kịch bản × 3 mode × 200 seed × 4 điều kiện = **16.800 lượt**. Các điều kiện: mặc định 50 km/h; 50 km/h với trễ 0,2 s/nhiễu vị trí 0,15 m; 35 km/h; 65 km/h. Chỉ tốc độ ego thay đổi ở hai điều kiện tốc độ, không co giãn vận tốc mọi actor. Báo cáo `holdout-results.json` có từng seed, hash và cấu hình.

Khoảng 95% dùng bootstrap ghép cặp 2.000 mẫu trên hiệu chỉ báo va chạm base − vn theo cùng seed; không bootstrap các mode độc lập. Khoảng là pointwise, chưa điều chỉnh so sánh nhiều nhóm. Khoảng suy biến [0,0] hoặc [1,1] không chứng minh xác suất quần thể bằng chính xác 0/1. Không cộng gộp các điều kiện khác nhau thành một tỷ lệ chung.

Một số kết quả để diễn giải:

- `cutin` mặc định: base 140/200, vn 1/200; giảm **69,5 điểm phần trăm**, khoảng bootstrap **63,0–75,5 điểm phần trăm**.
- `cutin` trễ/nhiễu: base 180/200, vn 6/200; giảm 87 điểm phần trăm. vn vẫn còn va chạm và kết quả phụ thuộc kịch bản.
- `cutin` 65 km/h: base 102/200, vn 83/200; giảm 9,5 điểm phần trăm, khoảng **−1,5 đến 21,0** đi qua 0, chưa đủ bằng chứng kết luận cải thiện ổn định ở điều kiện này.
- `cutin` 35 km/h: cả base/vn không có va chạm trong 200 lượt; không có bằng chứng cải thiện ở chỉ số này.
- `passby` mặc định: không va chạm nhưng vn có FCW **1,087 s/lượt**, AEB **0,496 s/lượt**. Cần báo cáo cùng lợi ích giảm va chạm.

Những kết quả này hỗ trợ hiệu quả trong một số miền tham số, đồng thời bác bỏ cách diễn đạt vn vượt trội ở mọi điều kiện. Chưa kiểm tra kịch bản mới, simulator khác hoặc dữ liệu thực.

## 3. Giao thức cho người kiểm chứng bên ngoài

Người ngoài nhóm có thể nhận bản nguồn và dataset đúng hash, dùng Node.js/Python 3 trên máy khác, tự chạy:

```powershell
python -B tools/audit_dataset.py datasets/v1 docs/dataset-audit-reviewer.json
node tools/validate_holdout.js docs/holdout-reviewer.json
python -B -m unittest discover -s tests -p test_dataset_audit.py -v
node --test tests/dataset.test.js
```

Trong máy hiện tại lệnh `python` không chạy được; lần kiểm tra đã dùng `.\.venv\Scripts\python.exe` thay thế. Không đóng gói môi trường ảo hiện tại làm bằng chứng khả năng tái lập trên máy khác.

Người kiểm chứng cần so hash nguồn/giao thức/cấu hình, so `rows` và `paired` với báo cáo gốc, xác minh từng trường hợp khác nhau. Báo cáo auditor có hash riêng của auditor và manifest. Hash phụ thuộc byte nguồn nên khác xuống dòng cũng cần được ghi nhận thay vì mặc định là sai thuật toán. Các script từ chối ghi đè báo cáo đã có.

**Biên bản bên thứ ba — chưa có người xác nhận:**

| Mục | Giá trị |
|---|---|
| Người/đơn vị, quan hệ với nhóm tác giả | Chưa cung cấp |
| Máy, hệ điều hành, phiên bản Node/Python | Chưa cung cấp |
| Ngày chạy, hash bản nguồn và dữ liệu | Chưa cung cấp |
| Kết quả đối chiếu và file log thực tế | Chưa cung cấp |
| Nhận xét, sai lệch, xác nhận của người chạy | Chưa cung cấp |

Không điền tên/chữ ký thay, không coi hướng dẫn này là kết quả kiểm chứng thực tế. Quyền công bố dataset vẫn theo `DATASET_RIGHTS.md`.

## 4. Bảng kết quả đầy đủ

Bảng dưới được tạo từ báo cáo JSON, đồng thời đối chiếu lại tổng hợp với dữ liệu từng seed bằng Python. Đơn vị cột giảm và khoảng là điểm phần trăm. Giá trị âm nghĩa là vn có nhiều va chạm hơn base.

| Điều kiện | Kịch bản | Va chạm base/200 | Va chạm vn/200 | Giảm | Bootstrap 95% |
|---|---|---:|---:|---:|---|
| nominal | lead_brake | 0 | 0 | 0.0 | [0.0, 0.0] |
| nominal | cutin | 140 | 1 | 69.5 | [63.0, 75.5] |
| nominal | weave | 39 | 12 | 13.5 | [8.0, 19.0] |
| nominal | passby | 0 | 0 | 0.0 | [0.0, 0.0] |
| nominal | blind | 200 | 0 | 100.0 | [100.0, 100.0] |
| nominal | squeeze | 8 | 0 | 4.0 | [1.5, 7.0] |
| nominal | oncoming_edge | 103 | 0 | 51.5 | [44.5, 58.0] |
| delayed_noisy | lead_brake | 28 | 28 | 0.0 | [0.0, 0.0] |
| delayed_noisy | cutin | 180 | 6 | 87.0 | [82.0, 91.5] |
| delayed_noisy | weave | 30 | 8 | 11.0 | [6.0, 16.0] |
| delayed_noisy | passby | 0 | 0 | 0.0 | [0.0, 0.0] |
| delayed_noisy | blind | 200 | 8 | 96.0 | [93.0, 98.5] |
| delayed_noisy | squeeze | 23 | 23 | 0.0 | [0.0, 0.0] |
| delayed_noisy | oncoming_edge | 146 | 19 | 63.5 | [57.0, 70.5] |
| speed_35 | lead_brake | 0 | 0 | 0.0 | [0.0, 0.0] |
| speed_35 | cutin | 0 | 0 | 0.0 | [0.0, 0.0] |
| speed_35 | weave | 1 | 0 | 0.5 | [0.0, 2.0] |
| speed_35 | passby | 0 | 0 | 0.0 | [0.0, 0.0] |
| speed_35 | blind | 0 | 0 | 0.0 | [0.0, 0.0] |
| speed_35 | squeeze | 0 | 0 | 0.0 | [0.0, 0.0] |
| speed_35 | oncoming_edge | 0 | 0 | 0.0 | [0.0, 0.0] |
| speed_65 | lead_brake | 200 | 200 | 0.0 | [0.0, 0.0] |
| speed_65 | cutin | 102 | 83 | 9.5 | [-1.5, 21.0] |
| speed_65 | weave | 64 | 16 | 24.0 | [17.5, 31.0] |
| speed_65 | passby | 0 | 0 | 0.0 | [0.0, 0.0] |
| speed_65 | blind | 0 | 0 | 0.0 | [0.0, 0.0] |
| speed_65 | squeeze | 0 | 0 | 0.0 | [0.0, 0.0] |
| speed_65 | oncoming_edge | 200 | 0 | 100.0 | [100.0, 100.0] |
