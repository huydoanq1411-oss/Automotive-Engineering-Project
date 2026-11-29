# Xác nhận quyền và phạm vi phát hành — mẫu chưa ký

**Chưa có hiệu lực cấp phép.** Người có quyền cần điền, xác nhận và dẫn bằng chứng; không điền “đã đồng ý” thay người khác. Quyết định máy đọc tương ứng nằm trong `rights-decision.json`.

## Người và căn cứ có thẩm quyền

- Chủ sở hữu dữ liệu: **chờ xác nhận**.
- Người đại diện và căn cứ đại diện: **chờ xác nhận**.
- Người đóng góp mã/dữ liệu, vai trò, phần đóng góp, bằng chứng đồng ý: **chờ xác nhận**.
- Quy định/thỏa thuận của trường, đơn vị tài trợ hoặc giao nhiệm vụ áp dụng: **chưa được cung cấp**. Nêu văn bản và kết luận cụ thể, không tự suy ra có/không có quyền.
- Nguồn các phần mã dùng lại, điều khoản công cụ AI nếu áp dụng, giấy phép và nghĩa vụ cần giữ: **chờ rà soát và xác nhận**.

## Phạm vi quyết định cần tách riêng

| Quyết định | Người có quyền điền | Bằng chứng/ngày |
|---|---|---|
| Cho phép người được chỉ định nhận bản mã/dữ liệu để kiểm tra riêng | Chưa xác nhận; ghi rõ người nhận, phạm vi và điều kiện | Chưa có |
| Cho phép phát hành công khai dataset v1 | Chưa xác nhận | Chưa có |
| Giấy phép dataset được chọn | Đã chọn CC BY 4.0; chưa xác minh quyền áp dụng | Chưa có |
| Giấy phép/phạm vi sử dụng mã nguồn được chọn | Chưa chọn, quyết định riêng với dataset | Chưa có |

Dataset v1 gồm `datasets/v1/episodes.csv`, `trajectories.jsonl`, `manifest.json`; nhận diện file theo hash trong manifest gốc. Nếu chốt quyền sau ngày sinh dữ liệu, thông báo mới phải ghi ngày có thật, không sửa như thể quyền đã được chốt trước đây. Mã hiện tại có thể khác mã đã tạo dataset, được nhận diện riêng bằng inventory của gói kiểm tra.

CC BY 4.0 cho phép chia sẻ và sửa đổi, kể cả thương mại, với yêu cầu ghi công/liên kết giấy phép/thông báo thay đổi. Chỉ bên có quyền mới có thể quyết định áp dụng; xem [FAQ Creative Commons](https://creativecommons.org/faq/#data) và [nội dung giấy phép](https://creativecommons.org/licenses/by/4.0/). Không dùng mẫu này để thay thế ý kiến hay sự chấp thuận chưa có.

## Ghi nhận quyết định thực tế

- Quyết định và phạm vi chính xác: **chưa có**.
- Người ký/xác nhận, ngày: **chưa có**.
- Tài liệu/e-mail/biên bản đồng ý được lưu ở đâu: **chưa có**.
- Thông báo ghi công khi phát hành: **chưa chốt**.
- Mọi phần bị loại khỏi giấy phép và lý do: **chưa chốt**.

Sau khi có bằng chứng: cập nhật hồ sơ quyết định, thông báo giấy phép với phạm vi rõ, tạo gói/inventory mới và kiểm tra lại. Không chỉ đổi cờ JSON sang true mà thiếu căn cứ.

## Cập nhật theo yêu cầu người dùng

Không yêu cầu điền/xác nhận tên chủ sở hữu ở bước chuẩn bị này. Người dùng đã chọn CC BY 4.0 cho dataset; chưa cung cấp xác nhận quyền của các thành phần và chưa chọn người nhận. Các trường mẫu phía trên là thông tin chưa được cung cấp, không phải yêu cầu người dùng phải tiếp tục điền trong phiên này và không tự chuyển thành xác nhận quyền. Xem `DATASET_LICENSE_SELECTION.md` và `rights-decision.json`.
