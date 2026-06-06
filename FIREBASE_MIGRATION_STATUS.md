# 5S Tax — Tiến trình chuyển sang Firebase (bản thật đa người dùng)

> Cập nhật: 2026-06-06. File này ghi lại trạng thái migration để tiếp tục/test.

## Mục tiêu
Chuyển app từ localStorage (mỗi máy 1 dữ liệu) → **Firebase** (dữ liệu dùng chung, đăng nhập thật, phân quyền ở server).

## Firebase project
- **Project ID:** `fir-tax-7d374` (tên hiển thị "5S Tax", gói Spark/free)
- **Firestore:** location `asia-southeast1`, đã có dữ liệu (26+ collection + `roles`)
- **Authentication:** Email/Password, đã có 5 tài khoản (4 demo + 1 test)
- Config nằm trong `js/firebase-config.js` (đã nhúng SDK compat vào `index.html`)

## Tài khoản đăng nhập (qua Firebase Auth — đăng nhập bằng EMAIL)
| Email | Mật khẩu | Vai trò |
|---|---|---|
| admin@asms.vn | admin123 | admin |
| huong.le@asms.vn | 123456 | manager |
| tuan.pham@asms.vn | 123456 | staff |
| ha.nguyen@asms.vn | 123456 | staff |

## Cách chạy (local)
```
cd C:\Users\Admin\.gemini\antigravity\scratch\asms
python -m http.server 5500
```
Mở http://localhost:5500 (Firebase cần http, KHÔNG mở bằng file://).
Sau khi sửa code: **Ctrl+Shift+R** (hard reload) để bỏ cache.

## ĐÃ HOÀN THÀNH
- [x] **Mốc 1** — store.js dùng Firestore: tải toàn bộ vào RAM (giữ API đồng bộ → 468 chỗ gọi không đổi), ghi từng document, realtime listener, localStorage làm cache offline. Seed lần đầu khi DB trống.
- [x] **Mốc 2.1** — auth.js dùng Firebase Auth: `signIn` (email/password), `init` (chờ trạng thái async), `resolveProfile` (ánh xạ email→hồ sơ/vai trò), `logout`. Boot: đăng nhập TRƯỚC → tải dữ liệu SAU.
- [x] **Mốc 2.2** — `_startSync` "chịu lỗi": collection bị rule từ chối → coi rỗng, app không vỡ. Đăng nhập tạo `roles/{uid}`.
- [x] **Mốc 2.3** — Security Rules theo vai trò (Mức B) đã publish. Nội dung rules lưu ở `firestore.rules`. Staff bị chặn đọc lương/tài chính ở tầng DB (đã test: `permission-denied`).
- [x] **Mốc 2.4** — Quản lý người dùng khớp Firebase: tạo user (Firebase Auth qua app phụ → admin không bị đăng xuất + tạo roles), đổi vai trò (cập nhật roles/{uid}), reset mật khẩu (gửi email Firebase), đổi mật khẩu (reauthenticate).
- [x] **Dọn dẹp** — gỡ code OTP/token cũ, panel verify/setpwd, Nhập JSON/Đặt lại dữ liệu, collection verificationTokens, password plaintext trong seed.

## CHECKLIST TEST (làm khi quay lại)
1. [ ] Hard reload → đăng nhập admin → Console KHÔNG lỗi đỏ.
2. [ ] Admin: xem Lương + Tài chính (có dữ liệu đầy đủ).
3. [ ] Đăng nhập staff (tuan.pham) → Lương/Tài chính bị chặn (Console có cảnh báo VÀNG "không có quyền đọc" — đúng, không phải lỗi). App vẫn dùng Công việc/KH bình thường.
4. [ ] Đa người dùng: tạo dữ liệu ở 1 cửa sổ → cửa sổ ẩn danh thấy ngay.
5. [ ] Tạo user mới trong Cài đặt → admin KHÔNG bị đăng xuất, hiện mật khẩu tạm, tài khoản xuất hiện trong Firebase Auth.
6. [ ] CRUD các module (Công việc, KH, Nhân viên, Lịch thuế) → kiểm tra Firestore cập nhật.
7. [ ] Đăng xuất → quay về màn đăng nhập sạch.

## CÒN LẠI (chưa làm)
- [ ] **Deploy lên Firebase Hosting** để có link thật (https://fir-tax-7d374.web.app) cho nhân viên dùng thay localhost. Cần cài Firebase CLI + login.
- [ ] (Tùy chọn) Ẩn field nhạy cảm (số tài khoản NH, CCCD) trong `users` khỏi staff — cần tách hồ sơ public/private (giới hạn hiện tại: Firestore phân quyền theo document, không theo field).
- [ ] (Tùy chọn) Xóa field `password` cũ trong 4 doc user demo trên Firestore (admin123/123456) — không còn dùng, vô hại.
- [ ] (Tùy chọn) Đăng nhập bằng mã NV/SĐT (hiện chỉ đăng nhập bằng email vì rules chặn đọc users trước khi login).

## LƯU Ý QUAN TRỌNG
- Khi thêm **collection MỚI**: phải thêm tên vào mảng `COLLECTIONS` trong `js/store.js` VÀ thêm match rule trong `firestore.rules`.
- Sửa Rules phải **Publish** trên Firebase Console (hoặc deploy).
- Seed chỉ chạy 1 lần (khi DB trống) → sửa seedData không tự cập nhật cloud.
- Cache: các script versioned bằng `?v=fb3` trong index.html — bump số này khi sửa store/auth/app để ép tải mới.
