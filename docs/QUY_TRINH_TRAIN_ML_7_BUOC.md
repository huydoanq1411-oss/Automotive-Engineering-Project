# Quy trình train ML theo 7 bước

Ngày chạy gần nhất: 28/11/2026. Quy trình thực hiện trong `train_model/train_collision_model.ipynb`, gọi pipeline chính `tools/train_collision_ml.py`.

## Bước 1 — Xác định bài toán

**Mục tiêu:** dự đoán tại thời điểm hiện tại xe ego có va chạm trong **1 giây tiếp theo** hay không.

- Loại bài toán: phân loại nhị phân có giám sát.
- Nhãn `1`: episode kết thúc bằng va chạm và thời điểm hiện tại cách va chạm không quá 1 giây.
- Nhãn `0`: không có va chạm trong 1 giây tiếp theo.
- Cửa sổ ở cuối episode không đủ 1 giây tương lai được loại vì không thể xác định chắc chắn là âm tính.
- Baseline không dùng ML: TTC hình học hai chiều.
- Metric: Precision, Recall, F1, Average Precision, confusion matrix, số episode phát hiện/bỏ sót/báo nhầm.
- Chi phí lỗi: bỏ sót va chạm nghiêm trọng hơn, nhưng vẫn theo dõi báo nhầm để tránh phanh dư.

**Đầu ra:** định nghĩa target, horizon 1 giây, baseline và metric được cố định trước khi train.

## Bước 2 — Thu thập dữ liệu

Hai nguồn dữ liệu tổng hợp được sử dụng:

1. `datasets/v1`: dataset kịch bản ADAS.
   - 4.200 episode.
   - 383.405 frame.
   - Bảy tình huống, 200 seed và ba chế độ `off/base/vn`.
2. `datasets/city-v6`: dataset thành phố 3D.
   - 350 episode.
   - 69.380 frame.
   - Bảy tình huống ADAS × 50 seed.
   - 350/350 episode sinh tình huống thành công; 8 episode có va chạm.

Mỗi nguồn gồm:

- `episodes.csv`: metadata và kết quả mỗi episode.
- `trajectories.jsonl`: trạng thái actor theo frame.
- `manifest.json`: phiên bản, cấu hình và SHA-256.

Notebook kiểm tra SHA-256 trước khi đọc. Chỉ dùng dữ liệu tự sinh từ simulator; không dùng dữ liệu Kaggle/UCI hoặc dữ liệu giao thông thật.

**Đầu ra:** hai dataset hợp lệ, truy vết được bằng manifest và hash.

## Bước 3 — Tiền xử lý và tạo đặc trưng

Pipeline thực hiện:

1. Đọc và đối chiếu mọi episode/frame với metadata.
2. Kiểm tra timestamp tăng dần và episode không bị đứt đoạn.
3. Chỉ lấy episode `mode=off` để hành động phanh ADAS không làm thay đổi nhãn va chạm.
4. Lấy mẫu mỗi 0,2 giây.
5. Loại cửa sổ bị kiểm duyệt ở cuối episode.
6. Chọn ego và tối đa ba đối tượng gần nhất.
7. Tạo 29 đặc trưng: vận tốc ego; cờ hiện diện; vị trí, vận tốc tương đối; kích thước và gia tốc của ba đối tượng.

Logistic Regression dùng `StandardScaler` trong `Pipeline`; scaler chỉ fit trên train. Random Forest không cần scale. Không dùng `collision`, FCW, AEB, TTC tương lai hoặc kết quả cuối episode làm feature.

**Đầu ra:** ma trận đặc trưng và nhãn không chứa thông tin tương lai.

## Bước 4 — Chia train, validation và test

Chia theo seed, không chia ngẫu nhiên theo frame:

- Seed có chữ số cuối `0–6`: train, khoảng 70%.
- Seed có chữ số cuối `7–8`: validation, khoảng 20%.
- Seed có chữ số cuối `9`: test, khoảng 10%.

| Tập | Mẫu | Nhãn dương | Episode |
| --- | ---: | ---: | ---: |
| Train | 53.377 | 3.470 | 1.225 |
| Validation | 15.155 | 1.020 | 350 |
| Test | 7.660 | 510 | 175 |

Mọi frame và mọi tình huống có cùng seed nằm trong cùng một tập. Kiểm thử `test_seeds_are_disjoint` xác nhận không có seed giao nhau.

**Đầu ra:** ba tập độc lập theo seed; test được khóa đến bước đánh giá cuối.

## Bước 5 — Chọn và huấn luyện mô hình

Ba phương pháp được so sánh trên cùng split:

1. TTC hai chiều: baseline không học máy.
2. Logistic Regression: baseline ML dễ giải thích, có `class_weight=balanced`.
3. Random Forest: mô hình phi tuyến cho dữ liệu bảng, có `class_weight=balanced_subsample`.

Notebook chạy pipeline bằng:

```powershell
python tools/run_ipynb.py train_model/train_collision_model.ipynb
```

Trong notebook, lệnh train truyền rõ cả hai dataset cho `tools/train_collision_ml.py`. Model chỉ fit bằng tập train.

**Đầu ra:** các mô hình đã fit và xác suất nguy cơ cho từng mẫu.

## Bước 6 — Tinh chỉnh và đánh giá

Tuning chỉ chạy trên train:

- `GridSearchCV`.
- `GroupKFold(3)` với group là seed.
- Metric chọn hyperparameter: F1.
- Logistic Regression thử `C = 0,1; 1; 10`.
- Random Forest thử ba cấu hình độ sâu và số mẫu tối thiểu ở lá.

Kết quả tuning:

- Logistic Regression: `C=10`.
- Random Forest: `max_depth=12`, `min_samples_leaf=8`, 120 cây.

Sau tuning, ngưỡng phân loại được chọn bằng F1 trên validation:

- TTC: 0,50.
- Logistic Regression: 0,81.
- Random Forest: 0,69.

Test chỉ được đánh giá sau khi đã chốt model và ngưỡng:

| Phương pháp | Precision | Recall | F1 | AP |
| --- | ---: | ---: | ---: | ---: |
| TTC | 84,0% | 92,4% | 88,0% | 78,0% |
| Logistic Regression | 63,1% | 81,2% | 71,0% | 71,7% |
| Random Forest | **93,7%** | 87,8% | **90,7%** | **96,8%** |

Random Forest phát hiện 94 episode va chạm, bỏ sót 8 và báo nhầm 1/73 episode an toàn. Kết quả chỉ áp dụng cho dữ liệu tổng hợp cùng simulator và họ tình huống hiện tại.

**Đầu ra:** metric test cuối cùng, confusion matrix, đường Precision–Recall và feature importance.

## Bước 7 — Lưu model, tích hợp và theo dõi

Artifact được lưu:

- `.local-artifacts/ml/models.pkl`: pipeline, feature schema, model và threshold.
- `train_model/training_report.json`: dataset, split, tuning, metric và hash.
- `train_model/training_output.txt`: output thật của lệnh train.
- `assets/ml/report.json`: báo cáo cho giao diện `ml.html`.
- Các biểu đồ PNG trong `train_model/`.

SHA-256 model hiện tại:

```text
5144334181868e2e5501b90983deda9c6547d87eee7fdf54260d972d5a0d8e31
```

Kiểm thử:

```powershell
python -m unittest tests/test_collision_ml.py -v
```

Kết quả: 5/5 kiểm thử đạt. ML hiện chỉ đánh giá ngoại tuyến; chưa phát lệnh phanh. Khi có dataset mới cần kiểm tra drift phân phối feature/nhãn, train lại cùng quy trình và so model mới với model hiện tại trên cùng test protocol.
# Lưu ý: đây là tài liệu mô tả, không phải Jupyter Notebook

File này chỉ giải thích quy trình 7 bước nên **không chứa các ô code có thể chạy**.

Để xem và chạy toàn bộ code, mở:

[`train_model/train_collision_model.ipynb`](../train_model/train_collision_model.ipynb)

Trong VS Code, chọn **Open With → Jupyter Notebook**, sau đó bấm **Run All**.

---

