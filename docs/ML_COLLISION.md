# Học máy dự báo va chạm

Trang `ml.html` đọc kết quả thật từ `assets/ml/report.json`. Xem báo cáo đã sinh chỉ cần Node.js. Huấn luyện chạy bằng CLI Python; không chạy trong trình duyệt.

Vị trí trong báo cáo: [bản nội dung 7 chương](BAO_CAO_7_CHUONG.md), chương 2 trình bày cơ sở ML, chương 3 kiến trúc, chương 5 dữ liệu, chương 6.2 workflow và chương 6.3 kết quả. Phụ lục A liên kết yêu cầu với mã, kiểm thử và artifact; không coi các mục còn thiếu là đã nghiệm thu.

## Chạy và huấn luyện lại

```powershell
uv --cache-dir .uv-cache pip install --python .venv/Scripts/python.exe -r requirements-ml.txt
npm run ml:train -- --dataset datasets/v1 --dataset datasets/city-v6 --report assets/ml/report.json
npm run dev
```

Mở http://127.0.0.1:8765/ml.html hoặc chọn ML từ trang mô phỏng. Nếu chưa có `.venv`, chạy `uv venv .venv` trước. Có thể đặt `ML_PYTHON` trỏ tới Python khác đã cài dependencies.

```powershell
npm run ml:train -- --dataset datasets/v1 --dataset datasets/city-v6 --report assets/ml/report.json
.venv/Scripts/python.exe -m unittest discover -s tests -p test_collision_ml.py
```

Huấn luyện ghi đè báo cáo ML và `.local-artifacts/ml/models.pkl`, giữ nguyên dataset. Chỉ nạp pickle do chính mình tạo và tin cậy. JSON ghi SHA-256 dataset, mã huấn luyện, artifact và phiên bản Python/scikit-learn.

## Giao thức và pipeline

Quy trình train lại theo 7 bước:

1. **Xác định bài toán:** phân loại nhị phân nguy cơ va chạm trong 1 giây tiếp theo; metric chính là F1, kèm Precision, Recall và Average Precision (AP).
2. **Thu thập dữ liệu:** dùng episode tổng hợp từ simulator trong `datasets/v1` và `datasets/city-v6`, chỉ lấy `mode=off`.
3. **Tiền xử lý:** xác minh SHA-256 manifest, kiểm tra episode/frame và thứ tự timestamp, loại cửa sổ bị kiểm duyệt, tạo 29 đặc trưng trạng thái; đối tượng thiếu được đệm bằng 0. Đầu vào đều số nên không cần mã hóa phân loại; StandardScaler chỉ áp dụng cho Logistic Regression và fit trong pipeline trên train. Không lọc outlier riêng vì dữ liệu mô phỏng có miền được kiểm soát.
4. **Chia dữ liệu:** tách theo seed, 70/20/10 cho train/validation/test, giữ toàn bộ episode cùng seed trong một tập; xem phân bố nhãn và dùng `class_weight` cho mất cân bằng.
5. **Chọn model và fit:** so sánh baseline TTC hình học với Logistic Regression và Random Forest; fit chỉ trên train.
6. **Đánh giá/tinh chỉnh:** GridSearchCV 3-fold GroupKFold theo seed, tối ưu F1 trên train; chọn ngưỡng theo F1 validation. Chỉ sau khi khóa model/ngưỡng mới tính metric test; không dùng test để chọn cấu hình.
7. **Lưu và bàn giao:** ghi model pickle cục bộ cùng report JSON có hash dữ liệu, mã, model và cấu hình. Giao diện hiện hiển thị báo cáo; chưa tích hợp dự đoán thời gian thực, giám sát drift hay tự động retrain.

- Mặc định CLI và notebook ghép hai nguồn `mode=off`: v1 có 1.400 episode (7 kịch bản × 200 seed), City v6 có 350 episode (7 tình huống × 50 seed). Nhãn phụ thuộc chính sách mô phỏng `off`.
- City v6 mất cân bằng mạnh: 8/350 episode va chạm; theo split có 3 train, 2 validation và 3 test. Notebook in phân bố nhãn và metric riêng theo từng `city_*` scenario để không diễn giải metric gộp quá mức.
- Nhãn dương nếu va chạm ở frame cuối xảy ra trong 1 giây tiếp theo. Không dùng frame đã va chạm; loại mẫu chưa va chạm nhưng thiếu thời gian theo dõi.
- Lấy mẫu mỗi 0,2 giây. Đầu vào gồm vận tốc ego, vị trí/vận tốc tương đối, kích thước, cờ hiện diện và gia tốc ước lượng từ hai frame gần nhất của 3 đối tượng gần nhất. Đệm 0 khi thiếu đối tượng.
- Không dùng scenario, seed, cảnh báo controller, nhãn cuối lượt hoặc trạng thái tương lai làm đầu vào. Hash manifest được xác minh trước khi đọc.
- Chia theo seed modulo 10: 70% train, 20% validation, 10% test; giữ mọi episode cùng seed trong cùng split. Sau censoring: train 53.377 cửa sổ/1.225 episode, validation 15.155/350, test 7.660/175.
- Logistic Regression dùng StandardScaler, `class_weight=balanced`, `max_iter=1500`; GridSearchCV chọn `C=10.0` (CV F1 0,573). Random Forest dùng `balanced_subsample`, 120 cây; GridSearchCV chọn `max_depth=12`, `min_samples_leaf=8` (CV F1 0,894). CV được nhóm theo seed; seed mô hình 42.
- Chọn ngưỡng F1 trên validation trong dải 0,05–0,95, bước 0,01; không chọn ngưỡng trên test. Model pickle, JSON báo cáo, log và hình được lưu sau khi train.
- TTC 2D dùng giao hình chữ nhật với vận tốc không đổi trong 1 giây. Đây là baseline cảnh báo, khác bộ điều khiển TTC/DRAC trong báo cáo cũ.
- Precision/Recall/F1 tính theo cửa sổ; AP dùng mọi điểm dự báo. Báo cáo thêm confusion matrix, kết quả theo episode, PR và độ quan trọng đặc trưng. Feature importance impurity không biểu thị quan hệ nhân quả.

## Kết quả gần nhất

Lần chạy 14/12/2026 dùng 76.192 cửa sổ sau khi loại mẫu bị kiểm duyệt; test có 7.660 cửa sổ và 510 nhãn dương. Ngưỡng dưới đây được chọn trên validation.

| Phương pháp | Ngưỡng | Precision | Recall | F1 | AP |
|---|---:|---:|---:|---:|---:|
| TTC 2D | 0,50 | 84,0% | 92,4% | 88,0% | 78,0% |
| Logistic Regression | 0,81 | 63,1% | 81,2% | 71,0% | 71,7% |
| Random Forest | 0,69 | 93,7% | 87,8% | 90,7% | 96,8% |

Các con số trên là đánh giá tổng hợp trong simulator, không phải hiệu năng giao thông thực. Dùng `assets/ml/report.json` để xem chi tiết theo episode và scenario của đúng lần train.

Không xem kết quả gộp là bằng chứng tổng quát hóa cho City: test City chỉ có 3 episode va chạm (15 cửa sổ dương, chia đều cho `city_blind`, `city_squeeze`, `city_weave`), validation City có 2 episode va chạm (10 cửa sổ dương). Ở ngưỡng đã chọn, Random Forest chỉ nhận ra 4/15 cửa sổ dương của test City, đều thuộc `city_squeeze`. Tập gộp bị chi phối bởi v1. Chưa có khoảng tin cậy theo seed, đánh giá trên kịch bản chưa thấy hoặc dữ liệu thực; chưa chứng minh ML tốt hơn TTC trên mọi tiêu chí.

## Giao diện và giới hạn

Lọc mô hình/tập/kịch bản để xem metric, bảng so sánh và ma trận nhầm lẫn. PR và thống kê theo lượt luôn là toàn bộ test, có chú thích riêng. Diễn biến có bộ chọn lượt test độc lập, một lượt cố định mỗi kịch bản. Có độ quan trọng đặc trưng, thống kê chia tập, hash và tải JSON.

Đầu vào là trạng thái thật của mô phỏng. Điểm nguy cơ chưa hiệu chuẩn thành xác suất thực tế. Chưa tích hợp vào phanh tự động hoặc đánh giá điều khiển vòng kín; kết quả chỉ áp dụng cho phạm vi mô phỏng.
