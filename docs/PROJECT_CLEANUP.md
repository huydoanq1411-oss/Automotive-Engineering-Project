# Rà soát dự án — 21/10/2026

Giữ xe tự lái 3D, ADAS, trang thử nghiệm/so sánh, nhận diện camera YOLO/OpenCV, model, texture, giấy phép, kiểm thử và công cụ liên quan.

Đã đối chiếu liên kết HTML, import/fetch JavaScript, phụ thuộc kiểm thử và danh mục model. `docs/reports/baseline_summary.md` được giữ vì kiểm thử hồi quy đọc trực tiếp. GLB/palette có kiểm tra tồn tại và SHA-256 trong `tests/city-assets.test.js`.

## Đã loại bỏ

- `app.js`: bản dựng cảnh cũ không được HTML/module hiện tại gọi.
- `index-adas-backup.html`: bản sao lưu giao diện.
- `Mo-phong-giao-thong/`: thư mục trùng, HTML/JS rỗng và model ngoài luồng chạy.
- `.taste-skill/`, `.playwright-cli/`, `__pycache__/`: dữ liệu thiết kế, phiên kiểm tra và cache Python.
- `results*.csv`, `sweep*.csv`, `collision.png`, `false_alarm.png`, `tradeoff.png`, `summary.md`, `docs/results_1000/`: thống kê xuất sẵn, không được ứng dụng đọc.
- `export_csv.js`, `sweep.js`, `plot_results.py`, `plot_tradeoff.py`, `check_statistics.py`, `stats_utils.py`, `requirements.txt`: chuỗi xuất CSV/vẽ biểu đồ cũ. Giữ đánh giá ADAS và hồi quy bằng Node.
- `docs/img/`: ảnh các lần phát triển, không phải texture mô phỏng; công cụ kiểm tra có thể tạo lại.
- `PRODUCT.md`, `docs/CITY_DESIGN.md`, `docs/UI_NOTES.md`, `docs/STATISTICS.md`, `docs/STATISTICS_CHECK.md`: ghi chú thiết kế hoặc báo cáo cho đầu ra đã loại bỏ.

## Phục hồi

Đã lưu **118 file** vào `backups/cleanup-backup-2026-10-21.zip`. Manifest trong ZIP chứa SHA-256 từng file; toàn bộ nội dung đã được đọc lại và đối chiếu trước khi xóa bản gốc. Công cụ thực hiện là `tools/cleanup_project.py`, từ chối ghi đè ZIP đã tồn tại.

Khôi phục vào thư mục riêng rồi chọn file cần lấy lại:

```powershell
Expand-Archive -LiteralPath .\backups\cleanup-backup-2026-10-21.zip -DestinationPath .\restore-cleanup
```

## Dữ liệu cục bộ được giữ

`.python/`, `.venv/`, `.venv-vision/` cung cấp runtime và thư viện cho máy hiện tại. `.uv-cache/`, `.vision-cache/` có dữ liệu tải về và bản sao lưu model từ đợt trước. Không đưa các thư mục này hoặc ZIP phục hồi vào bản nộp.

## Điều chỉnh kèm theo

- Viết README theo tính năng thực có và cách chạy trên máy mới.
- Chuyển `index.html` và `src/adas/three-sim.js` sang Three.js/GLTFLoader/OrbitControls cục bộ.
- Cập nhật hướng dẫn về ảnh kiểm tra và quy tắc bỏ qua file sinh ra.
- Giữ nguyên thuật toán điều khiển xe và ngưỡng ADAS.

## Kết quả kiểm tra sau dọn dẹp

- `npm test`: 74 kiểm tra đạt, không có lỗi.
- `node tools/regression_test.js`: đạt, gồm 3.000 lượt hồi quy và kiểm tra cảm biến/kịch bản.
- `python -B -m unittest vision_tests -v` trong `.venv-vision`: 5 kiểm tra đạt.
- Đối chiếu đường dẫn tĩnh trong HTML và import/fetch module: không thiếu file.
- Chưa chạy lại kiểm tra hình ảnh trong trình duyệt hoặc webcam vật lý trong đợt này.


## Cập nhật: gỡ tính năng nhận diện camera

Đã gỡ giao diện, backend, trọng số nhận diện và camera giám sát giao lộ. Các kết quả kiểm thử camera phía trên chỉ là lịch sử trước khi gỡ tính năng.

## Cập nhật ngày 25/11/2026

Đợt này chỉ loại bỏ tệp sinh ra và bản trùng, không thay đổi lõi mô phỏng, dataset, model đã train, tiểu luận hoặc giao diện:

- Xóa năm hồ sơ Chrome/Edge headless tạm, giải phóng khoảng 52 MB.
- Xóa `__pycache__` trong `tests/` và `tools/`.
- Xóa `train_collision_model_FIXED.ipynb` vì trùng SHA-256 với Notebook chuẩn.
- Xóa hai tài liệu 15 slide đã được prompt 10 slide thay thế.
- Xóa các ảnh ML trung gian/cũ; giữ `ML_TRAIN_COMPARISON.png` và bản SVG tái tạo.
- Xóa bản sao log/report ML trong thư mục slide; renderer đọc trực tiếp `train_model/training_report.json`.

Sau dọn dẹp, `npm run check:structure` đạt với 214 liên kết/import hợp lệ. Trước khi dọn, bộ kiểm thử đầy đủ đạt 107/107 Node.js và 8/8 Python; các thay đổi trong đợt này chỉ tác động tài liệu, cache và tệp trùng.
