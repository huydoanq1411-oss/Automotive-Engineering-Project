# Kết quả mô phỏng ADAS

`base` là giả định minh họa, không phải kết quả đo trên sản phẩm của hãng xe nào.

Nguồn: `results.csv`; mỗi nhóm dùng seed 1–200. Không gộp các thời gian phản ứng.
Tỷ lệ va chạm tính theo số lần chạy có va chạm. Vận tốc va chạm trung bình chỉ tính các lần có va chạm.
`impact_kmh` giữ công thức cũ: max(0, vận tốc dọc ego − vận tốc dọc vật thể); không phải độ lớn vận tốc va chạm 2D.
Dấu — nghĩa là không có va chạm. FCW/AEB là tổng thời gian kích hoạt trung bình mỗi lần chạy, đến lúc va chạm hoặc hết thời gian.
Chỉ dùng thời gian FCW/AEB ở `passby` làm chỉ số báo nhầm.

## Không phản ứng

| Kịch bản | Chế độ | Số lần | Va chạm (%) | Vận tốc va chạm TB (km/h) | FCW TB (s) | AEB TB (s) |
|---|---|---:|---:|---:|---:|---:|
| lead_brake | off | 200 | 100.0 | 50.040 | 0.000 | 0.000 |
| lead_brake | base | 200 | 0.0 | — | 2.485 | 3.007 |
| lead_brake | vn | 200 | 0.0 | — | 2.485 | 3.007 |
| cutin | off | 200 | 100.0 | 24.870 | 0.000 | 0.000 |
| cutin | base | 200 | 78.5 | 21.973 | 0.402 | 0.588 |
| cutin | vn | 200 | 0.5 | 0.000 | 1.549 | 2.181 |
| weave | off | 200 | 89.0 | 16.144 | 0.000 | 0.000 |
| weave | base | 200 | 22.5 | 12.303 | 1.187 | 1.182 |
| weave | vn | 200 | 7.0 | 1.308 | 1.261 | 1.441 |
| passby | off | 200 | 0.0 | — | 0.000 | 0.000 |
| passby | base | 200 | 0.0 | — | 0.000 | 0.000 |
| passby | vn | 200 | 0.0 | — | 0.954 | 0.468 |
| blind | off | 200 | 100.0 | 0.000 | 0.000 | 0.000 |
| blind | base | 200 | 100.0 | 0.000 | 0.000 | 0.000 |
| blind | vn | 200 | 0.0 | — | 0.143 | 0.754 |
| squeeze | off | 200 | 100.0 | 18.369 | 0.000 | 0.000 |
| squeeze | base | 200 | 0.0 | — | 2.209 | 1.653 |
| squeeze | vn | 200 | 0.0 | — | 2.127 | 2.017 |
| oncoming_edge | off | 200 | 100.0 | 75.240 | 0.000 | 0.000 |
| oncoming_edge | base | 200 | 51.5 | 46.862 | 1.326 | 1.811 |
| oncoming_edge | vn | 200 | 0.0 | — | 3.854 | 5.771 |

## Phản ứng sau 1 s

| Kịch bản | Chế độ | Số lần | Va chạm (%) | Vận tốc va chạm TB (km/h) | FCW TB (s) | AEB TB (s) |
|---|---|---:|---:|---:|---:|---:|
| lead_brake | off | 200 | 100.0 | 36.931 | 0.000 | 0.000 |
| lead_brake | base | 200 | 0.0 | — | 2.355 | 2.889 |
| lead_brake | vn | 200 | 0.0 | — | 2.355 | 2.889 |
| cutin | off | 200 | 49.0 | 15.380 | 0.000 | 0.000 |
| cutin | base | 200 | 43.0 | 15.975 | 0.285 | 0.641 |
| cutin | vn | 200 | 0.5 | 0.000 | 1.069 | 1.841 |
| weave | off | 200 | 18.5 | 12.200 | 0.000 | 0.000 |
| weave | base | 200 | 10.5 | 11.965 | 0.792 | 0.742 |
| weave | vn | 200 | 4.0 | 0.187 | 1.149 | 1.295 |
| passby | off | 200 | 0.0 | — | 0.000 | 0.000 |
| passby | base | 200 | 0.0 | — | 0.000 | 0.000 |
| passby | vn | 200 | 0.0 | — | 0.940 | 0.454 |
| blind | off | 200 | 100.0 | 0.000 | 0.000 | 0.000 |
| blind | base | 200 | 100.0 | 0.000 | 0.000 | 0.000 |
| blind | vn | 200 | 0.0 | — | 0.143 | 0.754 |
| squeeze | off | 200 | 1.5 | 6.778 | 0.000 | 0.000 |
| squeeze | base | 200 | 0.0 | — | 1.674 | 1.355 |
| squeeze | vn | 200 | 0.0 | — | 1.201 | 1.294 |
| oncoming_edge | off | 200 | 96.0 | 66.754 | 0.000 | 0.000 |
| oncoming_edge | base | 200 | 51.5 | 46.862 | 1.326 | 1.811 |
| oncoming_edge | vn | 200 | 0.0 | — | 3.961 | 5.878 |

## Phản ứng sau 1.5 s

| Kịch bản | Chế độ | Số lần | Va chạm (%) | Vận tốc va chạm TB (km/h) | FCW TB (s) | AEB TB (s) |
|---|---|---:|---:|---:|---:|---:|
| lead_brake | off | 200 | 100.0 | 48.755 | 0.000 | 0.000 |
| lead_brake | base | 200 | 0.0 | — | 2.358 | 2.893 |
| lead_brake | vn | 200 | 0.0 | — | 2.358 | 2.893 |
| cutin | off | 200 | 84.0 | 21.523 | 0.000 | 0.000 |
| cutin | base | 200 | 78.5 | 21.973 | 0.385 | 0.572 |
| cutin | vn | 200 | 0.5 | 0.000 | 1.122 | 1.885 |
| weave | off | 200 | 31.5 | 12.253 | 0.000 | 0.000 |
| weave | base | 200 | 13.5 | 12.059 | 0.926 | 0.942 |
| weave | vn | 200 | 4.0 | 0.302 | 1.185 | 1.340 |
| passby | off | 200 | 0.0 | — | 0.000 | 0.000 |
| passby | base | 200 | 0.0 | — | 0.000 | 0.000 |
| passby | vn | 200 | 0.0 | — | 0.941 | 0.454 |
| blind | off | 200 | 100.0 | 0.000 | 0.000 | 0.000 |
| blind | base | 200 | 100.0 | 0.000 | 0.000 | 0.000 |
| blind | vn | 200 | 0.0 | — | 0.143 | 0.754 |
| squeeze | off | 200 | 19.5 | 11.788 | 0.000 | 0.000 |
| squeeze | base | 200 | 0.0 | — | 1.831 | 1.472 |
| squeeze | vn | 200 | 0.0 | — | 1.289 | 1.324 |
| oncoming_edge | off | 200 | 100.0 | 74.763 | 0.000 | 0.000 |
| oncoming_edge | base | 200 | 51.5 | 46.862 | 1.326 | 1.811 |
| oncoming_edge | vn | 200 | 0.0 | — | 3.896 | 5.813 |
