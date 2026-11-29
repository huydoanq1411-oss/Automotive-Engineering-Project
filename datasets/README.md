# Dataset mô phỏng ADAS và City

> `trajectories.jsonl` của mỗi phiên bản có dung lượng lớn và không được lưu trực tiếp trong GitHub. Repo vẫn giữ `episodes.csv`, `manifest.json` và công cụ xuất dữ liệu. Chạy `npm run dataset:export` cho ADAS; với City v6 chạy `node tools/export_city_dataset.js datasets/city-v6 50 20 6` để tái tạo dữ liệu quỹ đạo đầy đủ.

Dự án duy trì hai nguồn dữ liệu độc lập nhưng dùng chung schema episode/actor-frame:

- `v1`: 4.200 episode từ bảy kịch bản ADAS, 200 seed và ba chế độ `off/base/vn`.
- `city-v6`: 350 hành trình từ mô phỏng thành phố 3D, gồm 7 tình huống ADAS × 50 seed, ego và tối đa 12 phương tiện đường bộ gần nhất. Tạo bằng `node tools/export_city_dataset.js datasets/city-v6 50 20 6`.

Pipeline ML ghép hai nguồn ở thời điểm huấn luyện. Không trộn hoặc sửa dữ liệu gốc; `training_report.json` lưu hash từng nguồn. City v6 bao phủ `lead_brake`, `cutin`, `weave`, `passby`, `blind`, `squeeze` và `oncoming_edge`; tên scenario có tiền tố `city_` để truy vết nguồn.

## Dataset VN-ADAS v1

Bộ dữ liệu tổng hợp từ `src/adas/sim.js`, không phải dữ liệu thu thập ngoài đường. Phạm vi chỉ gồm nhánh kịch bản ADAS, không bao gồm thành phố 3D. Mục đích: đánh giá điều khiển, phân tích quỹ đạo và nghiên cứu dự báo va chạm trong mô phỏng.

## Tạo và mở rộng

Tại thư mục gốc dự án:

```powershell
node tools/export_dataset.js datasets/v1 200 6
node tools/export_dataset.js datasets/v2-1000 1000 6
```

Đối số lần lượt là thư mục mới, số seed bắt đầu từ 1, khoảng lấy mẫu theo bước mô phỏng. Công cụ từ chối thư mục đã tồn tại. Dataset mặc định có 7 kịch bản × 200 seed × 3 mode = 4.200 lượt; bước vật lý 1/60 s, lấy mẫu mỗi 6 bước (xấp xỉ 10 Hz), luôn ghi trạng thái đầu và cuối. Tăng seed làm tăng số biến thể trong miền tham số hiện tại, không tự tăng độ đa dạng của loại kịch bản. Công cụ ghi từng frame ra đĩa để hạn chế RAM; chạy tuần tự, chưa có xử lý phân tán. Lỗi giữa chừng có thể để lại thư mục chưa hoàn tất; chỉ dùng bộ có manifest hợp lệ và đủ file đúng hash.

## Định dạng

- `manifest.json`: phiên bản, SHA-256 của lõi và generator, cấu hình, seed, số lượt/frame, hash hai file dữ liệu. Thời điểm tạo là metadata và có thể khác giữa hai lần chạy; dữ liệu cùng cấu hình phải có cùng hash.
- `episodes.csv`: một dòng/lượt. `episode_id` ghép scenario-seed-mode; `scenario`, `mode`, `seed`, `split` xác định điều kiện chạy. `duration_s` là thời gian đến khi kết thúc; `collision` là 0/1; `impact_longitudinal_kmh` là max(0, vận tốc dọc ego − vật va chạm) đổi sang km/h, chỉ có ý nghĩa khi collision=1, không phải tốc độ va chạm tương đối 2D. `min_ttc_s` để trống khi vô hạn; `fcw_s`/`aeb_s` là tổng thời gian kích hoạt; `blocked_lane_changes` là số lần chặn đổi làn.
- `trajectories.jsonl`: một đối tượng JSON/frame. `episode_id`, `split`, `t_s`, `collision`, `fcw`, `aeb_level`, `bsw` (trái/phải), `ttc_s` (null khi vô hạn). `actors` chứa `actor_id` ổn định trong lượt, `type`, `x_m`, `y_m`, `vx_mps`, `vy_mps`, `acceleration_longitudinal_mps2`, `width_m`, `length_m`. Trục x ngang đường, y dọc đường, vị trí là tâm xe. Đây là trạng thái thật trong mô phỏng, không phải đầu ra cảm biến. Cảnh báo của bộ điều khiển được tính trong bước cập nhật, không phải nhãn nguy cơ độc lập tại frame.

Chia tập theo seed % 10: 0–6 train, 7–8 validation, 9 test. Với 200 seed, tỷ lệ là 70/20/10. Mọi scenario/mode của cùng seed cùng tập để tránh rò rỉ giữa các biến thể. Không chia ngẫu nhiên theo frame. Tập test này chưa đánh giá kịch bản chưa từng thấy; khi nghiên cứu tổng quát hóa cần giữ riêng cả loại kịch bản hoặc miền tham số.

## Ba cách tái sử dụng

1. So sánh ADAS: ghép cùng scenario+seed giữa off/base/vn, đo va chạm và thời gian kích hoạt; dùng passby kiểm tra can thiệp không mong muốn.
2. Dự báo quỹ đạo: dùng cửa sổ quá khứ của vị trí/vận tốc để dự báo vị trí tương lai; không cho cửa sổ vượt qua episode hoặc biên chia tập. Chỉ dùng cửa sổ có đủ thời gian tương lai, báo cáo ảnh hưởng của việc lượt va chạm kết thúc sớm.
3. Dự báo va chạm: nhãn va chạm trong H giây tiếp theo suy từ frame kết thúc có collision=true; loại cửa sổ bị kiểm duyệt thiếu H giây mà không có va chạm. Không đưa collision tương lai, kết quả cuối lượt hoặc cảnh báo của controller vào đầu vào nếu chúng gây rò rỉ nhãn. Nhãn phụ thuộc chính sách điều khiển và không biểu thị nguy cơ phản thực tế nếu không phanh.

Đã triển khai benchmark dự báo quỹ đạo với hai baseline vật lý (không huấn luyện), ví dụ đọc dữ liệu và metric ADE/FDE. Xem [benchmark và ví dụ](../docs/TRAJECTORY_BENCHMARK.md), [kết quả](../docs/reports/trajectory-benchmark.json). Đã bổ sung [huấn luyện ML dự báo va chạm](../docs/ML_COLLISION.md) trên mode off, có so sánh TTC 2D và báo cáo giao diện `ml.html`.

## Chất lượng, quyền sử dụng và giới hạn

Kiểm thử `tests/dataset.test.js` kiểm tra hash, tái lập, chia tập, frame kết thúc và đối chiếu nhãn với lõi mô phỏng. Kết quả kiểm tra kỹ thuật không xác nhận phân phối giống giao thông Việt Nam thực.

Chưa xác lập giấy phép phát hành dataset/mã nguồn: chủ sở hữu cần xác nhận quyền và chọn giấy phép trước khi công bố. Dataset không chứa model/texture 3D hoặc hình ảnh cá nhân. Giấy phép tài nguyên 3D vẫn quản lý riêng. Không coi file tổng hợp lịch sử `docs/reports/baseline_summary.md` là dataset gốc; bộ v1 được sinh mới từ lõi hiện tại với cấu hình trong manifest.

## Hồ sơ rà soát bổ sung ngày 27/10/2026

[Hồ sơ quyền phát hành](../docs/DATASET_RIGHTS.md): người dùng hiện chưa rõ quyền sở hữu/phát hành, nên **chưa áp dụng giấy phép**. [Đối chiếu nghiên cứu](../docs/RELATED_WORK.md) làm rõ các tiền lệ và phạm vi đóng góp. [Kiểm chứng dữ liệu và seed tách biệt](../docs/INDEPENDENT_VALIDATION.md) ghi kết quả kiểm tra Python độc lập với mã lõi và giới hạn kiểm chứng nội bộ; chưa có xác nhận từ bên thứ ba.

## Đánh giá chất lượng và scale up đã thực hiện

Đã kiểm tra phân bố, trường dữ liệu/nhãn, mẫu trùng và tính nhất quán; đã đo xuất 200/500/1.000 seed bằng worker riêng. Có **1.400 trạng thái đầu khác nhau** trong 4.200 lượt v1 do thiết kế so sánh ba mode; không phát hiện trùng chính xác xuyên tập theo chữ ký đã triển khai. Bộ 1.000 seed gồm **21.000 lượt**, khoảng **1,494 GB**, xuất trong **39,98 s** với peak RSS **280,3 MiB** ở lần đo trên máy hiện tại. Dữ liệu scale được giữ trong `.local-artifacts/dataset-scale/`, không đưa vào bản mã nguồn.

[Giao thức và giới hạn](../docs/DATASET_QUALITY_SCALE.md), [báo cáo chất lượng](../docs/reports/dataset-quality.json), [báo cáo scale](../docs/reports/dataset-scale.json). Tăng seed chỉ tăng số mẫu trong miền hiện tại; chưa thêm họ tình huống, thời tiết hay dữ liệu thực. Hashing của exporter đã chuyển sang đọc khối; định dạng và dữ liệu v1 không đổi.

## Gói tái lập ngoài nhóm

Đã chọn CC BY 4.0 theo yêu cầu người dùng, quyền cấp phép chưa xác minh và chưa có người nhận. Đã chuẩn bị [hướng dẫn/gói kiểm tra cục bộ và biên bản](../docs/REPRODUCIBILITY.md); chưa chuyển gói hoặc xác nhận tái lập bên thứ ba. Chạy máy nội bộ thành công không đổi trạng thái quyền hay thay thế xác nhận của người khác.



