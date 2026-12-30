import { defineConfig } from 'vite';

// Vite chỉ dùng khi sửa mã trên máy: mở app ở localhost và tự cập nhật mỗi khi lưu file.
// Bản trên điện thoại chạy thẳng từ các file trong repo, không cần build.
export default defineConfig({
  base: './',
  appType: 'mpa',
  server: { port: 5173, strictPort: true },
});
