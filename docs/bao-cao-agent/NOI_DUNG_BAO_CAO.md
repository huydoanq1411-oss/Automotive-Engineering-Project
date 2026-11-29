[CẦN BỔ SUNG: TÊN TRƯỜNG VÀ KHOA]

BÁO CÁO ĐỒ ÁN
ĐỒ ÁN THỰC TẾ CÔNG NGHỆ Ô TÔ SỐ

MÔ PHỎNG XE AI TỰ ĐỘNG
KẾT HỢP ADAS TRONG ĐIỀU KIỆN
GIAO THÔNG VIỆT NAM

Hệ thống mô phỏng • Dataset đa nhiệm • Thực nghiệm tái lập

Giảng viên hướng dẫn: [CẦN BỔ SUNG: họ tên, học vị]

[CẦN BỔ SUNG: sinh viên 1]

[CẦN BỔ SUNG]

[CẦN BỔ SUNG: sinh viên 2]

[CẦN BỔ SUNG]

[CẦN BỔ SUNG: sinh viên 3]

[CẦN BỔ SUNG]

[CẦN BỔ SUNG: địa điểm và thời gian nộp]

LỜI CẢM ƠN VÀ TÓM TẮT

Lời cảm ơn

Nhóm thực hiện xin cảm ơn giảng viên hướng dẫn và các thầy cô thuộc [CẦN BỔ SUNG: khoa, trường] đã cung cấp kiến thức và định hướng cho đề tài. Nhóm mong nhận được góp ý về giả định mô hình, thiết kế kiểm thử và cách diễn giải kết quả. [CẦN BỔ SUNG: tên cá nhân, đơn vị thực sự hỗ trợ và điều chỉnh theo quá trình thực hiện.]

Tóm tắt

Đề tài xây dựng môi trường web để mô phỏng phương tiện và nghiên cứu hệ thống hỗ trợ lái trong các tình huống tương tác ô tô–xe máy. Sản phẩm gồm nhánh thành phố 3D minh họa hành trình và nhánh kịch bản ADAS dùng cho thực nghiệm tái lập. Bộ điều khiển quy tắc triển khai FCW, AEB và BSW, tập trung vào chuyển động ngang, vùng đệm xe máy và xác nhận mục tiêu. Dataset v1 có 4.200 lượt, 383.405 frame và được sử dụng cho đánh giá điều khiển, dự báo quỹ đạo và dự báo va chạm. Phép đo mở rộng đã đạt 21.000 lượt trên một máy. So sánh cấu hình ghi nhận cải thiện ở một số kịch bản nhưng cũng có can thiệp không mong muốn và điều kiện kém baseline tham chiếu. Đóng góp của đề tài nằm ở sản phẩm mô phỏng, tổ chức dữ liệu đa nhiệm và quy trình đánh giá có truy vết. Chưa xác lập thuật toán mới, tính đại diện thống kê cho giao thông Việt Nam hoặc hiệu quả trên xe thật. Ứng dụng trước mắt là giảng dạy, thực hành dữ liệu và kiểm thử thuật toán trong mô phỏng.

Quy ước phạm vi

AI trong tên đề tài chỉ sản phẩm tự quan sát trạng thái và ra quyết định trong mô phỏng. Điều khiển ADAS dùng quy tắc; mô hình học máy chạy ngoại tuyến, chưa phát lệnh phanh. off/base/vn là cấu hình nội bộ; base không đại diện cho ADAS của hãng xe. Các số liệu là kết quả lưu, không phải thực nghiệm mới chạy vào ngày biên soạn.

Từ khóa: ADAS; xe máy; TTC; dataset tổng hợp; dự báo quỹ đạo; kiểm thử tái lập.

MỤC LỤC

DANH MỤC HÌNH

CHƯƠNG 1 BÀI TOÁN VÀ MỤC TIÊU

Chương này chuyển mô tả đề tài thành các vấn đề có thể triển khai và kiểm tra. Mục tiêu là phân tích tương tác ô tô–xe máy bằng bằng chứng mô phỏng, không mặc định mọi cải tiến đều có lợi.

1.1. Bối cảnh và vấn đề đặt ra

Đối tượng nhỏ, dịch chuyển ngang và đi vào điểm mù có thể tạo xung đột mà phép tính tiếp cận dọc đơn giản chưa mô tả đủ. Dự án chọn cắt ngang, luồn lách và chui khe để khảo sát. Đây là lựa chọn kịch bản hướng tới giao thông có xe máy; chưa có khảo sát thực địa để xác nhận phân bố mật độ và hành vi ở Việt Nam.

Nguy cơ ngang

Chỉ xét chuyển động dọc có bỏ sót?

So sánh TTC, ablation

Xe trong điểm mù

Có nhận xe nhỏ và chặn đổi làn?

Cờ BSW, kịch bản blind

Can thiệp dư

Giảm va chạm có tăng phanh dư?

FCW/AEB tại passby

Dữ liệu sử dụng lại

Một bộ có phục vụ nhiều bài toán?

Ba pipeline, metric riêng

Tái lập và scale

Có tạo lại và tăng quy mô được?

Hash, đo thời gian/RSS

Bảng 1.1. Vấn đề, câu hỏi kỹ thuật và đầu ra

1.2. Mục tiêu tổng quát

Xây dựng ứng dụng web có xe tự vận hành trong phạm vi mô phỏng, hỗ trợ quan sát và so sánh các quy tắc ADAS; đồng thời tạo dataset tổng hợp có schema, nguồn gốc và benchmark đa nhiệm. Người dùng mục tiêu là sinh viên, giảng viên và người thử nghiệm thuật toán.

Tóm tắt: bài toán gồm sản phẩm, dữ liệu và thực nghiệm. Chất lượng phải đo bằng đầu ra có thể truy vết, không chỉ bằng giao diện trực quan.

1.3. Kết quả cần đạt và phạm vi nghiệm thu

MT1

Chọn kịch bản/đích, quan sát xe và cảnh báo

index.html, city.html

MT2

FCW/AEB/BSW có thể kiểm tra theo trạng thái

sim.js, tests, batch

MT3

Dataset có nhãn, đơn vị và chia tập

CSV, JSONL, manifest

MT4

Ít nhất hai bài toán tái sử dụng

ADAS, quỹ đạo, ML

MT5

Có bằng chứng mở rộng số lượng

200/500/1.000 seed

MT6

Có đối chứng, thất bại và giới hạn

Ablation, holdout, TTC/DRAC

MT7

Người khác tái lập và sử dụng

Có gói/giao thức; chưa xác nhận ngoài nhóm

Bảng 1.2. Mục tiêu và tiêu chí xác nhận

1.4. Phạm vi và các giả định

Nhánh kịch bản dùng hộp xe và trạng thái mô phỏng; nhánh thành phố có lõi riêng. Dataset v1 chỉ sinh từ kịch bản. Chưa có nhận diện camera thật, mô hình lốp–mặt đường đầy đủ, học sâu điều khiển xe hoặc kiểm chứng trên phương tiện thật. Dữ liệu cùng seed giữa các mode là đối chứng ghép cặp, không phải các đầu vào độc lập.

1.5. Phương pháp và yêu cầu chất lượng

Quy trình gồm phân tích mã, mô hình hóa, chạy có seed, lưu artifact và phân tích đánh đổi. Lõi tách DOM để dùng trên web và Node.js; metadata/hash hỗ trợ truy vết. Hiệu năng phải kèm máy và giao thức đo. Đánh giá người dùng cần tác vụ, thời gian và lỗi thực tế; chưa có số liệu để gọi công cụ đã được nghiệm thu giảng dạy.

Đây là mô phỏng, chưa kiểm chứng trên xe thật. Việc có mã/test không đồng nghĩa toàn bộ chức năng hiện tại đều đạt. [CẦN BỔ SUNG: biên bản nghiệm thu, cấu hình máy và xác nhận giảng viên.]

CHƯƠNG 2 CƠ SỞ LÝ THUYẾT

Chương này xác định thuật ngữ và giả định cần thiết để đọc thuật toán. Các công thức là mô hình tham chiếu, không phải chứng nhận an toàn.

2.1. Các mức SAE và kiến trúc chức năng

L0

Người lái thực hiện; có thể có cảnh báo/can thiệp ngắn.

L1

Hỗ trợ dọc hoặc ngang; người lái giám sát.

L2

Hỗ trợ cả dọc và ngang; người lái tiếp tục giám sát.

L3

Lái có điều kiện; người dùng sẵn sàng tiếp quản.

L4

Thực hiện cả dự phòng trong miền thiết kế.

L5

Tự động hóa đầy đủ, không giới hạn như miền L4.

Bảng 2.1. Tóm tắt mức tự động hóa theo SAE [1]

Cảm biến → nhận thức → ra quyết định → điều khiển là cách phân rã chức năng. Dự án thay khâu nhận thức bằng trạng thái mô phỏng. Việc xe tự chạy hoặc có AEB không đủ để gán cấp SAE cho toàn hệ thống.

2.2. TTC, phanh và giới hạn gia tốc

TTC = d / Δv, với Δv = vₑ − vₒ > 0.   (2.1)

d_stop = v₀tᵣ + v₀²/(2b).   (2.2)

a_req = Δv²/[2 max(d, 0,1)];   j = Δa/Δt.   (2.3)

d là khoảng hở thân xe (m); vₑ, vₒ, v₀ là vận tốc (m/s); tᵣ là thời gian phản ứng (s); b là độ lớn giảm tốc (m/s²); TTC tính bằng s, jerk j bằng m/s³. Công thức dừng giả định b không đổi và bỏ qua biến đổi bám. Lõi dùng TTC hình học hai chiều theo bước 0,05 s và giới hạn jerk; không chỉ áp dụng Công thức (2.1).

ADAS: hỗ trợ lái nâng cao; FCW: cảnh báo va chạm phía trước; AEB: phanh khẩn cấp tự động; BSW: cảnh báo điểm mù; ML: học máy; AP: Average Precision; ADE/FDE: sai số quỹ đạo trung bình/cuối.

2.3. Nghiên cứu liên quan và định vị đóng góp

Các thành phần TTC, dự báo quỹ đạo và mô phỏng lái tự động đã có tiền lệ. Bảng 2.2 xác định quan hệ với nguồn gốc để không đồng nhất đóng góp sản phẩm với phát minh thuật toán.

CARLA [3]

Nền tảng mô phỏng với môi trường/cảm biến cấu hình

Dự án web nhỏ hơn; không chạy CARLA

SUMO SSM [4]

TTC và DRAC cho đánh giá xung đột

Dùng công thức tham chiếu; không tái lập SUMO

nuScenes [5]

Dự báo vị trí tương lai từ dữ liệu agent

Có benchmark quỹ đạo tổng hợp; không nhập dữ liệu nuScenes

Waymo WOD [6]

Interaction Prediction, Sim Agents, Scenario Generation

Phù hợp hướng bài toán; chưa đạt mức realism/benchmark tương ứng

Bảng 2.2. Nguồn đối chiếu và giới hạn so sánh

2.4. Tính mới có thể bảo vệ

Đóng góp hiện tại là gói tình huống ô tô–xe máy có seed, dataset trạng thái có nguồn gốc và chuỗi thực nghiệm ghép cặp để phân tích lợi ích cùng can thiệp dư. TTC hai chiều, vùng đệm và Random Forest không được nhận là thuật toán mới. Đối chiếu đề tài khóa trước cần tài liệu do khoa/giảng viên cung cấp; hiện chưa xác nhận không trùng.

2.5. Phù hợp xu hướng công nghệ

Dự báo tương tác, mô phỏng tác tử và sinh kịch bản là các hướng được thể hiện trong WOD Challenges 2025; trang chính thức năm 2026 vẫn duy trì leaderboard [6]. Đây là căn cứ định vị hướng nghiên cứu, không phải xác nhận đồ án đạt chuẩn công nghiệp. Nâng cấp phù hợp là tăng realism, giữ test ngoài miền và phát triển benchmark tái lập trước khi thêm mô hình phức tạp.

Tóm tắt: giá trị khác biệt cần gắn với phạm vi triển khai và phép đo cụ thể; chưa xác lập tính mới thuật toán hoặc ưu thế so với ADAS thương mại.

CHƯƠNG 3 KIẾN TRÚC VÀ WORKFLOW

Chương này mô tả các thành phần và chuỗi xử lý để người đọc biết dữ liệu được tạo ở đâu, quyết định điều khiển đến từ đâu và kết quả nào có thể so sánh trực tiếp.

3.1. Hai nhánh mô phỏng

Hình 3.1. Kiến trúc hệ thống và ranh giới hai nhánh

Nguồn: README.md; src/adas; src/city; sơ đồ tổng hợp từ mã.

Hình 3.1 phân biệt nhánh thành phố và nhánh kịch bản. Thành phố dùng bản đồ, tuyến và cảnh 3D để minh họa hành trình. Kịch bản dùng sim.js và cùng API headless để thực nghiệm. Chỉ nhánh này sinh dataset v1. Không lấy tỷ lệ va chạm kịch bản để khẳng định xe trong thành phố đạt cùng chất lượng.

3.2. Ranh giới dữ liệu và điều khiển

Điều khiển ADAS đọc trạng thái và tính lệnh theo quy tắc. Python chỉ đọc dữ liệu đã xuất để huấn luyện và tạo báo cáo. report.json được giao diện ML hiển thị; models.pkl chưa nối tới AEB. Nhánh thành phố vẫn kiểm tra khoảng trống hình học khi chọn off, nên off giữa hai nhánh không phải cùng một đối chứng.

3.3. Workflow vận hành từng nhánh

Hình 3.2 mô tả trình tự nhánh kịch bản. Đầu vào cần ghi đủ scenario, seed, mode và tùy chọn để có thể lặp lại. build() và step() dùng chung cho giao diện và chạy headless.

Hình 3.2. Workflow nhánh kịch bản ADAS

Nguồn: src/adas/sim.js; tools/export_dataset.js.

Hình 3.3 mô tả nhánh thành phố. Đổi đích tính lại tuyến từ giao lộ tiếp theo; không dịch xe về điểm đầu. Dữ liệu thành phố không được nhập vào v1.

Hình 3.3. Workflow nhánh thành phố 3D

Nguồn: docs/CITY_SIMULATOR.md; src/city/.

Đầu ra vận hành là tuyến, trạng thái và chuyển động. Đầu ra đánh giá là kết quả lượt và báo cáo; hai loại cần được phân biệt khi nghiệm thu.

3.4. Kịch bản và mục đích kiểm tra

Hình 3.4 giúp đọc ý nghĩa bảy họ kịch bản. Các hình là sơ đồ khái niệm, không phải quỹ đạo đo và không theo tỷ lệ. Mã kịch bản tương ứng được liệt kê ở Bảng 3.1.

Hình 3.4. Bảy tình huống tương tác ô tô–xe máy

Nguồn: Minh họa từ logic build(); không phải ảnh thực nghiệm.

lead_brake

Xe trước phanh

TTC, giảm tốc và va chạm

cutin

Xe máy cắt ngang

Lợi ích dự báo ngang

weave

Xe máy luồn lách

Nhiều đối tượng, thất bại còn lại

passby

Đi ngang an toàn

Cảnh báo/phanh dư

blind

Đổi làn có xe phía sau

BSW và chặn đổi làn

squeeze

Xe máy chui khe

Vùng đệm xe nhỏ

oncoming_edge

Ngược chiều lấn làn

Xung đột hai chiều

Bảng 3.1. Kịch bản và chỉ tiêu trọng tâm

Seed thay đổi tham số trong miền đã thiết kế; tăng seed không sinh thêm họ tình huống. Giao thông nền demo là tùy chọn, mặc định v1 không bật.

3.5. FCW, AEB và BSW trong mô hình

Hình 3.5. Quan hệ hình học giữa vùng phía trước và điểm mù

Nguồn: Minh họa nguyên lý từ adas(); không phải vùng cảm biến thực.

Hình 3.5 tách vùng nguy cơ phía trước và vùng cạnh/sau. FCW phát cảnh báo; AEB tạo lệnh phanh; BSW cung cấp cờ cho tài xế kịch bản blind. TTC dự báo thử chồng lấn hộp xe; a_req bổ sung trường hợp cần giảm tốc lớn. Trạng thái cảm biến có thể thêm nhiễu vị trí và trễ nhưng chưa có nhận diện hoặc che khuất.

Dự báo ngang đối tượng

Không

Có

Đệm xe máy / hệ số TTC

0,1 m / 1,0

0,5 m / 1,3

Xác nhận xe máy

0,4 s

0,1 s

Bề rộng tối thiểu BSW

1,2 m

0 m

Dự báo BSW

0 s

1 s

Bảng 3.2. Những tham số khác nhau giữa base và vn

Ngưỡng FCW/AEB1/AEB2 cùng là 2,4/1,5/1,0 s. Lệnh AEB là −4 hoặc −8 m/s², có giới hạn jerk và giữ phanh 1 s. Tăng vùng đệm có thể giảm bỏ sót nhưng tăng can thiệp dư. Tóm tắt chương: kiến trúc và workflow cho phép xác định nơi phát sinh tác động và nơi đo kết quả.

CHƯƠNG 4 TRIỂN KHAI PHẦN MỀM

Chương này chỉ rõ mã thực hiện các bước đã thiết kế. HTML/CSS/JavaScript phục vụ web; Node.js ≥22 chạy công cụ; Three.js dựng thành phố; Python/scikit-learn phục vụ ML. Không có OpenCV hoặc CARLA trong pipeline triển khai hiện tại.

src/adas/sim.js

build, step, adas, predictTTC, va chạm

src/city/

Đồ thị, hành trình, điều khiển và hiển thị

tools/batch_test.js

Chạy hàng loạt, in thống kê

tools/export_dataset.js

CSV, JSONL, manifest; không ghi đè

tools/ablation.js

Hoàn nguyên nhóm tham số để so sánh

tools/train_collision_ml.py

Đặc trưng, nhãn, train và report

src/ml/report.js

Đọc JSON; bộ lọc không train lại

Bảng 4.1. Module và sản phẩm đầu ra

4.1. Bước mô phỏng và đoạn mã quyết định

DT = 1/60 s. step() cập nhật tài xế, ADAS, lệnh phanh, vận tốc và vị trí trước khi kiểm tra va chạm. Vận tốc dọc thông thường không âm; đối tượng ngược chiều được đánh dấu riêng. Hộp va chạm không quay theo thân xe.

if (out.ttc < c.fcw || out.areq > 2.5)

  out.fcw = true;

if (out.ttc < c.aeb2 || out.areq > 5.5)

  out.aeb = 2;

else if (out.ttc < c.aeb1 || out.areq > 3.5)

  out.aeb = 1;

Các ngưỡng là lựa chọn của dự án, chưa hiệu chỉnh theo hệ thống phanh thật. Mô phỏng dừng khi va chạm hoặc hết thời gian; việc dừng sớm ảnh hưởng nhãn tương lai và thống kê.

Tóm tắt chương: lõi tách giao diện hỗ trợ tái lập; chất lượng vật lý và chức năng phải được kiểm tra ngoài việc có mã nguồn.

4.2. Giao diện và thao tác sử dụng

Hình 4.1 cho thấy trang kịch bản; Hình 4.2 cho thấy nhánh thành phố. Đây là ảnh giao diện đã lưu trong dự án ngày 06-11-2026; việc trang hiển thị không chứng minh mọi chức năng đều đạt kiểm thử.

Hình 4.1. Giao diện mô phỏng và quan sát ADAS

Nguồn: Ảnh chụp giao diện ADAS được lưu trong docs/screenshots.

Hình 4.2. Giao diện minh họa hành trình thành phố 3D

Nguồn: Ảnh chụp giao diện thành phố được lưu trong docs/screenshots.

Chạy npm run dev rồi mở localhost:8765. Chọn kịch bản/seed/mode ở nhánh ADAS; chọn đích và bắt đầu hành trình ở thành phố. Tạm dừng và đổi tốc độ hiển thị phục vụ quan sát. Để đánh giá định lượng, dùng lệnh batch và lưu cấu hình thay vì đếm từ màn hình.

CHƯƠNG 5 DATASET ĐA NHIỆM VÀ SCALE UP

Chương này xem dataset như một sản phẩm kỹ thuật có thể đọc, tạo lại và tái sử dụng. Giá trị lâu dài phụ thuộc schema, nguồn gốc, kiểm tra và khả năng duy trì; không chỉ phụ thuộc số dòng dữ liệu.

5.1. Hồ sơ dataset v1

Tên và phiên bản

vn-adas-synthetic, v1.0.0

Quy mô

4.200 lượt; 383.405 frame; 1.296.293 actor-frame

Thiết kế

7 kịch bản × 200 seed × 3 mode

Thời gian

DT = 1/60 s; lưu mỗi 6 bước (~10 Hz); có đầu/cuối

Trạng thái

Ground truth tổng hợp; không phải quan sát camera

Định dạng

episodes.csv; trajectories.jsonl; manifest.json

Phạm vi

Nhánh kịch bản; không gồm nhánh thành phố

Quyền phát hành

Chọn CC BY 4.0 dự kiến; quyền cấp phép chưa xác minh

Bảng 5.1. Thông tin định danh và phạm vi dữ liệu

5.2. Schema và đơn vị

CSV lưu episode_id, scenario, mode, seed, split, thời lượng, va chạm và chỉ số can thiệp. JSONL lưu t_s, cờ trạng thái và actors: actor_id, type, x_m, y_m, vx_mps, vy_mps, gia tốc dọc và kích thước. Tọa độ là tâm xe, x ngang và y dọc. ID ổn định trong mỗi lượt; không mặc định là cùng phương tiện giữa các lượt.

TTC null hoặc ô TTC trống biểu diễn vô hạn/không có giá trị, không tự coi là mất dữ liệu. impact_longitudinal_kmh chỉ có ý nghĩa khi va chạm, là đại lượng tương đối dọc, không phải vận tốc va chạm 2D. Nhãn cuối lượt phụ thuộc mode điều khiển.

5.3. Workflow tạo và kiểm tra dataset

Hình 5.1 thể hiện các cổng kiểm tra trước khi dùng dữ liệu. Bộ sinh ghi tuần tự từng frame và từ chối ghi đè thư mục đã tồn tại; bộ dữ liệu dở dang không có manifest hợp lệ không được dùng cho benchmark.

Hình 5.1. Workflow kỹ thuật từ sinh dữ liệu đến benchmark

Nguồn: export_dataset.js; dataset/reader.js; audit_dataset.py.

5.4. Kiểm tra nhiều lớp

Reader kiểm hash, split và thứ tự thời gian. Báo cáo chất lượng kiểm lưới scenario–seed–mode, kích thước dương, actor ID, frame cuối và cờ trạng thái. Auditor Python không import sim.js, tự đối chiếu giao nhau hộp xe ở frame lưu. Đây là triển khai kiểm tra riêng; chưa phải một tổ chức ngoài nhóm xác nhận.

Chia theo seed % 10: 0–6 train, 7–8 validation, 9 test. Mọi scenario/mode cùng seed vào cùng tập. Không cho cửa sổ vượt episode; không dùng kết quả cuối lượt làm đặc trưng đầu vào. Hash kiểm tính toàn vẹn byte, không chứng minh dữ liệu đúng vật lý hoặc đại diện thực tế.

5.5. Ba bài toán tái sử dụng đã triển khai

Hình 5.2 cho thấy cùng dữ liệu gốc được chuyển thành ba đơn vị phân tích khác nhau. Tái sử dụng không có nghĩa dùng chung nhãn hoặc gộp metric giữa các bài toán.

Hình 5.2. Một dataset phục vụ ba pipeline có chỉ tiêu riêng

Nguồn: Dataset v1; benchmark_trajectory.js; train_collision_ml.py.

Đánh giá ADAS

Ghép scenario+seed giữa mode; đo tác động điều khiển

CSV, ablation, holdout

Quỹ đạo xe máy

Vị trí/vận tốc tại gốc → vị trí tương lai 0,5/1 s

ADE/FDE, hai baseline

Va chạm trong 1 s

29 đặc trưng trạng thái → nhãn nhị phân; chỉ mode off

LR/RF/TTC, F1 và AP

Bảng 5.2. Hợp đồng đầu vào, nhãn và đánh giá

5.6. Điều kiện tái sử dụng đúng

Mỗi bài toán phải mô tả policy, chân trời và mẫu thiếu tương lai. Dự báo va chạm dùng mode off để tránh trộn nhãn dưới các chính sách. Dự báo quỹ đạo dùng mọi mode nhưng có phân nhóm. Các cửa sổ chồng lấn tương quan; episode kết thúc khi va chạm có thể làm thiếu tương lai và gây thiên lệch các mẫu còn lại.

Đã có ba pipeline trong dự án, nhưng chưa có hồ sơ người ngoài nhóm dùng dataset cho nghiên cứu khác. Giá trị tái sử dụng kỹ thuật có bằng chứng; mức hữu ích với cộng đồng còn cần kiểm chứng.

5.7. Chất lượng, đa dạng và nguy cơ rò rỉ

Hình 5.3. Phân bố số lượt theo split và nhãn toàn dataset

Nguồn: dataset-quality.json; tổng 4.200 lượt, gồm cả ba mode.

Hình 5.3 mô tả bộ dữ liệu, không đo hiệu quả riêng một cấu hình. Có 1.514 lượt va chạm và 2.686 lượt không va chạm. Mỗi kịch bản có 600 lượt; mỗi mode 1.400 lượt. Số mẫu cân bằng theo kịch bản không bảo đảm cân bằng nhãn, actor hay frame.

1.400 chữ ký đầu vào khác nhau

Mỗi đầu vào lặp ba mode; không gọi 4.200 đầu vào độc lập.

3.226 quỹ đạo vật lý khác nhau

974 lượt trùng ngoài bản đầu; có mode tạo cùng chuyển động.

0 nhóm trùng chính xác xuyên tập

Theo chữ ký đã kiểm; chưa kiểm near-duplicate hoặc mọi rò rỉ.

Một tốc độ ego ban đầu

13,9 m/s = 50,04 km/h; v1 chưa đa dạng tốc độ ego.

7 họ kịch bản tổng hợp

Chưa có người đi bộ, thời tiết, camera thật hoặc hiệu chỉnh địa lý.

Bảng 5.3. Độ đa dạng và giới hạn cần lưu ý

Kiểm tra kỹ thuật chưa phát hiện lỗi theo các điều kiện đã cài đặt. Điều đó không xác nhận mọi hành vi đúng thực tế. Muốn tăng giá trị dữ liệu cần mở rộng miền tốc độ/mật độ/cảm biến và giữ riêng họ kịch bản để kiểm tra ngoài phân phối, thay vì chỉ tăng seed.

5.8. Bằng chứng scale up thực tế

Hình 5.4. Thời gian tạo theo quy mô đã đo

Nguồn: dataset-scale.json; một lần đo mỗi mức, không phải dự báo tuyến tính.

200 / 4,200

299.1

8.31

164.2

500 / 10,500

745.7

16.71

211.2

1000 / 21,000

1493.6

39.98

280.3

Bảng 5.4. Tài nguyên ở ba mức quy mô

Môi trường lưu: Windows x64, Node v24.21.0, Intel i5-11320H, 8 CPU logic, RAM 15,74 GiB. Mỗi mức chạy tuần tự trong tiến trình mới. Thời gian gồm mô phỏng, ghi file và băm; RSS đỉnh gồm tạo và xác minh của worker, không gồm tiến trình cha.

Tăng 5 lần seed cho dung lượng khoảng 4,99 lần, thời gian lần đo 4,81 lần và RSS 1,71 lần. Tạo lại 200 seed có hash CSV/JSONL trùng v1. Đã chạy được tới 21.000 lượt trên máy này; chưa chứng minh khả năng phân tán, bộ nhớ hằng số hoặc thông lượng trên máy khác.

Ghi tuần tự và băm từng khối 1 MiB hạn chế buffer lớn. Reader giữ một episode nhưng metadata vẫn tăng theo số lượt. Mỗi mức mới đo một lần; tải nền/cache chưa kiểm soát nên chưa có khoảng tin cậy hiệu năng.

5.9. Giá trị lâu dài và lộ trình mở rộng

Giá trị lâu dài đến từ khả năng hiểu và tái tạo dữ liệu sau khi thuật toán thay đổi. Hình 5.5 phân biệt nền tảng đã có với các cổng phát triển tiếp theo; đây là kế hoạch, không phải chức năng đã triển khai đầy đủ.

Hình 5.5. Lộ trình duy trì và mở rộng dataset

Nguồn: Đề xuất từ giới hạn quan sát; không phải roadmap đã nghiệm thu.

5.10. Quản trị phiên bản và quyền sử dụng

Đề xuất giữ bản v1 không sửa, ghi phiên bản schema, đơn vị, điều kiện sinh và quy tắc chuyển đổi khi thay trường. Thay controller phải sinh artifact mới và lưu hash, không gán hash mới cho kết quả lịch sử. Cần reader kiểm tương thích, tập fixture nhỏ và ví dụ cho từng bài toán. Chưa có bằng chứng toàn bộ chính sách này đã được triển khai.

Hồ sơ rights-decision.json ghi đã chọn CC BY 4.0 dự kiến nhưng chủ thể có quyền cấp phép chưa xác minh; public_release_authorized=false. Không gọi dataset là dữ liệu mở đã phát hành. Model/texture 3D có hồ sơ quyền riêng và không thuộc CSV/JSONL. Tóm tắt chương: đã có đa nhiệm và scale số lượng; đa dạng thực chất, quyền và sử dụng độc lập là các phần còn phải hoàn thiện.

CHƯƠNG 6 ĐÁNH GIÁ VÀ GIÁ TRỊ ỨNG DỤNG

Chương này tập hợp các thực nghiệm, chỉ ra kết quả tốt và thất bại, sau đó đánh giá đóng góp theo từng tiêu chí. Không cộng các chiến dịch khác seed thành một phép kiểm độc lập duy nhất.

6.1. Thiết kế và workflow thực nghiệm

Hình 6.1. Workflow đánh giá có đối chứng và truy vết

Nguồn: Các giao thức và JSON thực nghiệm lưu trong docs/reports/.

Dataset cơ bản

4.200 lượt; 1–200

off/base/vn

Ablation

9.800 lượt; 1–200

7 biến thể, cùng seed

Holdout nội bộ

16.800 lượt; 10001–10200

3 mode × 4 điều kiện

Tham chiếu TTC/DRAC

28.000 lượt; 20001–20200

5 phương pháp × 4 điều kiện

Bảng 6.1. Các chiến dịch lưu và vai trò

Tỷ lệ va chạm tính theo lượt. Thời gian FCW/AEB là tổng thời gian bật trung bình tới khi kết thúc. Độ giảm va chạm phải ghi điểm phần trăm nếu lấy hiệu hai tỷ lệ. Cùng seed ghép đầu vào; sau can thiệp, các phương pháp có thể có quỹ đạo khác. Phép bootstrap 2.000 lần trong báo cáo tham chiếu là pointwise, chưa điều chỉnh nhiều so sánh.

6.2. Kết quả ADAS từ dataset v1

Hình 6.2. Tỷ lệ va chạm của ba cấu hình trong v1

Nguồn: Tính từ episodes.csv; mỗi nhóm 200 lượt; mode theo manifest.

lead_brake

0.0

0.0

2.485 / 3.007

cutin

78.5

0.5

1.549 / 2.181

weave

22.5

7.0

1.261 / 1.441

passby

0.0

0.0

0.954 / 0.468

blind

100.0

0.0

0.143 / 0.754

squeeze

1.0

0.0

0.785 / 1.781

oncoming_edge

51.5

0.0

3.854 / 5.771

Bảng 6.2. Va chạm và can thiệp ở cấu hình vn

Hình 6.2 và Bảng 6.2 cho thấy cutin giảm từ 78,5% xuống 0,5%, weave từ 22,5% xuống 7,0%. passby không va chạm ở mọi mode nhưng vn vẫn phanh trung bình khoảng 0,468 s/lượt. Không gọi đó là xác suất báo nhầm theo sự kiện cho mọi kịch bản; đây là chỉ báo can thiệp dư trong passby.

6.3. Ablation và đánh đổi can thiệp

Hình 6.3. Tỷ lệ va chạm khi hoàn nguyên nhóm cải tiến

Nguồn: ablation-results.json; 200 seed/nhóm; số trong ô là %.

Hình 6.3 chỉ ra tác động phụ thuộc kịch bản. Ở cutin, bỏ dự báo ngang đưa tỷ lệ từ 0,5% lên 63,0%. Hoàn nguyên vùng đệm/hệ số làm weave tăng từ 7,0% lên 15,5%. Hoàn nguyên BSW làm blind tăng từ 0% lên 100%; kết quả bao gồm phản ứng tài xế chặn đổi làn, không phải cảm biến BSW độc lập.

6.3.1. Kết quả không thuận lợi cũng cần giữ

Ở weave, bỏ dự báo ngang có tỷ lệ 6,5%, thấp hơn 7,0% của vn đầy đủ. Chênh lệch mô tả 0,5 điểm phần trăm không chứng minh thành phần luôn có hại hoặc có lợi. Các biến thể có tương tác; ablation không phải bật/tắt độc lập toàn bộ FCW, AEB và BSW.

Hình 6.4. Thời gian AEB trong kịch bản passby

Nguồn: ablation-results.json; không phải false-positive rate theo sự kiện.

Vùng đệm và dự báo ngang tăng bảo thủ có thể giúp phát hiện sớm nhưng cũng gây phanh dư. Kết quả yêu cầu tối ưu nhiều mục tiêu thay vì chỉ giảm số va chạm.

6.4. Đối chứng mạnh hơn và độ bền vững

lead_brake

0

0

0

0

cutin

161

161

3

1

weave

49

42

30

12

passby

0

0

0

0

blind

200

96

0

0

squeeze

8

0

0

0

oncoming_edge

111

111

41

0

Bảng 6.3. Va chạm trên 200 lượt ở điều kiện mặc định

Bảng 6.3 dùng seed 20001–20200, khác v1 nên không so từng số đếm trực tiếp với Bảng 6.2. Hai baseline tham chiếu được tự triển khai từ công thức TTC/DRAC, có chung BSW lấy từ vn. Không chạy SUMO, không tái lập đầy đủ hệ thống của bài báo hoặc hãng xe.

Hình 6.5. Cải thiện và thất bại khi so với TTC 2D + DRAC

Nguồn: method-comparison.json; tỷ lệ %, 200 lượt/nhóm.

Ở trễ 0,2 s/nhiễu 0,15 m với lead_brake: TTC2D có 5 va chạm, vn 37. Ở 65 km/h/cutin: TTC2D 54, vn 94. Hai phản ví dụ bác bỏ nhận định vn luôn tốt hơn. Holdout 16.800 lượt cũng chỉ là kiểm tra nội bộ cùng bộ sinh, chưa phải kiểm chứng ngoài nhóm.

6.5. Benchmark dự báo quỹ đạo xe máy

Hình 6.6 minh họa sai số ADE và FDE: ADE trung bình khoảng cách Euclid tại các mốc tương lai; FDE là sai số ở mốc cuối. Cả hai tính bằng mét, không đồng nhất với tỷ lệ va chạm.

Hình 6.6. Cách diễn giải sai số quỹ đạo

Nguồn: Minh họa khái niệm; tọa độ trong hình không phải dữ liệu đo.

0.5

Giữ vị trí

15,462

3.2294

5.3822

0.5

Vận tốc đều

15,462

0.0503

0.1075

1

Giữ vị trí

14,682

5.9239

10.7687

1

Vận tốc đều

14,682

0.1553

0.3830

Bảng 6.4. Kết quả quỹ đạo trên test, mọi mode

Đầu vào chỉ gồm x, y, vx, vy tại gốc; hai baseline cố định không train. Chỉ xét xe máy, gốc cách 0,5 s và bước nhãn 0,1 s. Loại cửa sổ thiếu tương lai hoặc vượt episode, không ngoại suy để điền nhãn. Bảng 6.4 lấy từ trajectory-benchmark.json.

Vận tốc đều tốt hơn giữ vị trí trong bộ sinh hiện tại. Điều đó chứng minh pipeline tái sử dụng đã chạy, không chứng minh mô hình dự báo tương tác tốt trên giao thông thật. Cửa sổ chồng lấn, lượt dài/nhiều actor được cân trọng số nhiều hơn và kết thúc va chạm gây thiên lệch sống sót.

6.6. Workflow học máy dự báo va chạm

Hình 6.7. Workflow ML và ranh giới train–validation–test

Nguồn: train_collision_ml.py; không có nhánh điều khiển phanh từ model.

Mỗi mẫu có hai thành phần vận tốc ego và chín giá trị cho mỗi trong ba đối tượng gần nhất: hiện diện, dx/dy, dvx/dvy, kích thước và gia tốc. Thiếu đối tượng đệm 0. Không đưa scenario, seed, cờ cảnh báo hoặc trạng thái tương lai vào đầu vào. Nhãn dương là va chạm trong 1 s; frame đã va chạm bị bỏ.

train

980

30,185

3455

validation

280

8,487

1010

test

140

4,378

495

Bảng 6.5. Chia tập ML chỉ trên mode off

LR dùng StandardScaler và class_weight balanced, max_iter 1500. RF có 160 cây, depth 12, min_samples_leaf 8; random_state 42. Ngưỡng chọn trên validation 0,05–0,95, bước 0,01. Tổng 2.040 mẫu thiếu theo dõi bị loại. Điểm model chưa hiệu chuẩn thành xác suất rủi ro thực.

6.7. Kết quả ML và giới hạn diễn giải

TTC 2D

94.6

95.2

94.9

90.5

Logistic

72.7

88.9

80.0

83.2

Forest

93.3

92.7

93.0

98.5

Bảng 6.6. Kết quả toàn bộ test ML

Hình 6.8. Đường Precision–Recall trên test từ báo cáo lưu

Nguồn: assets/ml/report.json; tối đa 150 điểm/model; TTC chỉ có điểm nhị phân.

TN

3856

3718

3850

FP

27

165

33

FN

24

55

36

TP

471

440

459

Lượt phát hiện / va chạm

98/99

94/99

98/99

Báo trước TB (s)

0.875

0.856

0.862

Bảng 6.7. Số đếm test và cảnh báo theo lượt

P = TP/(TP+FP) là Precision; R = TP/(TP+FN) là Recall; F1 = 2PR/(P+R). Forest có AP 98,5% nhưng F1 93,0%, thấp hơn TTC 94,9% ở ngưỡng chọn. TTC cho điểm nhị phân nên AP có độ phân giải khác. Thời gian báo trước chỉ tính lượt phát hiện trong 1 s. ML chưa điều khiển phanh; chưa có khoảng tin cậy theo seed hoặc test họ kịch bản mới.

CHƯƠNG 7 KẾT LUẬN VÀ HƯỚNG PHÁT TRIỂN

7.1. Kết quả theo tiêu chí và khả năng ứng dụng

Cấu trúc / workflow

Module, sơ đồ, bài toán và kết quả liên kết

Nghiệm thu chức năng và người dùng

Dataset đa nhiệm

ADAS, quỹ đạo, dự báo va chạm

Người ngoài nhóm sử dụng

Scale / lâu dài

21.000 lượt; schema, hash, reader

Đa dạng mới; versioning đầy đủ; quyền

Tính mới

Tích hợp và đánh giá tương tác xe máy

Khoảng trống thuật toán; đối chiếu khóa trước

Xu hướng / thực tế

Bài toán mô phỏng, dự báo, benchmark

Dữ liệu thật và kiểm chứng ngoài mô phỏng

Bảng 7.1. Bằng chứng cho các tiêu chí của đồ án

7.2. Ứng dụng trước mắt và lộ trình kiểm chứng

Ứng dụng phù hợp là bài thực hành so sánh cấu hình, phân tích tác dụng phụ và học quy trình dữ liệu. Đề xuất cho sinh viên tái hiện cùng seed, giải thích vì sao hai mode khác nhau và tự tạo bộ dữ liệu nhỏ. Đánh giá hữu ích cần người dùng thật thực hiện tác vụ, ghi tỷ lệ hoàn thành, thời gian, lỗi và nhận xét; chưa có các số đo này.

Lộ trình tiếp theo: xử lý lỗi chức năng và chốt bản nguồn; mở rộng miền tham số có metadata; giữ test ngoài họ; tái lập baseline công bố; đối chiếu quỹ đạo thật có quyền; sau đó mới nghiên cứu cảm biến và ML vòng kín. Không thay thế kiểm chứng bằng việc thêm mô hình phức tạp hoặc thêm số lượng seed.

7.3. Kết luận chung

Đồ án đã có sản phẩm mô phỏng, dataset tái sinh và thực nghiệm đa nhiệm. Đóng góp có thể bảo vệ là chuỗi công cụ có truy vết và phân tích đánh đổi trong tình huống xe máy. Đây là mô phỏng, chưa kiểm chứng trên xe thật; chưa xác nhận ưu thế ADAS thương mại, tính mới thuật toán hoặc tính đại diện giao thông Việt Nam. Tóm tắt chương: nhiều tiêu chí có bằng chứng triển khai, các phần chưa đạt phải được nêu rõ thay vì tự đánh dấu hoàn thành.

TÀI LIỆU THAM KHẢO

[1] SAE International, “Taxonomy and Definitions for Terms Related to Driving Automation Systems for On-Road Motor Vehicles,” SAE J3016_202104, 2021, doi: 10.4271/J3016_202104. https://doi.org/10.4271/J3016_202104.

[2] NHTSA, “Driver Assistance Technologies.” https://www.nhtsa.gov/vehicle-safety/driver-assistance-technologies.

[3] A. Dosovitskiy, G. Ros, F. Codevilla, A. Lopez, và V. Koltun, “CARLA: An Open Urban Driving Simulator,” arXiv:1711.03938, 2017. https://arxiv.org/abs/1711.03938.

[4] Eclipse SUMO, “SSM Device,” tài liệu công thức TTC và DRAC. https://sumo.dlr.de/docs/Simulation/Output/SSM_Device.html.

[5] nuScenes, “Prediction tutorial.” https://www.nuscenes.org/tutorials/prediction_tutorial.html.

[6] Waymo, “Challenges Overview,” Waymo Open Dataset, mục 2025 và thông báo 2026. https://www.waymo.com/open/challenges/.

[7] scikit-learn developers, “LogisticRegression” và “RandomForestClassifier,” tài liệu API. https://scikit-learn.org/stable/modules/classes.html.

Các nguồn trực tuyến được kiểm tra hoặc đối chiếu trong quá trình biên soạn ngày 12-11-2026. Nguồn [2] hỗ trợ phân biệt cảnh báo/can thiệp; [7] giải thích thuật toán và tham số ML, không cung cấp số đo của đồ án.

Nguồn nội bộ và truy vết

Dữ liệu: datasets/v1/episodes.csv, trajectories.jsonl, manifest.json. Kết quả: docs/reports/dataset-quality.json, dataset-scale.json, ablation-results.json, holdout-results.json, method-comparison.json, trajectory-benchmark.json; assets/ml/report.json. Giao thức và giới hạn: datasets/README.md; docs/RELATED_WORK.md, DATASET_QUALITY_SCALE.md, METHOD_COMPARISON.md, REPRODUCIBILITY.md. Quyền: docs/release/rights-decision.json. [CẦN BỔ SUNG: tác giả, URL kho mã và commit nộp bài.]

PHỤ LỤC VẬN HÀNH VÀ BÀN GIAO

A. Hướng dẫn chạy và tái lập

npm run dev

npm run experiment:batch

npm run dataset:quality -- datasets/v1 docs/reports/quality-new.json

node tools/export_dataset.js datasets/new-run 200 6

npm run benchmark:trajectory -- datasets/v1 docs/reports/trajectory-new.json

npm run experiment:methods -- docs/reports/methods-new.json

Chạy ở thư mục gốc; chọn tên đầu ra mới vì một số công cụ từ chối ghi đè. Web: localhost:8765; thành phố: /city.html; ML: /ml.html. Tái train cần Python và requirements-ml.txt; npm run ml:train ghi đè model và report mặc định. Trước khi chạy lệnh cần kiểm tra cấu hình thực tế và dung lượng đĩa.

B. Phân công nhóm và thông tin còn thiếu

[CẦN BỔ SUNG: 1]

[CẦN BỔ SUNG: phần lõi, mã và kiểm thử]

[CẦN BỔ SUNG: 2]

[CẦN BỔ SUNG: giao diện, thành phố, hình]

[CẦN BỔ SUNG: 3]

[CẦN BỔ SUNG: dữ liệu, ML, báo cáo]

Bảng P.1. Khung xác nhận đóng góp của ba thành viên

GitHub / commit: [CẦN BỔ SUNG]. Demo / video: [CẦN BỔ SUNG]. Thời gian thực hiện, giảng viên, lớp và biên bản nghiệm thu: [CẦN BỔ SUNG]. Không tự xác nhận đóng góp hoặc quyền phát hành thay nhóm.

C. Kiểm tra trước khi nộp

README ghi nhận lỗi lịch sử red-light/rail-queue ở kiểm thử thành phố; cần chạy lại và lập biên bản trạng thái hiện tại. Các kết quả kiểm thử lịch sử không thay thế nghiệm thu phiên bản nộp. Giữ nguyên hash của artifact cũ, bổ sung cấu hình máy, log chạy và xác nhận quyền tài nguyên. Sơ đồ Mermaid và nguồn biên soạn được lưu kèm để cập nhật.

DANH MỤC BẢNG