# Nhật ký dựng báo cáo

## Ngày thực hiện

13/11/2026.

## Nguồn đã đọc

- Thư mục quy trình `F:\Quoc_Huy\Go\Agent\Agent_BaoCao`.
- Hướng dẫn Word và bố cục báo cáo trong `Agent_Word` và `methods`.
- Bản thảo nội dung: `docs/BAO_CAO_7_CHUONG.md`.
- Trạng thái tài liệu: `docs/bao-cao-agent/STATUS.md`.

## Công việc đã làm

1. Xác định thư mục `Agent_BaoCao` là bộ hướng dẫn, không có bản DOCX nguồn.
2. Dùng bản thảo 7 chương trong workspace làm nguồn nội dung chính.
3. Tạo script `tools/build_report_docx.js` để dựng lại báo cáo Word có thể chỉnh sửa.
4. Tạo bìa, mục lục dạng field Word, heading theo cấp, bảng, danh sách, khối mã, header và footer số trang.
5. Sinh file đầu ra `docs/bao-cao-agent/BaoCao_DoAn.docx`.

## Kiểm tra đã thực hiện

- Chạy thành công `node tools/build_report_docx.js`.
- File DOCX được tạo thành công, kích thước khoảng 25 KB.
- Nội dung nguồn được đọc bằng UTF-8 và giữ tiếng Việt.
- Chưa render bằng Microsoft Word trong môi trường này vì không có công cụ Word/LibreOffice khả dụng.
- Chạy lại `docs/bao-cao-agent/build_report.py` sau khi sửa vị trí caption bảng; PDF đầu ra có 31 trang và không có trang quá ngắn theo thống kê dựng.
- Kiểm tra render/contact sheet cho thấy Bảng 1.1 có caption ở dưới bảng; `layout_check.py` vẫn chưa chạy được do môi trường thiếu `pdfplumber`.

## Việc còn cần bổ sung

- Tên trường, khoa, giảng viên, thành viên nhóm, địa điểm và thời gian trên bìa vẫn là placeholder.
- Cần mở file bằng Microsoft Word, cập nhật mục lục, rồi kiểm tra ngắt trang/bảng/hình trước khi nộp chính thức.
- Không chạy lại các thực nghiệm hoặc kiểm thử dự án; số liệu trong báo cáo được giữ từ artifact hiện có.