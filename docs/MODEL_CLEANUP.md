# Bộ model sau khi sắp xếp thành phố

Đợt nhập có 466 GLB, gồm 139 bản sao trùng nội dung và một số file `copy` thực sự
là model khác. Bộ hoạt động hiện giữ 49 GLB, khoảng 5,28 MB, thay cho khoảng 27,12 MB.
Ba model xưởng được sao chép sang tên rõ nghĩa, giữ nguyên SHA-256, rồi xóa tên cũ.
Tổng số đường dẫn được xóa là 420 (gồm các tên cũ của ba model xưởng).

`assets/city-assets.json` là danh mục được dùng để tải model và cấu hình xe/nhà. Những
tài nguyên của ADAS cũ (`sedan`, `sedan-sports`, `motorcycle`) vẫn được giữ lại.

Đã loại khỏi thư mục hoạt động các bản sao, xe kart/đua giả tưởng, phụ tùng rời,
đường/ray dốc hoặc hỏng chưa có hỗ trợ vật lý, biến thể tòa nhà và tàu không được
dùng. Không xóa nguồn mô phỏng, dữ liệu đánh giá, Camera AI hoặc môi trường Python.

Kiểm tra trước khi xóa gồm hash GLB, bảng màu, tham chiếu từ các trang khác và bản
lưu tương ứng. Danh sách đầy đủ, kích thước và lý do nằm trong
[model-cleanup-report.json](model-cleanup-report.json).

Bản phục hồi nằm tại `.vision-cache/model-cleanup-backup.zip` (thư mục được gitignore).
Có thể mở ZIP để lấy lại một model hoặc giải nén ra một thư mục riêng:

```powershell
Expand-Archive -LiteralPath .\.vision-cache\model-cleanup-backup.zip -DestinationPath .\.vision-cache\model-restore
```

Không cần phục hồi để chạy ứng dụng. Khi thêm model mới, bổ sung danh mục/palette
và kiểm tra trước khi chạy lại công cụ dọn; không coi mọi file tên `copy` là trùng.
