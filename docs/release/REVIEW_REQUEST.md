# Thư mời tái lập — bản nháp, chưa gửi

**Người nhận:** chờ người dùng chỉ định. **Kênh gửi:** chưa có. **Quyền chuyển giao bản mã/dữ liệu:** chưa xác nhận.

Chào [tên người kiểm tra],

Nhóm đang hoàn thiện đề tài mô phỏng tương tác ô tô–xe máy và muốn nhờ bạn kiểm tra khả năng tái lập trên máy của bạn. Nếu bạn không tham gia xây dựng mã/cấu hình, vui lòng ghi rõ quan hệ với nhóm trong biên bản. Kết quả không đạt hoặc sai lệch cũng cần được báo cáo đầy đủ.

Sau khi quyền chia sẻ riêng được bên có quyền xác nhận, gói nhận sẽ chứa dataset v1, mã và giao thức đóng băng, báo cáo tham chiếu cùng inventory SHA-256. Không cần GPU, trình duyệt hoặc dịch vụ ngoài để chạy phần tái lập Node.js; dùng Node.js 22 trở lên. Python 3 chỉ cần nếu chạy thêm auditor độc lập.

Đề nghị bạn:

1. Kiểm tra hash ZIP và inventory sau giải nén.
2. Chạy `node tools/run_reproduction.js` tại thư mục gói; chọn thư mục kết quả mới nếu đã chạy trước đó.
3. Gửi lại `run.json`, log và các báo cáo sinh mới; điền `REPRODUCTION_RECORD.md` bằng thông tin/ngày chạy thực tế, kết luận và các sai lệch.
4. Không sửa baseline/tham số để khớp kết quả; nếu cần sửa môi trường/mã, lưu rõ thay đổi và chạy thành một lần riêng.

Phạm vi đề nghị là tái lập dataset/benchmark trong mô phỏng; không yêu cầu xác nhận an toàn xe thật, tính mới thuật toán hoặc quyền sở hữu của nhóm. Chạy chương trình thành công chưa tự tạo xác nhận bên thứ ba; cần biên bản của chính bạn.

Cảm ơn bạn.

**Người gửi và thông tin liên hệ:** chờ điền. Không có tin nhắn nào được gửi từ mẫu này.
