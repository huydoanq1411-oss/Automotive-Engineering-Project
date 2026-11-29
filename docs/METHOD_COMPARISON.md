# So sánh phương pháp tham chiếu trên cùng điều kiện

Ngày 27/10/2026. Đã thực hiện **28.000 lượt**: 7 kịch bản × 200 seed × 4 điều kiện × 5 cấu hình/phương pháp. Mục đích là đặt cấu hình `vn` cạnh các công thức tham chiếu dễ kiểm tra, xác định lợi ích và trường hợp kém hơn. Đây là so sánh trong cùng mô phỏng, **không phải tái lập đầy đủ một bài báo, chạy SUMO hay đánh giá ADAS thương mại**.

## 1. Nguồn và phạm vi triển khai

| Baseline | Phương pháp tham khảo | Phần triển khai trong dự án | Phần không tái lập |
|---|---|---|---|
| `ttc1d_drac` | Công thức lead/follow [TTC](https://sumo.dlr.de/docs/Simulation/Output/SSM_Device.html#ttc) và [DRAC](https://sumo.dlr.de/docs/Simulation/Output/SSM_Device.html#drac) trong tài liệu chính thức SUMO | TTC = khoảng hở dọc / tốc độ khép khoảng cách; DRAC = tốc độ khép khoảng cách² / (2 × khoảng hở). Chỉ xét đối tượng phía trước đang giao hành lang ngang | Không chạy bộ phân loại encounter, mạng đường, xử lý giao cắt hoặc hệ thống điều khiển của SUMO |
| `ttc2d_drac` | Hướng dự báo TTC hai chiều có tiền lệ, ví dụ [Hou, List & Guo, 2014](https://pubmed.ncbi.nlm.nih.gov/25628650/) | Tự triển khai giao khoảng thời gian chồng lấn của hai hộp song song trục, vận tốc không đổi; dùng DRAC dọc cùng baseline trên | Không nhận là bản tái lập thuật toán tổng hợp box/circle/ellipse hoặc xét gia tốc/hướng quay của bài báo |
| `base`, `vn` | Các cấu hình quy tắc nội bộ hiện có | Giữ nguyên giá trị tham số và hành vi mặc định | Không gắn tên nhà sản xuất, không coi base là đại diện ADAS thực tế |
| `off` | Đối chứng không can thiệp ADAS | Cùng mô phỏng, mode off | Không đại diện người lái thực; các lượt không có phản ứng phanh tài xế |

Phạm vi nguồn đã đọc trong bước này: mục công thức TTC/DRAC của tài liệu SUMO và abstract tác giả trên PubMed. Trang toàn văn PMC bị chặn truy cập ở lần kiểm tra, nên không tuyên bố đã đọc/triển khai đầy đủ bài đó. Không sao chép mã nguồn phương pháp bên ngoài vào dự án.

## 2. Điều kiện chung và các khác biệt được giữ rõ

[Giao thức](method-comparison-protocol.json) được lưu trước lần chạy; đây là hồ sơ cục bộ, không phải đăng ký nghiên cứu có bên thứ ba xác nhận.

- Seed **20001–20200**, tách dải khỏi v1 và holdout trước. Bốn điều kiện: mặc định 50 km/h; trễ cảm biến 0,2 s + nhiễu vị trí 0,15 m; ego 35 km/h; ego 65 km/h. Actor khác không đổi vận tốc theo tỷ lệ ego.
- Mọi phương pháp chạy cùng `build`, bước thời gian 1/60 s, hành vi actor/tài xế, hàm cảm biến, mô hình phanh/giới hạn jerk, va chạm và điều kiện kết thúc. Bản ghi lưu SHA-256 trạng thái khởi đầu và kiểm tra ghép cặp giữa năm phương pháp.
- Trạng thái đầu và luồng nhiễu được ghép theo seed. Sau can thiệp, quỹ đạo/quan sát có thể khác nhau do chính sách khác; không ép tất cả phương pháp nhìn cùng quỹ đạo sau khi phanh.
- Hai baseline tham chiếu dùng vùng đệm ngang **0,1 m cho cả car/moto**, xác nhận mục tiêu **0,1 s**, TTC horizon **4 s**, FCW **2,4 s**, AEB mức 1/2 **1,5/1,0 s**; ngưỡng DRAC **2,5/3,5/5,5 m/s²**, giữ phanh **1 s**.
- **BSW dùng chung quy tắc lấy từ vn** cho cả hai baseline tham chiếu, gồm dự báo 1 s và không bỏ xe nhỏ. Đây là thành phần do dự án chọn để tránh làm baseline yếu chỉ vì thiếu bảo vệ đổi làn; không thuộc công thức TTC/DRAC gốc. BSW và phanh có tương tác, nên BSW giống nhau không bảo đảm cùng kết quả đổi làn.
- `vn` giữ vùng đệm moto **0,5 m**, hệ số TTC moto **1,3**, dự báo ngang lấy mẫu 0,05 s; reference 2D tính thời gian giao nhau liên tục của hộp. Khác biệt kết quả không thể quy hoàn toàn cho một thành phần; cần đọc cùng báo cáo ablation.
- Không tìm tham số tối ưu hoặc huấn luyện trên dải seed đánh giá này. Ngưỡng cảnh báo/phanh là lựa chọn chung của dự án, không phải tham số được tác giả nguồn hay SUMO xác nhận cho AEB.

Công thức 2D: với mỗi trục, giải khoảng thời gian để khoảng cách tâm tương đối nằm trong tổng nửa kích thước; giao hai khoảng và miền thời gian tương lai. Nếu giao có độ dài dương, TTC là điểm bắt đầu không âm; nếu không, TTC vô hạn. Trường hợp chỉ chạm tiếp tuyến mà không có khoảng chồng lấn bị loại. Mô hình giả định hộp song song trục và vận tốc giữ nguyên, không mô tả động lực học xe thật.

## 3. Kết quả mặc định

Mỗi ô là số lượt có va chạm trên **200 lượt**, cùng seed. Không cộng bảy kịch bản thành một thứ hạng duy nhất.

| Kịch bản | base | TTC 1D + DRAC | TTC 2D + DRAC | vn |
|---|---:|---:|---:|---:|
| lead_brake | 0 | 0 | 0 | 0 |
| cutin | 161 | 161 | 3 | 1 |
| weave | 49 | 42 | 30 | 12 |
| passby | 0 | 0 | 0 | 0 |
| blind | 200 | 96 | 0 | 0 |
| squeeze | 8 | 0 | 0 | 0 |
| oncoming_edge | 111 | 111 | 41 | 0 |

`vn` và TTC 2D đều xử lý được nhiều trường hợp mà TTC 1D còn bỏ sót. Vì vậy không thể dùng riêng so sánh vn/base để nói toàn bộ lợi ích là đóng góp mới của vn. Với `weave`, vn có 12 va chạm so với 30 của TTC 2D: giảm **9 điểm phần trăm**, khoảng bootstrap ghép cặp 95% **4,5–13,5 điểm phần trăm**.

Ở `passby`, tất cả đều không va chạm nhưng AEB của vn khoảng **0,448 s/lượt**, TTC 2D khoảng **0,032 s/lượt**, TTC 1D/base là 0. Đây là tác dụng phụ cần báo cáo, không gọi đó là tỷ lệ false positive theo sự kiện.

## 4. Các điều kiện vn kém hơn baseline tham chiếu

| Điều kiện/kịch bản | Va chạm TTC 2D / 200 | Va chạm vn / 200 | Chênh lệch TTC 2D − vn, điểm % | Khoảng bootstrap 95%, điểm % |
|---|---:|---:|---:|---|
| Trễ/nhiễu, lead_brake | 5 | 37 | −16,0 | [−21,5; −11,0] |
| 65 km/h, cutin | 54 | 94 | −20,0 | [−27,0; −13,0] |

Dấu âm nghĩa là vn có nhiều va chạm hơn. Hai trường hợp này bác bỏ cách diễn đạt vn luôn tốt hơn phương pháp TTC thông thường. Chưa xác định nguyên nhân riêng từng tham số; không đổi tham số để làm đẹp kết quả. Ở một số nhóm không có chênh lệch va chạm, chỉ số đó không đủ để phân biệt hai phương pháp.

Khoảng được tính trên hiệu chỉ báo va chạm cùng seed, bootstrap 2.000 lần. Đây là khoảng pointwise, chưa điều chỉnh nhiều phép so sánh; các khoảng suy biến [0,0]/[1,1] không chứng minh xác suất thật đúng bằng 0/1. Các phân tích này là mô tả/thăm dò trong miền mô phỏng, chưa phải xác nhận ngoài nhóm.

## 5. Đóng góp có thể bảo vệ và giới hạn

**Đóng góp triển khai:** tạo bộ tình huống ô tô–xe máy có seed và nguồn gốc dữ liệu; so sánh các cấu hình và công thức tham chiếu trên cùng bộ mô phỏng; ghi nhận tác dụng của xử lý ngang/vùng đệm và đánh đổi can thiệp không mong muốn; cung cấp kết quả từng lượt, ablation và quy trình tái lập.

**Chưa có bằng chứng:** thuật toán TTC/ADAS mới; vượt baseline mạnh nhất hoặc hệ thống thương mại; đại diện giao thông Việt Nam; hiệu quả trên camera/xe thật. Không dùng kết quả này để khẳng định đã vượt kết quả công bố của Hou hoặc SUMO, vì chưa tái lập hệ thống của họ.

Cách viết phù hợp: “Cấu hình vn được xây dựng để khảo sát các quy tắc dành cho tình huống xe máy trong mô phỏng. So sánh ghép cặp với hai baseline TTC/DRAC cho thấy cải thiện ở một số kịch bản, đồng thời có điều kiện kém hơn và tăng can thiệp không mong muốn. Đề tài chưa xác lập tính mới thuật toán.”

## 6. Chạy lại và thay đổi kỹ thuật

```powershell
npm run experiment:methods -- docs/reports/method-comparison-repeat.json
node --test tests/method-comparison.test.js tests/sim.test.js
npm run test:regression
```

[Báo cáo JSON đầy đủ](reports/method-comparison.json) lưu 28.000 kết quả từng lượt, 140 nhóm tổng hợp, 84 so sánh ghép cặp, hash nguồn/giao thức và tham số. File mặc định đã có nên lần chạy tiếp phải chọn tên mới.

Đã thêm callback tùy chọn ở `step(S, mode, controller = adas)` và export hàm cảm biến để phương pháp khác dùng cùng động cơ. Hành vi mặc định off/base/vn không đổi; **33 test ADAS/phương pháp và hồi quy 3.000 lượt đạt**. Bản nguồn có hash mới do thêm API; dataset v1 và báo cáo cũ giữ nguyên byte/hash lịch sử. Hai công cụ ablation/holdout cũng được sửa đường dẫn tính hash nguồn còn sót sau lần di chuyển thư mục.

Không chạy lại toàn bộ nhánh thành phố vì thay đổi chỉ ở lõi kịch bản; lỗi thành phố đã biết chưa xử lý. Không công bố dataset ra ngoài hoặc thay đổi giấy phép trong bước này.

## 7. Toàn bộ điều kiện: so TTC 2D + DRAC với vn

| Điều kiện | Kịch bản | Va chạm TTC 2D/200 | Va chạm vn/200 | Giảm so vn (điểm %) | Khoảng 95% (điểm %) |
|---|---|---:|---:|---:|---|
| nominal | lead_brake | 0 | 0 | 0.0 | [0.0, 0.0] |
| nominal | cutin | 3 | 1 | 1.0 | [0.0, 2.5] |
| nominal | weave | 30 | 12 | 9.0 | [4.5, 13.5] |
| nominal | passby | 0 | 0 | 0.0 | [0.0, 0.0] |
| nominal | blind | 0 | 0 | 0.0 | [0.0, 0.0] |
| nominal | squeeze | 0 | 0 | 0.0 | [0.0, 0.0] |
| nominal | oncoming_edge | 41 | 0 | 20.5 | [15.0, 26.5] |
| delayed_noisy | lead_brake | 5 | 37 | -16.0 | [-21.5, -11.0] |
| delayed_noisy | cutin | 9 | 6 | 1.5 | [0.0, 3.5] |
| delayed_noisy | weave | 16 | 5 | 5.5 | [2.0, 9.5] |
| delayed_noisy | passby | 0 | 0 | 0.0 | [0.0, 0.0] |
| delayed_noisy | blind | 7 | 7 | 0.0 | [0.0, 0.0] |
| delayed_noisy | squeeze | 22 | 22 | 0.0 | [0.0, 0.0] |
| delayed_noisy | oncoming_edge | 85 | 16 | 34.5 | [28.0, 41.0] |
| speed_35 | lead_brake | 0 | 0 | 0.0 | [0.0, 0.0] |
| speed_35 | cutin | 0 | 0 | 0.0 | [0.0, 0.0] |
| speed_35 | weave | 0 | 0 | 0.0 | [0.0, 0.0] |
| speed_35 | passby | 0 | 0 | 0.0 | [0.0, 0.0] |
| speed_35 | blind | 0 | 0 | 0.0 | [0.0, 0.0] |
| speed_35 | squeeze | 0 | 0 | 0.0 | [0.0, 0.0] |
| speed_35 | oncoming_edge | 0 | 0 | 0.0 | [0.0, 0.0] |
| speed_65 | lead_brake | 200 | 200 | 0.0 | [0.0, 0.0] |
| speed_65 | cutin | 54 | 94 | -20.0 | [-27.0, -13.0] |
| speed_65 | weave | 47 | 14 | 16.5 | [10.5, 22.0] |
| speed_65 | passby | 0 | 0 | 0.0 | [0.0, 0.0] |
| speed_65 | blind | 0 | 0 | 0.0 | [0.0, 0.0] |
| speed_65 | squeeze | 0 | 0 | 0.0 | [0.0, 0.0] |
| speed_65 | oncoming_edge | 200 | 0 | 100.0 | [100.0, 100.0] |
