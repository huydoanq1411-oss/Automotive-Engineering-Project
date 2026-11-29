# Hồ sơ tiêu chí và bàn giao đồ án

Tài liệu này là điểm đối chiếu duy nhất giữa yêu cầu của đồ án, nội dung cần trình bày, bằng chứng kỹ thuật và sản phẩm bàn giao. Các kết luận chỉ áp dụng cho mô phỏng và dataset tổng hợp hiện có; dự án chưa được kiểm chứng trên xe thật.

## 1. Cấu trúc nội dung đồ án

| Phần | Nội dung cụ thể | Kết quả cần đạt | Bằng chứng chính |
|---|---|---|---|
| 1. Bối cảnh và bài toán | Giao thông có nhiều xe máy, chuyển động ngang, điểm mù và nguy cơ can thiệp dư | Phát biểu được bài toán, đối tượng sử dụng, phạm vi và giới hạn | `docs/BAO_CAO_7_CHUONG.md`, slide 2 |
| 2. Cơ sở lý thuyết | ACC, FCW, AEB, BSW, TTC, đồ thị, Dijkstra, seed và thực nghiệm ghép cặp | Giải thích được cơ sở chọn phương pháp | Chương 2, `docs/RELATED_WORK.md` |
| 3. Phân tích và thiết kế | Hai nhánh thành phố 3D và kịch bản ADAS, module, trạng thái, dữ liệu vào/ra | Kiến trúc và trách nhiệm module rõ ràng | Chương 3, `docs/diagrams.md` |
| 4. Xây dựng hệ thống | Thành phố 3D, giao thông, tuyến đường, bảy kịch bản, off/base/vn | Ứng dụng chạy được và tình huống tái hiện được | `city.html`, `index.html`, `src/` |
| 5. Dataset | Schema, đơn vị, nhãn, seed, split, manifest, hash, kiểm tra chất lượng | Dataset có thể đọc lại, truy vết và dùng cho nhiều bài toán | `datasets/v1/`, `datasets/README.md` |
| 6. Thực nghiệm và ML | Batch, holdout, ablation, Logistic Regression, Random Forest, TTC | Có số liệu, đối chứng, trường hợp thất bại và giới hạn | `docs/reports/`, `assets/ml/report.json`, `train_model/` |
| 7. Kết luận và phát triển | Mức đạt mục tiêu, tính mới, khả năng ứng dụng, hạn chế và hướng mở rộng | Kết luận dựa trên bằng chứng, không tuyên bố sản phẩm thương mại | Chương 7, slide 10 |

## 2. Các vấn đề đặt ra

1. Làm sao mô phỏng xe bám đường, không biến mất, không ra ngoài biên và xử lý đúng đèn, tàu, giao lộ và xe đối diện.
2. Làm sao phát hiện nguy cơ từ xe máy cắt ngang, luồn lách, chui khe và điểm mù mà không phanh quá sớm vì xe ở làn khác.
3. Làm sao so sánh công bằng các chế độ `off`, `base`, `vn` trên cùng kịch bản và seed.
4. Làm sao tạo dataset không chỉ phục vụ một bảng kết quả, mà có schema, nhãn, nguồn gốc, chia tập và khả năng đọc lại.
5. Làm sao huấn luyện và đánh giá ML mà không rò rỉ dữ liệu giữa train, validation và test.
6. Làm sao chứng minh lợi ích đồng thời công bố các thất bại, báo nhầm và giới hạn mô phỏng.

## 3. Những kết quả cần đạt

- Ứng dụng web có thành phố 3D và phòng mô phỏng kịch bản ADAS.
- Xe giữ đường, xử lý giao thông và không chồng lấn thân xe trong phạm vi kiểm thử.
- Các chức năng ACC, FCW, AEB, BSW và TTC có trạng thái quan sát được.
- Bộ thực nghiệm có seed và so sánh ghép cặp giữa các chế độ.
- Dataset có mức episode và quỹ đạo, manifest, SHA-256 và split theo seed.
- Pipeline ML huấn luyện Logistic Regression và Random Forest, chọn ngưỡng trên validation và đánh giá trên test.
- Báo cáo nêu cả kết quả tốt, trường hợp còn va chạm, can thiệp dư và giới hạn ngoài miền.
- Bốn nhóm sản phẩm bàn giao gồm slide, tiểu luận, source code và data.

## 4. Workflow tổng thể

```text
Xác định bài toán và kịch bản
    → Xây dựng lõi mô phỏng theo seed
    → Hiển thị thành phố 3D và trạng thái ADAS
    → Chạy headless theo scenario × seed × mode
    → Xuất episodes.csv, trajectories.jsonl và manifest.json
    → Kiểm tra schema, hash, split và chất lượng
    → Trích đặc trưng và tạo nhãn dự báo va chạm
    → Train Logistic Regression và Random Forest
    → Chọn ngưỡng trên validation
    → Đánh giá một lần trên test và so sánh TTC
    → Tổng hợp số liệu vào tiểu luận và slide
```

Ranh giới bắt buộc: dữ liệu thành phố 3D không được coi là dataset v1; ML hiện hoạt động ngoại tuyến và chưa trực tiếp phát lệnh phanh.

## 5. Khả năng tái sử dụng và mở rộng dataset

### 5.1. Bài toán có thể tái sử dụng

- Đánh giá và so sánh bộ điều khiển ADAS.
- Dự báo va chạm trong một khoảng thời gian tương lai.
- Dự báo quỹ đạo bằng trạng thái actor theo thời gian.
- Phân tích cảnh báo FCW, AEB, BSW và TTC theo kịch bản.
- Nghiên cứu tác động của seed, mode, độ trễ và nhiễu cảm biến mô phỏng.

### 5.2. Giá trị lâu dài

- Schema, đơn vị và nhãn được mô tả trong `datasets/README.md`.
- `manifest.json` lưu cấu hình, số lượng và SHA-256 để kiểm tra tính toàn vẹn.
- Split theo seed giúp hạn chế rò rỉ giữa train, validation và test.
- Reader và công cụ audit cho phép kiểm tra lại thay vì chỉ tin bảng tổng hợp.
- Có thể thêm scenario, seed, mode và trường trạng thái mà vẫn giữ cấu trúc episode/quỹ đạo.

### 5.3. Bằng chứng scale up

Dataset v1 có 4.200 episode, 383.405 frame và 1.296.293 actor-frame. Benchmark đã chạy tới 21.000 lượt, khoảng 1,49 GB trên máy hiện tại. Đây là bằng chứng pipeline có thể tăng số lượt; chưa chứng minh khả năng phân tán hoặc đại diện cho giao thông thật.

## 6. Tính mới, xu hướng và khả năng ứng dụng

### 6.1. Tính mới trong phạm vi đồ án

Đóng góp phù hợp để bảo vệ là sự tích hợp có kiểm chứng giữa: tình huống ô tô–xe máy, hai nhánh mô phỏng, so sánh off/base/vn theo seed, dataset đa nhiệm có truy vết và pipeline ML ngoại tuyến. Không tuyên bố ACC, FCW, AEB, BSW, TTC, Logistic Regression hoặc Random Forest là thuật toán mới của lĩnh vực.

Việc khẳng định không trùng đồ án khóa trước vẫn cần danh sách hoặc báo cáo do khoa và giảng viên cung cấp để đối chiếu.

### 6.2. Phù hợp xu hướng công nghệ

- Mô phỏng và synthetic data để giảm chi phí thu thập tình huống nguy hiểm.
- ADAS, đánh giá an toàn và dự báo rủi ro dựa trên dữ liệu.
- Thực nghiệm có seed, artifact, hash và khả năng tái lập.
- Kết hợp mô phỏng trực quan với pipeline headless và ML.

### 6.3. Khả năng ứng dụng thực tế

Ứng dụng phù hợp hiện tại là giảng dạy ADAS, minh họa hành vi, thực hành dữ liệu, kiểm thử hồi quy và sàng lọc ý tưởng trước HIL hoặc xe mô hình. Muốn tiến tới xe thật cần dữ liệu thực có quyền sử dụng, cảm biến và nhiễu thực tế hơn, đánh giá ngoài miền, lớp giám sát an toàn, HIL và quy trình kiểm chứng chuyên ngành.

## 7. Ma trận sản phẩm bàn giao

| Sản phẩm | Hiện trạng | Vị trí | Việc cần làm trước khi nộp |
|---|---|---|---|
| Slide thuyết trình | Nội dung 10 slide, hướng dẫn và ảnh ML đã có; chưa có tệp `.pptx`/`.pdf` xuất cuối trong dự án | `docs/bao-cao-agent/PROMPT_CANVA_THUYET_TRINH.md`, `docs/bao-cao-agent/ML_TRAIN_COMPARISON.png` | Xuất bài Canva cuối thành PDF và PPTX, mở kiểm tra từng slide rồi chép vào thư mục bàn giao |
| Tiểu luận đồ án | Đã có bản Word hoàn chỉnh và bản thảo 7 chương | `docs/bao-cao-agent/Report_Final_Oto_HOAN_CHINH.docx`, `docs/BAO_CAO_7_CHUONG.md` | Điền thông tin trường, khoa, sinh viên, giảng viên; cập nhật mục lục và kiểm tra quy định định dạng |
| Source code | Có giao diện, lõi thành phố, lõi ADAS, công cụ, ML và kiểm thử | `index.html`, `city.html`, `src/`, `tools/`, `tests/`, `train_model/` | Giữ README và lệnh chạy; không đưa cache hoặc tệp tạm vào gói nộp |
| Data | Dataset v1, tài liệu, manifest/hash và báo cáo chất lượng đã có | `datasets/v1/`, `datasets/README.md`, `docs/reports/` | Giữ nguyên tên và hash; ghi rõ dữ liệu tổng hợp và trạng thái quyền phát hành |

## 8. Kết quả kiểm tra cập nhật ngày 27 tháng 11 năm 2026

- `npm run check:structure`: đạt, 214 liên kết/import cục bộ hợp lệ và Markdown cân bằng.
- Lần chạy đầy đủ gần nhất của `npm test`: đạt 108/108 kiểm thử Node.js, không có lỗi.
- Sau thay đổi chu kỳ đèn, 12/12 kiểm thử liên quan đến đèn, đường sắt và tình huống ngẫu nhiên đạt.
- Pipeline ML đã train lại bằng Python 3.13.16 và scikit-learn 1.9.0; 5/5 kiểm thử ML đạt.
- `training_report.json`, `assets/ml/report.json` và `models.pkl` đã được tạo và đối chiếu hash.

## 9. Checklist trước khi nộp

- [ ] Điền đầy đủ thông tin cá nhân và đơn vị trong tiểu luận và slide.
- [ ] Xuất Canva thành `.pdf` và `.pptx`, kiểm tra font, hình và số liệu.
- [ ] Đồng bộ số liệu giữa slide, tiểu luận và `report.json`.
- [ ] Trình bày rõ workflow và ranh giới giữa thành phố 3D, dataset v1 và ML.
- [ ] Nêu dataset tổng hợp, chia theo seed, khả năng tái sử dụng và kết quả scale up.
- [ ] Trình bày tính mới ở cấp tích hợp hệ thống; không tuyên bố thuật toán mới khi chưa có bằng chứng.
- [ ] Nêu ứng dụng hiện tại và các bước bắt buộc trước triển khai thực tế.
- [ ] Chạy lại kiểm thử sau mọi thay đổi source code hoặc dataset.
- [ ] Không xóa manifest, tài liệu schema, giấy phép tài nguyên hoặc báo cáo kiểm chứng.
- [ ] Chốt quyền phát hành dataset/source trước khi công bố công khai.
