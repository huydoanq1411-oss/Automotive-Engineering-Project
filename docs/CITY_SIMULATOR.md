# Xe tự lái

## Cập nhật chuyển động và đường sắt

Xe nền không còn bị xóa hoặc chuyển về điểm sinh khi chờ lâu/hết hành trình.
Xe nền nối tiếp sang đoạn đường hợp lệ khi gần hết tuyến. Trang thành phố không tự chèn tình huống thử nghiệm hoặc hiển thị nhãn tình huống. Trước mỗi bước di chuyển, hệ thống kiểm tra toàn bộ thân xe để tránh xe chồng lên nhau, kể cả khi tắt ADAS.

Cảnh báo tàu chỉ xuất hiện khi xe đến gần vạch dừng, có tính khoảng phanh theo
tốc độ. Rào chắn tàu hỏa và tàu điện hoạt động độc lập tại từng giao cắt; thanh
chắn nâng lên khi đuôi tàu đã qua hết phần đường tại giao cắt đó.

Bảng điều khiển trên máy tính dùng hai cột bằng nhau, các bảng cùng hàng cao bằng nhau. Màn hình nhỏ dùng bố cục dọc và có thể cuộn.

Mở `http://127.0.0.1:8765/city.html`. Trang chính `index.html` có liên kết
**Xe tự lái · Bản đồ và tình huống giao thông**.

Khởi động server từ thư mục dự án nếu chưa chạy:

```powershell
.\.venv\Scripts\python.exe -m http.server 8765 --bind 127.0.0.1
```

Thành phố dùng JavaScript và Three.js cục bộ, không cần backend nhận diện hoặc kết nối
Internet khi chạy. Không mở `city.html` bằng `file://` vì trình duyệt cần HTTP để đọc GLB.

## Điều khiển

1. Chọn điểm đến trong danh sách hoặc bấm nút giao lộ trên bản đồ.
2. Bấm **Bắt đầu hành trình**. Xe chạy bên phải, giảm tốc khi rẽ và tự dừng tại đích.
3. Chọn **Theo xe**, **Toàn cảnh** hoặc **Sau xe**. Kéo chuột để xoay, cuộn để phóng to.
4. Chọn lại điểm đến khi đang chạy: xe giữ vị trí/làn hiện tại và tính lại đường
   từ giao lộ tiếp theo, không nhảy vị trí.
5. Bấm **Tạm dừng**, chọn thời gian 1×/2×/4× hoặc **Dừng khẩn cấp** khi cần.

Các nút đèn điều khiển toàn bộ giao lộ: **Tự động**, **Tất cả đỏ**,
**Bắc–Nam xanh**, **Đông–Tây xanh**. Chu kỳ tự động gồm 11 giây mỗi hướng xanh,
xen hai khoảng 2 giây tất cả đỏ. Xe đã vào vùng giao cắt được tiếp tục thoát ra;
đèn đỏ không yêu cầu xe đang trong giao lộ dừng giữa đường.

Các nút **Tình huống kiểm tra** thiết lập lại vị trí xe và bỏ giao thông nền để
tách từng nguy cơ: đèn đỏ, tàu hỏa, tàu điện, xe chắn. Đây là kịch bản chủ động,
không phải nút thay đổi tín hiệu AI giả. Nguy cơ thật trong trạng thái mô phỏng
được đưa vào bộ điều khiển để tính phanh. **Dọn xe chắn / tiếp tục** xóa xe chắn
và lệnh khẩn cấp; xe vẫn chờ nếu đèn hoặc đường ray chưa cho phép đi.

## Thành phố và tài nguyên

- 25 nút giao, 39 đoạn đường, có ngã tư, ngã ba và các góc cua.
- Một đoạn đường đang thi công và một đoạn cấm: cả hai bị loại khỏi đồ thị tìm đường.
- Khu dân cư thấp tầng, khu trung tâm, hai ô công viên, quảng trường và khu công nghiệp
  có nhà xưởng, container, pin mặt trời và tháp nước. Tỷ lệ nhà giữ nguyên, chiều cao
  được giới hạn để không che kín xe và giao lộ.
- Tuyến tàu hỏa ngang tại `z=24`, tuyến tàu điện dọc tại `x=24`, thanh chắn ray và sân ga.
- 24 xe nền phân bổ trên các đường đang mở: sedan, hatchback, taxi, SUV, van, xe máy,
  xe giao hàng, xe rác, xe tải và xe chuyên dụng. Kích thước hiển thị dùng cùng chiều
  dài/rộng với mô phỏng và ADAS. Vị trí xe nền hiển thị trên bản đồ nhỏ.
- Xe điều khiển chính dùng `sedan-sports.glb`; 49 loại model được chọn trong `assets/city-assets.json`.
- Tàu hàng dùng đầu máy và toa hàng riêng; tàu điện dùng model tram hiện đại.
- Đường và xe cùng sử dụng đơn vị mét trong cảnh. Tốc độ hiển thị km/h.

Nội dung các GLB được chọn được giữ nguyên, ba biến thể xưởng được đặt tên rõ nghĩa.
Các GLB đều tham chiếu `Textures/colormap.png` nhưng thuộc nhiều bộ tài nguyên.
`assets/city-assets.json` lưu tên file, SHA-256, palette, nhóm nhà và kích thước xe;
loader chỉ đổi đường dẫn texture lúc tải. File `assets/models/Textures/city-palettes.json`
giữ ánh xạ palette tương ứng để kiểm tra hoặc dùng lại.
`tools/fetch_city_palettes.py` đối chiếu SHA-256 của GLB với các archive Kenney
để lấy đúng palette mà không ghi đè GLB. Nguồn và giấy phép CC0 được lưu cạnh texture:

- [City Kit Roads](https://kenney.nl/assets/city-kit-roads)
- [City Kit Commercial](https://kenney.nl/assets/city-kit-commercial)
- [City Kit Industrial](https://kenney.nl/assets/city-kit-industrial)
- [Train Kit](https://kenney.nl/assets/train-kit)
- [Car Kit](https://kenney.nl/assets/car-kit)
- Bảng màu Car Kit cũ tiếp tục tồn tại cho trang ADAS cũ. Bộ Suburban không khớp GLB cục bộ và không được gán.

Three.js 0.160.0 nằm trong `assets/vendor/three`, kèm giấy phép MIT.

## Bộ điều khiển

ADAS trong thành phố được mở rộng bằng `src/city/city-adas.js`:

- **ACC:** điều chỉnh tốc độ theo xe cùng hướng phía trước, với khoảng cách mong
  muốn `3 + 1,4 × v` mét (v tính bằng m/s); dừng hẳn sau mục tiêu đứng yên thay vì bò sát.
- **FCW / TTC:** dự báo giao nhau giữa các vùng xe theo vận tốc hiện tại trong 4 giây;
  bật cảnh báo khi thời gian va chạm dự kiến dưới 3 giây.
- **BSW:** báo có phương tiện ở vùng điểm mù trái/phải.
- **Xe cắt ngang:** cảnh báo khi dự báo va chạm liên quan tới chuyển động ngang.
- **AEB:** hiển thị trạng thái can thiệp từ bộ phanh nguy cơ thực tế của lõi mô phỏng.

Thanh ADAS dưới khung quan sát hiển thị tốc độ mục tiêu ACC, FCW, AEB, điểm mù và TTC.
TTC là dự báo từ trạng thái mô phỏng và giả định giữ nguyên vận tốc, không phải số đo
từ camera thật. Các tính năng này thuộc trang Xe tự lái; trang ADAS cũ vẫn giữ các
kịch bản và cấu hình hồi quy riêng.

`src/city/city-core.js` không phụ thuộc DOM, dùng chung trên trình duyệt và Node:

- Dijkstra tìm đường theo chiều dài và loại bỏ đoạn đường bị đóng.
- Đường bám làn được nối bằng các đoạn quadratic tại giao lộ.
- Bộ điều khiển tốc độ giới hạn gia tốc/giảm tốc, giảm tốc trước góc cua.
- Khoảng cách dừng sử dụng `v²/(2a)`, điểm dừng và khoảng cách vật cản phía trước.
- Đặt quyền chiếm giao lộ để tránh xe từ nhiều hướng cùng vào vùng giao cắt.
- Dự báo tàu trong cửa sổ tiếp cận, phanh trước đường ray và tiếp tục sau khi tàu đi qua.
- Kiểm tra khoảng trống hình học cuối mỗi bước trước khi cho xe tiến vào vùng bị chiếm.
- Cảnh báo vàng khi rẽ/nhường đường; cảnh báo đỏ và vòng đỏ khi có xe chắn,
  tàu đi ngang hoặc lệnh khẩn cấp. Nhật ký ghi thay đổi quyết định thực tế.

Đây là **bộ điều khiển mô phỏng theo thuật toán và luật**, chưa phải AI học sâu
được huấn luyện. Nó đọc vị trí thật của thế giới mô phỏng. Cảm biến, động lực học lốp, độ trễ, người đi bộ và dự đoán hành vi
phức tạp chưa được mô hình hóa; không dùng kết quả này để tuyên bố an toàn xe thật.
Giao thông nền chạy vòng các lộ trình cố định. Xe kết thúc tuyến rời đường và chờ
vị trí tái xuất phát trống, tránh đứng chắn giao lộ trong lúc chờ lượt mới.

## Kiểm tra

```powershell
npm test
```

57 kiểm tra Node gồm 33 kiểm tra ADAS trước đó, 6 kiểm tra ADAS thành phố, 11 kiểm tra thành phố, 3 kiểm tra tài nguyên và 4 kiểm tra
chuyển động hiển thị: toàn bộ
cặp điểm đến có đường hợp lệ, tránh đường đóng, dừng/chạy theo đèn, hai tuyến tàu,
xe chắn, khẩn cấp, đổi đích không nhảy vị trí và đến đích khi có xe nền. Kiểm tra
hành trình tới tất cả 24 đích còn lại xác nhận xe đến nơi trong 300 giây mô phỏng
và không chồng lấn với vùng va chạm của xe/tàu trong các lần chạy đó.

`tools/verify_city.js` kiểm tra trình duyệt thật: tải đủ GLB, chọn đích bằng danh
sách/bản đồ, tạm dừng thời gian, bốn tình huống, cảnh báo đỏ, khẩn cấp và điều
khiển đèn. Khi chạy công cụ, ảnh kiểm tra được tạo lại trong `docs/img/`.

Các bài thử xác nhận kịch bản đã dựng, chưa phải đánh giá đầy đủ mọi tình huống
giao thông hay hiệu năng trên thiết bị di động thật.

## Chuyển động khi rẽ

`src/city/city-motion.js` tính hướng hiển thị liên tục từ vị trí phía trước/sau xe trên đường
bám làn, nội suy giữa hai bước vật lý và làm mượt góc theo thời gian thực. Camera sau
xe dùng cùng hướng hiển thị. Đường bám và kiểm tra va chạm trong lõi vật lý được giữ nguyên.
Các vật cản đứng yên không cần đường bám vẫn được hiển thị tại vị trí của chúng.

Bốn kiểm tra chuyển động xác nhận hướng liên tục tại các mối nối đường cua, xoay qua
biên ±180° theo đường ngắn, phản hồi nhất quán ở 30/60/120 Hz và nội suy không vượt
vị trí vật lý. Một lượt rẽ thử 8 giây trong Chrome tại 1280×720 ghi nhận 481 khung hình,
góc xoay tối đa khoảng 0,57° mỗi khung hình và không có khoảng khung hình trên 50 ms.
Đây là phép đo trong môi trường kiểm tra, không bảo đảm hiệu năng trên mọi máy.
