# Phần 4: Tra từ toàn web — kế hoạch làm

**Goal:** Ô tra từ trên thanh trên (phím tắt `/`), trang kết quả `/search?q=`, trang từ `/word/<hán tự>` kiểu Hanzii.

**Spec:** `docs/superpowers/specs/2026-12-03-redesign-design.md` §8.

**Architecture:**
- `src/dictionary.js`: hàm thuần, dữ liệu truyền vào được (để test nhỏ). `buildIndex(data)`, `searchAll(index, query)`,
  `wordInfo(index, hanzi)`, và `getIndex()` tạo chỉ mục mặc định một lần. Dùng lại `foldText` và `searchPairs`.
- Chỉ mục tạo khi mở ô tra lần đầu bằng import động; trang `/search` và `/word` tải lười (`React.lazy`).
- Router: `/search` và `/word/<hanzi>`; `useSearch()` đọc `location.search` (router hiện chỉ theo pathname).

## Global Constraints
- Chỉ phía máy khách, không gọi từ điển ngoài. Từ ngoài dữ liệu: "Không có trong dữ liệu HSK4".
- Khớp: hán tự chứa chuỗi; pinyin bỏ dấu và khoảng trắng; tiếng Việt bỏ dấu. Câu ví dụ chỉ tìm khi truy vấn ≥ 2 ký tự (hoặc có chữ Hán).
- Câu trong đề ở trang từ: tối đa 10, có liên kết tới `/exam/<n>/study`.
- Giữ xanh `npm run test:unit` và `npm test`.

## Review Focus
1. Truy vấn rỗng / chỉ khoảng trắng / ký tự đặc biệt không lỗi và không trả cả kho dữ liệu.
2. `/word/<hanzi>` với chữ lạ, mã hóa URL, chữ không có trong dữ liệu vẫn hiện được phần liên quan.
3. Phím `/` không cướp phím khi đang gõ trong ô nhập; Esc đóng gợi ý.
4. Đổi truy vấn trên `/search` (cùng pathname) cập nhật kết quả.

## Tasks
1. `src/dictionary.js` + `tests/dictionary.test.mjs` (test trước).
2. Router: `/search`, `/word/<hanzi>`, `useSearch`; `tests/router.test.mjs`.
3. `SearchBox` trong TopBar (import động, `/`, gợi ý, Enter).
4. `WordPage`, `SearchPage`; liên kết từ lưới từ, cây, sổ lỗi tới `/word/<hanzi>`.
5. Kiểm tra trình duyệt 1440/375, rà soát, commit.
