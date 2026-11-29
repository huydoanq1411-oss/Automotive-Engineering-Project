# Hồ sơ phát hành và hướng dẫn tái lập ngoài nhóm

Ngày 27/10/2026. **Quyền phát hành/chuyển gói: chưa xác nhận. Người ngoài nhóm chạy lại: chưa có.** Hồ sơ và gói cục bộ chỉ là công tác chuẩn bị, không có thông báo cấp phép hoặc tin nhắn đã gửi.

## 1. Hồ sơ cần chốt bởi người có quyền

- [Quyết định quyền dạng JSON](release/rights-decision.json): trạng thái pending, chưa có chủ sở hữu/giấy phép hoặc quyền chuyển riêng/công bố.
- [Mẫu xác nhận của chủ sở hữu](release/OWNER_CONFIRMATION.md): xác nhận căn cứ quyền, sự đồng ý của các bên liên quan và tách quyền cho người kiểm tra nhận gói khỏi quyền phát hành công khai. CC BY 4.0 cho dataset chỉ là đề xuất; mã nguồn cần quyết định riêng.
- [Hồ sơ nguồn gốc](DATASET_RIGHTS.md): các bằng chứng kỹ thuật đã có và nguồn quyền còn thiếu.
- [Thư mời nháp](release/REVIEW_REQUEST.md): chưa có người nhận/kênh và chưa gửi.
- [Biên bản ngoài nhóm](release/REPRODUCTION_RECORD.md): để người chạy thật điền, không ký thay.

Chỉ cập nhật trạng thái đã chốt khi có tên/căn cứ của người có quyền, phạm vi quyết định, ngày xác nhận và bằng chứng thực tế. Không cấp phép hồi tố bằng cách sửa manifest v1 hoặc suy ra quyền từ việc người dùng có mã trên máy. Việc chuẩn bị ZIP không có nghĩa là đã được phép chuyển ZIP.

## 2. Nội dung gói kiểm tra cục bộ

Công cụ `tools/prepare_review_package.py` tạo ZIP theo allowlist, gồm lõi ADAS, công cụ/kiểm thử cần thiết, dataset v1, báo cáo tham chiếu, giao thức và hồ sơ quyền/tái lập. Gói là **tập con cho tái lập ADAS/dataset**, không phải toàn bộ ứng dụng: không có giao diện thành phố, model/Three.js, môi trường Python, cache, backup, dữ liệu scale 2,54 GB hay log nội bộ của người chuẩn bị.

ZIP có inventory SHA-256 theo từng file; sidecar SHA-256 của ZIP và biên bản chuẩn bị được ghi riêng. Người nhận phải đối chiếu SHA-256 ZIP với giá trị nhận qua kênh đã được xác nhận trước khi tin inventory bên trong. Hash chứng minh tính toàn vẹn tương đối với giá trị đã nhận, không chứng minh quyền sở hữu hay danh tính.

Mặc định đầu ra ở `.local-artifacts/review-package/`, thư mục đã có thì công cụ từ chối ghi đè. Chạy tạo gói mới trên máy chuẩn bị bằng:

```powershell
python -B tools/prepare_review_package.py .local-artifacts/review-package-new
```

Máy hiện tại dùng `.\.venv\Scripts\python.exe` thay `python`. Python chỉ cần để chuẩn bị ZIP hoặc chạy auditor; pipeline tái lập chính chỉ cần Node.js 22 trở lên, không cài npm package.

## 3. Người kiểm tra thực hiện sau khi được phép nhận gói

1. Tải/nhận gói qua kênh đã thống nhất, kiểm SHA-256, giải nén vào thư mục mới trên máy của mình. Lưu ZIP và file SHA-256 gốc.
2. Đọc `REVIEW_README.md`, hồ sơ quyền và phạm vi được phép; không suy ra quyền công bố hoặc phân phối lại từ việc được nhận gói.
3. Tại thư mục giải nén, chạy:

```powershell
node --version
node tools/run_reproduction.js
```

Có thể chọn thư mục kết quả mới:

```powershell
node tools/run_reproduction.js .local-artifacts/reproduction-attempt-2
```

Runner tự kiểm inventory trước và sau, chạy test ADAS/dataset, hồi quy, chất lượng, benchmark quỹ đạo, holdout và so sánh phương pháp. Mọi bước có log/exit code; các trường kết quả được chỉ định được so với tham chiếu với sai số số học tương đối 1e-9. Chỉ có `machine_status=passed` nếu tất cả lệnh và phép đối chiếu đạt. Nếu thiếu inventory trong workspace, runner ghi rõ không có inventory; gói chuẩn bị phải có inventory.

Báo cáo lịch sử có thể chứa hash nguồn phiên bản cũ, nên không so toàn bộ JSON như thể đều được sinh từ mã mới. Runner giữ hash của cả báo cáo cũ/mới, chỉ so những trường được liệt kê rõ: số lượt, cấu hình/giao thức khi phù hợp, chỉ số, phân bố, seed và kết quả từng lượt. Metadata nguồn không bị ghi đè hoặc coi là giống nhau nếu khác.

4. Tùy chọn chạy kiểm tra Python riêng:

```powershell
python -B tools/audit_dataset.py datasets/v1 .local-artifacts/reproduction/python-audit.json
python -B -m unittest discover -s tests -p test_dataset_audit.py -v
```

Nếu không có Python hoặc bỏ qua, ghi rõ trong biên bản; không coi bước này đã đạt chỉ vì Node pipeline đạt.

5. Điền [biên bản](release/REPRODUCTION_RECORD.md) với ngày/máy/phiên bản thực, quan hệ với nhóm, hash, lệnh, kết quả và sai lệch. Gửi lại `run.json`, mọi log và báo cáo được sinh, cùng biên bản do chính người chạy xác nhận. Không sửa tham số để khớp rồi giấu lần thất bại.

`identity_status` luôn ghi chưa xác minh người ngoài nhóm: runner không tự nhận diện người chạy hay tự chứng nhận tính độc lập. Người nhận tự xác nhận bằng biên bản; nhóm lưu bằng chứng có thật trước khi đổi trạng thái kiểm chứng ngoài nhóm.

## 4. Thử nội bộ trước bàn giao

Đã chạy pipeline trên workspace hiện tại: 42 kiểm thử ADAS/dataset đạt, hồi quy tham chiếu đạt, bốn báo cáo tái sinh (chất lượng/quỹ đạo/holdout/phương pháp) khớp các trường đã chỉ định. Log và `run.json` giữ tại `.local-artifacts/reproduction-internal/`.

Lần thử trên máy chuẩn bị không đáp ứng điều kiện “người ngoài nhóm chạy lại trên máy khác”. Không đưa log này vào mục xác nhận bên thứ ba. Bản gói còn được kiểm ZIP/inventory và kiểm tra đường chạy từ bản giải nén riêng trước khi kết thúc chuẩn bị.

## 5. Trạng thái cần tiếp tục

- Cần chủ sở hữu thực sự xác nhận quyền, căn cứ và giấy phép; không có đủ thông tin để chốt thay.
- Cần chỉ định người kiểm tra/kênh liên hệ và quyền chuyển gói; chưa liên hệ ai.
- Cần người ngoài nhóm thực sự chạy rồi cung cấp log/biên bản; chưa được đánh dấu hoàn thành.

Sau khi có xác nhận quyền, cập nhật hồ sơ có dẫn bằng chứng và tạo gói mới để không dùng gói đóng băng còn ghi pending. Phát hành công khai là bước riêng, không tự động thực hiện khi có một biên bản tái lập đạt.
