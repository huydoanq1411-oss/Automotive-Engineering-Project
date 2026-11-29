# Biên bản train ML theo Agent_DS / Agent_ML

Ngày kiểm tra: 27/11/2026.

Lần train xác nhận gần nhất: 21:25 ngày 27/11/2026 (giờ Việt Nam), chạy từ notebook với Python 3.13.16 và scikit-learn 1.9.0. SHA-256 artifact `.local-artifacts/ml/models.pkl`: `b9f7504c68d19db60efa49ff0cc846b58065b5ac5425ae15ac451037588e270a`.

## 5W1H

- **What:** phân loại nguy cơ xe ego sẽ va chạm trong 1 giây tiếp theo.
- **Why:** so sánh mô hình học máy với TTC hình học và hỗ trợ nghiên cứu cảnh báo va chạm ngoại tuyến.
- **Where:** notebook `train_model/train_collision_model.ipynb`, pipeline `tools/train_collision_ml.py`.
- **When:** trạng thái tương đối tại frame hiện tại; không dùng trạng thái tương lai làm đặc trưng.
- **Which:** ADAS v1 và City v5; chỉ các episode `mode=off` để nhãn không phụ thuộc hành động phanh của ADAS.
- **How:** chia theo seed trước khi fit; Logistic Regression và Random Forest; chọn ngưỡng trên validation; đánh giá test một lần; so với TTC.

## Dữ liệu và split

| Tập | Mẫu | Dương tính | Episode |
| --- | ---: | ---: | ---: |
| Train | 39.464 | 3.470 | 1.078 |
| Validation | 11.175 | 1.010 | 308 |
| Test | 5.696 | 500 | 154 |

Nguồn City v5 có 140 episode, 27.801 frame và đủ 7 tình huống ADAS. Train/validation/test tách theo `seed % 10`; kiểm thử xác nhận seed không giao nhau. Hash từng file nguồn được lưu trong `training_report.json`.

## Mô hình và kết quả test

| Phương pháp | Ngưỡng | Precision | Recall | F1 | AP |
| --- | ---: | ---: | ---: | ---: | ---: |
| TTC | 0,50 | 90,1% | 94,2% | 92,1% | 85,3% |
| Logistic Regression | 0,83 | 72,4% | 75,6% | 74,0% | 75,3% |
| Random Forest | 0,62 | 92,2% | 89,8% | 91,0% | 97,4% |

Random Forest có AP cao nhất nhưng F1 test thấp hơn TTC tại các ngưỡng hiện tại. Chênh lệch F1 Random Forest từ train 97,2% xuống validation 92,9% và test 91,0% cho thấy có overfit ở mức cần theo dõi. Không tuyên bố ML vượt TTC toàn diện.

## Kiểm soát leakage và giới hạn

- Không chia ngẫu nhiên theo frame; mọi frame của cùng seed nằm trong một split.
- Không fit scaler, chọn ngưỡng hoặc siêu tham số trên test.
- Đặc trưng chỉ gồm trạng thái ego và tối đa ba đối tượng gần nhất; không dùng nhãn va chạm tương lai, FCW hay AEB làm đầu vào.
- Dữ liệu đều là dữ liệu tổng hợp từ cùng simulator và cùng họ tình huống; kết quả chưa chứng minh khả năng tổng quát hóa ngoài miền hoặc độ an toàn trên xe thật.
- Mô hình được đánh giá ngoại tuyến và chưa trực tiếp phát lệnh phanh.

## Artifact đã kiểm chứng

- `train_model/training_report.json`: cấu hình, split, metric, threshold và hash nguồn.
- `train_model/training_output.txt`: output thật của lần train.
- `.local-artifacts/ml/models.pkl`: artifact mô hình cục bộ, chỉ nạp khi tin cậy nguồn.
- `assets/ml/report.json`: bản báo cáo dùng cho giao diện ML.

Lệnh kiểm tra: `python -m unittest tests/test_collision_ml.py -v`. Kết quả quan sát: 5/5 kiểm thử đạt.
