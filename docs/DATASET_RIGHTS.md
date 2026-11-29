# Hồ sơ nguồn gốc và quyền phát hành dataset

Ngày rà soát: 27/10/2026. **Kết luận hiện tại: CHƯA XÁC NHẬN quyền phát hành.** Khi được hỏi về quyền sở hữu, người dùng trả lời “chưa rõ”. Hồ sơ này không cấp giấy phép và không đại diện cho sự chấp thuận của đồng tác giả, nhà trường hoặc đơn vị tài trợ.

## Phạm vi được rà soát

Chỉ bộ `datasets/v1/episodes.csv`, `trajectories.jsonl` và `manifest.json`. Chuỗi sinh trực tiếp là `tools/export_dataset.js` → `src/adas/sim.js`; exporter dùng fs/path/crypto của Node.js. Lõi hiện đọc trạng thái do thuật toán tạo bằng seed, không đọc camera, bản ghi xe thực hoặc dataset bên ngoài. Đây là nhận định từ mã nguồn hiện có, không phải xác nhận tác giả gốc của mã/thuật toán.

| Thành phần | Bằng chứng có thể kiểm tra | Kết luận được phép rút ra |
|---|---|---|
| Dữ liệu số v1 | Hash file và hash generator/lõi trong manifest; script sinh và tài liệu schema | Xác định được chuỗi tạo dữ liệu hiện tại; chưa chứng minh quyền của người cung cấp mã |
| `src/adas/sim.js` và exporter | Có mã nguồn cục bộ; không tìm thấy giấy phép gốc cấp cho toàn dự án hoặc giấy chuyển giao quyền | Cần tác giả/chủ sở hữu xác nhận nguồn gốc, phần sử dụng lại và điều kiện công bố |
| Mã/đóng góp từ công cụ AI | Chưa có bảng kê đóng góp và điều khoản áp dụng được lưu trong hồ sơ | Người sở hữu dự án cần kiểm tra điều khoản và quyền của các phần sử dụng lại; không suy ra quyền chỉ từ việc file có trên máy |
| Three.js | `assets/vendor/three/LICENSE` ghi MIT; không được exporter/lõi dùng để sinh dữ liệu số | Giấy phép thư viện được quản lý riêng; không cấp quyền thay chủ sở hữu dataset |
| Model/texture Kenney | Các file `assets/models/Textures/*license.txt` ghi CC0 | Không có model, texture hoặc ảnh render trong dataset số v1; công bố cả ứng dụng cần giữ hồ sơ tài nguyên riêng |
| Dữ liệu cá nhân/bên thứ ba | Trong chuỗi sinh đã xem không có đầu vào camera hoặc dữ liệu giao thông thực | Không thấy đầu vào đó trong v1; chưa thay thế rà soát toàn bộ lịch sử nguồn mã |
| Đồng tác giả, trường, tài trợ | Chưa có thỏa thuận hoặc quy định được cung cấp | Chưa xác định người có thẩm quyền cấp phép |

Không có kho Git tại workspace để truy ngược lịch sử tác giả. `package.json` ghi `private: true`; đây là cấu hình package, không phải bằng chứng cấp hay từ chối quyền dataset.

## Hồ sơ cần hoàn tất

1. Điền tên người/đơn vị sở hữu và danh sách người đóng góp; ghi ai tạo `src/adas/sim.js`, ai sửa, có sao chép mã ngoài hay không, nguồn và giấy phép tương ứng. Lưu bằng chứng có thật, không ký thay.
2. Kiểm tra quy định sở hữu trí tuệ/đồ án hoặc hợp đồng áp dụng; xin xác nhận từ trường/đơn vị nếu văn bản yêu cầu. Hiện chưa có văn bản để kết luận trường có hay không có quyền.
3. Đối chiếu đồng ý của mọi bên có quyền; giải quyết phần nguồn chưa rõ trước khi chốt giấy phép.
4. Sau khi quyền đã rõ, chủ sở hữu lựa chọn giấy phép cho dataset. **CC BY 4.0 đã được người dùng lựa chọn; quyền cấp phép chưa được xác minh**, chưa có hiệu lực trong dự án. Mã nguồn cần quyết định giấy phép riêng.
5. Khi chốt, bổ sung thông báo cấp phép nêu rõ phạm vi/tác giả/ngày/phiên bản, cập nhật metadata quyền và lưu bản phát hành có hash. Không viết lại các file số v1 chỉ để làm như giấy phép đã có từ trước.

Creative Commons yêu cầu người cấp phép bảo đảm có các quyền cần thiết trước khi áp dụng công cụ CC cho cơ sở dữ liệu; xem [FAQ về dữ liệu và cơ sở dữ liệu](https://creativecommons.org/faq/#data). [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) cho phép chia sẻ và sửa đổi, kể cả thương mại, với yêu cầu ghi công, liên kết giấy phép và thông báo sửa đổi. Do đó việc chọn giấy phép phải là quyết định có hiểu biết của bên có quyền.

## Mẫu ghi nhận để chủ sở hữu hoàn tất — CHƯA KÝ, CHƯA CẤP PHÉP

- Chủ sở hữu/người đại diện: **chưa xác định**.
- Đồng tác giả và bằng chứng đồng ý: **chưa cung cấp**.
- Nguồn gốc mã sinh dữ liệu và các thành phần sử dụng lại: **chưa xác nhận đầy đủ**.
- Văn bản/quy định trường hoặc đơn vị áp dụng: **chưa cung cấp**.
- Phiên bản/phạm vi dự kiến: `vn-adas-synthetic` v1, ba file trong `datasets/v1`.
- Giấy phép được chủ sở hữu chọn: **đã chọn CC BY 4.0**; chưa xác minh quyền áp dụng.
- Người xác nhận, ngày và liên kết bằng chứng: **chờ hoàn tất**.
- Trạng thái phát hành công khai: **chưa được xác nhận**.

## Ghi nhận lựa chọn mới của người dùng

Đã chọn CC BY 4.0 cho dataset, không yêu cầu chốt tên chủ sở hữu ở bước chuẩn bị, chưa chọn người ngoài nhóm nhận gói. Xem [ghi nhận lựa chọn](release/DATASET_LICENSE_SELECTION.md). Không tiếp tục yêu cầu tên trong phiên này; hồ sơ vẫn phân biệt lựa chọn giấy phép với quyền cấp phép chưa xác minh. Chưa liên hệ hoặc gửi file cho ai.
