# Thiết kế: Làm lại giao diện + động lực học kiểu Duolingo + mở rộng server

Ngày: 2026-12-03 · Trạng thái: chờ duyệt spec · Tham khảo: dragontest.ai (phòng thi), hanzii.net (tra từ),
hanbeego.com (trang Tổng quan), Duolingo (cơ chế tạo động lực)

## 1. Mục đích

Web ôn HSK4 hiện đã có đủ nội dung: từ vựng, ngữ pháp, từ dễ nhầm, nghe, đọc, 21 đề thi kèm lịch sử làm bài,
và game. Vấn đề nằm ở trải nghiệm:

- Giao diện rời rạc: mỗi bài một màu gradient, menu bên lọt thỏm, mở web ra là vào thẳng thẻ lật của Bài 1.
- Không có trang nào cho biết **hôm nay nên học gì**, mình đã tiến được bao xa, và còn bao nhiêu câu sai.
- Không có gì kéo người học quay lại mỗi ngày.

Người dùng là **vài người trong một nhóm đang ôn thi HSK4**. Sau này có thể thương mại hóa, nhưng chưa chắc.
Vì vậy ưu tiên trải nghiệm tốt cho nhóm, đồng thời không làm gì cản việc mở rộng về sau.

**Thành công nghĩa là:**

- Mở web thấy ngay trang Tổng quan: học tiếp chỗ đang dở, việc hôm nay, chuỗi ngày, cây chữ Hán.
- Toàn web mang một phong cách thống nhất (son đỏ, giấy kem) và dùng tốt trên điện thoại.
- Người học quay lại mỗi ngày vì chuỗi ngày, mục tiêu, nhiệm vụ và cái cây của mình, cộng thêm một thông báo
  nhắc đúng giờ.
- Mọi nội dung, URL, dữ liệu đồng bộ và bài kiểm thử hiện có vẫn hoạt động.

## 2. Phạm vi

### Mục tiêu (5 phần, làm theo thứ tự; xong phần nào dùng được phần đó)

1. **Bộ khung mới và trang Tổng quan:** hệ màu và kiểu chữ, menu, thanh trên cùng, bản điện thoại, áp giao
   diện mới cho mọi trang hiện có, và trang Tổng quan (bản đầu, chưa có XP).
2. **Động lực kiểu Duolingo:** XP, mục tiêu XP hằng ngày, chuỗi ngày kèm thẻ giữ chuỗi, nhiệm vụ hằng ngày,
   màn ăn mừng cuối lượt học, huy hiệu, Cây chữ Hán, trang Cài đặt. Kèm phần server cho các thứ này.
3. **Phòng thi kiểu DragonHSK và sổ lỗi sai chung.**
4. **Tra từ toàn web**, kiểu Hanzii.
5. **PWA và thông báo nhắc học** qua trình duyệt (Web Push), chạy từ một Cloudflare Worker có lịch.

### Không làm (người dùng đã quyết)

- Bảng xếp hạng, giải đấu, xem cây của người khác. Mỗi người chỉ thi đua với chính mình.
- Trang quản trị nhóm. Mã mời vẫn quản lý như hiện tại.
- "Trái tim" bị trừ khi trả lời sai.
- Viết lại từ đầu bằng framework khác, hoặc thêm Tailwind.

### Không làm (Claude đề xuất, có thể đổi)

- Chế độ tối: chưa làm. Màu được khai báo bằng biến CSS để sau này thêm được.
- Chạy offline (service worker cache trang): không làm. Service worker chỉ dùng cho thông báo, tránh trường
  hợp người học bị kẹt ở bản web cũ.
- AI chấm Viết/Nói, tập viết chữ theo nét, video: ngoài phạm vi.
- Cửa hàng, tiền ảo: không làm. XP chỉ để đo tiến độ và nuôi cây.

### Những điều tuyệt đối tránh (dù chạy đúng vẫn là thất bại)

- **Phạt người học:** mất cây, tụt cấp, mất XP, hoặc thông báo dồn dập (tối đa 1 thông báo mỗi ngày).
- **XP thưởng cho thao tác vô nghĩa:** ví dụ bấm lật thẻ liên tục để "cày" điểm. Phải giới hạn (xem §6.1).
- **Làm hỏng cái đang có:** URL cũ, khóa đánh dấu (`g:`, `c:`, `l:`, `r:`, khóa đề), dữ liệu đồng bộ trên D1,
  hoặc `npm test` / `npm run test:unit`.
- **Web chậm đi rõ rệt** vì font hoặc ảnh nặng.

## 3. Cách làm đã chọn

| Cách | Đánh đổi | Kết quả |
|---|---|---|
| **1. Làm lại trên code hiện tại** (React 19 + Vite, Hono + D1 trên Cloudflare Pages): thay toàn bộ `styles.css` bằng hệ biến CSS mới, thay khung, đổi giao diện từng trang; server thêm bảng và route mới | Web chạy liên tục, giữ nguyên logic và bài kiểm thử. Trong lúc làm Phần 1 sẽ có trang mới lẫn trang cũ | **Đã chọn** |
| 2. Như cách 1 nhưng thêm Tailwind | Viết giao diện mới nhanh hơn, nhưng thêm công cụ và hai kiểu style trộn lẫn khi chuyển đổi. Không đáng với khoảng 54 trang/component | Loại |
| 3. Viết lại bằng Next.js hoặc framework khác | Rủi ro làm hỏng nhiều logic đã kiểm thử, không đem lại lợi ích gì cho nhóm nhỏ | Loại |

Thông báo đúng giờ cần một **Cloudflare Worker riêng có cron**, vì Pages Functions không chạy theo lịch được.
Worker này dùng chung D1 `hsk4`.

## 4. Phong cách: "Son đỏ & giấy kem" (người dùng đã chọn)

Mockup đã duyệt nằm ở `.superpowers/brainstorm/43930-1796310130/content/visual-style.html`, phương án A.

**Biến màu** (khai báo trên `:root`; tên biến do builder đặt, đây là giá trị gợi ý):

| Vai trò | Màu |
|---|---|
| Nền trang (giấy kem) | `#FBF6EE` |
| Nền thẻ | `#FFFFFF` |
| Viền | `#EFE4D4` |
| Nền phụ, rãnh thanh tiến độ | `#F3E6D6` |
| Chữ chính | `#2B1D16` |
| Chữ phụ | chữ chính ở độ mờ khoảng 65% |
| Nhấn chính (son đỏ) | `#A8201A`, sáng hơn `#D2452F`, nền nhạt `#FBE9E6` |
| Vàng (chuỗi ngày, huy hiệu) | `#E8A33D` |
| Đúng / sai | xanh lá dịu / đỏ son, phải đủ tương phản |

- **Kiểu chữ:** giao diện dùng **Be Vietnam Pro** (Google Fonts, có tiếng Việt). Chữ Hán lớn (thẻ từ, Từ hôm
  nay, chữ trên lá cây) dùng **Noto Serif SC**. Google Fonts tự chia nhỏ file theo dải ký tự nên không tải cả
  bộ. Chữ Hán trong đoạn văn dài giữ font hệ thống để đọc nhanh.
- **Hình khối:** thẻ bo góc khoảng 12–16px, viền mảnh, bóng rất nhẹ. Nút chính đặc màu đỏ son. Bỏ các
  gradient cầu vồng và màu riêng cho từng bài. Tab bài học đổi thành dạng viên thuốc đồng màu, bài đang chọn
  tô đỏ son.
- **Chuyển động:** nhẹ, 150–250ms. Phải tôn trọng `prefers-reduced-motion`.

## 5. Phần 1: Bộ khung mới và trang Tổng quan

### 5.1 Khung

**Máy tính (≥ 1024px):**

```
┌──────────────┬─────────────────────────────────────────────────────┐
│ 汉 HSK4      │ [🔍 Tra từ…  (phím /)]        🔥6  ⚡32/50 XP   (Tài khoản) │
│ 🏠 Tổng quan │─────────────────────────────────────────────────────│
│ HỌC          │                                                     │
│ 📚 Từ vựng   │                  nội dung trang                     │
│ 📖 Ngữ pháp  │                                                     │
│ ⚖️ Từ dễ nhầm│                                                     │
│ KỸ NĂNG      │                                                     │
│ 🎧 Nghe hiểu │                                                     │
│ 📄 Đọc hiểu  │                                                     │
│ THI          │                                                     │
│ 📝 Phòng thi │                                                     │
│ ❌ Sổ lỗi sai│                                                     │
│ KHÁC         │                                                     │
│ 🎮 Game      │                                                     │
│ ⚙️ Cài đặt   │                                                     │
└──────────────┴─────────────────────────────────────────────────────┘
```

- Thanh menu cố định bên trái, thu gọn được thành cột chỉ có biểu tượng (giữ tính năng "Thu gọn" hiện có).
- Thanh trên cùng: ô tra từ (Phần 4; trước đó để trống chỗ hoặc ẩn), chuỗi ngày và XP hôm nay (Phần 2), tài
  khoản (thay `AccountBar` hiện tại).
- Mục nào chưa làm thì chưa hiện trong menu, ví dụ Sổ lỗi sai chỉ hiện khi xong Phần 3.

**Máy tính bảng (768–1023px):** menu chỉ có biểu tượng.

**Điện thoại (< 768px):** thanh dưới đáy có 5 mục: **Tổng quan · Học · Phòng thi · Sổ lỗi · Tôi**.
- "Học" mở một bảng trượt lên, liệt kê Từ vựng, Ngữ pháp, Từ dễ nhầm, Nghe, Đọc, Game.
- "Tôi" gồm tài khoản, cài đặt, huy hiệu.
- Thanh trên cùng rút gọn: logo, biểu tượng tra từ, chuỗi ngày.

### 5.2 Định tuyến

- `/` mở **Tổng quan** (`/dashboard`). Hiện tại `/` chuyển sang `/vocab/review`.
- Mọi URL đang có giữ nguyên. Thêm: `/dashboard`, `/settings`, `/badges` (Phần 2), `/mistakes` (Phần 3),
  `/search`, `/word/<hanzi>` (Phần 4).
- `src/routes.js` vẫn là hàm thuần, có test. `SECTIONS` thêm trường nhóm (Học / Kỹ năng / Thi / Khác) để menu
  chia nhóm.

### 5.3 Trang Tổng quan (bản Phần 1)

Lưới 2 cột trên máy tính, 1 cột trên điện thoại. Thứ tự từ trên xuống:

1. **Khối "Tiếp tục học"** (nền đỏ son): lời chào, số ngày đến kỳ thi (nếu đã đặt ngày thi), trang đang học
   dở gần nhất, nút **Học tiếp**.
   - "Đang dở" lấy từ trang học gần nhất đã mở, lưu cục bộ và đồng bộ qua Cài đặt ở Phần 2. Không tính trang
     Tổng quan, Cài đặt, Tra từ.
   - Chưa có gì thì gợi ý "Bắt đầu Bài 1".
2. **Ô số liệu:** từ đã thuộc / tổng số từ · từ có dấu "cần ôn" (`r`; web không còn lịch ôn SRS) · điểm đề gần nhất · số mục cần ôn ở các phần khác.
3. **Từ hôm nay:** một từ chọn theo ngày, ưu tiên từ chưa đánh dấu. Chữ Hán lớn, pinyin, nghĩa, nút nghe.
4. **Lối tắt:** thẻ đến từng chuyên mục, mỗi thẻ có một dòng tiến độ, ví dụ "Ngữ pháp · 12/100 điểm đã xem".

Phần 2 bổ sung: mục tiêu ngày, chuỗi ngày, nhiệm vụ, cây. Phần 3 bổ sung: số câu trong sổ lỗi sai.

### 5.4 Áp giao diện mới cho các trang hiện có

Mọi trang trong README (từ vựng, ôn thẻ, thực hành, ngữ pháp, từ dễ nhầm, nghe p1–p3, đọc p1–p3, luyện đề,
lịch sử, game) đổi sang hệ biến và thành phần dùng chung mới:

- Nút: chính / phụ / chữ.
- Thẻ, tab dạng viên thuốc, thanh lọc.
- Ô câu hỏi và đáp án, với trạng thái đúng, sai, đã chọn.
- Thanh tiến độ, hộp thoại.

**Logic và nội dung giữ nguyên.** Game Bắn thiên thạch giữ cảnh vũ trụ riêng, chỉ đổi phần khung bao quanh.

Thẻ lật (`FlipCard`): mặt trước nền đỏ son, chữ Hán dùng Noto Serif SC; mặt sau nền trắng. Bỏ màu riêng cho
từng bài.

## 6. Phần 2: Động lực kiểu Duolingo

### 6.1 XP

Mỗi hoạt động học sinh ra một **sự kiện XP**. Giá trị mặc định nằm trong một file hằng số để chỉnh sau:

| Hoạt động | XP |
|---|---|
| Trả lời đúng một câu ở bất kỳ phần luyện tập nào (từ vựng, ngữ pháp, từ dễ nhầm, nghe, đọc, game Gõ từ, chế độ Ôn tập của đề) | 2 |
| Trả lời sai | 0 |
| Hoàn thành một lượt luyện tập | +5 |
| Lượt không sai câu nào | +5 |
| Chuỗi 5 câu đúng liên tiếp trong một lượt (mỗi lần đạt) | +3 |
| Lật thẻ ôn tập / đánh dấu "Đã thuộc" | 1, tối đa 30 XP/ngày từ thẻ |
| Bắn hạ một thiên thạch | 1 |
| Nộp một đề **Thi thật** | 30, thêm +20 nếu đạt ≥ 180/300 |

**Ngày học** tính theo giờ máy người học. Ngày mới bắt đầu lúc **4 giờ sáng** (giống quy ước SRS cũ), để học
khuya qua 0 giờ vẫn tính cho hôm trước. Máy khách không còn code SRS, nên hàm tính ngày này viết mới (hàm thuần, có
test), không dùng lại được.

### 6.2 Mục tiêu ngày

- Người học chọn trong Cài đặt: **Nhẹ 20 · Vừa 50 · Chăm 100 · Rất chăm 150 XP**. Mặc định Vừa 50.
- Lần đầu vào Tổng quan sau khi có Phần 2, hiện hộp chọn mục tiêu một lần.
- Thanh trên cùng và Tổng quan hiện vòng tiến độ XP hôm nay so với mục tiêu.
- Đạt mục tiêu thì cây được **tưới** 💧 (xem §6.6) và hiện màn ăn mừng.

### 6.3 Chuỗi ngày và thẻ giữ chuỗi

- Một ngày **có học** khi kiếm được ít nhất **10 XP**. Ngưỡng thấp để vẫn giữ được chuỗi vào hôm bận.
- **Chuỗi** là số ngày có học liên tiếp, tính đến hôm nay. Nếu hôm nay chưa học, tính đến hôm qua, và hiện
  nhắc "Học hôm nay để giữ chuỗi".
- **Thẻ giữ chuỗi** 🧊: mỗi khi chuỗi đạt bội số của 7 ngày thì nhận 1 thẻ, giữ tối đa 2 thẻ. Khi lỡ một ngày,
  thẻ tự động được dùng để chuỗi không đứt. Lỡ 2 ngày liền thì cần 2 thẻ.
- **Chuỗi và thẻ được tính lại hoàn toàn từ danh sách ngày có học** bằng một hàm thuần, chạy từ ngày đầu tiên
  đến hôm nay. Nhờ vậy không có trạng thái riêng nào phải đồng bộ hay có thể lệch giữa các máy. Hàm này phải
  có unit test cho các trường hợp: lỡ 1 ngày có thẻ, lỡ 1 ngày không thẻ, lỡ 3 ngày có 2 thẻ, đã đủ 2 thẻ thì
  không nhận thêm.
- Có bảng lịch nhỏ của tuần (T2–CN) và trang huy hiệu hiện **chuỗi dài nhất**.

### 6.4 Nhiệm vụ hằng ngày

Mỗi ngày có 3 nhiệm vụ, chọn từ một danh sách mẫu. Việc chọn tất định theo (ngày, mã người dùng), nên trên
mọi máy đều ra cùng 3 nhiệm vụ.

Ví dụ danh sách mẫu:
- Kiếm 30 XP
- Trả lời đúng 15 câu
- Ôn 20 thẻ từ
- Làm 10 câu nghe
- Làm 1 lượt đọc hiểu
- Làm lại 5 mục "cần ôn"
- Hoàn thành 1 lượt không sai câu nào
- Chơi 1 lượt game

Tiến độ nhiệm vụ tính từ các sự kiện trong ngày, nên mỗi sự kiện mang theo **loại** hoạt động (xem §6.8). Làm
xong cả 3 nhiệm vụ được thưởng **+10 XP** một lần mỗi ngày.

### 6.5 Màn ăn mừng cuối lượt

Hiện khi kết thúc bất kỳ lượt luyện tập, lượt game hay đề nào, **trước** màn tổng kết hiện có. Gồm:

- XP nhận được, có hiệu ứng đếm số.
- Tiến độ mục tiêu ngày.
- Chuỗi ngày, có hiệu ứng lửa nếu lượt này đưa hôm nay thành "ngày có học".
- Cây vừa mọc thêm lá nào: các từ vừa chuyển sang "Đã thuộc".
- Huy hiệu mới, nếu có.

Âm thanh dùng lại `sfx.js` và tôn trọng nút tắt tiếng. Một nút **Tiếp tục** đưa sang màn tổng kết cũ.

### 6.6 Cây chữ Hán 🌳 (người dùng đã chọn)

Mockup đã duyệt: `.superpowers/brainstorm/43930-1796310130/content/motivation.html`, phương án A.

- **Lá** = các từ vựng HSK4 đang có dấu **Đã thuộc**. Mỗi lá mang chữ Hán của từ đó. Bỏ dấu thì lá rụng; không
  có hình phạt nào khác.
- **Quả đỏ** = các đề Thi thật đạt ≥ 180/300. Mỗi đề tính một quả, lấy lần làm tốt nhất.
- **Cấp của cây** theo số lá (khoảng 620 từ):
  - Hạt: 0 lá
  - Mầm: từ 1 lá
  - Cây non: từ 50 lá
  - Cây lớn: từ 150 lá
  - Ra hoa: từ 300 lá
  - Cổ thụ: từ 500 lá

  Lên cấp thì hiện màn ăn mừng riêng.
- **Tưới nước:** cây có giọt nước 💧 khi hôm nay đã đạt mục tiêu. Nếu 3 ngày liền không có ngày học, lá ngả vàng.
  Có một ngày học là xanh trở lại. Cây không bao giờ chết, không tụt cấp.
- **Hiển thị:**
  - Thẻ cây trên Tổng quan.
  - Trang `/tree` lớn hơn: bấm vào một lá để mở từ đó (sang `/word/<hanzi>` khi có Phần 4; trước đó hiện một
    thẻ nhỏ có pinyin, nghĩa và nút nghe).
  - Cây được vẽ bằng SVG theo từng cấp. Lá được xếp trong tán theo vị trí tất định, nên cùng một từ luôn nằm
    cùng chỗ. Khi có hàng trăm lá, chỉ một phần lá hiện chữ, số còn lại là chấm lá. Builder tự cân cho đẹp.
- Cây **được tính hoàn toàn** từ dấu đánh dấu, lần làm đề và ngày có học. Không cần lưu trạng thái riêng.

### 6.7 Huy hiệu

Tính từ số liệu, không lưu trạng thái riêng. Danh sách "đã xem" (để biết huy hiệu nào mới mà ăn mừng) lưu cục
bộ.

| Nhóm | Mốc |
|---|---|
| Chuỗi ngày | 3, 7, 30, 100 |
| Từ đã thuộc | 50, 150, 300, tất cả |
| Đề Thi thật | lần đầu nộp đề, lần đầu ≥ 180, ≥ 250 |
| Lượt không sai | 1, 10 |
| Mục tiêu | đạt mục tiêu 7 ngày |
| Cây | đạt cấp Cổ thụ |

Trang `/badges` hiện huy hiệu đã có (màu) và chưa có (xám), kèm điều kiện đạt.

### 6.8 Dữ liệu và server cho Phần 2

**Không có tài khoản:** mọi thứ lưu trong `localStorage`, giống dấu đánh dấu hiện nay.

**Có tài khoản:** đồng bộ qua D1. Migration `0004_activity.sql`:

```sql
-- Một dòng cho mỗi sự kiện XP. id do máy khách tạo (ngẫu nhiên, duy nhất), nên gửi lại không bị tính hai lần.
CREATE TABLE activity (
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  id         TEXT NOT NULL,
  day        INTEGER NOT NULL,   -- số ngày kể từ epoch theo giờ máy, mốc 4 giờ sáng
  kind       TEXT NOT NULL,      -- 'vocab' | 'grammar' | 'compare' | 'listening' | 'reading' | 'exam' | 'game' | 'card' | 'bonus' ...
  xp         INTEGER NOT NULL,
  n_correct  INTEGER NOT NULL DEFAULT 0,
  n_total    INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, id)
);
CREATE INDEX activity_user_day ON activity(user_id, day);

-- Cài đặt mỗi người (mục tiêu, ngày thi, giờ nhắc, trang đang học dở, ...). Ghi sau thắng.
CREATE TABLE user_settings (
  user_id    INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  data       TEXT NOT NULL,      -- JSON
  updated_at INTEGER NOT NULL
);
```

**Sự kiện được gom theo lượt**, không gửi từng câu: hết một lượt sinh khoảng 1–3 sự kiện, với
`n_correct`/`n_total` của cả lượt.

Lý do dùng bảng sự kiện, không dùng tổng theo ngày: hai máy cùng học một ngày đều **cộng** XP. Cách "ghi sau
thắng" sẽ làm mất XP của một máy, còn sự kiện có id duy nhất thì gộp an toàn.

**Route mới** (trong `server/routes/`, đi qua `requireUser`, `guardPost`, `noStore` như hiện có):

| Route | Việc |
|---|---|
| `POST /api/activity` | Nhận tối đa 200 sự kiện (`INSERT OR IGNORE`). Trả về danh sách ngày có học và tổng XP mỗi ngày của 400 ngày gần nhất, cùng tổng XP toàn bộ |
| `GET /api/activity/today?day=N` | Các sự kiện của ngày N, để tính nhiệm vụ trên máy mới |
| `GET /api/settings`, `PUT /api/settings` | Đọc và ghi JSON cài đặt, ghi sau thắng theo `updated_at` |

Máy khách giữ một hàng đợi sự kiện chưa gửi trong `localStorage` và gửi kèm lần đồng bộ hiện có (khi có thay
đổi, lúc đăng nhập, lúc mở web). Gửi được thì xóa khỏi hàng đợi.

Khi đăng nhập lần đầu sau Phần 2, các sự kiện đã có cục bộ được gửi lên như bình thường. Không làm sinh XP từ
dữ liệu cũ. Ngoại lệ: chuỗi và lá cây tự có sẵn, vì lá tính từ dấu Đã thuộc đang có.

**Giới hạn để chống dữ liệu rác:** `xp` từ 0 đến 100 mỗi sự kiện; `day` không quá ngày hiện tại + 1; tối đa
500 sự kiện mỗi người mỗi ngày.

**Logic thuần** đặt trong `src/progress.js` (hoặc chia nhỏ hơn), có unit test: XP của một lượt, ngày học,
chuỗi kèm thẻ giữ chuỗi, chọn và chấm nhiệm vụ, cấp cây, huy hiệu.

### 6.9 Điểm đề /300 và dữ liệu cũ (người dùng đã quyết)

**Điểm một lần làm đề = Nghe/100 + Đọc/100 + Viết/100, tối đa 300, đỗ từ 180** (như kỳ thi HSK4 thật).

- **Nghe:** `scaled(số câu đúng, 45)`.
- **Đọc:** `scaled(số câu đúng, 40)`.
- **Viết:** `scaled(số câu đúng câu 86–95 + số câu 96–100 tự chấm "ok", 15)`.
  - Hiện `TOTALS.writing = 10` chỉ gồm phần chấm tự động. Builder thêm một hàm tính điểm /300 riêng, **không
    đổi** cách lưu `scores` của lần làm.
- **Lần làm cũ** không có điểm Viết (`legacy`, hoặc chưa làm phần Viết): coi là **đỗ** nếu Nghe + Đọc
  ≥ 120/200. Điểm hiển thị ghi rõ "(không có Viết)".
- **Dùng điểm này cho:**
  - Quả đỏ trên cây và +20 XP (≥ 180).
  - Huy hiệu ≥ 180 và ≥ 250.
  - Điểm cao nhất trên bìa đề.
  - Vòng tròn kết quả và thanh so với mốc 180.
- **Chỉ tính đề Thi thật.** Chế độ Ôn tập không ra quả và không tính huy hiệu đề.

**Dữ liệu cũ khi Phần 2 ra mắt:**
- **Chuỗi ngày** của mọi người bắt đầu từ 0.
- **Lá, quả và huy hiệu** về từ đã thuộc và đề thi được tính cả thành tích cũ.
- Lần đầu mở web sau Phần 2, mọi huy hiệu và cấp cây đã đạt được ghi vào danh sách "đã xem" mà **không ăn
  mừng**. Chỉ hiện một dòng chào: "Cây của bạn đã có N lá từ những từ bạn đã thuộc".

### 6.10 Trang Cài đặt `/settings`

- Mục tiêu XP.
- Ngày thi (tùy chọn, dùng cho số ngày đếm ngược).
- Âm thanh bật/tắt (dùng chung với nút tắt tiếng của game).
- Nhắc học: bật/tắt và giờ nhắc (Phần 5).
- Tài khoản: đổi mật khẩu nếu server đã có route này (chưa có thì không làm), đăng xuất.

## 7. Phần 3: Phòng thi và sổ lỗi sai

### 7.1 Danh sách đề `/exam`

- Lưới "bìa sách" theo kiểu DragonHSK: bìa đỏ son, chữ 四 mờ ở nền, nhãn số hiệu đề.
  - 11 đề Hanban: H41002…
  - 10 đề sách mô phỏng: Đề 1–10.
- Mỗi bìa hiện: đã làm hay chưa, điểm cao nhất, số lần làm.
- Lọc theo **Tất cả / Hanban / Sách mô phỏng / Chưa làm**.
- Nút **Lịch sử làm bài** giữ nguyên, trang lịch sử chỉ đổi giao diện.

**Bấm một đề mở hộp chọn chế độ:**

```
┌──────────── Hanban H41005 ────────────┐
│ Chế độ:  [⏱ Thi thật]  [📖 Ôn tập]     │
│ Hiển thị: [Từng câu]  [Cả phần]        │
│ • 100 câu · Nghe 45 · Đọc 40 · Viết 15 │
│ • ~105 phút (thi thật)                 │
│        [Hủy]   [Bắt đầu làm bài]       │
└────────────────────────────────────────┘
```

- Hai chế độ **Thi thật** và **Ôn tập** là hai chế độ hiện có, giữ nguyên luật chơi: thời gian, audio phát một
  lần, chấm cuối bài.
- "Hiển thị" là lựa chọn mới. **Từng câu**: mỗi màn một câu, có nút Trước/Sau. **Cả phần**: cuộn cả phần như
  hiện nay. Lựa chọn được ghi nhớ.
  - Ở Thi thật phần Nghe, audio vẫn tự chạy theo nhịp đề như hiện tại. Chế độ Từng câu thì tự chuyển màn theo
    câu đang phát.

### 7.2 Phòng thi

```
┌─────────────────────────────────────────────────────────────────┐
│ H41005 · Thi thật · 📄 Đọc hiểu          ⏱ 31:42     [Nộp bài]  │
├───────────────────────────────────────────┬─────────────────────┤
│                                           │ Nghe ✓              │
│   Câu 58                                  │ Đọc  46 47 48 … 85  │
│   (nội dung câu, giữ component hiện có)   │  ■ đã làm □ chưa    │
│                                           │  ⚑ đánh dấu xem lại │
│   [← Câu trước]   [⚑]   [Câu sau →]       │ Viết (khóa)         │
└───────────────────────────────────────────┴─────────────────────┘
```

- **Bảng số câu** bên phải: bấm để nhảy câu. Màu cho biết đã làm, chưa làm, đã cắm cờ, câu đang xem.
  - Thi thật: phần chưa tới bị khóa; phần Nghe không nhảy được (theo đúng luật hiện có).
  - Điện thoại: bảng số câu nằm trong một ngăn trượt.
- **Cắm cờ ⚑** để xem lại sau. Cờ chỉ có trong lượt làm, không đồng bộ.
- **Nộp bài:** hộp xác nhận báo số câu chưa làm.
- **Kết quả:**
  - Tổng điểm /300, trên một vòng tròn.
  - Điểm từng phần, có thanh so với mốc đỗ 180.
  - Màn ăn mừng ở Phần 2.
  - Nút **Xem lại bài** (trang xem lại hiện có) và **Vào sổ lỗi sai**.
- Phần chấm điểm, audio, lưu lượt làm (`saveAttempt`) và đồng bộ lần làm đề **giữ nguyên**. Chỉ đổi phần trình
  bày và điều hướng.

### 7.3 Sổ lỗi sai `/mistakes`

Gom mọi mục có dấu **"cần ôn" (`r`)** về một chỗ, chia tab theo loại, mỗi tab có số lượng:

| Tab | Khóa | Nút "Làm lại" |
|---|---|---|
| Từ vựng | khóa là chữ Hán | Mở một lượt luyện tập gồm các từ cần ôn (tối đa 30, trắc nghiệm nghĩa, dùng lại `quiz.js`) |
| Ngữ pháp | `g:` | `/grammar/review` (đã có) |
| Từ dễ nhầm | `c:` | `/compare/review` (đã có) |
| Nghe | `l:` | `/listening/pN/review` theo từng phần (đã có) |
| Đọc | `r:` | `/reading/pN/review` theo từng phần (đã có) |
| Đề thi | khóa đề hiện có (`examKey`) | Xem câu đó trong lần làm gần nhất có câu này |

- Mỗi tab liệt kê các mục: tóm tắt một dòng, nút **Đã hiểu** để bỏ dấu, và liên kết tới chỗ gốc.
- Đầu trang có tổng số mục và nút **Ôn trộn 20 mục**: lấy ngẫu nhiên từ các loại có lượt luyện tập được (từ
  vựng, ngữ pháp, từ dễ nhầm, nghe, đọc). Builder có thể làm ở dạng đơn giản nhất: chạy lần lượt từng loại,
  dùng lại component câu hỏi hiện có.
- Dữ liệu chỉ đọc từ dấu đánh dấu hiện có, **không cần bảng mới**.
- **Đã làm (2026-12-04):** bản đầu thay "Ôn trộn 20 mục" bằng nút **Ôn ngay** mở lượt ôn của loại có nhiều mục nhất (dạng đơn giản nhất mà mục này cho phép). Lượt trộn nhiều loại để sau.

## 8. Phần 4: Tra từ toàn web

- Ô tra từ trên thanh trên cùng (phím tắt `/`), có gợi ý thả xuống khi gõ. Nhấn Enter mở `/search?q=…`.
- **Tìm theo:** chữ Hán (chứa chuỗi), pinyin bỏ dấu và bỏ khoảng trắng (`jingyan` khớp 经验), tiếng Việt bỏ dấu
  (`kinh nghiem`).
- **Phạm vi:**
  - Từ vựng HSK4 (`vocab.json` + `practice.json`).
  - Điểm ngữ pháp (tiêu đề, mẫu câu).
  - Nhóm từ dễ nhầm (dùng lại hàm tìm kiếm có sẵn trong `compare.js`).
  - Câu ví dụ có chứa từ đó: ví dụ từ vựng, ví dụ ngữ pháp, câu trong đề.
- **Kết quả** chia nhóm: Từ vựng · Ngữ pháp · Từ dễ nhầm · Câu ví dụ.
- **Trang từ `/word/<hanzi>`** (kiểu Hanzii):
  - Chữ Hán lớn, pinyin, nút nghe, nghĩa, bài học.
  - Nút Đã thuộc / Cần ôn.
  - Câu ví dụ, cụm từ hay đi cùng (`practice.json`).
  - Nhóm từ dễ nhầm có từ này.
  - Điểm ngữ pháp nhắc tới từ này.
  - Câu trong đề có từ này (tối đa 10, có liên kết tới đề).
- **Chạy hoàn toàn trên máy khách**, không cần server. Chỉ mục tìm kiếm được tạo khi mở ô tìm lần đầu (import
  động), để không làm chậm lúc tải trang. Logic chuẩn hóa và tìm kiếm là hàm thuần có test.
- Từ ngoài danh sách HSK4: báo "Không có trong dữ liệu HSK4". Không gọi từ điển ngoài.

## 9. Phần 5: PWA và thông báo nhắc học

**PWA**
- Thêm `manifest.webmanifest`: tên, biểu tượng chữ 汉 trên nền son đỏ, màu chủ đạo.
- Thêm một service worker **chỉ xử lý `push` và `notificationclick`**, không cache trang.
- Trong Cài đặt có hướng dẫn "Thêm vào màn hình chính", vì trên iPhone (iOS 16.4 trở lên) chỉ web đã thêm ra
  màn hình chính mới nhận được thông báo.

**Đăng ký nhận thông báo**
- Trong Cài đặt: bật nhắc học, chọn giờ (mặc định 20:00). Trình duyệt hỏi quyền.
- Lưu subscription lên server kèm **múi giờ** của máy (tên IANA, ví dụ `Asia/Ho_Chi_Minh`).
- Migration `0005_push.sql`:

```sql
CREATE TABLE push_subs (
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  endpoint   TEXT NOT NULL,
  p256dh     TEXT NOT NULL,
  auth       TEXT NOT NULL,
  tz         TEXT NOT NULL,
  hour       INTEGER NOT NULL,     -- giờ nhắc theo giờ địa phương, 0–23
  last_sent  INTEGER,              -- ngày (theo tz) đã gửi gần nhất, để mỗi ngày tối đa 1 lần
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, endpoint)
);
```

- Route: `GET /api/push/key` (khóa công khai VAPID), `POST /api/push/subscribe`, `POST /api/push/unsubscribe`.

**Worker nhắc học** (`workers/reminder/`, có `wrangler.toml` riêng, cùng binding D1 `hsk4`, cron mỗi giờ)
- Với mỗi subscription mà giờ địa phương hiện tại bằng `hour` và hôm nay chưa gửi:
  - Kiểm tra trong `activity` xem hôm nay đã đạt mục tiêu chưa (mục tiêu lấy từ `user_settings`, không có thì
    dùng 50).
  - Chưa đạt thì gửi **một** thông báo, ví dụ: "🔥 Chuỗi 6 ngày đang chờ bạn · còn 18 XP nữa là đạt mục tiêu"
    hoặc "🌳 Cây của bạn khát nước rồi". Bấm vào mở `/dashboard`.
  - Đã đạt thì không gửi.
- Endpoint trả 404/410 thì xóa subscription đó.
- Khóa VAPID lưu bằng `wrangler secret`, không đưa vào git. Việc mã hóa Web Push (aes128gcm, ký VAPID) trên
  runtime Workers do builder chọn: thư viện tương thích Workers, hoặc tự viết bằng WebCrypto.
- Script triển khai thêm lệnh deploy Worker. README ghi cách tạo khóa VAPID.

## 10. Kiểm thử và kiểm tra

- Giữ xanh `npm test` (API) và `npm run test:unit`.
- **Thêm unit test** cho:
  - Route mới.
  - XP, ngày học (mốc 4 giờ sáng).
  - Chuỗi và thẻ giữ chuỗi.
  - Nhiệm vụ, cây, huy hiệu.
  - Chuẩn hóa và tìm kiếm.
  - Chọn giờ gửi thông báo theo múi giờ (hàm thuần trong Worker).
- **Mỗi phần xong:** chạy web, chụp màn hình các trang chính ở cỡ máy tính (1440px) và điện thoại (375px),
  kiểm tra console không có lỗi.
- **Phần 1:** thêm một bước rà soát đi qua mọi URL trong README để chắc không trang nào vỡ.
- **Phần 5:** kiểm tra thông báo thật trên Chrome máy tính. Trên iPhone, ghi lại các bước để người dùng tự thử.

## 11. Quyết định do Claude đặt (người dùng có thể đổi khi đọc)

| Vấn đề | Quyết định |
|---|---|
| Font | Be Vietnam Pro cho giao diện; Noto Serif SC cho chữ Hán lớn |
| Mốc màn hình | ≥ 1024 menu đầy đủ; 768–1023 menu biểu tượng; < 768 thanh dưới đáy 5 mục |
| `/` | Mở Tổng quan thay vì thẻ ôn tập |
| Bảng XP | Như §6.1, nằm trong một file hằng số |
| Ngưỡng ngày có học | 10 XP |
| Mốc ngày | 4 giờ sáng theo giờ máy |
| Thẻ giữ chuỗi | +1 mỗi 7 ngày chuỗi, tối đa 2, tự dùng |
| Thưởng nhiệm vụ | 3 nhiệm vụ/ngày, xong cả 3 được +10 XP |
| Cấp cây | 0 / 1 / 50 / 150 / 300 / 500 lá; quả = đề Thi thật ≥ 180/300 (§6.9) |
| Lá ngả vàng | Sau 3 ngày không học; không bao giờ mất |
| Huy hiệu | Như §6.7 |
| Lưu XP | Bảng sự kiện có id (gộp an toàn giữa nhiều máy), gửi gộp theo lượt |
| Tra từ | Chỉ trên máy khách, chỉ dữ liệu HSK4 |
| Thông báo | Tối đa 1 lần/ngày, chỉ khi chưa đạt mục tiêu, giờ mặc định 20:00 |
| Chế độ tối, offline | Không làm lần này |

## 12. Để builder tự quyết

- Tên biến CSS, cách chia file CSS (một file hay nhiều file theo khu vực), tên component.
- Hình vẽ SVG của cây ở từng cấp, cách xếp lá, hiệu ứng ăn mừng (CSS hay canvas nhẹ, không thêm thư viện nặng).
- Danh sách mẫu nhiệm vụ cụ thể và câu chữ trong thông báo, miễn đúng tinh thần §6.4 và §9.
- Cách gắn sự kiện XP vào từng trang luyện tập: nên có một hook chung, ví dụ `useRunXp`, để mỗi trang chỉ gọi
  `onAnswer(correct)` và `onFinish()`.
- Thư viện hoặc cách tự viết mã hóa Web Push trên Workers.
- Chia nhỏ commit và thứ tự đổi giao diện các trang trong Phần 1.
