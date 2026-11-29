# Benchmark dự báo quỹ đạo xe máy

Ngày 27/10/2026. Đây là bài toán tái sử dụng thứ hai đã được triển khai trên dataset v1, bên cạnh đánh giá ADAS. Benchmark dùng baseline vật lý cố định, không huấn luyện mô hình học máy và không chỉnh tham số trên tập test.

## Cách chạy

Tại thư mục gốc dự án, dùng Node.js 22 trở lên; không cần cài thêm package:

```powershell
npm run dataset:example
npm run benchmark:trajectory -- datasets/v1 docs/reports/trajectory-repeat.json
node --test tests/trajectory.test.js
```

`dataset:example` mặc định đọc lượt `cutin-9-off`, in metadata, một đầu vào hiện tại, nhãn quỹ đạo tương lai 1 giây và dự báo tương ứng. Chọn lượt khác bằng:

```powershell
npm run dataset:example -- datasets/v1 weave-19-vn
```

`benchmark:trajectory` mặc định ghi `docs/reports/trajectory-benchmark.json`; báo cáo này đã có nên chạy lại cần chỉ định file mới như ví dụ trên. Công cụ kiểm tra hash hai file dữ liệu trước khi đọc, từ chối ghi đè báo cáo và không sửa dataset.

## Ví dụ sử dụng reader trong mã

Các đường dẫn require dưới đây áp dụng cho script đặt trực tiếp trong `tools/`:

```javascript
const { readEpisodes, verifyDataset } = require('./dataset/reader');
const { windows, predict, score } = require('./dataset/trajectory');

async function example() {
  const dir = 'datasets/v1';
  const manifest = await verifyDataset(dir);
  const sampleDt = manifest.simulation_dt_s * manifest.sample_every_steps;
  for await (const episode of readEpisodes(dir)) {
    if (episode.metadata.split !== 'test') continue;
    for (const window of windows(episode, 1, sampleDt, 0.5)) {
      if (window.skipped) continue;
      const forecast = window.future.map(({ dt }) => predict(window.actor, dt, 'constant_velocity'));
      console.log(episode.metadata.episode_id, forecast,
        score(window.actor, window.future, 'constant_velocity'));
      return;
    }
  }
}
example().catch(console.error);
```

Reader đọc JSONL tuần tự và giữ một episode trong RAM; không nạp toàn bộ file quỹ đạo khoảng 299 MB. Metadata CSV nhỏ được giữ trong bộ nhớ. Dataset phải sắp liên tục theo episode như exporter v1; reader từ chối episode lặp lại không liền nhau, thời gian không tăng hoặc split sai. Reader CSV v1 hỗ trợ định dạng scalar không có dấu ngoặc kép do exporter tạo; không phải parser CSV tổng quát.

## Giao thức đánh giá

- **Đối tượng:** actor có `type=moto`, bao gồm các mode off/base/vn. Báo cáo chi tiết tách split, scenario, mode, chân trời và baseline. `lead_brake` không có xe máy nên không tạo mẫu dự báo.
- **Đầu vào:** x, y, vận tốc ngang và dọc tại thời điểm dự báo; đây là ground truth trong mô phỏng. Không sử dụng cảnh báo ADAS, nhãn va chạm, kết quả cuối lượt hoặc trạng thái tương lai làm đặc trưng.
- **Thời điểm bắt đầu:** cách nhau 0,5 giây trong từng episode. Không ghép actor giữa các episode hay qua biên chia tập.
- **Nhãn:** vị trí tương lai ở mỗi 0,1 giây đến chân trời 0,5 hoặc 1 giây. Chỉ nhận cửa sổ đủ frame đúng thời gian và cùng actor ID; không nội suy đoạn cuối không đều hoặc ngoại suy sau kết thúc.
- **Chia tập:** giữ train/validation/test của dataset theo seed. Hai baseline không cần fit; báo cáo cả ba tập để mô tả, không dùng test để chọn mô hình/tham số.
- **Baseline vận tốc không đổi:** x dự báo = x hiện tại + vx × thời gian; tương tự cho y.
- **Baseline giữ nguyên vị trí:** mọi vị trí tương lai bằng vị trí tại thời điểm dự báo. Đây là mốc đối chứng đơn giản, không phải phương pháp mạnh đã công bố.

Với mỗi cửa sổ, sai số tại từng bước là khoảng cách Euclid giữa vị trí dự báo và vị trí thật, đơn vị mét. **ADE** là trung bình sai số trên mọi bước tương lai (không tính điểm đầu); **FDE** là sai số tại chân trời cuối. Báo cáo lấy trung bình theo actor-window; cửa sổ nhiều frame hơn không tự được tăng trọng số. Các nhóm/tập không có cửa sổ hợp lệ có số mẫu 0 và metric null.

## Kết quả đã chạy trên dataset v1

[Báo cáo JSON đầy đủ](reports/trajectory-benchmark.json) lưu hash dữ liệu, manifest và mã; kết quả chi tiết cùng số cửa sổ bị loại cho từng nhóm nằm trong `rows` và `coverage`.

| Tập | Chân trời | Cửa sổ hợp lệ mỗi baseline | ADE vận tốc không đổi (m) | FDE vận tốc không đổi (m) |
|---|---:|---:|---:|---:|
| Train | 0,5 s | 107.742 | 0,0500 | 0,1066 |
| Validation | 0,5 s | 30.432 | 0,0493 | 0,1050 |
| Test | 0,5 s | 15.462 | 0,0503 | 0,1075 |
| Train | 1 s | 102.282 | 0,1539 | 0,3785 |
| Validation | 1 s | 28.872 | 0,1509 | 0,3707 |
| Test | 1 s | 14.682 | 0,1553 | 0,3830 |

Trên test, baseline giữ nguyên vị trí có ADE/FDE **3,2294/5,3822 m** ở 0,5 giây và **5,9239/10,7687 m** ở 1 giây. Hai baseline được đánh giá trên chính xác cùng cửa sổ. Không suy ra mô hình vận tốc không đổi vượt phương pháp học máy hoặc phương pháp công bố khác từ so sánh này.

## Giới hạn và kiểm tra

- Cửa sổ chồng lấn có tương quan; không coi mỗi cửa sổ là một quan sát độc lập để suy diễn thống kê. Báo cáo hiện là thống kê mô tả, không có khoảng tin cậy.
- Episode dài và tình huống nhiều actor có trọng số lớn hơn khi gộp theo cửa sổ; luôn đọc thêm bảng theo scenario/mode.
- Episode kết thúc khi va chạm/hết thời gian: cửa sổ thiếu tương lai bị loại, tạo thiên lệch về những đoạn còn quan sát đủ lâu. Báo cáo có số candidate/evaluated/skipped; không coi các mẫu bị loại là dự báo đúng.
- Nhãn tương lai có thể chứa frame va chạm tại đúng cuối cửa sổ, nhưng không có nhãn sau khi lượt kết thúc. Tương lai của actor được hiểu theo chính sách điều khiển của từng mode.
- Sai số thấp một phần do vận tốc ground truth và hành vi mô phỏng đơn giản; chưa chứng minh khả năng dự báo từ camera, trên dữ liệu thực hoặc ở kịch bản chưa thấy.
- Bốn kiểm thử đạt: công thức ADE/FDE tính tay; cửa sổ không vượt cuối lượt/không đều; actor bị thiếu; reader và pipeline end-to-end với quỹ đạo viết tay, kiểm hash/split và không ghi đè.
- Quyền phát hành dataset vẫn chưa xác nhận; benchmark không thay thế hồ sơ quyền hoặc kiểm chứng bên thứ ba.
