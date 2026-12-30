// Nơi lưu tiến độ và dữ liệu học trên Supabase. Để trống thì app chạy như cũ, không có đăng nhập.
// Hai giá trị này được phép công khai: quyền đọc ghi do quy tắc trong supabase/setup.sql quyết định.
// Không bao giờ đặt khóa "secret" hoặc "service_role" ở đây.
export const CLOUD = {
  url: '',
  key: '',
};
