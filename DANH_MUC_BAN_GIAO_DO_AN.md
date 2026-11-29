# Danh mục bàn giao đồ án

Cập nhật ngày 27 tháng 11 năm 2026.

## 1. Tên và phạm vi bài toán

**Tên đề tài:** Mô phỏng xe AI tự động kết hợp ADAS trong điều kiện giao thông Việt Nam.

Đồ án xây dựng môi trường mô phỏng web cho các tương tác ô tô và xe máy, triển khai ACC, FCW, AEB, BSW và TTC, chạy thực nghiệm có seed, xuất Dataset tổng hợp và huấn luyện mô hình dự báo va chạm ngoại tuyến. Hệ thống phục vụ học tập và kiểm thử trong mô phỏng, chưa phải sản phẩm đã kiểm chứng trên xe thật.

## 2. Cấu trúc nội dung tiểu luận

| Chương | Nội dung | Vấn đề cần trả lời |
|---|---|---|
| 1. Giới thiệu | Bối cảnh, bài toán, đối tượng sử dụng, mục tiêu và phạm vi | Vì sao tương tác với xe máy cần được mô phỏng và đánh giá riêng? |
| 2. Cơ sở lý thuyết | ACC, FCW, AEB, BSW, TTC, mô phỏng, seed và ML | Các chức năng và phương pháp nào phù hợp với bài toán? |
| 3. Phân tích và thiết kế | Kiến trúc hai nhánh, module, dữ liệu vào/ra | Hệ thống được chia thành các thành phần nào và chúng trao đổi gì? |
| 4. Xây dựng hệ thống | Thành phố 3D, giao thông, kịch bản và bảng điều khiển | Làm sao tái hiện hành trình và tình huống ADAS quan sát được? |
| 5. Dataset | Schema, nhãn, split, hash, chất lượng và scale | Làm sao dữ liệu có thể đọc lại, kiểm tra và dùng cho bài toán khác? |
| 6. Thực nghiệm và ML | Batch test, so sánh mode, Logistic Regression, Random Forest và TTC | Hệ thống cải thiện gì, thất bại ở đâu và ML đạt kết quả nào? |
| 7. Kết luận | Đóng góp, tính mới, ứng dụng, giới hạn và hướng phát triển | Đồ án đã đạt gì và cần thêm gì trước khi ứng dụng thực tế? |

Nội dung chi tiết nằm trong `docs/BAO_CAO_7_CHUONG.md` và bản Word hoàn chỉnh.

## 3. Các vấn đề đặt ra

1. Xe phải bám đường, không tự biến mất, không chạy ngoài biên và xử lý đúng giao lộ, đèn giao thông và đường sắt.
2. ADAS phải nhận biết xe máy cắt ngang, luồn lách, chui khe, lấn mép làn và điểm mù.
3. Hệ thống cần hạn chế phanh sớm đối với xe còn xa hoặc xe ở làn đối diện.
4. Ba chế độ `off`, `base`, `vn` phải được so sánh trên cùng kịch bản và seed.
5. Dataset phải có schema, đơn vị, nhãn, split, nguồn gốc và hash để tái sử dụng.
6. Pipeline ML phải tránh rò rỉ giữa train, validation và test, đồng thời báo cáo cả báo nhầm và bỏ sót.

## 4. Kết quả cần đạt

- Ứng dụng web có phòng mô phỏng ADAS và thành phố 3D.
- Các trạng thái FCW, AEB, điểm mù trái/phải và TTC quan sát được trên HUD.
- Bộ kịch bản có seed, chạy được trên giao diện và chế độ headless.
- Dataset hỗ trợ đánh giá ADAS, dự báo quỹ đạo và dự báo va chạm.
- Pipeline train tạo Logistic Regression, Random Forest, báo cáo JSON và artifact model.
- Tiểu luận và slide dùng cùng số liệu với artifact của dự án.
- Hồ sơ bàn giao có đủ Slide, Tiểu luận, Source Code và Data.

## 5. Workflow dự án

```text
Xác định bài toán giao thông và kịch bản
    ↓
Xây dựng lõi mô phỏng có seed
    ↓
Hiển thị thành phố 3D và trạng thái ADAS
    ↓
Chạy scenario × seed × mode bằng headless runner
    ↓
Xuất episodes.csv, trajectories.jsonl và manifest.json
    ↓
Kiểm tra schema, split, hash và chất lượng
    ↓
Trích đặc trưng từ trạng thái ego và các actor lân cận
    ↓
Train Logistic Regression và Random Forest
    ↓
Chọn ngưỡng trên validation, đánh giá một lần trên test
    ↓
Đưa kết quả đã kiểm chứng vào tiểu luận và slide
```

Ranh giới: Dataset v1 đến từ nhánh kịch bản ADAS, không lấy dữ liệu từ cảnh thành phố 3D. ML hiện dự báo ngoại tuyến và chưa trực tiếp phát lệnh phanh.

## 6. Tính tái sử dụng và khả năng scale của Dataset

Dataset v1 có 4.200 episode, 383.405 frame và 1.296.293 actor-frame. Mỗi episode có scenario, mode, seed và split. Mỗi frame có trạng thái ego, actor, collision, FCW, AEB, BSW và TTC.

Dataset có thể phục vụ:

- So sánh bộ điều khiển ADAS theo cùng scenario và seed.
- Dự báo va chạm trong một khoảng thời gian tương lai.
- Dự báo quỹ đạo của xe máy và các actor.
- Phân tích cảnh báo, can thiệp và trường hợp báo nhầm.
- Nghiên cứu ảnh hưởng của mode, seed, độ trễ và nhiễu cảm biến mô phỏng.

Giá trị lâu dài đến từ schema được tài liệu hóa, split theo seed, manifest có SHA-256, reader, công cụ audit và khả năng thêm scenario hoặc tăng seed mà không đổi định dạng chính. Benchmark đã đo pipeline ở mức 21.000 lượt, khoảng 1,49 GB. Kết quả này chứng minh khả năng tăng số lượt trên một máy, chưa chứng minh khả năng xử lý phân tán hoặc tính đại diện cho giao thông thật.

## 7. Tính mới, xu hướng và ứng dụng

### Tính mới trong phạm vi đồ án

Đóng góp nằm ở việc tích hợp các tình huống ô tô và xe máy, hai nhánh mô phỏng, so sánh ghép cặp `off/base/vn`, Dataset đa nhiệm có truy vết và pipeline ML ngoại tuyến. Đồ án không tuyên bố ACC, FCW, AEB, BSW, TTC, Logistic Regression hoặc Random Forest là thuật toán mới.

### Phù hợp xu hướng công nghệ

- Dùng simulator và synthetic data để tái hiện tình huống nguy hiểm.
- Kết hợp ADAS, dữ liệu quỹ đạo và dự báo rủi ro bằng ML.
- Chạy thực nghiệm headless, lưu artifact và hash để hỗ trợ tái lập.
- Dùng giao diện 3D cho minh họa và pipeline dữ liệu cho đánh giá định lượng.

### Khả năng ứng dụng

Ứng dụng phù hợp hiện tại gồm giảng dạy ADAS, thực hành dữ liệu, kiểm thử hồi quy và sàng lọc thuật toán trước HIL hoặc xe mô hình. Để tiến tới xe thật cần dữ liệu thực có quyền sử dụng, cảm biến thực tế hơn, kiểm thử ngoài miền, giám sát an toàn và quy trình kiểm chứng chuyên ngành.

## 8. Bốn sản phẩm bàn giao

| Sản phẩm | File/thư mục chính | Trạng thái |
|---|---|---|
| Slide thuyết trình | `docs/bao-cao-agent/PROMPT_CANVA_INFOGRAPHIC_10_SLIDE.md`, `docs/bao-cao-agent/HUONG_DAN_THUYET_TRINH_SLIDE_CANVA.md` | Đã có nội dung và prompt 10 slide. Cần xuất bài Canva cuối thành PPTX/PDF trước khi nộp. |
| Tiểu luận đồ án | `docs/bao-cao-agent/Report_Final_Oto_HOAN_CHINH.docx` | Đã có file Word. Cần điền thông tin cá nhân, cập nhật mục lục và kiểm tra định dạng của trường. |
| Source Code | `Source_Code/`, `Source_Code.zip` | Đã đóng gói, có README, mã chạy, assets, test và Notebook. |
| Data | `datasets/v1/`, `datasets/README.md` | Đã có Dataset v1, manifest và hash. Nộp riêng vì dung lượng lớn. |

## 9. Kết quả huấn luyện ML gần nhất

- Train: 30.185 mẫu, 980 episode.
- Validation: 8.487 mẫu, 280 episode.
- Test: 4.378 mẫu, 140 episode.
- Random Forest: Precision 93,3%, Recall 92,7%, F1 93,0%, AP 98,5%.
- Model: `.local-artifacts/ml/models.pkl`.
- Báo cáo: `train_model/training_report.json` và `assets/ml/report.json`.

## 10. Checklist trước khi nộp

- [ ] Điền tên trường, khoa, sinh viên và giảng viên trong slide và tiểu luận.
- [ ] Xuất Canva thành PPTX và PDF, kiểm tra đủ đúng 10 slide.
- [ ] Kiểm tra số liệu slide trùng với `assets/ml/report.json` và báo cáo batch.
- [ ] Cập nhật mục lục, số hình và số bảng trong file Word.
- [ ] Giữ nguyên cấu trúc `Source_Code.zip` và README.
- [ ] Nộp thư mục Data riêng, không sửa `manifest.json` hoặc dữ liệu sau khi chốt hash.
- [ ] Ghi rõ Dataset tổng hợp và ML chưa điều khiển xe thật.
- [ ] Xác nhận quyền phát hành Dataset và mã nguồn trước khi công bố công khai.
