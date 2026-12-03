# Bố cục mới cho các trang bên trong (Phần 1b)

Bạn duyệt mẫu ngày 2026-12-03, sau khi nhận xét rằng Phần 1 chỉ đổi màu và font. Mẫu nằm ở `.superpowers/brainstorm/.../content/pages-layout.html`.

## Vì sao làm

Sau Phần 1, các trang bên trong vẫn giữ nguyên bố cục và luồng dùng cũ. Phần này đổi cách dùng của các trang chính, trước Phần 2.

## Các trang

1. **Ôn thẻ từ vựng** (`/vocab/review`)
   - Học theo phiên. Mặc định 20 thẻ, có thanh tiến độ và nút ✕ để thoát.
   - Có ba nguồn thẻ, đều lấy trong bài đang chọn:
     - "Cần ôn + mới" (mặc định): các từ có dấu `r` và các từ chưa đánh dấu, xáo trộn.
     - "Chỉ cần ôn".
     - "Cả bài, xáo trộn".
   - Lật thẻ bằng Space hoặc bằng cách chạm. Chấm bằng phím 1 / 2 / 3 hoặc nút:
     - **Quên**: đánh dấu `r` và đưa thẻ về cuối phiên (mỗi thẻ quay lại tối đa một lần).
     - **Khó**: đánh dấu `r`.
     - **Nhớ**: đánh dấu `k`.
   - Hết phiên thì hiện màn tổng kết với nút "Ôn phiên mới".
   - Bỏ chế độ duyệt theo thứ tự và lưới các ô mini.
2. **Danh sách từ** (`/vocab/words`)
   - Thanh trên có ô tìm (chữ Hán, pinyin không cần gõ dấu thanh, hoặc nghĩa) và các chip lọc kèm số lượng.
   - Từ hiển thị dạng lưới thẻ có chấm màu trạng thái.
   - Bấm một thẻ thì mở khung chi tiết: bên phải trên màn ≥ 1024px, trượt lên từ đáy trên màn nhỏ hơn.
3. **Phòng thi** (`/exam/:n/real` và `/exam/:n/study`)
   - Mỗi màn hình một câu, đáp án là các ô to.
   - Bảng số câu chia theo Nghe / Đọc / Viết, có các trạng thái đã làm / đánh dấu 🚩 / câu hiện tại.
   - Thanh trên tối màu có đồng hồ và nút Nộp bài.
   - Nút Trước / Đánh dấu / Sau. Trên điện thoại, bảng số câu mở bằng một sheet.
4. **Áp cùng kiểu cho các trang tương tự**
   - Ngữ pháp và Từ dễ nhầm dùng thanh tìm + bộ lọc + khung chi tiết.
   - Luyện Nghe và luyện Đọc dùng khung làm bài một câu mỗi màn hình.

## Không đổi

- Dữ liệu, cách đồng bộ tài khoản, khóa đánh dấu, cách tính điểm.
- Các đường dẫn hiện có.
