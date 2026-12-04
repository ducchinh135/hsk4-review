# Thiết kế: Bổ sung HSK 3.0 (升级指南 4上) vào các bài L1–L10

Ngày: 2026-12-05 · Trạng thái: đã duyệt (người dùng: "Đồng ý, làm đi") · Nguồn: *HSK 标准教程4 上 升级指南* (PDF scan, 60 trang)

## Mục đích

Web học theo giáo trình HSK 2.0 (L1–L20). Đề HSK 3.0 cấp 4 có thêm từ và mẫu ngữ pháp. Quyển 升级指南 giữ nguyên
10 bài của 4上 và bổ sung cho mỗi bài: 10 từ mới, 3 điểm ngữ pháp, bài tập 练一练, đề 说一说 (nói 2 phút) và
写一写 (viết ≥ 80 chữ) kèm đáp án và bài mẫu. Người học đã học bài cũ, nay cần thấy phần bổ sung ngay trong bài đó.

## Mục tiêu

- 100 từ mới (10/bài, L1–L10) hiện trong trang Từ vựng, Ôn thẻ, Thực hành, Game, Tra từ, Sổ lỗi sai như từ thường, có nhãn "3.0".
- 30 điểm ngữ pháp (3/bài) hiện trong trang Ngữ pháp với bài tập chấm tự động, có nhãn "3.0".
- Trang mới **Nói & Viết** (`/speaking`): đề, gợi ý cách trả lời, bài mẫu của từng bài (có pinyin, dịch).
- Dữ liệu cũ, khóa đánh dấu (hanzi, `g:`), URL, đồng bộ D1 và `npm run test:unit` không đổi.

## Không làm

- Audio (sách không có file nghe; ví dụ đọc bằng giọng trình duyệt như hiện tại).
- 4下 (Bài 11–20): chưa có tài liệu.
- Đổi dạng đề thi, bộ sách thứ hai, thêm bài khóa mới.
- AI chấm bài nói/viết: người học tự đối chiếu bài mẫu.

## Cách tiếp cận

1. **Gộp vào L1–L10, gắn nhãn 3.0 (đã chọn).** Từ nối vào cuối `vocab.json` của từng bài, điểm ngữ pháp nối vào
   `grammar.json`, các trang sẵn có dùng lại. Một chỗ học, một bộ dấu "đã biết".
2. Bộ trang 3.0 tách riêng: hai chỗ học một bài, dấu bị chia đôi → loại.

## Thiết kế

**Dữ liệu từ.** `src/data/vocab-v3.json`: `{ "L1": [[hanzi, pinyin, nghĩa Việt (từ loại), ví dụ zh, ví dụ vi], …] }`,
cùng hình dạng với `vocab.json`; collocation (搭配) vào `practice.json` ở `phrases`/`sentences` như từ cũ.
`lessons.js` nối các từ v3 vào cuối `words` của bài, xuất `V3_HANZI` (Set) để gắn nhãn và lọc. Từ trùng hanzi với từ có sẵn thì bỏ qua.

**Dữ liệu ngữ pháp.** Thêm vào `grammar.json` các điểm id `N.6`–`N.8` (`N` là số bài), cùng hình dạng điểm cũ
(`title, pattern, meaning, notes, examples, questions`) cộng `v3: true`. Câu hỏi `choice` và `order` lấy từ 练一练; đáp án theo sách.
Ngữ pháp dạng "固定短语" (bảng cụm) trình bày bằng `notes` + ví dụ.

**Nói & Viết.** `src/data/output-v3.json`: theo bài, `speak` (đề, hướng dẫn, bài mẫu zh/pinyin/vi) và `write` (đề, hướng dẫn, bài mẫu). Trang `/speaking?lesson=…`,
mục "Nói & Viết" nhóm "Kỹ năng" trên thanh bên. Có công tắc Pinyin; bài mẫu ẩn sau nút "Xem bài mẫu" để người học tự làm trước.

**Nhãn và lọc.** Huy hiệu "3.0" trên thẻ từ và điểm ngữ pháp; bộ lọc "Từ mới 3.0" trong thanh lọc từ vựng.

**Kiểm thử.** Test dữ liệu: mỗi bài đúng 10 từ + 3 điểm; câu hỏi hợp lệ; không trùng hanzi; tests hiện có vẫn qua.

## Quyết định của Claude (người dùng có thể sửa)

- Nghĩa Việt dịch từ nghĩa Anh của sách; pinyin viết lại (OCR hỏng); số liệu và đáp án soát bằng ảnh trang gốc.
- Làm Bài 1 trọn vẹn trước, người dùng xem, rồi mới làm Bài 2–10.
