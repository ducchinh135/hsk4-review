# Phần 5: PWA và thông báo nhắc học — kế hoạch làm

**Spec:** `docs/superpowers/specs/2026-12-03-redesign-design.md` §9, §10.

**Architecture:**
- `workers/reminder/`: Worker riêng (cron mỗi giờ). `webpush.js` tự viết bằng WebCrypto (VAPID ES256 + aes128gcm);
  `schedule.js` hàm thuần (giờ/ngày theo múi giờ, có đến hạn không, câu chữ thông báo); `index.js` là handler `scheduled`.
  Dùng lại `streakOf` và `XP` từ `src/progress.js` (không import gì khác).
- Server Pages: `migrations/0005_push.sql`, `server/routes/push.js` (`GET /api/push/key`, `POST /api/push/subscribe`,
  `POST /api/push/unsubscribe`). Khóa công khai VAPID lấy từ biến `VAPID_PUBLIC_KEY`.
- Máy khách: `public/manifest.webmanifest`, biểu tượng PNG, `public/sw.js` (chỉ `push` và `notificationclick`),
  `src/push.js` (hàm thuần), mục "Nhắc học" trong Cài đặt kèm hướng dẫn "Thêm vào màn hình chính".

## Global Constraints
- Service worker không cache trang. Tối đa 1 thông báo/ngày/subscription, chỉ khi chưa đạt mục tiêu. Mặc định 20:00.
- Ngày học theo múi giờ của subscription, mốc 04:00 (như `studyDay`). Endpoint 404/410 thì xóa subscription.
- Khóa riêng VAPID chỉ qua `wrangler secret`; `.dev.vars` không vào git.
- Giữ xanh `npm run test:unit` và `npm test`.

## Review Focus
1. Giờ địa phương đúng khi đổi giờ mùa hè và múi giờ nửa giờ (Asia/Kolkata); tz lạ không làm sập cả lượt cron.
2. Một subscription lỗi không chặn các subscription khác; không gửi hai lần trong cùng một ngày.
3. `subscribe` kiểm tra endpoint https, khóa, tz, giờ; người chưa đăng nhập bị 401; mỗi người tối đa 10 thiết bị.
4. Mã hóa đúng chuẩn (kiểm bằng giải mã lại trong test).

## Tasks
1. `workers/reminder/schedule.js` + `webpush.js` + tests (test trước).
2. Migration, route push, API test, `.dev.vars`, script tạo khóa VAPID.
3. `workers/reminder/index.js`, `wrangler.toml`, script deploy, README.
4. PWA: manifest, biểu tượng, `sw.js`, đăng ký, `index.html`.
5. `src/push.js` + test, mục "Nhắc học" trong Cài đặt.
6. Kiểm tra, rà soát, commit.
