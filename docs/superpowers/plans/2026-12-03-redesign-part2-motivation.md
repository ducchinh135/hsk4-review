# Phần 2: Động lực kiểu Duolingo — kế hoạch làm

**Goal:** XP, mục tiêu ngày, chuỗi ngày có thẻ giữ chuỗi, nhiệm vụ hằng ngày, màn ăn mừng, Cây chữ Hán, huy hiệu,
trang Cài đặt, và phần server đồng bộ các thứ này.

**Spec:** `docs/superpowers/specs/2026-12-03-redesign-design.md` §6, §10, §11.

**Architecture:**
- Logic thuần (không React, có unit test) nằm trong `src/progress.js`.
- Kho sự kiện và cài đặt trong `localStorage` nằm ở `src/activity.js` và `src/settings.js`. Mẫu đăng ký nghe thay đổi giống `exam.js`.
- React lấy dữ liệu qua `useProgress` trong `AppContext`. Mỗi trang luyện tập dùng hook `useRunXp(kind)`.
- Màn ăn mừng là một lớp phủ toàn cục, hiện trước màn tổng kết sẵn có của trang.
- Server có thêm migration `0004_activity.sql` và route `server/routes/activity.js`.

## Global Constraints

- Ngày học bắt đầu lúc 4 giờ sáng giờ máy: dùng `studyDay()` trong `src/day.js`.
- Bảng XP:
  - Trả lời đúng 2. Hoàn thành lượt +5. Lượt không sai +5 (lượt ≥ 5 câu). Mỗi 5 câu đúng liên tiếp +3.
  - Thẻ 1 XP, tối đa 30 XP thẻ mỗi ngày. Thiên thạch 1.
  - Thi thật 30, thêm +20 nếu ≥ 180/300. Xong 3 nhiệm vụ +10.
- Ngày có học: ≥ 10 XP. Thẻ giữ chuỗi: +1 mỗi 7 ngày chuỗi, giữ tối đa 2, tự dùng.
- Mục tiêu: 20 / 50 / 100 / 150, mặc định 50.
- Cấp cây theo số lá: 0 / 1 / 50 / 150 / 300 / 500. Lá ngả vàng khi không có ngày học nào trong 4 ngày gần nhất (hôm nay và 3 hôm trước).
- Server:
  - `xp` từ 0 đến 100 mỗi sự kiện; `day` không quá hôm nay + 1.
  - Tối đa 200 sự kiện mỗi request và 500 sự kiện mỗi người mỗi ngày.
  - Gửi trùng `id` không bị tính hai lần (`INSERT OR IGNORE`).
- Không phạt người học. Không đổi khóa đánh dấu cũ.
- Phải giữ xanh `npm test` và `npm run test:unit`.

## Review Focus

1. Hai máy cùng học một ngày thì XP được **cộng**, không mất; gửi lại hàng đợi không bị tính hai lần.
2. Đăng xuất xóa sự kiện cục bộ giống xóa dấu đánh dấu. Máy không có server vẫn chạy đầy đủ.
3. Lần đầu mở sau Phần 2 không bung loạt ăn mừng cho huy hiệu và cấp cây cũ.
4. Bấm thẻ liên tục không cày được quá 30 XP mỗi ngày.
5. Rời trang giữa lượt (ở Ôn tập đề) vẫn ghi XP các câu đã đúng, nhưng không cộng thưởng hoàn thành.

## Tasks

1. **`src/progress.js` + `tests/progress.test.mjs`.** Các hàm:
   - `runXp(results, { finished, kind })` → `{ xp, nCorrect, nTotal, perfect }`.
   - `streakOf(dayXp, today)` → `{ streak, freezes, longest, studiedToday, frozen }`.
   - `pickQuests(day, userKey)` và `questProgress(quests, todayEvents)`.
   - `treeOf({ leaves, fruits, dayXp, today, goal })`.
   - `BADGES` và `badgesOf(stats)`.
   - Hằng số trong `XP`.
2. **Server.**
   - `migrations/0004_activity.sql`.
   - `server/routes/activity.js`: `POST /api/activity`, `GET /api/activity/today`, `GET` và `PUT /api/settings`.
   - `guardPost` chặn mọi method không phải GET.
   - API test cho: gửi trùng, cộng giữa hai lần gửi, chặn dữ liệu sai, settings ghi sau thắng.
3. **Kho phía máy.**
   - `src/activity.js`: sự kiện gần đây, tổng XP từng ngày, hàng đợi chưa gửi, tóm tắt từ server, đăng ký nghe thay đổi.
   - `src/settings.js`.
   - Gắn vào `useAccount`: đồng bộ sau `exam-sync`, xóa khi đăng xuất.
   - Unit test cho cách gộp.
4. **`useProgress` + `useRunXp` + lớp phủ ăn mừng.** Gắn vào:
   - Ôn thẻ, Bài tập từ vựng, Ngữ pháp, Từ dễ nhầm, Nghe, Đọc.
   - Game Gõ từ, Bắn thiên thạch.
   - Ôn tập đề và Thi thật.
5. **Giao diện.**
   - Thanh trên: 🔥 chuỗi và vòng XP.
   - Tổng quan: thẻ mục tiêu, chuỗi + lịch tuần, nhiệm vụ, thẻ cây, hộp chọn mục tiêu lần đầu, dòng chào.
   - Các trang `/tree`, `/badges`, `/settings`, cùng mục menu và trong bảng "Tôi".
6. **Kiểm tra.** Chạy cả hai bộ test, xem trên trình duyệt ở 1440px và 375px, rồi rà soát cả nhánh.
