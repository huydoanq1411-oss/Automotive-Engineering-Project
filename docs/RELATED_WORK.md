# Đối chiếu nghiên cứu và giới hạn tuyên bố tính mới

Rà soát có mục tiêu ngày 27/10/2026, sử dụng trang tác giả/nhà xuất bản/dự án gốc. Đây không phải tổng quan hệ thống hay xác nhận không có công trình trùng. Không tải/nhập dataset bên ngoài vào v1. Những nhận định về khác biệt dưới đây là suy luận từ các nguồn đã đọc và mã dự án; chưa có so sánh thực nghiệm trực tiếp giữa các hệ thống.

## Các nguồn đối chiếu

| Nghiên cứu/nền tảng | Nội dung đã công bố liên quan | Ý nghĩa đối với đề tài |
|---|---|---|
| [Dosovitskiy et al., CARLA: An Open Urban Driving Simulator, 2017](https://arxiv.org/abs/1711.03938), [trang dự án](https://carla.org/) | Mô phỏng phục vụ nghiên cứu lái tự động; có cảm biến, actor và cấu hình môi trường | Mô phỏng 3D, điều khiển actor và khả năng sinh dữ liệu không phải ý tưởng mới. Dự án này có phạm vi nhỏ hơn, chạy trên web/Node và tập trung benchmark quy tắc cho xe máy |
| [CARLA ScenarioRunner, danh sách kịch bản](https://github.com/carla-simulator/scenario_runner/blob/master/Docs/list_of_scenarios.md) | Có xe dẫn đầu giảm tốc, giao cắt và đối đầu, cùng nhiều tình huống kiểm thử khác | Không tuyên bố kịch bản xe trước phanh/giao cắt là mới. Khác biệt cần đặt ở gói cấu hình, dữ liệu và phân tích đánh đổi cụ thể |
| [Lim et al., 2021, DOI 10.1108/JICV-11-2020-0014](https://www.sciopen.com/article/10.1108/JICV-11-2020-0014) | FCW cho xe máy dùng TTC và quỹ đạo của xe mục tiêu/xe chủ, khai thác camera/IMU | TTC kết hợp quỹ đạo xe máy đã có trước. Dự án hiện dùng trạng thái mô phỏng và quy tắc, chưa có perception hay dự đoán quỹ đạo học sâu |
| [Rodegast et al., 2024, On using Machine Learning Algorithms for Motorcycle Collision Detection](https://arxiv.org/abs/2403.09491) | Sinh các tình huống tai nạn/vận hành mô phỏng để huấn luyện và đánh giá mô hình phát hiện va chạm xe máy, hướng an toàn thụ động | Dữ liệu mô phỏng xe máy và phát hiện va chạm bằng ML đã tồn tại. Bài toán khác với can thiệp AEB/BSW hiện tại, không so trực tiếp số đo |
| [Behera et al., 2026, Two-dimensional time-to-collision measures for articulated vehicles, bản v3](https://arxiv.org/abs/2507.04184v3) | TTC 2D xét tương tác ngang và xe khớp nối, đánh giá trong CARLA với cut-in | Dự báo nguy cơ theo vận tốc ngang/2D không phải đóng góp mới tự thân. Dự án dùng hộp chữ nhật song song trục và bước TTC 0,05 s, không triển khai công thức xe khớp nối của bài báo |
| [pNEUMA, EPFL](https://open-traffic.epfl.ch/) | Quỹ đạo giao thông đô thị thực bằng drone tại Athens, gồm xe hai bánh có động cơ | Dataset giao thông hỗn hợp có xe máy đã có. Dataset này là tổng hợp và tái sinh được theo seed; chưa được hiệu chỉnh với dữ liệu thực Việt Nam |
| [nuScenes Prediction Tutorial](https://www.nuscenes.org/tutorials/prediction_tutorial.html) | Bài toán dự báo quỹ đạo, giao thức dữ liệu và các mô hình vật lý tham chiếu | Tái sử dụng quỹ đạo để dự báo không mới; cần benchmark định lượng nếu chọn đóng góp theo hướng dự báo |

Phạm vi đọc: CARLA và các bài arXiv dựa trên abstract/trang dự án; Lim dựa trên tóm tắt có cấu trúc của nhà xuất bản; pNEUMA dựa trên trang dự án; nuScenes dựa trên tutorial. Không nhận là đã đọc toàn bộ PDF hoặc tái lập các bài này. Không so sánh trực tiếp tỷ lệ va chạm giữa các bài do khác dữ liệu, định nghĩa và điều kiện chạy.

## Tuyên bố có thể dùng trong báo cáo

“Đề tài xây dựng bộ dữ liệu tổng hợp có thể tái sinh và bộ thực nghiệm cho các tình huống tương tác ô tô–xe máy. Đóng góp triển khai gồm định dạng lượt/quỹ đạo có nguồn gốc cấu hình, phép so sánh ghép cặp theo seed, thí nghiệm bỏ từng nhóm cải tiến và đánh giá đánh đổi giữa va chạm với can thiệp không mong muốn. Dữ liệu và kết quả có phạm vi trong mô phỏng; chưa xác lập tính mới thuật toán hoặc mức đại diện cho giao thông Việt Nam thực tế.”

Đây là đóng góp của sản phẩm dự án, chưa chứng minh đóng góp mới ở cấp lĩnh vực. Bộ dữ liệu chưa công bố và chưa có quyền phát hành được xác nhận, nên không gọi là dataset mở ở thời điểm này.

## Những tuyên bố chưa có cơ sở

- “Lần đầu dùng TTC/ADAS cho xe máy”, “thuật toán TTC hai chiều mới” hoặc “dataset xe máy đầu tiên”.
- “ADAS vn tốt hơn mọi ADAS thực tế”: `base` chỉ là cấu hình minh họa nội bộ, không đại diện sản phẩm thương mại hoặc baseline hàng đầu.
- “Dữ liệu đại diện giao thông Việt Nam”: mới mô tả một số hành vi; chưa có lấy mẫu/hiệu chỉnh/đối chiếu dữ liệu thực.
- “Kiểm chứng độc lập bởi bên thứ ba”: chương trình kiểm tra riêng và seed tách biệt vẫn do cùng quy trình dự án thực hiện.

## Bằng chứng bổ sung trong lần này

- Giao thức đóng băng cho lần chạy: `validation-protocol.json`; seed 10001–10200 tách khỏi seed 1–200 của v1 và ablation. Lưu hash giao thức, runner và lõi; không đổi controller theo kết quả.
- `holdout-results.json`: bốn điều kiện (mặc định, nhiễu/trễ, 35 km/h, 65 km/h), off/base/vn, kết quả từng seed và khoảng bootstrap ghép cặp. Đây là kiểm tra trên seed tách biệt trong cùng bộ sinh, chưa phải dữ liệu/công cụ bên ngoài.
- `dataset-audit.json`: kiểm tra artifact bằng Python không import/chạy `src/adas/sim.js`; kiểm tra hash, cấu trúc, chia tập và đối chiếu hình học của nhãn va chạm tại các frame lưu.
- Hướng dẫn để người khác thực hiện và ghi kết quả ở `INDEPENDENT_VALIDATION.md`. Mục xác nhận bên thứ ba để trống cho đến khi có người thực sự chạy và ghi nhận.

Muốn nâng mức bằng chứng: tái lập một baseline công bố trên cùng điều kiện, hiệu chỉnh bằng quỹ đạo thực có quyền sử dụng, đánh giá kịch bản chưa thấy, và nhờ người khác thực hiện giao thức. Không điều kiện nào trong số này đã được thay thế bằng việc có nhiều lượt mô phỏng.

## So sánh cùng điều kiện đã triển khai tiếp

Đã bổ sung hai baseline công thức TTC/DRAC trong cùng mô phỏng, với nguồn SUMO (công thức lead/follow) và đối chiếu hướng TTC hai chiều đã có trước. Kết quả 28.000 lượt gồm cả trường hợp vn kém hơn; không diễn giải là tái lập/vượt hệ thống SUMO hoặc bài báo. Xem [phạm vi triển khai, nguồn và kết quả](METHOD_COMPARISON.md). Vì vậy ghi chú “chưa có so sánh thực nghiệm trực tiếp giữa các hệ thống” ở phần rà soát vẫn đúng với hệ thống công bố bên ngoài; hiện đã có so sánh trực tiếp các baseline công thức tự triển khai trong dự án.
