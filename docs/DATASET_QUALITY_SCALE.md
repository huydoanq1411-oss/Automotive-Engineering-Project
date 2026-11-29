# Chất lượng, độ đa dạng và khả năng mở rộng dataset

Đo ngày 27/10/2026. Nguồn: dataset v1 và exporter hiện tại. Không thay đổi dữ liệu/manifest v1 hoặc lõi mô phỏng. Kết quả là bằng chứng kỹ thuật trên máy hiện tại, không phải đánh giá dữ liệu giao thông thực.

## Cách chạy lại

Node.js 22 trở lên, không thêm package. Chọn tên báo cáo/thư mục mới vì công cụ không ghi đè:

```powershell
npm run dataset:quality -- datasets/v1 docs/reports/dataset-quality-repeat.json
npm run benchmark:scale -- docs/reports/dataset-scale-repeat.json .local-artifacts/dataset-scale-repeat
node --test tests/dataset-quality.test.js tests/dataset-scale.test.js tests/dataset.test.js tests/trajectory.test.js
```

`dataset:quality` mặc định kiểm tra v1 và ghi `docs/reports/dataset-quality.json`, file đã có nên lần chạy tiếp cần dùng tên mới. `benchmark:scale` mặc định ghi `docs/reports/dataset-scale.json`, giữ dữ liệu tại `.local-artifacts/dataset-scale`, cả hai cũng đã tồn tại. Các dataset scale giữ lại khoảng 2,54 GB, được gitignore; bản báo cáo nhỏ vẫn lưu trong `docs/reports/`. Cần ít nhất 4 GB trống tại ổ workspace trước khi đo mặc định. Nếu chọn thư mục ở ổ khác, cần tự kiểm tra thêm dung lượng ổ đó.

## 1. Chất lượng kỹ thuật v1

[Báo cáo chất lượng JSON](reports/dataset-quality.json) chứa cấu hình, hash, phân bố và các nhóm chi tiết. Reader kiểm tra hash, seed/split, frame tăng theo thời gian và các giá trị trạng thái bắt buộc. Công cụ chất lượng kiểm tra thêm:

- Đủ lưới scenario × seed × mode; frame đầu/cuối, thời gian cuối khớp CSV và số lượt/frame khớp manifest.
- Giá trị bắt buộc hợp lệ, kích thước xe dương, ID actor ổn định; trạng thái FCW/AEB/BSW và nhãn va chạm đúng dạng.
- Thời gian FCW/AEB trong khoảng độ dài lượt; không có frame sau frame va chạm; nhãn va chạm khớp hình học hộp xe tại frame lưu.
- Khoảng lấy mẫu đúng; chấp nhận khoảng cuối ngắn hơn khi kết thúc giữa hai mốc lấy mẫu.
- `ttc_s=null` và `min_ttc_s` trống là mã biểu diễn TTC vô hạn/không có, không tự tính là dữ liệu thiếu.

Kết quả: **4.200 lượt, 383.405 frame, 1.296.293 bản ghi actor-frame**, chưa phát hiện lỗi theo các kiểm tra đã triển khai. Có **1.514 lượt va chạm (36,05%)** và **2.686 lượt không va chạm (63,95%)**. Tỷ lệ gộp này chỉ mô tả bộ dữ liệu, không đo hiệu quả một mode.

Mỗi kịch bản có 600 lượt; mỗi mode có 1.400 lượt. Train/validation/test lần lượt **2.940/840/420 lượt**. Cân bằng số lượt theo kịch bản không đồng nghĩa cân bằng nhãn va chạm, số actor hoặc số frame.

## 2. Độ đa dạng và mẫu trùng

| Thuộc tính | Bằng chứng hiện tại | Giới hạn |
|---|---|---|
| Loại tình huống | 7 kịch bản | Chưa có họ kịch bản mới ngoài bảy loại đã thiết kế |
| Điều khiển | off/base/vn | Cùng seed là thí nghiệm ghép cặp, không phải ba mẫu đầu vào độc lập |
| Trạng thái đầu | **1.400 chữ ký trạng thái khác nhau**, mỗi trạng thái lặp ba mode | Không gọi 4.200 lượt là 4.200 đầu vào độc lập |
| Quỹ đạo vật lý | **3.226 chữ ký khác nhau**, 974 lượt trùng quỹ đạo ngoài bản đầu | Hai mode có thể tạo cùng chuyển động dù khác cảnh báo |
| Mẫu trùng xuyên tập | **0 nhóm trùng chính xác** trong các chữ ký đã kiểm tra | Không kiểm near-duplicate; chữ ký có phân nhóm theo scenario, không kết luận toàn bộ kiểu rò rỉ đều bằng 0 |
| Tốc độ ego ban đầu | Chỉ **50,04 km/h** thực tế từ 13,9 m/s; cấu hình danh nghĩa 50 km/h | Chưa đa dạng tốc độ khởi đầu trong v1 |
| Tốc độ xe máy ban đầu | Khoảng **21,60–58,31 km/h** | Dải tham số do bộ sinh quy định, chưa hiệu chỉnh theo dữ liệu thực |
| Số actor ban đầu | 2, 3, 5 hoặc 6, gồm cả ego | Mật độ chỉ có các mức do kịch bản mặc định tạo |
| Thời gian lượt | Khoảng **1,85–12 giây** | Va chạm làm kết thúc sớm, giảm nhãn tương lai ở đoạn nguy hiểm |
| Quan sát và môi trường | Ground truth mô phỏng, thông số cảm biến mặc định | Chưa có hình ảnh thật, người đi bộ, thay đổi thời tiết hoặc hiệu chỉnh địa lý Việt Nam |

Chữ ký trùng đầu vào lấy scenario + ID/type/vị trí/vận tốc/kích thước actor; bỏ seed/mode/split. Chữ ký quỹ đạo thêm thời gian và chuỗi trạng thái, không so cảnh báo. So khớp chính xác bằng SHA-256, không làm tròn số. Không phát hiện trùng giữa các seed khác nhau trong phạm vi chữ ký này. Công cụ báo lỗi nếu phát hiện chữ ký trùng xuyên tập.

Thống kê vị trí/vận tốc theo actor-frame nằm trong JSON. Ví dụ tâm actor có x khoảng −0,79 đến 8,41 m; đây là quan sát cần lưu ý khi đánh giá hành vi ngang, không tự coi là lỗi thiếu dữ liệu hoặc bằng chứng xe luôn nằm trọn trong đường. Kiểm tra toàn vẹn dữ liệu không thay thế kiểm chứng tính đúng của mô hình vật lý.

## 3. Thí nghiệm scale up thực tế

[Báo cáo scale JSON](reports/dataset-scale.json) lưu cấu hình môi trường, hash exporter/lõi, thời gian, RSS đỉnh và hash đầu ra. Các lần xuất dùng cùng 7 kịch bản, 3 mode và khoảng lấy mẫu 6 bước, seed từ 1 đến N.

Mỗi kích thước chạy **một lần**, trong tiến trình Node mới, theo thứ tự 200 → 500 → 1.000, không chạy song song. Thời gian tạo bao gồm mô phỏng, ghi file và tính hash/manifest. Thời gian đọc lại xác minh hash được ghi riêng. Dung lượng tính ba file dataset, không gồm `performance.json`. Bộ nhớ là **peak RSS của worker qua cả tạo và xác minh**, không gồm tiến trình cha.

| Seed | Lượt | Dung lượng MB (10^6 byte) | Thời gian tạo (s) | RSS đỉnh (MiB) |
|---:|---:|---:|---:|---:|
| 200 | 4.200 | 299,1 | 8,31 | 164,2 |
| 500 | 10.500 | 745,7 | 16,71 | 211,2 |
| 1.000 | 21.000 | 1.493,6 | 39,98 | 280,3 |

Tăng 5 lần số seed cho dung lượng khoảng **4,99 lần**, thời gian lần đo khoảng **4,81 lần**, RSS đỉnh khoảng **1,71 lần**. Điều này cho thấy quy trình đã chạy được tới 21.000 lượt trên máy này; chưa chứng minh thời gian luôn tuyến tính, bộ nhớ hằng số, khả năng phân tán hoặc thông lượng trên máy khác. Cache hệ thống và tải nền không được kiểm soát; một lần đo mỗi mức chưa đủ khoảng tin cậy.

Cả ba bộ đều xác minh hash đạt. Bộ 200 seed sinh lại có hash CSV/JSONL **trùng v1**; manifest khác vì ngày tạo/hash generator khác. Dataset v1 giữ nguyên.

## 4. Thay đổi giúp mở rộng

Exporter trước đây đọc toàn bộ file vào RAM khi băm SHA-256; file quỹ đạo 1.000 seed khoảng 1,49 GB sẽ tạo buffer lớn. Đã chuyển phần băm sang đọc từng khối **1 MiB**, giữ cách ghi frame tuần tự và định dạng dữ liệu. Không so sánh hiệu năng trước/sau nên không tuyên bố mức tăng tốc từ thay đổi này. Manifest các lần xuất mới ghi hash generator mới; không sửa metadata lịch sử.

Reader quỹ đạo hiện giữ một episode trong RAM và metadata CSV trong bộ nhớ; bảng metadata và thống kê vẫn tăng theo số lượt. Vì vậy chưa gọi toàn pipeline là bộ nhớ hằng số. Scale worker dùng tiến trình mới để có số đo riêng, không gộp đỉnh RSS của ba mức.

## 5. Kết luận đối với tiêu chí dataset

Đã có bằng chứng về dữ liệu có tài liệu/kiểm tra, hai bài toán tái sử dụng, phân bố hiện tại và khả năng tăng số lượng tới 1.000 seed. **Chưa đủ đa dạng để đại diện giao thông Việt Nam thực.** Tăng seed giữ nguyên miền tham số và loại kịch bản.

Bước tiếp theo để tăng đa dạng thực chất: bổ sung cấu hình tốc độ ego, mức mật độ và cảm biến vào dataset có metadata rõ; giữ một số miền điều kiện/họ kịch bản làm test ngoài phân phối; đối chiếu hành vi với quỹ đạo thực có quyền sử dụng. Báo cáo chất lượng và scale không giải quyết quyền phát hành, tính mới hoặc việc trùng đề tài khóa trước.

## 6. Kiểm thử

Đã kiểm tra bằng fixture viết tay: thống kê và TTC null; phát hiện trùng xuyên tập dù seed khác; trường số bắt buộc trống; worker tạo dữ liệu và ghi số đo/hash đúng. Kết hợp với exporter và benchmark quỹ đạo có **9 kiểm thử liên quan đạt**. Không chạy lại mô phỏng thành phố vì thay đổi chỉ ở công cụ dataset; lỗi thành phố được ghi trong README vẫn chưa xử lý.
