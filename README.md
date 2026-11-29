# Xe tự lái kết hợp ADAS

Tài liệu tổng hợp đề tài, kiến trúc, workflow, hướng dẫn chạy và tiến độ. Đã gộp nội dung từ `DE_TAI_TONG_QUAN.md`, bỏ các phần trùng và dùng README làm tài liệu tổng quan duy nhất.

Chạy ứng dụng bằng **Node.js 22 trở lên**, không cần cài thêm package:

```powershell
npm run dev
```

Mở **http://127.0.0.1:8765/**; trang thành phố ở **http://127.0.0.1:8765/city.html**. Dừng server bằng `Ctrl+C`. Đổi cổng khi cần: `npm run dev -- --port 8766`.

Cập nhật tài liệu ngày **03/11/2026**.

Nội dung báo cáo đã được gom tại [Báo cáo theo 7 chương](docs/BAO_CAO_7_CHUONG.md), gồm bài toán, lý thuyết, thiết kế, mô phỏng, dataset, thực nghiệm và kết luận. Xem chương 6.2 để đọc workflow ML và phụ lục A để đối chiếu 15 yêu cầu với minh chứng, trạng thái và giới hạn. README giữ hướng dẫn vận hành và lịch sử; ngày cập nhật tài liệu không phải ngày chạy lại thực nghiệm.

Đối chiếu tiêu chí, workflow, khả năng tái sử dụng dataset và trạng thái bốn sản phẩm bàn giao tại [Hồ sơ tiêu chí và bàn giao](docs/HO_SO_TIEU_CHI_VA_BAN_GIAO.md).

## ML: huấn luyện và báo cáo giao diện

Đã bổ sung Logistic Regression và Random Forest dự báo va chạm trong 1 giây tiếp theo, so sánh với TTC 2D. Xem **http://127.0.0.1:8765/ml.html** sau khi chạy `npm run dev`, hoặc chọn liên kết ML ở trang mô phỏng. Có bộ lọc mô hình/tập/kịch bản, Precision/Recall/F1/AP, ma trận nhầm lẫn, diễn biến nguy cơ và tải JSON.

```powershell
uv --cache-dir .uv-cache pip install --python .venv/Scripts/python.exe -r requirements-ml.txt
npm run ml:train
```

Huấn luyện mặc định ghép v1 và City v5, dùng mode `off` và chia theo seed. Trên test gộp, Random Forest đạt F1 **91,0%**, AP **97,4%**; TTC 2D đạt F1 **92,1%**. Test City chỉ có một episode va chạm và validation City không có episode va chạm, nên metric gộp không chứng minh tổng quát hóa sang City. Đây là dự báo ngoại tuyến, chưa điều khiển phanh bằng ML. Xem [giao thức và hướng dẫn ML](docs/ML_COLLISION.md).

## 1. Tên đề tài, bài toán và phạm vi

**Mô phỏng xe tự lái kết hợp hệ thống hỗ trợ lái xe nâng cao ADAS trong môi trường giao thông Việt Nam.**

Đề tài xây dựng môi trường để quan sát hành vi xe, tái hiện tình huống giao thông có xe máy và so sánh các cấu hình hỗ trợ lái trong điều kiện đầu vào kiểm soát được. Bài toán trung tâm là: **làm thế nào tạo tình huống tái lập, điều khiển xe trong mô phỏng và đo được lợi ích cùng tác dụng phụ của các quy tắc ADAS?**

Hệ thống có hai nhánh với mục đích khác nhau:

| Nhánh | Mục đích | Đầu vào | Đầu ra |
|---|---|---|---|
| Thành phố 3D | Minh họa tìm đường, hành trình và phản ứng giao thông | Bản đồ, điểm đến, chế độ ADAS, trạng thái đèn/tàu/xe/vật cản, lệnh người dùng | Tuyến đường, chuyển động xe, trạng thái dừng/nhường, cảnh báo và cảnh 3D |
| Kịch bản ADAS và dataset | Thực nghiệm định lượng có thể tái lập | Tên kịch bản, seed, chế độ, cấu hình điều khiển/cảm biến | Trạng thái theo thời gian, kết quả từng lượt, dataset và thống kê so sánh |

Hai nhánh có lõi và quy tắc điều khiển riêng. Thành phố vẫn có kiểm tra khoảng trống hình học khi ADAS ở `off`; không gộp kết quả hai nhánh để kết luận hiệu quả ADAS. Dataset v1 chỉ được sinh từ nhánh kịch bản.

Bộ điều khiển đọc trạng thái do mô phỏng cung cấp. Dự án hiện không có nhận diện camera thật hoặc mô hình học sâu. Cụm từ “giao thông Việt Nam” thể hiện hướng xây dựng tình huống có xe máy; chưa khẳng định dữ liệu đại diện thống kê cho giao thông thực tế Việt Nam.

## 2. Cấu trúc nội dung báo cáo gồm những phần nào?

Nội dung đã được tổng hợp thành [bản thảo **7 chương**](docs/BAO_CAO_7_CHUONG.md), theo thứ tự từ bài toán đến kết quả. Mỗi chương có đầu ra để chương sau sử dụng; cần biên tập theo mẫu báo cáo của nhà trường trước khi nộp.

| Chương | Nội dung cần trình bày | Sản phẩm/đầu ra |
|---|---|---|
| **1. Giới thiệu và xác định bài toán** | Bối cảnh, lý do chọn đề tài; người dùng mục tiêu; vấn đề giao thông có xe máy; mục tiêu, phạm vi, giả định; ba tiêu chí của môn học | Phát biểu bài toán, câu hỏi nghiên cứu và tiêu chí đánh giá |
| **2. Cơ sở lý thuyết và nghiên cứu liên quan** | Đồ thị và Dijkstra; bám làn, khoảng cách dừng; TTC, ACC, FCW, AEB, BSW; seed và thực nghiệm ghép cặp; đối chiếu công trình/dataset liên quan | Cơ sở lựa chọn phương pháp và phạm vi đóng góp có thể bảo vệ |
| **3. Phân tích yêu cầu và thiết kế hệ thống** | Chức năng người dùng; hai nhánh mô phỏng; module và trách nhiệm; mô hình trạng thái; luồng dữ liệu; định dạng dataset; cách ghi cấu hình và nguồn gốc | Kiến trúc, sơ đồ xử lý, bảng đầu vào/đầu ra và schema |
| **4. Xây dựng mô phỏng và điều khiển ADAS** | Thành phố 3D, tài nguyên, tuyến đường, chuyển động, đèn/tàu/vật cản; bảy kịch bản; cấu hình off/base/vn; quy tắc cảnh báo/phanh/điểm mù | Ứng dụng chạy được và các tình huống có thể tái hiện |
| **5. Xây dựng dataset và khả năng tái sử dụng** | Quy trình sinh lượt/quỹ đạo; đơn vị, ID, nhãn; lấy mẫu; chia tập theo seed; manifest/hash; kiểm tra dữ liệu; quyền phát hành và khả năng mở rộng | Dataset có tài liệu và bằng chứng kiểm tra; mô tả các bài toán tái sử dụng |
| **6. Thiết kế thực nghiệm và đánh giá** | Batch, hồi quy, ablation; seed tách biệt; trễ/nhiễu/tốc độ; chỉ số và khoảng ước lượng; lợi ích, tác dụng phụ, các trường hợp thất bại | Bảng kết quả có cấu hình/nguồn mã, phân tích theo kịch bản và giới hạn |
| **7. Kết luận và hướng phát triển** | Mục tiêu nào đã đạt/chưa đạt; đóng góp triển khai; giới hạn mô phỏng; trạng thái ba tiêu chí; các bước mở rộng và kiểm chứng ngoài nhóm | Kết luận dựa trên bằng chứng và kế hoạch tiếp theo |

Phụ lục nên chứa lệnh chạy, danh mục kịch bản, cấu hình tham chiếu, định nghĩa trường dữ liệu, kết quả chi tiết và biên bản kiểm chứng. Không đưa toàn bộ mã nguồn vào phần nội dung chính.

## 3. Các vấn đề đặt ra và cách giải quyết

### 3.1. Vấn đề kỹ thuật

| Vấn đề | Câu hỏi cụ thể | Cách giải quyết hiện tại | Bằng chứng cần xem |
|---|---|---|---|
| Tìm đường | Đi đến đích bằng tuyến nào khi có đường đóng/hạn chế? | Biểu diễn bản đồ thành đồ thị; Dijkstra trên các cạnh được phép đi | Tuyến không qua đường cấm; thử đích khác nhau |
| Chuyển động | Xe bám làn, rẽ, phanh và đổi đích thế nào để không nhảy vị trí? | Đường bám làn, cập nhật chuyển động và nội suy hiển thị; đổi tuyến từ giao lộ tiếp theo | Kiểm thử liên tục vị trí/hướng và hoàn thành hành trình |
| Xung đột giao thông | Khi nào dừng hoặc được đi tiếp trước đèn, tàu và xe chắn? | Ràng buộc giao thông, quyền chiếm giao lộ, khoảng cách dừng và kiểm tra hình học | Tình huống dừng/tiếp tục và trạng thái giải thích đúng |
| Xe máy cắt ngang/luồn lách | Chỉ xét chuyển động dọc có bỏ sót nguy cơ không? | So sánh cấu hình có/không dự báo ngang, vùng đệm và thời gian xác nhận mục tiêu | Va chạm theo seed và thí nghiệm bỏ từng nhóm cải tiến |
| Điểm mù | Xe nhỏ ở cạnh/sau xe có được cảnh báo hoặc chặn đổi làn không? | Kiểm tra vùng BSW và dự báo vị trí theo cấu hình | Kịch bản `blind`, trạng thái BSW và lượt đổi làn bị chặn |
| Can thiệp không cần thiết | Giảm va chạm có làm xe cảnh báo/phanh quá nhiều không? | Đọc cùng lúc va chạm và thời gian FCW/AEB; dùng `passby` khảo sát tác dụng phụ | Thời gian kích hoạt, không chỉ số lượt va chạm |

### 3.2. Vấn đề dữ liệu và phương pháp đánh giá

| Vấn đề | Yêu cầu cần giải quyết | Cách xử lý/phần còn thiếu |
|---|---|---|
| So sánh công bằng | Chênh lệch phải gắn với cấu hình điều khiển thay vì đầu vào khác nhau | Ghép cùng kịch bản, seed và tùy chọn; chỉ đổi mode hoặc nhóm tham số được khảo sát |
| Tái lập | Người khác phải xác định được điều kiện tạo ra một kết quả | Lưu seed, cấu hình, phiên bản và SHA-256 của nguồn/giao thức/file |
| Tái sử dụng dataset | Dữ liệu không chỉ là bảng tổng hợp phục vụ một lần báo cáo | Xuất mức lượt và mức frame; mô tả schema, đơn vị, nhãn, chia tập và bài toán tái sử dụng |
| Rò rỉ dữ liệu | Các frame hoặc biến thể cùng nguồn không bị phân tán giữa train/test | Chia theo seed cho mọi scenario/mode; không chia ngẫu nhiên từng frame |
| Tổng quát hóa | Kết quả có giữ được khi thay seed, tốc độ hoặc cảm biến? | Đã thử seed tách biệt và bốn điều kiện; chưa có kịch bản ngoài bộ sinh hoặc dữ liệu thực |
| Tính mới | Phần nào là đóng góp của đề tài, phần nào đã có trong nghiên cứu trước? | Có bảng đối chiếu nghiên cứu; chưa đủ cơ sở nhận là thuật toán mới ở cấp lĩnh vực |
| Không trùng đề tài cũ | Có lặp lại bài toán/phương pháp/đầu ra của các khóa trước không? | Chờ danh sách/báo cáo từ khoa hoặc giảng viên để đối chiếu |
| Quyền công bố | Ai có quyền cấp phép cho mã sinh dữ liệu và dataset? | Có hồ sơ nguồn gốc; người dùng hiện chưa rõ quyền, nên chưa áp dụng giấy phép |
| Kiểm chứng ngoài nhóm | Kết quả có được người khác tái hiện trên môi trường khác không? | Có giao thức và mẫu biên bản; chưa có người ngoài nhóm xác nhận |

## 4. Mục tiêu và kết quả cần đạt được

### 4.1. Mục tiêu tổng quát

Xây dựng công cụ mô phỏng và bộ dữ liệu tổng hợp giúp tái hiện, quan sát, so sánh và phân tích các cấu hình ADAS trong những tình huống tương tác ô tô–xe máy. Hiệu quả phải được đánh giá bằng số liệu, đồng thời chỉ rõ điều kiện không cải thiện hoặc có tác dụng phụ.

### 4.2. Đầu ra và điều kiện đánh giá

| Nhóm mục tiêu | Kết quả cần đạt | Cách xác nhận |
|---|---|---|
| Mô phỏng trực quan | Thành phố, xe, đường, đèn, tàu và điều khiển giao diện tải/chạy được | Chạy trang thành phố và kiểm tra tài nguyên/thao tác |
| Hành trình | Có tuyến hợp lệ, bám làn, đến đích; đổi đích không dịch chuyển tức thời | Kiểm thử tìm đường, chuyển động, nhiều điểm đến |
| Phản ứng giao thông | Dừng/đi tiếp theo điều kiện; trạng thái hiển thị đúng nguyên nhân | Chạy từng tình huống và kiểm tra vị trí/trạng thái |
| ADAS | Có cảnh báo/can thiệp theo cấu hình; phân biệt rõ off/base/vn | Kiểm thử chức năng và quan sát các kịch bản nguy cơ/đối chứng |
| Dataset | Có dữ liệu từng lượt/quỹ đạo, tài liệu, cấu hình và hash; chia tập không lẫn seed | Generator, kiểm thử exporter và auditor Python |
| Thực nghiệm | Có so sánh cùng seed, ablation, điều kiện nhạy và kết quả chi tiết | Báo cáo JSON/CSV và giao thức tái lập |
| Phân tích | Chỉ ra nhóm cải tiến có tác dụng, trường hợp còn va chạm và can thiệp không mong muốn | Bảng theo kịch bản/điều kiện và khoảng ước lượng phù hợp |
| Hoàn thiện tiêu chí môn học | Có đối chiếu khóa trước, quyền phát hành rõ, đóng góp được đặt trong nghiên cứu liên quan | Tài liệu đối chiếu, xác nhận bên có quyền và minh chứng đánh giá |

Không đặt điều kiện đạt là “vn luôn tốt hơn base” hoặc “không được có va chạm”. Một thực nghiệm có giá trị cần ghi nhận cả trường hợp cấu hình không cải thiện. Mục tiêu chức năng vẫn phải có hành vi đúng và kiểm thử đạt trong phạm vi đã định.

### 4.3. Những chỉ số cần đọc đúng

- **Tỷ lệ va chạm:** số lượt có ít nhất một va chạm / tổng lượt của cùng nhóm kịch bản, mode và điều kiện.
- **Chỉ số vận tốc va chạm dọc:** chênh lệch vận tốc dọc không âm giữa ego và vật va chạm, đổi sang km/h; không phải độ lớn vận tốc tương đối 2D. Trung bình chỉ lấy lượt có va chạm.
- **Thời gian FCW/AEB:** tổng thời gian kích hoạt trong lượt cho đến lúc kết thúc; không phải thời gian cảnh báo sớm trước va chạm.
- **Can thiệp không mong muốn:** thời gian FCW/AEB trong `passby` là chỉ báo khảo sát, chưa phải tỷ lệ báo nhầm theo sự kiện đã gán nhãn độc lập.
- **Chênh lệch ghép cặp:** so chỉ báo va chạm base và vn trên cùng seed; mức giảm dương nghĩa là vn ít va chạm hơn. Khoảng bootstrap hiện có là khoảng theo từng nhóm, chưa điều chỉnh nhiều phép so sánh.

## 5. Thiết kế hệ thống và luồng dữ liệu

### 5.1. Thành phần và trách nhiệm

| Thành phần | File chính | Trách nhiệm |
|---|---|---|
| Giao diện | `city.html`, `index.html`, `compare.html` | Nhận lựa chọn, hiển thị trạng thái/cảnh báo/kết quả |
| Khởi tạo thành phố | `src/city/city-bootstrap.js`, `assets/city-assets.json` | Nạp module và danh mục tài nguyên |
| Lõi thành phố | `src/city/city-core.js` | Bản đồ, tìm đường, trạng thái giao thông, hành trình và ràng buộc chuyển động |
| ADAS thành phố | `src/city/city-adas.js` | Đánh giá nguy cơ, ACC/FCW/AEB/BSW/TTC trong nhánh thành phố |
| Hiển thị/chuyển động | `src/city/city-motion.js`, `src/city/city-scene.js`, `src/city/city-audio.js` | Nội suy, dựng cảnh, camera và âm cảnh báo |
| Lõi kịch bản | `src/adas/sim.js` | Tạo tình huống theo seed, bước mô phỏng, quy tắc ADAS và kết quả lượt |
| Hiển thị kịch bản | `src/adas/draw.js`, `src/adas/three-sim.js`, `src/compare/compare.js` | Trình bày một lượt hoặc so sánh hai cấu hình |
| Dataset/thực nghiệm | `tools/export_dataset.js`, `tools/ablation.js`, `tools/validate_holdout.js` | Xuất dữ liệu và chạy các nhóm so sánh |
| Kiểm chứng | `tests/`, `tools/audit_dataset.py` | Kiểm thử mã và kiểm tra artifact bằng chương trình riêng |

### 5.2. Luồng dữ liệu tổng thể

```text
Lựa chọn người dùng / cấu hình thực nghiệm
                  |
       +----------+--------------------+
       |                               |
Nhánh thành phố                 Nhánh kịch bản ADAS
Bản đồ + đích + giao thông       Kịch bản + seed + mode + tùy chọn
       |                               |
Tìm tuyến và điều khiển         Tạo trạng thái và chạy từng bước
       |                               |
Trạng thái xe/cảnh báo           Frame quỹ đạo + kết quả cuối lượt
       |                               |
Nội suy, cảnh 3D, giao diện      CSV/JSONL + manifest / báo cáo JSON
                                       |
                                Kiểm tra và thống kê
                                       |
                                Phân tích, đối chiếu, báo cáo
```

## 6. Workflow của dự án

### 6.1. Workflow vận hành thành phố 3D

1. **Khởi động:** chạy HTTP server, mở `city.html`; tải module, danh mục model và tài nguyên.
2. **Khởi tạo:** tạo bản đồ, xe chủ, phương tiện nền, đèn, đường sắt và trạng thái ban đầu.
3. **Nhận yêu cầu:** người dùng chọn đích, mode ADAS và bắt đầu hành trình.
4. **Lập kế hoạch:** tìm tuyến hợp lệ bằng Dijkstra, tạo đường bám làn.
5. **Lặp mô phỏng:** đọc xe/đèn/tàu/vật cản → đánh giá nguy cơ và ràng buộc → quyết định chạy/phanh/nhường → kiểm tra khoảng trống → cập nhật trạng thái → nội suy và hiển thị.
6. **Xử lý điều kiện:** nếu phải chờ, tiếp tục đánh giá ở bước sau; tạm dừng giữ thời gian mô phỏng; dừng khẩn cấp yêu cầu xe dừng; đổi đích tính lại tuyến từ giao lộ tiếp theo.
7. **Kết thúc:** đến đích thì dừng xe; đặt lại hoặc chọn hành trình khác khi cần.

Đầu ra của workflow là hành trình và trạng thái có thể quan sát. Các nút tạo tình huống là thao tác kiểm tra riêng, không phải bước bắt buộc của mọi hành trình.

### 6.2. Workflow một lượt thử ADAS

```text
Chọn kịch bản + seed + mode + tùy chọn
    → build(): tạo ego, actor và trạng thái ban đầu
    → Lặp step():
        cập nhật thời gian và hành vi tài xế nếu có
        → đọc đối tượng/cảm biến mô phỏng theo cấu hình
        → tính nguy cơ, TTC, FCW, AEB, BSW
        → áp dụng lệnh phanh và cập nhật chuyển động
        → kiểm tra giao nhau thân xe, tích lũy chỉ số
    → Có va chạm hoặc hết thời gian mô phỏng?
        chưa: tiếp tục bước sau
        có: kết thúc, trả kết quả lượt
```

Có thể quan sát trên `index.html` hoặc so hai cấu hình cùng seed qua `compare.html`. Thực nghiệm hàng loạt chạy headless bằng Node.js, không cần dựng cảnh 3D.

### 6.3. Workflow tạo và kiểm chứng dataset

1. **Chốt phiên bản nguồn và cấu hình:** chọn kịch bản, dải seed, mode và khoảng lấy mẫu; xác định thư mục đầu ra mới.
2. **Sinh lượt:** chạy đủ tổ hợp scenario × seed × mode; ghi trạng thái đầu, frame theo khoảng lấy mẫu và trạng thái cuối.
3. **Xuất dữ liệu:** `episodes.csv` lưu kết quả từng lượt; `trajectories.jsonl` lưu trạng thái actor/cảnh báo theo thời gian.
4. **Chia tập:** gán train/validation/test theo seed; giữ tất cả biến thể cùng seed trong một tập.
5. **Ghi nguồn gốc:** tạo `manifest.json` chứa cấu hình, số lượt/frame, SHA-256 nguồn và hai file dữ liệu.
6. **Kiểm tra:** chạy test exporter và auditor Python; đối chiếu hash, cấu trúc, nhãn và frame cuối. Bộ chưa hoàn tất/không khớp hash chưa được coi là dữ liệu hợp lệ.
7. **Sử dụng:** đánh giá ADAS; dự báo quỹ đạo bằng hai baseline vật lý không huấn luyện; dự báo va chạm bằng Logistic Regression/Random Forest trên mode off. Mỗi bài toán có quy tắc cửa sổ và nhãn riêng, xem [quỹ đạo](docs/TRAJECTORY_BENCHMARK.md) và [ML](docs/ML_COLLISION.md).
8. **Phát hành:** chỉ chốt thông báo giấy phép khi quyền đã rõ. Bước này hiện chưa hoàn tất.

```powershell
node tools/export_dataset.js datasets/v1-repeat 200 6
python -B tools/audit_dataset.py datasets/v1-repeat docs/audit-repeat.json
```

Nếu Python hệ thống không chạy được trên máy hiện tại, thay `python` bằng `.\.venv\Scripts\python.exe`. Công cụ xuất và ghi báo cáo từ chối ghi đè đầu ra đã có.

### 6.4. Workflow thực nghiệm và phân tích đóng góp

1. **Đặt giả thuyết:** chẳng hạn dự báo chuyển động ngang giảm va chạm `cutin` nhưng có thể tăng can thiệp ở `passby`.
2. **Cố định điều kiện:** dùng cùng kịch bản, seed và tùy chọn cho các mode; lưu cấu hình và định nghĩa chỉ số.
3. **Chạy tham chiếu:** off/base/vn để biết kết quả của từng cấu hình trong cùng điều kiện.
4. **Chạy ablation:** từ vn, lần lượt đưa một nhóm tham số về base; so với vn đầy đủ. Các nhóm có thể tương tác nên không cộng cơ học các mức cải thiện.
5. **Chạy seed tách biệt:** dùng giao thức đã chốt; khảo sát mặc định, trễ/nhiễu, 35 và 65 km/h. Không chỉnh controller theo kết quả rồi gọi lại cùng tập đó là kiểm tra chưa từng thấy.
6. **Phân tích:** tính va chạm, thời gian kích hoạt và chênh lệch ghép cặp; xem khoảng ước lượng, tình huống thất bại và tác dụng phụ theo từng nhóm.
7. **Kết luận:** chỉ nêu cải thiện trong miền được thử; lưu kết quả từng seed, hash và giới hạn. Người ngoài nhóm có thể chạy lại theo giao thức và ghi biên bản riêng.

```powershell
node tools/batch_test.js
node tools/ablation.js docs/ablation-repeat.json 200
node tools/validate_holdout.js docs/holdout-repeat.json
```

### 6.5. Workflow phát triển và nghiệm thu một thay đổi

```text
Xác định lỗi/mục tiêu và điều kiện đạt
    → Tạo tình huống tái hiện bằng đầu vào cố định
    → Xác định module, thực hiện thay đổi
    → Chạy kiểm thử phù hợp
    → Nếu đổi điều khiển: chạy hồi quy/thực nghiệm liên quan
    → Nếu đổi giao diện/cảnh: kiểm tra trên trình duyệt
    → Kiểm tra đạt và không gây suy giảm ngoài phạm vi?
        chưa: phân tích lỗi và quay lại sửa
        đạt: lưu bằng chứng, cập nhật tài liệu và trạng thái mục tiêu
```

Lỗi đã biết phải được ghi riêng; không mô tả dự án là toàn bộ kiểm thử đạt khi vẫn có lỗi. Thực nghiệm mới phải phân biệt với báo cáo lịch sử, nhất là khi nguồn/cấu hình đã đổi.

### 6.6. Workflow ML dự báo va chạm

1. **Đọc và xác minh:** kiểm hash dataset, episode, thời gian và split; chỉ lấy 1.400 lượt mode off.
2. **Tạo mẫu:** lấy mẫu mỗi 0,2 giây; nhãn dương nếu va chạm trong 1 giây tới; bỏ frame đã va chạm và mẫu âm thiếu thời gian theo dõi.
3. **Trích đặc trưng:** 29 giá trị từ vận tốc ego và ba đối tượng gần nhất; gia tốc từ frame hiện tại/trước đó, đệm 0 nếu thiếu. Không dùng tương lai, scenario, seed hoặc cảnh báo controller làm đầu vào.
4. **Giữ chia tập theo seed:** 980 lượt train, 280 validation, 140 test; các biến thể cùng seed không tách tập.
5. **Huấn luyện:** fit scaler/Logistic Regression trên train; fit Random Forest trên train. TTC 2D là baseline hình học không huấn luyện.
6. **Chọn ngưỡng:** tối đa F1 trên validation, không chọn trên test.
7. **Đánh giá:** Precision/Recall/F1/AP, confusion matrix theo split/scenario và thống kê theo lượt; phân biệt metric theo cửa sổ với theo episode.
8. **Lưu và hiển thị:** ghi model cục bộ và `assets/ml/report.json` kèm hash/phiên bản; `ml.html` đọc báo cáo. ML chưa điều khiển phanh.

Chi tiết cấu hình, kết quả và giới hạn tại [giao thức ML](docs/ML_COLLISION.md). [Bản 7 chương](docs/BAO_CAO_7_CHUONG.md) trình bày workflow ở chương 6.2 và bảng yêu cầu → minh chứng ở phụ lục A. Có mã/test chưa đồng nghĩa đã nghiệm thu; các kết quả lịch sử cần đọc cùng hash/cấu hình.

## 7. Yêu cầu và khởi động

- Node.js **22 trở lên**, kèm npm. Server chỉ dùng thư viện chuẩn Node.js.
- Trình duyệt hỗ trợ WebGL và ES modules.
- Python 3 chỉ cần cho auditor/công cụ Python; không bắt buộc khi chạy ứng dụng.
- Three.js và GLB/texture đã được giữ cục bộ trong `assets/`.

Tại thư mục dự án, chạy `npm run dev`. Truy cập ba trang:

| Trang | Địa chỉ | Mục đích |
|---|---|---|
| Kịch bản ADAS | http://127.0.0.1:8765/ | Chạy từng kịch bản và quan sát kết quả |
| Thành phố 3D | http://127.0.0.1:8765/city.html | Chọn đích, kiểm tra hành trình/giao thông |
| So sánh ADAS | http://127.0.0.1:8765/compare.html | So sánh base/vn cùng seed |

Không mở HTML bằng `file://`. Server phục vụ ba trang, `src/` và `assets/`; không phục vụ dataset, báo cáo hay backup. Sửa mã rồi tải lại trang để thấy thay đổi; chưa có hot reload hoặc bước build. `npm start` chạy cùng server.

## 8. Cách sử dụng

### Trang Xe tự lái 3D

1. Chọn điểm đến trong danh sách hoặc bấm một nút giao lộ trên bản đồ nhỏ.
2. Chọn chế độ ADAS: `off`, `base` hoặc `vn`.
3. Bấm **Bắt đầu hành trình**. Xe sẽ tìm đường, chạy theo làn và tự dừng tại đích.
4. Chọn camera **Theo xe**, **Toàn cảnh** hoặc **Sau xe**. Có thể kéo chuột để xoay và lăn chuột để zoom.
5. Dùng **Đặt lại**, **Tạm dừng**, tốc độ `1×/2×/4×`, âm cảnh báo hoặc **Dừng khẩn cấp** khi kiểm tra hành vi.
6. Chọn tình huống **Dừng đèn đỏ**, **Tàu hỏa đi ngang**, **Tàu điện đi ngang** hoặc **Xe chắn phía trước**. Nút **Dọn xe chắn / tiếp tục** xóa vật cản và cho phép mô phỏng tiếp tục.
7. Có thể điều khiển **Tự lái**, **Tiến lên**, **Đạp thắng / dừng** và **Lùi xe**. Các nút đèn cho phép dùng chu kỳ tự động, tất cả đỏ, Bắc–Nam xanh hoặc Đông–Tây xanh.

Trang này mô phỏng một thành phố 5×5 nút giao, đường đang mở, đường thi công, đường hạn chế, tàu hỏa, tàu điện và giao thông nền. Khi đổi đích giữa hành trình, xe tính lại đường từ giao lộ tiếp theo thay vì dịch chuyển tức thời.

### Trang Kịch bản ADAS

1. Chọn **Chế độ ADAS** và **Kịch bản**.
2. Bấm **Chạy lại** để tạo lượt mới với seed tiếp theo.
3. Dùng phím mũi tên: `↑` tăng tốc, `↓` phanh, `←` và `→` chuyển làn.
4. Dùng các nút góc nhìn, zoom và **Theo xe của bạn** để quan sát mô phỏng 3D.
5. Bấm **Đánh giá 200 lần / kịch bản** để chạy headless 200 seed cho từng kịch bản và từng mode. Kết quả hiển thị tỷ lệ va chạm, tốc độ va chạm trung bình, thời gian FCW và thời gian AEB.

### Trang So sánh ADAS

Trang `compare.html` chạy đồng thời hai trạng thái `base` và `vn` với cùng kịch bản, seed và điều kiện ban đầu. Có thể tạm dừng/tiếp tục, đổi tốc độ mô phỏng và **Chạy lại** để tăng seed. Có thể mở trực tiếp với tham số:

```text
http://127.0.0.1:8765/compare.html?scenario=cutin&seed=1
```

Các giá trị hợp lệ của `scenario` là tên kịch bản ở phần tiếp theo.

## 9. ADAS và kịch bản

### Chế độ

- `off`: tắt hỗ trợ ADAS.
- `base`: cấu hình cơ bản, chủ yếu giả định xe ô tô chạy trong làn; trong trang thành phố, xe máy có thể không được cấu hình này ưu tiên nhận diện.
- `vn`: cấu hình dành cho giao thông có xe máy luồn lách; bổ sung xử lý chuyển động ngang, khoảng đệm và vùng điểm mù.

### Bốn chức năng ADAS chính

- **ACC:** điều chỉnh tốc độ để giữ khoảng cách với xe phía trước.
- **FCW:** cảnh báo va chạm phía trước dựa trên TTC, tức thời gian dự kiến đến vùng va chạm.
- **AEB:** phanh tự động khi vật cản thật trong trạng thái mô phỏng tạo nguy cơ va chạm.
- **BSW:** cảnh báo xe ở vùng điểm mù trái/phải.

Bảy kịch bản của lõi mô phỏng là:

`lead_brake`, `cutin`, `weave`, `passby`, `blind`, `squeeze`, `oncoming_edge`.

`passby` hiện có trong lõi, batch test và API headless nhưng chưa xuất hiện trong danh sách chọn của hai trang giao diện chính.

## 10. Kiểm thử và công cụ

### Kiểm thử Node.js

```powershell
npm test
node tools/regression_test.js
node tools/batch_test.js
node tools/experiments.js
node tools/experiments.js --sensor
```

- `npm test`: chạy toàn bộ file trong `tests/`, gồm lõi ADAS, thành phố, va chạm, giao thông nền, chuyển động và tài nguyên GLB.
- `tools/regression_test.js`: chạy hồi quy nhiều seed với giá trị kỳ vọng trong script; có thể đối chiếu thêm báo cáo `docs/reports/baseline_summary.md`.
- `tools/batch_test.js`: tổng hợp 200 seed cho 7 kịch bản × 3 mode.
- `tools/experiments.js`: thử các cấu hình phản ứng; `--sensor` thêm độ trễ cảm biến và nhiễu có seed.

### Kiểm tra trình duyệt

Các file `tools/verify_*.js` chứa hàm dạng `async page => ...` cho một runner Playwright. Chúng không phải chương trình CLI chạy độc lập bằng `node`. Cần khởi động HTTP server trước khi gọi runner.

- `verify_browser.js`: kiểm tra trang so sánh, tạm dừng, seed, đổi kịch bản, mobile và trang ADAS đơn.
- `verify_city.js`: kiểm tra tải thành phố, chọn đích, hành trình, camera, đèn, tình huống và khẩn cấp.
- `verify_camera.js`: kiểm tra camera và các chế độ nhìn.
- `verify_vehicles.js`: kiểm tra model và kích thước xe hiển thị.
- `verify_road_scale.js`: kiểm tra tỷ lệ xe so với bề rộng đường.
- `verify_mermaid.js`: kiểm tra sơ đồ Mermaid; cần Internet nếu runner tải Mermaid từ CDN.

Ảnh do một số công cụ tạo ra là file kiểm tra sinh ra, không phải tài nguyên runtime.

## 11. Cấu trúc dự án

```text
Do_an/
├── index.html, city.html, compare.html   # Ba trang vào ứng dụng
├── src/
│   ├── adas/                           # Lõi kịch bản, vẽ 2D/3D
│   ├── city/                           # Thành phố, ADAS, chuyển động, CSS
│   └── compare/                        # Trang so sánh và CSS
├── assets/
│   ├── city-assets.json                # Danh mục tài nguyên
│   ├── models/                         # GLB, texture và giấy phép Kenney
│   └── vendor/three/                   # Three.js cục bộ và giấy phép MIT
├── tools/                              # Dev server, batch, hồi quy, dataset, kiểm tra
├── tests/                              # Kiểm thử Node.js và auditor Python
├── datasets/                           # Dataset và tài liệu schema
├── docs/
│   ├── reports/                        # Báo cáo JSON, baseline lịch sử
│   └── *.md, validation-protocol.json  # Hồ sơ chuyên sâu và giao thức
├── backups/                            # Bản phục hồi cũ; không phải tài nguyên runtime
├── package.json
└── README.md                           # Tổng quan và hướng dẫn duy nhất
```

Môi trường Python/cache cục bộ được giữ nguyên và bỏ qua khi đóng gói. Không cần chúng để chạy `npm run dev` hoặc kiểm thử Node.js.

## 12. Model, giấy phép và giới hạn

`assets/city-assets.json` lưu tên file, palette, SHA-256 và kích thước xe. Loader chỉ đổi đường dẫn texture khi đọc GLB; các model và texture được giữ cục bộ để chạy không cần CDN. Three.js có giấy phép MIT tại `assets/vendor/three/LICENSE`. Nguồn và giấy phép tài nguyên Kenney nằm trong `assets/models/Textures/`.

Mô phỏng chưa bao gồm đầy đủ camera perception, động lực học lốp, độ trễ điều khiển thực, người đi bộ, thời tiết hoặc mọi hành vi giao thông. `base` là cấu hình minh họa, không phải số đo của hãng xe. Không dùng kết quả mô phỏng để kết luận xe thật an toàn.

Xem thêm [hướng dẫn thành phố](docs/CITY_SIMULATOR.md), [sơ đồ](docs/diagrams.md) và [biên bản rà soát dự án](docs/PROJECT_CLEANUP.md).

## 13. Tổng kết tiến độ và bổ sung theo ba tiêu chí

Phần lịch sử dưới đây tổng hợp từ mã nguồn và tài liệu còn trong dự án, không phải nhật ký đầy đủ mọi lần thay đổi.

### 13.1. Những phần đã thực hiện từ trước đến nay

| Giai đoạn/hạng mục | Nội dung đã thực hiện | Bằng chứng/phạm vi |
|---|---|---|
| Mô phỏng ADAS | Lõi độc lập DOM, 7 kịch bản, off/base/vn, ACC/FCW/AEB/BSW/TTC, seed tái lập | `src/adas/sim.js`, trang kịch bản và so sánh |
| Thành phố 3D | Bản đồ 5×5 nút, Dijkstra, bám làn, chọn/đổi đích, đèn giao thông, tàu, vật cản, giao thông nền | `src/city/city-core.js`, `src/city/city-adas.js`, các module chuyển động/dựng cảnh |
| Giao diện vận hành | Camera, bản đồ nhỏ, tạm dừng, tốc độ mô phỏng, dừng khẩn cấp và nút tạo tình huống | `city.html`, `index.html`, `compare.html` |
| Thực nghiệm và hồi quy | Batch 200 seed, so sánh cùng seed, phản ứng tài xế, cảm biến nhiễu/trễ và kiểm thử tự động | `tools/batch_test.js`, `tools/experiments.js`, `tools/regression_test.js`, `tests/` |
| Tối ưu tài nguyên | Sắp xếp model, loại bản trùng, danh mục SHA-256, giữ Three.js/texture cục bộ | [Rà soát model](docs/MODEL_CLEANUP.md), `assets/city-assets.json` |
| Dọn dẹp và tài liệu | Loại bản cũ và đầu ra không dùng, lưu bản phục hồi, bổ sung kiến trúc/workflow/hướng dẫn | [Biên bản dọn dẹp](docs/PROJECT_CLEANUP.md), [Tổng quan](README.md) |
| Nhận diện camera trước đây | Đã từng có nhánh nhận diện camera; sau đó đã gỡ giao diện/backend/trọng số | Chỉ là lịch sử; phiên bản hiện tại đọc trạng thái mô phỏng, không có camera AI |
| Bổ sung ngày 27/10/2026 | Xuất dataset lượt/quỹ đạo, manifest/hash, chia tập theo seed, tài liệu tái sử dụng và kiểm thử dữ liệu | [Dataset](datasets/README.md), `tools/export_dataset.js`, `tests/dataset.test.js` |
| Chứng minh đóng góp ngày 27/10/2026 | So sánh off/base/vn và bốn biến thể bỏ từng nhóm cải tiến ADAS | `tools/ablation.js`, [Kết quả ablation](docs/reports/ablation-results.json) |

### 13.2. Kết quả kiểm tra đợt bổ sung

- `node --test tests/dataset.test.js`: **đạt**, gồm đối chiếu 210 lượt với lõi, hash giữa hai lần sinh, chia tập theo seed, frame cuối và bảo vệ không ghi đè.
- Sinh dataset thật: **4.200 lượt, 383.405 frame**, hoàn tất và có manifest SHA-256.
- Chạy ablation: **9.800 lượt**, hoàn tất; kết quả ở `docs/reports/ablation-results.json`.
- `npm test`: **83/84 kiểm tra đạt, 1 lỗi** tại `tests/city-runtime-safety.test.js:38`, tình huống 00:24 mong đợi `rail-queue` nhưng trả về `red-light`; chạy riêng test này vẫn lỗi. Các module thành phố và thuật toán ADAS không được sửa trong đợt bổ sung. Không coi toàn bộ kiểm thử dự án đã đạt.
- Không chạy kiểm tra giao diện/trình duyệt vì đợt này không thay đổi giao diện.

## 14. Tài liệu chuyên sâu và việc còn thiếu

| Sản phẩm | Nội dung/nơi xem |
|---|---|
| Ứng dụng mô phỏng | Ba trang thành phố, kịch bản và so sánh; hướng dẫn chạy tại [README](README.md) |
| Dataset và schema | [Tài liệu dataset](datasets/README.md), dữ liệu tại `datasets/v1/` |
| Báo cáo ablation | [Kết quả](docs/reports/ablation-results.json) |
| Giao thức và kiểm chứng bổ sung | [Hướng dẫn, kết quả và giới hạn](docs/INDEPENDENT_VALIDATION.md), [holdout](docs/reports/holdout-results.json), [audit](docs/reports/dataset-audit.json) |
| Nghiên cứu liên quan | [Bảng đối chiếu và phạm vi tuyên bố tính mới](docs/RELATED_WORK.md) |
| Hồ sơ quyền phát hành | [Nguồn gốc và phần cần xác nhận](docs/DATASET_RIGHTS.md) |
| Kế hoạch đủ ba tiêu chí | [Các bước, trạng thái và bảng đối chiếu khóa trước](docs/CRITERIA_ROADMAP.md) |

Các bước tiếp theo theo thứ tự phụ thuộc: lấy danh sách đề tài khóa trước và xác nhận chủ sở hữu; xử lý lỗi chức năng còn tồn tại; hoàn thiện minh chứng tái sử dụng và baseline liên quan; kiểm chứng trên kịch bản/dữ liệu khác; nhờ người ngoài nhóm chạy lại. Nhận diện camera, người đi bộ, thời tiết và mô hình vật lý chi tiết là hướng mở rộng, chưa phải chức năng đã hoàn thành.


## 15. Sắp xếp lại dự án và cách kiểm tra

Đã gộp tài liệu tổng quan vào README, chuyển mã theo chức năng vào `src/`, gom model/thư viện/danh mục vào `assets/`, đưa batch/hồi quy/thực nghiệm vào `tools/`, báo cáo vào `docs/reports/` và ZIP phục hồi vào `backups/`. Ba HTML vẫn ở gốc để giữ URL sử dụng.

Đã cập nhật import, đường dẫn tài nguyên, công cụ và kiểm thử. Các file dữ liệu v1 và báo cáo thực nghiệm lịch sử được giữ nguyên nội dung/hash; hash runner/generator trong báo cáo cũ mô tả phiên bản trước khi đổi đường dẫn, không phải hash mã hiện tại. Lõi `src/adas/sim.js` giữ nguyên byte so với phiên bản tạo v1. Muốn đánh giá phiên bản mới, xuất báo cáo mới và lưu metadata mới.

Chi tiết di chuyển và kết quả xác minh nằm trong [biên bản sắp xếp](docs/REORGANIZATION.md).

Kiểm tra sau sắp xếp: 82 liên kết/import tĩnh hợp lệ; cả ba trang đạt kiểm tra trình duyệt, không có lỗi JS/HTTP; hồi quy ADAS và kiểm tra dataset đạt. Lượt chạy bộ Node tests có 81/82 đạt; test dev server thêm sau đó chạy riêng đạt 1/1. Vẫn còn lỗi thành phố đã biết `red-light`/`rail-queue`, xem biên bản. Lệnh `npm test` hiện chọn thêm test dev server ở những lần chạy tiếp theo.
## 16. Benchmark tái sử dụng: dự báo quỹ đạo xe máy

Đã triển khai bài toán thứ hai trên cùng dataset: baseline vận tốc không đổi và giữ nguyên vị trí, dự báo 0,5/1 giây, đo ADE/FDE theo split/scenario/mode. Reader đọc từng episode, kiểm hash và giữ nguyên chia tập theo seed; không dùng tương lai làm đầu vào, loại cửa sổ thiếu nhãn. Không huấn luyện mô hình trong bước này.

```powershell
npm run dataset:example
npm run benchmark:trajectory -- datasets/v1 docs/reports/trajectory-repeat.json
```

Kết quả đã chạy: tập test có **15.462** cửa sổ 0,5 giây và **14.682** cửa sổ 1 giây. Baseline vận tốc không đổi đạt ADE/FDE **0,0503/0,1075 m** ở 0,5 giây và **0,1553/0,3830 m** ở 1 giây. Đây là kết quả trên ground truth mô phỏng; cửa sổ chồng lấn và lượt kết thúc sớm tạo giới hạn được ghi trong báo cáo.

Xem [giao thức, ví dụ reader, bảng kết quả và giới hạn](docs/TRAJECTORY_BENCHMARK.md), [JSON kết quả](docs/reports/trajectory-benchmark.json). Bước này bổ sung bằng chứng dataset phục vụ cả đánh giá ADAS và dự báo quỹ đạo; chưa giải quyết quyền phát hành, độ đại diện thực tế hoặc việc không trùng đề tài khóa trước.

## 17. Đánh giá chất lượng, độ đa dạng và scale up dataset

Đã kiểm tra dataset v1: **4.200 lượt, 383.405 frame, 1.296.293 actor-frame**; hash hợp lệ, đủ tổ hợp kịch bản/seed/mode, chưa phát hiện lỗi cấu trúc hoặc nhãn theo các kiểm tra đã triển khai. Có **1.514 lượt va chạm (36,05%)**; số lượt theo kịch bản cân bằng nhưng nhãn/frame không mặc định cân bằng.

**Độ đa dạng thực tế:** 7 kịch bản, 3 mode, **1.400 trạng thái đầu khác nhau**, **3.226 quỹ đạo vật lý khác nhau**. Cùng seed được chạy ở ba mode nên không coi 4.200 lượt là 4.200 đầu vào độc lập. Không phát hiện chữ ký trùng chính xác xuyên tập trong phạm vi kiểm tra; chưa kiểm near-duplicate. Ego v1 chỉ khởi đầu **50,04 km/h**, nên tăng seed chưa tăng đa dạng tốc độ ego hoặc thêm loại tình huống.

Đã xuất và giữ ba bộ dữ liệu để đo thực tế trên máy hiện tại:

| Seed | Lượt | Dung lượng MB | Thời gian tạo (s) | RSS đỉnh worker (MiB) |
|---:|---:|---:|---:|---:|
| 200 | 4.200 | 299,1 | 8,31 | 164,2 |
| 500 | 10.500 | 745,7 | 16,71 | 211,2 |
| 1.000 | 21.000 | 1.493,6 | 39,98 | 280,3 |

Mỗi mức chỉ đo một lần, chạy tuần tự trong tiến trình mới; không suy ra bảo đảm hiệu năng trên máy khác hoặc mở rộng phân tán. Exporter đã chuyển băm SHA-256 sang đọc từng khối 1 MiB để tránh nạp toàn file lớn vào RAM. CSV/JSONL của bộ 200 seed sinh lại trùng hash v1; không thay dữ liệu v1. Các bộ scale giữ tại `.local-artifacts/dataset-scale/` (gitignore), báo cáo và hash giữ trong `docs/reports/`.

```powershell
npm run dataset:quality -- datasets/v1 docs/reports/dataset-quality-repeat.json
npm run benchmark:scale -- docs/reports/dataset-scale-repeat.json .local-artifacts/dataset-scale-repeat
```

Xem [giao thức, kết quả đầy đủ và giới hạn](docs/DATASET_QUALITY_SCALE.md), [chất lượng JSON](docs/reports/dataset-quality.json), [scale JSON](docs/reports/dataset-scale.json). Bốn kiểm thử mới về chất lượng/scale và năm kiểm thử exporter/quỹ đạo liên quan đều đạt. Tiêu chí mở rộng số lượng đã có bằng chứng; độ đại diện dữ liệu thực, đa dạng ngoài bảy kịch bản và quyền phát hành vẫn chưa hoàn tất.

## 18. So sánh công thức tham chiếu trên cùng điều kiện

Đã chạy **28.000 lượt** trên 7 kịch bản, seed 20001–20200, 4 điều kiện và 5 phương pháp/cấu hình: off/base/vn, **TTC 1D + DRAC**, **TTC 2D + DRAC**. Các baseline do dự án triển khai từ công thức tham chiếu, có nguồn và phạm vi đơn giản hóa; không phải chạy SUMO, tái lập đầy đủ bài báo hay đánh giá ADAS thương mại. Cùng động cơ mô phỏng/cảm biến/phanh, đầu vào ghép theo seed; hai reference dùng BSW chung với vn.

| Nhóm kết quả | TTC 2D + DRAC | vn | Ý nghĩa |
|---|---:|---:|---|
| Mặc định, weave | 30/200 va chạm | 12/200 | vn ít hơn ở nhóm này |
| Trễ/nhiễu, lead_brake | 5/200 va chạm | 37/200 | vn kém hơn ở nhóm này |
| 65 km/h, cutin | 54/200 va chạm | 94/200 | vn kém hơn ở nhóm này |
| Mặc định, passby | AEB 0,032 s/lượt | AEB 0,448 s/lượt | vn can thiệp không mong muốn nhiều hơn dù đều không va chạm |

**Kết luận:** vn là cấu hình quy tắc được khảo sát, chưa có bằng chứng là thuật toán mới hoặc luôn tốt hơn phương pháp liên quan. Đóng góp hiện có là bộ tình huống/dataset tái lập và thực nghiệm có đối chứng, ablation, phân tích đánh đổi. Xem [phương pháp, nguồn, kết quả đầy đủ và giới hạn](docs/METHOD_COMPARISON.md), [JSON](docs/reports/method-comparison.json).

```powershell
npm run experiment:methods -- docs/reports/method-comparison-repeat.json
```

Đã mở rộng API lõi kịch bản để nhận controller tùy chọn; đường chạy mặc định giữ nguyên kết quả. 33 kiểm thử ADAS/phương pháp và hồi quy tham chiếu 3.000 lượt đạt. Hash mã hiện tại thay đổi vì API mới; các báo cáo/dataset lịch sử giữ nguyên và không được giả định mang hash mã mới.

## 19. Hồ sơ giấy phép và gói tái lập ngoài nhóm

Người dùng đã chọn **CC BY 4.0 cho dataset**, không yêu cầu chốt tên chủ sở hữu ở bước chuẩn bị, **chưa chọn người nhận**. Hồ sơ ghi `license_selected_rights_unverified`: đã chọn giấy phép nhưng quyền cấp phép/chuyển gói chưa xác minh; chưa có thông báo cấp phép có hiệu lực, chưa gửi cho ai hoặc công bố dataset. Không đánh dấu kiểm chứng bên thứ ba hoàn tất từ lần chạy nội bộ.

Đã chuẩn bị:

- [Ghi nhận lựa chọn giấy phép](docs/release/DATASET_LICENSE_SELECTION.md) và [quyết định quyền](docs/release/rights-decision.json).
- [Hướng dẫn tái lập](docs/REPRODUCIBILITY.md), [thư mời nháp](docs/release/REVIEW_REQUEST.md), [biên bản để người ngoài nhóm tự xác nhận](docs/release/REPRODUCTION_RECORD.md).
- Gói cục bộ `.local-artifacts/review-package-selected-cc/adas-reproduction.zip`, kèm SHA-256, inventory từng file và biên nhận chuẩn bị. Đây là tập con ADAS/dataset, không chứa thành phố/model/cache/backup hay dữ liệu scale.
- Runner tự ghi log/exit code, kiểm inventory trước/sau và so các trường kết quả với tham chiếu; không tự xác nhận danh tính/người ngoài nhóm.

```powershell
npm run review:reproduce -- .local-artifacts/reproduction-new
```

Chạy trên gói giải nén dùng `node tools/run_reproduction.js` (không cần npm install). Đã thử nội bộ trên workspace và kiểm tra lại từ bản ZIP giải nén riêng trên cùng máy; kết quả máy không thay thế biên bản của người ngoài nhóm trên máy khác. Chi tiết bằng chứng chuẩn bị ở [báo cáo](docs/reports/reproduction-preparation.json).

Bước còn lại: khi có người nhận và phạm vi chia sẻ được xác nhận, chuyển đúng gói/hash; người đó tự chạy và trả log/biên bản có thật. Nếu quyết định quyền thay đổi, tạo gói mới thay vì dùng bản đóng băng còn ghi chưa xác minh.
