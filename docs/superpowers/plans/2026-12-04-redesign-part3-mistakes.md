# Phần 3: Phòng thi và sổ lỗi sai — kế hoạch làm

**Spec:** `docs/superpowers/specs/2026-12-03-redesign-design.md` §7. Phòng thi mỗi màn một câu, bảng số câu và cờ
đã làm ở Phần 1b (`docs/superpowers/specs/2026-12-03-page-layouts-design.md`); phần này làm nốt chỗ còn thiếu.

## Global Constraints
- Không đổi cách chấm, audio, `saveAttempt`, đồng bộ lần làm đề, khóa đánh dấu.
- Sổ lỗi sai chỉ đọc dấu `r` hiện có, không thêm bảng mới.
- `npm test` và `npm run test:unit` phải xanh.

## Review Focus
1. Mỗi khóa `r` đều hiện đúng tab và có tóm tắt; khóa lạ (dữ liệu cũ, đề đã bỏ) không làm vỡ trang.
2. "Đã hiểu" bỏ dấu và mục biến mất ngay, đồng bộ như dấu thường.
3. Thi thật: phần Nghe không nhảy câu được; phần chưa tới bị khóa; nộp bài báo số câu chưa làm.
4. Lựa chọn "Từng câu / Cả phần" được nhớ và áp đúng cho cả Thi thật lẫn Ôn tập.
5. Link "xem câu đề" mở đúng lần làm gần nhất có câu đó và cuộn tới câu.

## Tasks
1. **`src/mistakes.js` + `tests/mistakes.test.mjs`.**
   - `mistakesOf(allMarks, attempts)`: các mục `r` chia theo 6 loại, mỗi mục có `{ key, title, sub, link }`.
   - `examCovers(attempts)`: số lần làm và điểm /300 cao nhất của mỗi đề.
   - `filterTests(tests, filter, covers)`.
2. **`/mistakes`.**
   - Trang có các tab, nút "Đã hiểu", link về chỗ gốc, và nút "Làm lại" cho từng loại.
   - Thêm `/mistakes/vocab`: lượt trắc nghiệm nghĩa gồm tối đa 30 từ cần ôn.
   - Thêm route, mục trên menu, và tab "Sổ lỗi" ở thanh dưới đáy.
3. **`/exam`.**
   - Lưới bìa đề có bộ lọc.
   - Hộp chọn chế độ (Thi thật / Ôn tập) và cách hiển thị (Từng câu / Cả phần), có nhớ lựa chọn.
4. **Phòng thi.**
   - Chế độ hiển thị "Cả phần".
   - Khóa nhảy câu ở phần Nghe khi Thi thật.
   - Hộp xác nhận nộp bài báo số câu chưa làm.
   - Màn kết quả: vòng /300, thanh từng phần so với mốc 180, các nút "Xem lại bài" và "Vào sổ lỗi sai".
   - Trang xem lại cuộn tới `#q<n>`.
