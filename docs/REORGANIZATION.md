# Biên bản gộp tài liệu và sắp xếp thư mục

Ngày 27/10/2026.

## Phạm vi

- Gộp nội dung tổng quan và hướng dẫn vào `README.md`; bỏ `DE_TAI_TONG_QUAN.md` sau khi chuyển nội dung. Giữ một bộ vấn đề, mục tiêu, kiến trúc và workflow; giữ lịch sử, lệnh chạy và các liên kết chuyên sâu.
- `src/city/`: nhóm thành phố và CSS. `src/adas/`: lõi kịch bản, vẽ 2D/3D. `src/compare/`: logic và CSS so sánh.
- `assets/`: model, texture, giấy phép, Three.js và danh mục tài nguyên.
- `tools/`: tập trung dev server, batch, hồi quy, thực nghiệm và công cụ dataset/kiểm tra.
- `docs/reports/`: kết quả thực nghiệm, baseline và manifest sắp xếp. Các hồ sơ có mục đích riêng vẫn giữ trong `docs/`.
- `backups/`: ZIP phục hồi cũ. Giữ nguyên môi trường Python/cache và bỏ qua khi đóng gói.
- Giữ ba HTML ở gốc để URL truy cập không đổi.

Danh sách trước/sau: [manifest](reports/reorganization-manifest.json).

## Khởi động và kiểm tra

`npm run dev` hoặc `npm start` chạy HTTP server bằng thư viện chuẩn Node.js, mặc định `127.0.0.1:8765`. Không cần `npm install` hoặc Python để khởi động. Có thể đổi cổng với `npm run dev -- --port 8766`. Đây là server phát triển tĩnh; sửa mã rồi tải lại trang, chưa có hot reload.

Server chỉ phục vụ ba HTML và tài nguyên trong `src/`, `assets/`; hỗ trợ MIME của JS/CSS/JSON/GLB/ảnh. `npm test` chỉ chọn các file `tests/*.test.js`; batch/hồi quy được chạy riêng, không tự chạy như test do tên file nữa. Do đó số test trong npm có thể khác báo cáo cũ dù không bỏ test nào trong `tests/`.

Đã cập nhật import/require/fetch, đường dẫn model/CSS, Node tests, công cụ model và liên kết Markdown. Chạy `npm run check:structure` để rà lại đường dẫn tĩnh trong các nhóm file này. Kiểm tra tài nguyên động còn được thực hiện bằng asset tests và trình duyệt.

## Bảo toàn dữ liệu và nguồn gốc

Dataset v1, manifest v1 và nội dung các báo cáo thực nghiệm JSON cũ được giữ nguyên. Lõi `src/adas/sim.js` không đổi byte. Generator/runner có thay đổi chuỗi đường dẫn, vì vậy hash nguồn trong báo cáo cũ vẫn thuộc phiên bản trước khi sắp xếp; không chỉnh metadata lịch sử để làm như báo cáo được sinh bởi nguồn mới. Khi chạy thực nghiệm mới, chọn tên file báo cáo mới.

## Kết quả kiểm tra

- `npm run dev`: khởi động thành công tại `http://127.0.0.1:8765`.
- Trình duyệt: cả ba trang tải được; trang ADAS có lõi và dựng 3D; trang so sánh tạm dừng được; thành phố tải **49 model**, có **44 xe nền**, bắt đầu hành trình được. Không có lỗi JavaScript hoặc HTTP 4xx/5xx trong lượt kiểm tra.
- Dev server test: đạt; kiểm tra HTML/JS/CSS/JSON/GLB, HEAD, file không tồn tại và các đường dẫn không được phục vụ.
- Hồi quy ADAS: đạt 3.000 lượt tham chiếu và kiểm tra cấu hình/cảm biến/kịch bản bổ sung.
- Dataset auditor: đạt **4.200 lượt, 383.405 frame**; manifest/dữ liệu giữ hash. Ba unittest của auditor Python đạt.
- Lượt chạy toàn bộ Node tests sau di chuyển: **81/82 đạt, 1 lỗi** (chưa bao gồm test dev server được thêm và chạy riêng sau khi lượt này bắt đầu). Test dev server riêng **1/1 đạt**. Lỗi trạng thái `red-light` thay `rail-queue` trong test thành phố lúc 00:24 đã có từ trước và vẫn tái hiện. Không chỉnh thuật toán để che lỗi trong đợt sắp xếp này.
