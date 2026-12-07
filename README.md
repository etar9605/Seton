# Seton

Ghi chú dán (sticky note) cho Windows. Giao diện web thuần (HTML/CSS/JS, không framework), vỏ desktop bằng Tauri.

## Chạy thử không cần cài gì
Mở `web/index.html` bằng một máy chủ tĩnh bất kỳ, ví dụ `npx serve web` (cần máy chủ vì dùng ES module).

## Đóng gói .exe
Cần Node.js 20+, [Rust](https://rustup.rs) và Microsoft C++ Build Tools.

    npm install
    npm test
    npm run build

Kết quả: `src-tauri\target\release\seton.exe`. Mỗi lần push lên `main`, GitHub Actions tự build và tạo release theo version trong `package.json` (hiện 2.0.0). Dữ liệu nằm trong `%LOCALAPPDATA%\com.etar.seton`.

## Cấu trúc
- `web/logic.js`: các hàm thuần (có test trong `tests/`)
- `web/app.js`, `style.css`, `index.html`: giao diện
- `src-tauri/src/main.rs`: khay hệ thống, ghim, kéo/đổi kích thước, khởi động cùng máy
