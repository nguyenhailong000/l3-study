# L3 Study

App học CFA Level III, chạy được khi không có mạng. Repo này **chỉ có mã**, không có câu hỏi, đáp án hay note. Nội dung nằm trong file `l3-study-data.json` trên máy của bạn.

Link app: https://nguyenhailong000.github.io/l3-study/

## Chạy trên máy để sửa

Cần [Node.js](https://nodejs.org) 22.12 trở lên.

```
git clone https://github.com/nguyenhailong000/l3-study.git
cd l3-study
npm install
npm run dev
```

1. Chép `l3-study-data.json` vào thư mục `private/`. Git bỏ qua thư mục này.
2. Mở http://localhost:5173. Lưu file nào thì trang tự cập nhật, và vẫn ở đúng tab đang xem.

## Sửa gì ở đâu

| Muốn sửa | File |
| --- | --- |
| Màu và khung chung | `src/css/ui/core.css`, `b.css`; phần riêng của app (đăng nhập, tài khoản) ở `app.css` |
| Menu, Tổng quan, Học, Công thức, Hồ sơ | `src/ui/views.js` |
| Trang bài học, tô đậm câu, sửa note | `src/ui/hoc.js`, `edit.js`, `src/css/ui/hoc.css` |
| Question bank, Mock exam, làm bài | `src/ui/prac.js`, `src/css/ui/prac.css`, `x.css` |
| Lịch học | `src/ui/lich.js` |
| Dữ liệu dùng chung của giao diện, bảng và biểu đồ | `src/ui/core.js`, `chart.js` |
| Nối giao diện với tiến độ đã lưu | `src/ui/real.js`, `src/js/ui.js` |
| Tên bài theo mục lục sách | `src/ui/titles.js` |
| Trang đăng nhập | `src/js/welcome.js`, ô đăng nhập ở `login.js` |
| Tài khoản, đồng bộ | `src/js/account.js`, `cloud.js`, `merge.js`; địa chỉ Supabase ở `config.js`; quyền ở `supabase/setup.sql` |
| Đọc và lưu dữ liệu trên máy | `src/js/boot.js`, `src/js/db.js`, `src/js/state.js` |

Không đổi `KEY` và `id` câu hỏi trong `src/js/state.js`: tiến độ đã lưu dựa vào hai thứ này.

## Các lệnh

| Lệnh | Việc |
| --- | --- |
| `npm run dev` | Mở app trên máy, tự cập nhật khi lưu file |
| `npm test` | Kiểm tra phần gộp tiến độ của hai máy |
| `npm run check` | Kiểm tra không lọt nội dung đề, cập nhật danh sách file trong `sw.js` |
| `npm run desktop` | Tạo bản một file cho máy tính: `private/CFA-L3-Study-App.html` |
| `npm run format` | Xếp lại mã cho gọn |

## Đưa lên điện thoại

Commit rồi push lên nhánh `main`. GitHub Pages đưa bản mới lên sau khoảng một phút, app trên điện thoại tự tải bản mới ở lần mở kế tiếp. `npm run check` tự chạy trước mỗi commit và sẽ chặn nếu thấy dữ liệu riêng.
