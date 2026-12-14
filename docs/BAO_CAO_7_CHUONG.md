# Báo cáo: Mô phỏng xe tự lái kết hợp ADAS

Cập nhật nội dung ngày 03/11/2026. Bản này gom nội dung kỹ thuật hiện có theo 7 chương, dùng làm bản thảo nội dung báo cáo. Chưa thay thế mẫu trình bày, trích dẫn và yêu cầu nghiệm thu của nhà trường. Số liệu là kết quả đã lưu trong dự án, không phải các thực nghiệm được chạy lại khi biên soạn tài liệu này.

## Chương 1. Giới thiệu và xác định bài toán

### 1.1. Bối cảnh và người dùng mục tiêu

Tương tác giữa ô tô và xe máy có thể tạo nguy cơ khi xe máy cắt ngang, luồn lách hoặc đi vào điểm mù. Đề tài xây dựng công cụ cho sinh viên, giảng viên và người nghiên cứu tái hiện tình huống, quan sát cảnh báo và so sánh cấu hình hỗ trợ lái trong điều kiện đầu vào kiểm soát được.

### 1.2. Các vấn đề đặt ra

| Vấn đề | Câu hỏi nghiên cứu/kỹ thuật | Đầu ra cần có |
|---|---|---|
| Hành trình trong thành phố | Xe tìm tuyến, bám làn và phản ứng với giao thông thế nào? | Tuyến hợp lệ, chuyển động liên tục, trạng thái dừng/nhường |
| Nguy cơ tương tác ô tô–xe máy | Dự báo ngang, vùng đệm và xác nhận mục tiêu có thay đổi kết quả không? | So sánh ghép seed và ablation |
| Đánh đổi can thiệp | Giảm va chạm có làm tăng cảnh báo/phanh không cần thiết không? | Va chạm cùng thời gian FCW/AEB, phân tích passby |
| Tái sử dụng dữ liệu | Một bộ dữ liệu có phục vụ nhiều bài toán không? | Đánh giá ADAS, dự báo quỹ đạo, dự báo va chạm |
| Dự báo bằng ML | Mô hình học từ trạng thái hiện tại có dự báo va chạm trong 1 giây không? | Precision/Recall/F1/AP so với TTC 2D |
| Tái lập và mở rộng | Có thể sinh lại, kiểm tra và tăng số lượng dữ liệu không? | Generator, manifest/hash, reader, phép đo scale |

### 1.3. Mục tiêu và phạm vi

Mục tiêu là xây dựng mô phỏng, dataset tổng hợp và bộ thực nghiệm để đo cả lợi ích lẫn tác dụng phụ của các cấu hình ADAS. Nhánh thành phố 3D phục vụ minh họa hành trình; nhánh kịch bản phục vụ đánh giá định lượng và sinh dataset v1. Hai nhánh có lõi điều khiển riêng, không gộp kết quả để kết luận hiệu quả.

Đầu vào là trạng thái mô phỏng. Chưa có nhận diện camera thật, ML điều khiển phanh, hiệu chỉnh bằng dữ liệu giao thông Việt Nam hoặc triển khai trên xe thật. Mục tiêu không yêu cầu cấu hình vn luôn thắng hoặc mọi lượt đều không va chạm.

## Chương 2. Cơ sở lý thuyết và nghiên cứu liên quan

### 2.1. Mô phỏng và ADAS

Bản đồ thành phố được biểu diễn bằng đồ thị và tìm đường bằng Dijkstra. Lập tuyến cần kết hợp bám làn, ràng buộc giao thông và kiểm tra hình học. TTC biểu diễn thời gian tới giao nhau theo giả định chuyển động; FCW cảnh báo phía trước, AEB yêu cầu phanh, BSW cảnh báo điểm mù và ACC điều chỉnh vận tốc/khoảng cách trong nhánh có triển khai chức năng tương ứng.

Trong lõi kịch bản, dự báo TTC thử giao nhau của hộp xe theo bước thời gian, cấu hình có thể xét vận tốc ngang và vùng đệm. TTC 2D của benchmark ML dùng giao hình học dưới vận tốc không đổi trong 1 giây; không đồng nhất nó với controller TTC/DRAC của thực nghiệm điều khiển. Chi tiết thuật toán: [sơ đồ hệ thống](diagrams.md), [so sánh phương pháp](METHOD_COMPARISON.md).

### 2.2. Học máy và dự báo quỹ đạo

Dự báo va chạm là phân loại nhị phân có giám sát. Logistic Regression kết hợp tuyến tính đặc trưng qua sigmoid; Random Forest kết hợp nhiều cây quyết định để biểu diễn quan hệ phi tuyến. Điểm dự báo được so với ngưỡng chọn trên validation; chưa hiệu chuẩn thành xác suất va chạm ngoài thực tế.

Dự báo quỹ đạo hiện dùng hai baseline không huấn luyện: giữ nguyên vị trí và vận tốc không đổi. Với baseline vận tốc không đổi, vị trí dự báo bằng vị trí hiện tại cộng vận tốc nhân thời gian. ADE là khoảng cách sai số trung bình trên các mốc tương lai; FDE là sai số tại mốc cuối, đơn vị mét.

### 2.3. Cơ sở thực nghiệm và phạm vi tính mới

Seed giúp tái tạo đầu vào; so sánh ghép seed giảm khác biệt do đầu vào. Ablation khảo sát việc bỏ từng nhóm cải tiến; holdout dùng seed tách biệt nhưng vẫn thuộc cùng bộ sinh. Chia tập theo seed tránh đưa các biến thể cùng nguồn vào cả train và test.

[Bảng nghiên cứu liên quan](RELATED_WORK.md) đối chiếu CARLA, ScenarioRunner, TTC/FCW cho xe máy, dữ liệu giao thông hỗn hợp và dự báo quỹ đạo. Các thành phần này có tiền lệ. Đóng góp hiện tại nằm ở gói tình huống, dữ liệu tái sinh và thực nghiệm phân tích đánh đổi; chưa chứng minh thuật toán mới ở cấp lĩnh vực. Hướng dự báo tương tác và sinh kịch bản vẫn xuất hiện trong [Waymo Motion Dataset](https://waymo.com/intl/es/open/data/motion/); sự phù hợp về hướng bài toán không thay thế bằng chứng tính mới.

## Chương 3. Phân tích yêu cầu và thiết kế hệ thống

### 3.1. Yêu cầu chức năng và chất lượng

Người dùng cần chọn đích/kịch bản/seed/mode, quan sát trạng thái, so sánh cấu hình và đọc báo cáo ML. Người thực nghiệm cần chạy headless, xuất dữ liệu, xác minh nguồn gốc, giữ đúng chia tập và tái lập kết quả. Bảng truy vết đầy đủ nằm ở phụ lục A, phân biệt có triển khai với đã được nghiệm thu.

### 3.2. Các thành phần

| Thành phần | Mã nguồn | Trách nhiệm |
|---|---|---|
| Thành phố | [city-core.js](../src/city/city-core.js), [city-adas.js](../src/city/city-adas.js) | Bản đồ, hành trình, giao thông và đánh giá nguy cơ |
| Hiển thị thành phố | [city-scene.js](../src/city/city-scene.js), [city-motion.js](../src/city/city-motion.js) | Cảnh 3D và nội suy |
| Kịch bản ADAS | [sim.js](../src/adas/sim.js) | Khởi tạo, bước vật lý, controller và kết quả lượt |
| Dataset | [export_dataset.js](../tools/export_dataset.js), [reader.js](../tools/dataset/reader.js) | Sinh, đọc và kiểm tra dữ liệu |
| Quỹ đạo | [trajectory.js](../tools/dataset/trajectory.js) | Tạo cửa sổ, dự báo và tính ADE/FDE |
| ML | [train_collision_ml.py](../tools/train_collision_ml.py) | Đặc trưng, nhãn, huấn luyện và báo cáo |
| Báo cáo ML | [report.js](../src/ml/report.js), [ml.html](../ml.html) | Đọc JSON và hiển thị kết quả |

### 3.3. Luồng dữ liệu

```text
Lựa chọn người dùng → Thành phố → Tuyến/trạng thái → Cảnh 3D

Kịch bản + seed + mode → Lõi ADAS → CSV/JSONL + manifest
                                      ↓
                        Kiểm tra hash/chất lượng/chia tập
                                      ↓
              Đánh giá ADAS / Dự báo quỹ đạo / Huấn luyện ML
                                      ↓
                         Báo cáo + phân tích giới hạn
```

Nhánh thành phố không sinh dataset v1. ML huấn luyện bằng Python ngoại tuyến; trình duyệt chỉ đọc báo cáo đã sinh.

## Chương 4. Xây dựng mô phỏng và điều khiển ADAS

### 4.1. Workflow thành phố

Nạp danh mục tài nguyên → khởi tạo bản đồ/xe/giao thông → nhận điểm đến và mode → tìm tuyến → lặp đánh giá nguy cơ, ràng buộc, cập nhật chuyển động và hiển thị → dừng khi đến đích. Đổi đích tính lại tuyến từ giao lộ tiếp theo. Thành phố vẫn kiểm tra khoảng trống hình học khi ADAS off. Xem [thiết kế thành phố](CITY_SIMULATOR.md).

### 4.2. Workflow kịch bản

Chọn scenario/seed/mode/tùy chọn → `build()` → lặp `step()` đọc trạng thái, tính cảnh báo/phanh, cập nhật actor và phát hiện va chạm → kết thúc khi va chạm hoặc hết thời gian → lưu kết quả. Lõi chạy trên trình duyệt và Node.js, không cần dựng cảnh để chạy thực nghiệm.

Các cấu hình off/base/vn thể hiện tắt hỗ trợ hoặc các giả định quy tắc khác nhau. Base là cấu hình nội bộ, không đại diện ADAS thương mại. Các kịch bản như lead_brake, cutin, weave, passby và blind kiểm tra những tương tác khác nhau; danh mục đầy đủ nằm trong [lõi kịch bản](../src/adas/sim.js).

### 4.3. Kiểm tra chức năng

Nhóm kiểm thử gồm tìm đường, liên tục chuyển động, biên đường, tiếp xúc vật lý, mode ADAS và kịch bản. README ghi nhận lỗi lịch sử `red-light`/`rail-queue`; tài liệu này chưa chạy lại để xác nhận tình trạng hiện tại. Không đánh dấu toàn bộ chức năng đã nghiệm thu chỉ từ việc có mã và test.

## Chương 5. Xây dựng dataset và khả năng tái sử dụng

### 5.1. Workflow tạo và kiểm chứng

Chốt nguồn/cấu hình → chạy scenario × seed × mode → ghi trạng thái đầu, frame và trạng thái cuối → gán split theo seed → xuất CSV/JSONL → ghi manifest/hash → kiểm tra dữ liệu → sử dụng cho từng bài toán. Bộ chưa hoàn tất hoặc sai hash không được dùng làm dữ liệu hợp lệ.

V1 có 4.200 lượt, 383.405 frame và 1.296.293 actor-frame. `episodes.csv` chứa kết quả từng lượt; `trajectories.jsonl` chứa actor/trạng thái theo thời gian; `manifest.json` chứa cấu hình và nguồn gốc. Dữ liệu lấy mẫu xấp xỉ 10 Hz từ bước vật lý 1/60 giây, luôn giữ frame đầu/cuối. Schema, đơn vị và ý nghĩa nhãn ở [tài liệu dataset](../datasets/README.md).

### 5.2. Ba bài toán tái sử dụng

| Bài toán | Đầu vào | Nhãn/đầu ra | Minh chứng |
|---|---|---|---|
| Đánh giá ADAS | Cùng scenario/seed, khác mode | Va chạm, thời gian can thiệp | [Ablation](reports/ablation-results.json) |
| Dự báo quỹ đạo | Trạng thái hiện tại của xe máy | Tọa độ tương lai, ADE/FDE | [Benchmark quỹ đạo](TRAJECTORY_BENCHMARK.md) |
| Dự báo va chạm | 29 đặc trưng trạng thái | Va chạm trong 1 giây | [Giao thức ML](ML_COLLISION.md) |

Reader đọc từng episode; `trajectory.js` tách tạo cửa sổ, dự báo và chấm điểm. Tương lai chỉ dùng làm nhãn, không làm đầu vào dự báo. Pipeline Python ML có reader riêng, không gọi trực tiếp reader JavaScript.

### 5.3. Chia tập, chất lượng và mở rộng

Chia theo seed modulo 10: 0–6 train, 7–8 validation, 9 test; mọi scenario/mode cùng seed cùng tập. Không chia ngẫu nhiên từng frame. [Báo cáo chất lượng](DATASET_QUALITY_SCALE.md) kiểm tra cấu trúc, nhãn, hash, tổ hợp và chữ ký trùng theo phạm vi đã triển khai; không thay thế kiểm tra near-duplicate hoặc độ đại diện dữ liệu thực.

| Seed | Lượt | Dung lượng MB | Thời gian xuất giây | Peak RSS MiB |
|---:|---:|---:|---:|---:|
| 200 | 4.200 | 299,1 | 8,31 | 164,2 |
| 500 | 10.500 | 745,7 | 16,71 | 211,2 |
| 1.000 | 21.000 | 1.493,6 | 39,98 | 280,3 |

Mỗi mức đo một lần trên máy hiện tại. V1 có 1.400 trạng thái đầu khác nhau, 7 kịch bản và một tốc độ ego khởi đầu 50,04 km/h. Tăng seed tăng số lượng trong miền hiện tại, chưa tăng họ tình huống hoặc chứng minh scale phân tán. Metadata reader vẫn tăng theo số lượt.

### 5.4. Giá trị lâu dài và quyền sử dụng

Đã có schema, generator, reader, hash và benchmark. Cần bổ sung chính sách tương thích schema/changelog, kịch bản ngoài phân phối và bằng chứng sử dụng độc lập. Đã chọn CC BY 4.0 nhưng quyền cấp phép chưa xác minh theo [quyết định quyền](release/rights-decision.json); chưa gọi dataset là dữ liệu mở đã phát hành.

## Chương 6. Thiết kế thực nghiệm và đánh giá

### 6.1. Thực nghiệm điều khiển

Chốt giả thuyết và giao thức → chạy cùng seed giữa các cấu hình → ablation → seed tách biệt/điều kiện nhạy → tính chỉ số và chênh lệch ghép cặp → phân tích thất bại. Không điều chỉnh controller theo holdout rồi tiếp tục gọi đó là tập chưa từng thấy.

Đã lưu ablation 9.800 lượt, holdout 16.800 lượt và so sánh phương pháp 28.000 lượt. Phải đối chiếu cấu hình và hash trong từng báo cáo; nguồn hiện tại không mặc định trùng nguồn tạo artifact lịch sử. [So sánh TTC/DRAC](METHOD_COMPARISON.md) có cả nhóm vn kém hơn baseline. Thời gian FCW/AEB ở passby là chỉ báo can thiệp không mong muốn, chưa phải false-positive rate được gán nhãn độc lập.

### 6.2. Workflow ML dự báo va chạm

1. Đọc manifest, kiểm hash CSV/JSONL và tính nhất quán episode/thời gian/split.
2. Chỉ lấy 1.400 lượt mode off. Lấy mẫu cách 0,2 giây; bỏ frame đã va chạm.
3. Tạo nhãn dương nếu va chạm xảy ra trong 1 giây tiếp theo; bỏ mẫu âm không đủ thời gian theo dõi. Tương lai chỉ dùng tạo nhãn.
4. Trích 29 đặc trưng: hai vận tốc ego và chín giá trị cho mỗi đối tượng trong ba đối tượng gần nhất; đệm 0 khi thiếu. Gia tốc chỉ dùng frame hiện tại/trước đó. Không đưa seed, scenario, cảnh báo controller hoặc kết quả tương lai vào đầu vào.
5. Giữ split theo seed: 980 lượt train, 280 validation, 140 test.
6. Fit StandardScaler và Logistic Regression chỉ trên train; huấn luyện Random Forest trên train. Cấu hình cố định và seed mô hình 42 được ghi trong giao thức.
7. Chọn ngưỡng tối đa F1 trên validation trong dải 0,05–0,95, bước 0,01; TTC nhị phân dùng ngưỡng 0,5. Không chọn ngưỡng trên test.
8. Đánh giá theo split/scenario: Precision, Recall, F1, AP, confusion matrix và thống kê cảnh báo theo lượt. Phân biệt đơn vị cửa sổ với đơn vị episode.
9. Lưu model, đặc trưng/ngưỡng và JSON kèm hash/phiên bản; `ml.html` đọc JSON để trình bày. Không đưa đầu ra ML vào vòng điều khiển phanh.

```text
Dataset hợp lệ → Lọc off → Mẫu/nhãn/đặc trưng → Split theo seed
                                                 │
                    Train → Fit scaler/mô hình ──┤
                    Validation → Chọn ngưỡng ─────┤
                    Test → Đánh giá đã chốt ──────┘
                                  ↓
               models.pkl + report.json → Trang báo cáo ML
```

Huấn luyện có thể chạy bằng `npm run ml:train`; lệnh ghi đè báo cáo và model cục bộ. Hướng dẫn môi trường và cấu hình đầy đủ ở [ML_COLLISION.md](ML_COLLISION.md).

### 6.3. Kết quả đã lưu và cách diễn giải

Test ML có 7.660 cửa sổ, 510 dương; tổng ba tập loại 3.750 cửa sổ thiếu thời gian theo dõi.

| Phương pháp | Precision | Recall | F1 | AP |
|---|---:|---:|---:|---:|
| TTC 2D | 84,0% | 92,4% | 88,0% | 78,0% |
| Logistic Regression | 63,1% | 81,2% | 71,0% | 71,7% |
| Random Forest | 93,7% | 87,8% | 90,7% | 96,8% |

Nguồn số liệu: [báo cáo ML JSON](../assets/ml/report.json). Trên tập test kết hợp ADAS v1 và City v6, Random Forest có F1 và AP cao nhất trong ba phương pháp tại ngưỡng đã chọn. Kết quả vẫn thuộc cùng miền mô phỏng; các tình huống City có ít mẫu va chạm dương nên chưa chứng minh mô hình tổng quát sang dữ liệu giao thông thật. AP của TTC dựa trên điểm nhị phân nên có độ phân giải khác điểm liên tục của mô hình học máy.

Benchmark quỹ đạo trên test: vận tốc không đổi đạt ADE/FDE 0,0503/0,1075 m ở 0,5 giây và 0,1553/0,3830 m ở 1 giây. [Báo cáo quỹ đạo](reports/trajectory-benchmark.json) chứa phân nhóm và coverage. Sai số thấp trên ground truth mô phỏng không chứng minh chất lượng trên cảm biến thực.

### 6.4. Giới hạn đánh giá

Cửa sổ cùng lượt có tương quan; kết thúc sớm làm thiếu nhãn tương lai. ML chưa có khoảng tin cậy theo seed, kiểm tra họ kịch bản chưa thấy hoặc dữ liệu thực. Holdout trong cùng bộ sinh và auditor Python riêng không phải xác nhận bên thứ ba. Gói tái lập đã chuẩn bị, chưa có người ngoài nhóm xác nhận; xem [giao thức tái lập](REPRODUCIBILITY.md).

## Chương 7. Kết luận và hướng phát triển

### 7.1. Kết quả và đóng góp

Đã triển khai hai nhánh mô phỏng, dataset có nguồn gốc và ba bài toán sử dụng, thực nghiệm điều khiển, benchmark quỹ đạo và ML ngoại tuyến. Đóng góp có thể bảo vệ là hệ thống tình huống/dữ liệu tái sinh cùng phương pháp thực nghiệm phân tích đánh đổi. Chưa xác lập thuật toán mới, tính đại diện giao thông thực hoặc ưu thế toàn diện của cấu hình vn/ML.

### 7.2. Trạng thái tiêu chí

| Tiêu chí | Trạng thái hiện tại | Điều còn cần chứng minh |
|---|---|---|
| Cấu trúc, vấn đề, mục tiêu, workflow | Có nội dung theo 7 chương và truy vết | Biên tập theo mẫu báo cáo và nghiệm thu chức năng |
| Dataset đa nhiệm và scale | Có 3 bài toán và phép đo tới 21.000 lượt | Đa dạng thực chất, sử dụng độc lập, quyền phát hành |
| Tính mới và xu hướng | Có đối chiếu và hướng bài toán phù hợp | Khoảng trống cụ thể, đối chiếu khóa trước; chưa có thuật toán mới |
| Ứng dụng | Có công cụ minh họa, nghiên cứu và thực hành ML | Đánh giá người dùng; kiểm chứng dữ liệu thực nếu mở rộng phạm vi |

### 7.3. Hướng phát triển theo thứ tự

Giải quyết lỗi chức năng và chốt bằng chứng nghiệm thu; bổ sung miền tốc độ/mật độ/cảm biến có metadata; giữ riêng họ kịch bản hoặc miền điều kiện để đánh giá tổng quát hóa; hoàn thiện đối chiếu nghiên cứu/khóa trước; tổ chức tái lập và thử tác vụ với người dùng thật; hoàn thiện quyền và quản trị phiên bản dataset. Nhận diện camera và điều khiển ML vòng kín là hướng mở rộng cần giao thức đánh giá riêng.

## Phụ lục A. Bảng yêu cầu → minh chứng

“Có triển khai” chỉ xác nhận có mã/artifact; không đồng nghĩa mọi kiểm thử hiện tại đều đạt. Các kết quả lịch sử cần đọc cùng cấu hình/hash. Bảng này được rà soát tài liệu ngày 03/11/2026, chưa chạy lại toàn bộ kiểm thử hoặc thực nghiệm.

| ID | Yêu cầu và điều kiện kiểm tra | Chương | Minh chứng / cách kiểm tra | Trạng thái và giới hạn |
|---|---|---|---|---|
| YC-01 | Nêu rõ bài toán, người dùng, mục tiêu, phạm vi | 1 | Chương 1 và [README mục 1–4](../README.md) | Có nội dung; chưa có đánh giá người dùng |
| YC-02 | Có kiến trúc và workflow từng nhánh | 3–4, 6 | Chương 3, 4, 6.2; [sơ đồ](diagrams.md) | Có tài liệu; phân biệt thành phố/dataset/ML |
| YC-03 | Tuyến hợp lệ, chuyển động liên tục | 4 | [city.test.js](../tests/city.test.js), [city-continuity.test.js](../tests/city-continuity.test.js) | Có mã/test; cần chạy lại để nghiệm thu |
| YC-04 | Phản ứng giao thông đúng, giải thích trạng thái | 4 | [city-runtime-safety.test.js](../tests/city-runtime-safety.test.js) | README ghi lỗi lịch sử red-light/rail-queue; chưa chốt đạt |
| YC-05 | So sánh ADAS cùng đầu vào, đo cả tác dụng phụ | 6 | [ablation](reports/ablation-results.json), [method comparison](METHOD_COMPARISON.md) | Có báo cáo; vn không luôn tốt hơn |
| YC-06 | Dataset có schema, đơn vị, nguồn gốc và nhãn | 5 | [schema](../datasets/README.md), [manifest](../datasets/v1/manifest.json), [audit](reports/dataset-audit.json) | Có artifact/kiểm tra lịch sử; chưa xác nhận độ đại diện thực |
| YC-07 | Chia tập không lẫn các biến thể cùng seed | 5–6 | [dataset.test.js](../tests/dataset.test.js), [test_collision_ml.py](../tests/test_collision_ml.py) | Có quy tắc và test; chưa loại mọi near-duplicate |
| YC-08 | Tái sử dụng cho ít nhất hai bài toán | 5–6 | [quỹ đạo](TRAJECTORY_BENCHMARK.md), [ML](ML_COLLISION.md), ablation tại YC-05 | Có 3 bài toán triển khai; chưa có bên ngoài sử dụng |
| YC-09 | Có số đo scale, nêu điều kiện và tài nguyên | 5 | [dataset-scale.json](reports/dataset-scale.json), [giao thức](DATASET_QUALITY_SCALE.md) | Đã đo tới 1.000 seed; mỗi mức một lần, cùng miền kịch bản |
| YC-10 | ML không dùng tương lai làm đầu vào, không chọn ngưỡng trên test | 6 | [trainer](../tools/train_collision_ml.py), [test ML](../tests/test_collision_ml.py) | Có triển khai/test; điểm nguy cơ chưa hiệu chuẩn |
| YC-11 | Có baseline và metric ML rõ ràng | 6 | [report.json](../assets/ml/report.json), [giao thức ML](ML_COLLISION.md) | Có LR/RF/TTC; chưa có khoảng tin cậy theo seed |
| YC-12 | Đặt đóng góp trong nghiên cứu liên quan | 2, 7 | [RELATED_WORK.md](RELATED_WORK.md) | Có đối chiếu; tính mới thuật toán/không trùng khóa trước chưa xác minh |
| YC-13 | Có khả năng tái lập bởi người khác | 5–7 | [REPRODUCIBILITY.md](REPRODUCIBILITY.md), [biên bản](release/REPRODUCTION_RECORD.md) | Có giao thức/gói chuẩn bị; chưa có lần chạy bên thứ ba |
| YC-14 | Có giá trị lâu dài và điều kiện sử dụng rõ | 5, 7 | [rights-decision.json](release/rights-decision.json), schema/reader tại YC-06 | Đã chọn CC BY 4.0, quyền chưa xác minh; thiếu chính sách tương thích schema |
| YC-15 | Chứng minh hữu ích cho đào tạo/kiểm thử | 1, 7 | [city.html](../city.html), [compare.html](../compare.html), [ml.html](../ml.html) | Có công cụ; chưa có số đo tác vụ/phản hồi người dùng |

## Phụ lục B. Cách dùng tài liệu và kiểm tra

[README](../README.md) giữ hướng dẫn chạy và lịch sử dự án. Bản 7 chương là nội dung báo cáo tổng hợp; tài liệu chuyên sâu giữ giao thức chi tiết; JSON giữ kết quả và metadata gốc. Khi thay thuật toán hoặc dữ liệu, tạo bằng chứng mới và cập nhật bảng truy vết, không gán hash mã mới cho báo cáo lịch sử.

Kiểm tra liên kết/import và khối mã Markdown bằng `npm run check:structure`. Kiểm thử chức năng bằng `npm test`; hồi quy bằng `npm run test:regression`. Lệnh kiểm tra cấu trúc không xác nhận đúng thuật toán, metric hoặc trạng thái nghiệm thu.
