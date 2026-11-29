# Train mô hình bằng Jupyter Notebook

Mở `train_collision_model.ipynb` trong VS Code, chọn **Run All** và dùng môi trường Python có các gói trong `requirements-ml.txt`.

Notebook gọi trực tiếp pipeline chính `tools/train_collision_ml.py` và ghép hai nguồn dữ liệu:

- `datasets/v1`: các kịch bản ADAS có kiểm soát.
- `datasets/city-v6`: 7 nhóm tình huống ADAS trong hành trình thành phố 3D, mỗi nhóm có đủ seed train/validation/test và hành vi ACC bám xe nền mới nhất.

Hai nguồn vẫn được lưu riêng. Báo cáo huấn luyện ghi tên, phiên bản, đường dẫn và SHA-256 của từng nguồn để truy vết. Việc chia train/validation/test dựa trên seed, không chia ngẫu nhiên theo frame.

Các tệp chính:

- `train_collision_model.ipynb`: notebook huấn luyện và đánh giá.
- `training_report.json`: kết quả đầy đủ của lần huấn luyện gần nhất.
- `training_output.txt`: nhật ký chạy.
- `dataset_labels.png`: phân bố nhãn và số episode theo nguồn dữ liệu.
- `training_metrics.png`: so sánh F1 và Average Precision trên test.
- `test_precision_recall.png`: đường Precision-Recall cho ba phương pháp.
- `test_confusion_matrices.png`: ma trận nhầm lẫn của TTC, Logistic Regression và Random Forest.
- `test_event_performance.png`: phát hiện/bỏ sót va chạm và báo nhầm theo episode.
- `forest_feature_importance.png`: 12 đặc trưng quan trọng nhất của Random Forest.
- `assets/ml/report.json`: báo cáo được notebook đồng bộ tự động cho giao diện ML.
- `../docs/bao-cao-agent/ML_TRAIN_COMPARISON.png`: ảnh kết quả dùng cho slide.
- `.local-artifacts/ml/models.pkl`: mô hình đã huấn luyện.

Nếu controller Jupyter trong VS Code bị `DISPOSED`, chạy notebook bằng công cụ dự phòng:

```powershell
python tools/run_ipynb.py train_model/train_collision_model.ipynb
```

Mô hình ML dùng để đánh giá ngoại tuyến, chưa trực tiếp điều khiển AEB.



