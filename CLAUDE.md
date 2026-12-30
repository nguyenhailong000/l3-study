# L3 Study

App học offline, JavaScript modules và CSS thuần, không framework. GitHub Pages chạy thẳng các file trong repo, không có bước build. README.md ghi file nào làm việc gì.

## Bắt buộc

- Repo công khai, chỉ chứa mã. Không đưa câu hỏi, đáp án, lời giải, note, PDF, tiến độ hay khóa bí mật vào repo. Dữ liệu chỉ nằm trong `private/`.
- Push lên `main` là app thật cập nhật ngay. `git pull` trước khi sửa.
- Không đổi khóa `cfa3app-v1`, `id` câu hỏi và thứ tự `SETS`: tiến độ đã lưu dựa vào chúng.
- Không đổi nội dung câu hỏi, đáp án, lời giải và cách chấm.
- Chuyển động 150 đến 250 ms, chỉ `transform` và `opacity`, gần như không có khi chọn đáp án. Luôn bật, kể cả khi máy tắt hiệu ứng (chủ app quyết định): không viết `@media (prefers-reduced-motion)`. Hai ngoại lệ chủ app yêu cầu, chỉ ở `ui/motion.js`: icon hiện dần từ mờ (`filter`) và lời giải mở bằng rèm (`clip-path`).
- Liquid glass (`css/ui/glass.css`) chỉ cho lớp nổi, không đổ bóng, chữ giữ tương phản 4.5:1.

## Khi sửa

- Dùng lại hàm có sẵn: `dom.js` ($, esc, page, toast), `icons.js`, `stats.js`, `db.js`. Chuỗi đưa vào HTML phải qua `esc()`.
- Đo layout (`getBBox`, `getBoundingClientRect`) hết rồi mới ghi style, không xen kẽ. Đó là lý do note từng mở chậm.
- Sửa `merge.js` thì chạy `npm test`: gộp sai là mất tiến độ. Đổi quyền trong `supabase/setup.sql` thì thử đủ bốn loại: chủ app, người được mời, người lạ, chưa đăng nhập.
- `npm run format`, rồi `npm run check` trước khi commit. Thử ở khổ 390 px và 1500 px, cả sáng và tối.
