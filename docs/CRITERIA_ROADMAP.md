# Kế hoạch hoàn thiện ba tiêu chí

Cập nhật ngày 27/10/2026. Không tự đánh dấu đạt khi chưa có bằng chứng.

## Bước 1 — Xác minh không trùng đề tài

Đã tạo mẫu đối chiếu bên dưới. Cần lấy danh sách đề tài/báo cáo các khóa trước từ giảng viên hoặc khoa; hiện dự án không có nguồn này.

| Năm/khóa | Tên và nguồn báo cáo | Bài toán/dataset/phương pháp cũ | Phần giao nhau | Đóng góp khác biệt có bằng chứng | Kết luận của giảng viên |
|---|---|---|---|---|---|
| Chưa cung cấp | Chưa cung cấp | Chưa xác minh | Chưa xác minh | Dự kiến: dataset và benchmark ADAS cho tình huống xe máy | Chờ đối chiếu |

Điều kiện hoàn thành: có tài liệu đối chiếu nội dung và xác nhận đề tài phù hợp quy định môn học. Đổi tên đề tài không thay thế kiểm tra trùng.

## Bước 2 — Xây dataset tái sử dụng

Đã thêm generator, dữ liệu lượt/frame, manifest/hash, chia tập theo seed, tài liệu schema và ba hướng tái sử dụng trong `datasets/README.md`. Đã bổ sung kiểm thử xuất/tái lập và nhãn kết thúc.

Cần làm tiếp: xác nhận quyền phát hành và giấy phép; benchmark học máy nếu cần mở rộng ngoài hai baseline vật lý đã triển khai; bổ sung kịch bản độc lập và cấu hình phân phối được tài liệu hóa; đánh giá thời gian/dung lượng khi tăng quy mô. Khả năng tăng số seed hiện có không thay thế đánh giá chất lượng hoặc đa dạng dữ liệu.

Điều kiện hoàn thành: người khác có thể tải/tạo lại dữ liệu, hiểu schema/quyền sử dụng và chứng minh tái sử dụng ít nhất hai bài toán theo yêu cầu giảng viên.

## Bước 3 — Chứng minh tính mới và giá trị ứng dụng

Giả thuyết nghiên cứu: dự báo chuyển động ngang, vùng đệm xe máy, thời gian xác nhận mục tiêu và BSW cho xe nhỏ có thể giảm va chạm, nhưng tăng can thiệp không cần thiết. Đây là giả thuyết trong môi trường mô phỏng, chưa phải kết luận mới so với lĩnh vực.

Đã thêm `tools/ablation.js`: so sánh off/base/vn và bốn biến thể bỏ từng nhóm cải tiến, cùng seed. Kết quả ở `docs/reports/ablation-results.json`; FCW/AEB tại passby chỉ là chỉ báo can thiệp không mong muốn, không phải tỷ lệ false positive theo sự kiện. Các biến thể có thể tương tác với nhau.

Cần làm tiếp theo thứ tự:

1. Tổng quan nghiên cứu liên quan và đề tài cũ: lập bảng so sánh bài toán, dữ liệu, phương pháp, đánh giá; xác định khoảng trống thực sự trước khi tuyên bố tính mới.
2. Đọc kết quả ablation theo từng kịch bản, báo cáo cả tác dụng và tác dụng phụ; bổ sung khoảng tin cậy trên chênh lệch ghép cặp theo seed, seed kiểm tra độc lập và khảo sát độ nhạy. Không chọn tham số trên tập test.
3. Thêm thí nghiệm cảm biến trễ/nhiễu vào báo cáo ablation, mở rộng miền tốc độ/mật độ và kịch bản giữ riêng. Chưa có bộ dữ liệu thực để hiệu chỉnh hành vi giao thông Việt Nam.
4. Kiểm chứng ứng dụng phù hợp: nhờ người dùng mục tiêu thực hiện tác vụ tạo/tái hiện tình huống, so sánh cấu hình và đọc kết quả; ghi thời gian, lỗi và phản hồi. Mục tiêu trước mắt là công cụ đào tạo/kiểm thử mô phỏng.

Nguồn tham khảo khởi đầu: NHTSA Automated Vehicle Safety — https://www.nhtsa.gov/vehicle-safety/automated-vehicle-safety ; SAE J3087_202504 — https://saemobilus.sae.org/standards/j3087_202504-automatic-emergency-braking-aeb-system-performance-testing . Hai nguồn cho bối cảnh ADAS/kiểm thử, chưa chứng minh đóng góp của dự án mới và chưa được dùng để tuyên bố mô phỏng tuân thủ tiêu chuẩn.

## Trạng thái chốt

- Không trùng: chờ danh sách khóa trước và đối chiếu.
- Dataset: đã triển khai nền tảng tái sử dụng; còn quyền phát hành và minh chứng sử dụng độc lập.
- Tính mới/xu hướng/ứng dụng: đã có hướng đóng góp và thí nghiệm ablation; còn tổng quan liên quan, kiểm chứng độc lập và đánh giá người dùng.

## Cập nhật sau đối chiếu và kiểm chứng ngày 27/10/2026

Phần “cần làm tiếp” phía trên mô tả trạng thái trước bước bổ sung này. Các phần đã được tiến hành tiếp:

- Quyền phát hành: đã có [hồ sơ nguồn gốc](DATASET_RIGHTS.md); người dùng trả lời “chưa rõ”, nên chưa cấp giấy phép và chưa xác nhận có quyền công bố.
- Nghiên cứu liên quan: đã có [bảng đối chiếu bảy nguồn](RELATED_WORK.md); nhiều thành phần có tiền lệ, chưa chứng minh thuật toán mới hoặc đóng góp duy nhất ở cấp lĩnh vực.
- Kiểm chứng nội bộ: đã chạy 16.800 lượt trên seed 10001–10200 và bốn điều kiện, có thống kê ghép cặp; đã kiểm tra riêng dataset bằng Python. [Báo cáo và giới hạn](INDEPENDENT_VALIDATION.md).
- Còn thiếu: quyền của bên sở hữu; đối chiếu đề tài khóa trước; người ngoài nhóm chạy giao thức; dữ liệu thực/công cụ khác hoặc baseline công bố để đánh giá ngoài bộ sinh hiện tại. Không đổi controller theo kết quả holdout này.

## Cập nhật benchmark tái sử dụng

Đã thêm reader theo episode, ví dụ đầu vào/nhãn và benchmark dự báo quỹ đạo xe máy với baseline vận tốc không đổi/giữ nguyên vị trí. Đã chạy dataset v1, báo cáo ADE/FDE ở 0,5/1 giây theo split/scenario/mode; có số cửa sổ thiếu tương lai bị loại. Năm kiểm thử liên quan (bốn test mới và exporter test) đạt. Đây là bằng chứng cùng dataset phục vụ đánh giá ADAS và dự báo quỹ đạo; chưa phải mô hình học máy huấn luyện hoặc xác nhận tổng quát hóa thực tế. Xem [giao thức và kết quả](TRAJECTORY_BENCHMARK.md).
## Cập nhật chất lượng và khả năng mở rộng

Đã hoàn thành báo cáo thống kê chất lượng/độ đa dạng v1 và phép đo xuất 200/500/1.000 seed. Có dữ liệu, số đo thời gian/dung lượng/RSS và hash đầu ra được giữ lại. Đã phát hiện giới hạn thiết kế: cùng seed lặp ba mode, chỉ một tốc độ ego ban đầu và bảy loại kịch bản. Xem [bằng chứng và giới hạn](DATASET_QUALITY_SCALE.md). Phần mở rộng số lượng đã có phép đo; tiếp theo là mở rộng miền tham số/họ tình huống, đánh giá ngoài phân phối và quyền phát hành, không tiếp tục coi tăng seed là đủ để đại diện giao thông thực.

## Cập nhật so sánh phương pháp cùng điều kiện

Đã chạy TTC 1D/2D + DRAC cạnh off/base/vn trong cùng động cơ/cảm biến/phanh, ghép seed và bốn điều kiện; lưu 28.000 lượt cùng nguồn tham khảo, phạm vi đơn giản hóa và thống kê ghép cặp. Có các nhóm vn kém hơn, nên chưa khẳng định thuật toán mới hoặc vượt hệ thống đã công bố. Xem [báo cáo so sánh](METHOD_COMPARISON.md). Tái lập đầy đủ một phương pháp công bố hoặc kiểm chứng trên dữ liệu/công cụ ngoài vẫn chưa hoàn thành.

## Cập nhật gói tái lập và lựa chọn giấy phép

Đã chuẩn bị runner ghi log/đối chiếu báo cáo, gói ZIP allowlist có inventory/hash và mẫu biên bản. Người dùng chọn CC BY 4.0 cho dataset, không yêu cầu chốt tên chủ sở hữu ở bước chuẩn bị; quyền cấp phép vẫn chưa xác minh. Chưa có người nhận nên chưa gửi và chưa có xác nhận bên thứ ba. Xem [hồ sơ và hướng dẫn](REPRODUCIBILITY.md). Chỉ đánh dấu ngoài nhóm đạt khi có lần chạy/biên bản thực tế của người được chỉ định, không dùng kết quả thử nội bộ thay thế.
