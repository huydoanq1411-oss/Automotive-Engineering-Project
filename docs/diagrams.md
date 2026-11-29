# Sơ đồ hệ thống

`base` là giả định minh họa, không phải kết quả đo trên sản phẩm của hãng xe nào.

Sơ đồ theo `src/adas/sim.js`. ADAS đọc trạng thái đầu bước; hành vi vật thể và tích phân chuyển động xảy ra sau đó. BSW chặn thử đổi làn tự động trong `blind` bằng kết quả ADAS của bước trước.

## 1. Khối hệ thống

```mermaid
flowchart LR
  A["build: kịch bản và rng(seed)"] --> W["Thế giới: ego, others, state"]
  W --> D["Tài xế kịch bản: BSW bước trước"]
  W --> S["Cảm biến: lịch sử, trễ, Gaussian có seed"]
  S --> C["ADAS: FCW, AEB, BSW"]
  W --> R["Phản ứng tài xế: TTC trên trạng thái thật"]
  C --> B["Chọn phanh mạnh hơn; giới hạn jerk"]
  R --> B
  D --> X["Mục tiêu làn xT"]
  B --> I["AI vật thể và tích phân DT"]
  X --> I
  I --> H["Lưu lịch sử cảm biến"]
  I --> T["Thống kê, phát hiện va chạm, done"]
  H --> W
  T --> W
  C -. "BSW dùng ở bước kế tiếp" .-> D
```

## 2. FCW và AEB

```mermaid
flowchart TD
  A["adas: khởi tạo đầu ra"] --> OFF{"mode = off?"}
  OFF -- "Có" --> RET["Trả đầu ra tắt"]
  OFF -- "Không" --> OBS["Đọc vật thể cảm biến và CFG riêng nếu có"]
  OBS --> FRONT{"Vật thể phía trước ego?"}
  FRONT -- "Có" --> TTC["predictTTC: horizon 4 s; bước 0,05 s; useLat và margin theo CFG"]
  FRONT -- "Không" --> INF["TTC = vô hạn"]
  TTC --> CONF["Tăng conf nếu TTC hữu hạn; ngược lại đặt 0"]
  INF --> CONF
  CONF --> SCALE["Nếu đủ conf: lấy TTC nhỏ nhất sau chia motoScale"]
  SCALE --> REQ["Nếu phía trước, đang tiến gần, chồng ngang, conf ít nhất 0,1 s: a_req = v_rel² / 2 max(gap, 0,1)"]
  REQ --> LOOP{"Còn vật thể?"}
  LOOP -- "Có" --> FRONT
  LOOP -- "Không" --> FCW["FCW nếu TTC dưới cfg.fcw hoặc a_req trên 2,5"]
  FCW --> AEB2{"TTC dưới cfg.aeb2 hoặc a_req trên 5,5?"}
  AEB2 -- "Có" --> L2["AEB = 2"]
  AEB2 -- "Không" --> AEB1{"TTC dưới cfg.aeb1 hoặc a_req trên 3,5?"}
  AEB1 -- "Có" --> L1["AEB = 1"]
  AEB1 -- "Không" --> L0["AEB = 0"]
  L2 --> HOLD["Cập nhật hold.level = max; hold.until = t + 1 s"]
  L1 --> HOLD
  L0 --> ACTIVE{"t nhỏ hơn hold.until?"}
  ACTIVE -- "Có" --> SAVED["Dùng hold.level"]
  ACTIVE -- "Không" --> CLEAR["Xóa hold.level"]
  HOLD --> OUT["Trả kết quả"]
  SAVED --> OUT
  CLEAR --> OUT
```

`hold.level` được áp dụng khi yêu cầu AEB tức thời bằng 0; khi yêu cầu tức thời vẫn là 1, đầu ra có thể là 1 dù từng lưu mức 2. Đây là hành vi hiện tại, không mô tả thành luôn giữ mức phanh mạnh nhất ở mọi bước.

## 3. BSW và chặn đổi làn

```mermaid
flowchart TD
  A["Mỗi vật thể cảm biến"] --> WIDTH{"w nhỏ hơn bswMinW?"}
  WIDTH -- "Có" --> SKIP["Bỏ qua BSW của vật này"]
  WIDTH -- "Không" --> PRED["Xét trái, phải; thời điểm 0 và bswPredict"]
  PRED --> ZONE{"dx trong vùng bên cạnh và dy trong vùng phía sau?"}
  ZONE -- "Có" --> ON["Đặt bsw của bên tương ứng = true"]
  ZONE -- "Không" --> NEXT["Xét thời điểm, bên, vật tiếp theo"]
  ON --> NEXT
  NEXT --> STORE["Lưu S.adas cuối lần gọi"]
  STORE --> STEP["Bước kế tiếp: driver của blind chạy trước adas"]
  STEP --> TRY{"Đủ thời gian thử và xT vẫn bằng 6?"}
  TRY -- "Không" --> KEEP["Giữ mục tiêu làn"]
  TRY -- "Có" --> BLOCK{"ADAS bật và BSW trái bước trước bật?"}
  BLOCK -- "Có" --> COUNT["blocked tăng; giữ xT"]
  BLOCK -- "Không" --> LANE["Đặt xT = 2"]
```

Vùng BSW: `dx > ego.w/2 + 0.1`, `dx < ego.w/2 + 3.5`, `dy > -(ego.l/2 + 6)`, `dy < 1`. `blind` thử sau thời điểm 1 giây, cách lần thử trước ít nhất 1 giây. Các giá trị này là tham số mô hình trong code. Phím mũi tên ở trang đơn đặt `xT` trực tiếp, không qua bộ chặn.

## 4. Một lần chạy cutin/vn

```mermaid
sequenceDiagram
  participant U as Trình chạy
  participant B as build
  participant S as State
  participant A as adas
  participant P as Vật thể
  participant V as Bộ vẽ hoặc xuất CSV
  U->>B: cutin, seed, opts
  B->>S: Ego và xe máy; tham số từ rng(seed)
  loop Đến khi va chạm hoặc hết T
    U->>S: step(S, vn), tăng t theo DT
    Note over S: cutin không có driver đổi làn tự động
    S->>A: Trạng thái đầu bước và cảm biến
    A->>A: TTC có dự đoán ngang, a_req, BSW, giữ phanh
    A-->>S: FCW, AEB, BSW, TTC
    S->>S: Phản ứng tài xế nếu bật; chọn lệnh phanh; jerk
    S->>P: AI xe máy quyết định vx; cập nhật v, y, x
    P-->>S: Vị trí thật sau bước
    S->>S: Lưu lịch sử; thống kê; overlap; done
    S-->>V: State để vẽ hoặc tổng hợp
  end
  V-->>U: Va chạm, thời lượng cảnh báo, vận tốc tương đối dọc
```

Xem trực tiếp trên GitHub hoặc dùng extension xem trước Mermaid trong VS Code. Không dùng sơ đồ này làm đặc tả của hệ thống ADAS thương mại.
