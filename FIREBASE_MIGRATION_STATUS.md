# 5S Tax — Tiến trình chuyển sang Firebase (bản thật đa người dùng)

> Cập nhật: 2026-06-07. File này ghi lại trạng thái migration để tiếp tục/test.

## 🌐 ĐÃ DEPLOY — link chạy thật
- **https://5stax.web.app** ⭐ (URL CHÍNH, tên đẹp — Firebase Hosting site `5stax`, gói Spark/free)
- https://fir-tax-7d374.web.app (URL cũ, vẫn chạy song song để không gãy link cũ — site mặc định `fir-tax-7d374`)
- Cấu hình: `firebase.json` nay là MẢNG 2 site (`5stax` + `fir-tax-7d374`), mỗi site `public "."`, bỏ qua .md/rules/dotfiles + `.firebaserc` (project default).
- **Cập nhật bản mới:** `cd <dự án>` rồi `firebase deploy --only hosting` → deploy lên CẢ 2 site cùng lúc. (CLI đã cài + đã login). Sau deploy người dùng cần Ctrl+Shift+R.
- Tạo thêm site `.web.app` KHÔNG cần Blaze (Spark vẫn được — đã làm `5stax`). Đăng nhập email/password không cần thêm domain vào Auth "Authorized domains".
- **CÒN LẠI (tùy chọn):** gắn TÊN MIỀN RIÊNG (vd 5stax.vn) khi đã mua domain → Console → Hosting → site `5stax` → Add custom domain (free, tự cấp SSL, KHÔNG cần Blaze).

## Mục tiêu
Chuyển app từ localStorage (mỗi máy 1 dữ liệu) → **Firebase** (dữ liệu dùng chung, đăng nhập thật, phân quyền ở server).

## Firebase project
- **Project ID:** `fir-tax-7d374` (tên hiển thị "5S Tax", gói Spark/free)
- **Firestore:** location `asia-southeast1`, đã có dữ liệu (26+ collection + `roles`)
- **Authentication:** Email/Password, đã có 5 tài khoản (4 demo + 1 test)
- Config nằm trong `js/firebase-config.js` (đã nhúng SDK compat vào `index.html`)

## Tài khoản đăng nhập (qua Firebase Auth — đăng nhập bằng EMAIL)
> Mật khẩu KHÔNG ghi ở đây (đã đổi, quản lý trong Firebase Auth). Quên thì admin reset trong Cài đặt, hoặc chủ project reset qua Firebase Console / CLI.
| Email | Vai trò |
|---|---|
| admin@asms.vn | admin |
| huong.le@asms.vn | manager |
| tuan.pham@asms.vn | staff |
| ha.nguyen@asms.vn | staff |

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

## RBAC — PHÂN QUYỀN LINH HOẠT (ĐÃ HOÀN THÀNH & TEST 4 phase)
Hệ phân quyền theo vai trò, tùy chỉnh được, đa vai trò (union), enforce ở cả UI lẫn DB.
- **Mô hình** (`js/permissions.js`): 6 phân hệ (operations/customers/finance/payroll/tax/system) + danh mục quyền tinh (ACTIONS) + 5 vai trò mặc định (admin/manager/staff + audit/hanhchinh). `computeEffective(roleIds)` = quyền hợp (union) nhiều vai trò.
- **Collection** `roleDefinitions` (định nghĩa vai trò, admin sửa) + `roles/{uid}` (quyền TỔNG HỢP đã tính sẵn của từng user — CHỈ admin ghi; rules đọc doc này).
- **Trang Phân quyền** (`js/pages/roles.js`, route `/permissions`, menu HỆ THỐNG, cần `manage_roles`): tạo/sửa/xóa vai trò + ma trận tick Xem/Sửa theo phân hệ + quyền tinh. admin khóa, vai trò hệ thống không xóa, vai trò đang dùng không xóa.
- **Đa vai trò**: `users.roles[]` (mảng); chọn nhiều ở Quản lý người dùng (checkbox). `Auth.setUserRoles()`, `syncAllRolesDocs()` (tính lại roles/{uid} khi đổi vai trò/định nghĩa).
- **UI gating** (`app.js`): sidebar + route guard theo `canView/canEdit/canDo`. Header hiện tên vai trò (đa vai trò).
- **Rules động** (`firestore.rules`): đọc `roles/{uid}.permissions[module].view/edit` + `isAdmin`. Đã publish & test (admin/manager/staff/đa vai trò + test "vượt rào" permission-denied).

### ✅ RBAC phần A & B — ĐÃ XONG
- [x] **A.** Ẩn nút Tạo/Sửa/Xóa theo `canEdit(phân hệ)` ở các trang (finance, debt, customers+budget+contracts, risk, tax-calendar, project-templates, employees, tasks). **+ Guard tầng Store** (`_canWrite` trong store.js add/update/remove) chặn ghi trái phép + báo lỗi thật → hết "thành công giả".
- [x] **B.** Quyền tinh gắn vào nút: `export_data` (guard trung tâm trong `Utils.exportToExcel` + ẩn nút), `approve_task` (menu duyệt), `manage_users` (nút quản lý user), `delete_task`/`delete_project` (nút xóa + guard handler). Mặc định staff/hành chính có sẵn `delete_task`+`export_data`; có di trú 1 lần (`_ensureRoleActionBaselines` chạy khi admin đăng nhập, cờ `_actionsBaseline`).

## CHECKLIST TEST (làm khi quay lại)
1. [ ] Hard reload → đăng nhập admin → Console KHÔNG lỗi đỏ.
2. [ ] Admin: xem Lương + Tài chính (có dữ liệu đầy đủ).
3. [ ] Đăng nhập staff (tuan.pham) → Lương/Tài chính bị chặn (Console có cảnh báo VÀNG "không có quyền đọc" — đúng, không phải lỗi). App vẫn dùng Công việc/KH bình thường.
4. [ ] Đa người dùng: tạo dữ liệu ở 1 cửa sổ → cửa sổ ẩn danh thấy ngay.
5. [ ] Tạo user mới trong Cài đặt → admin KHÔNG bị đăng xuất, hiện mật khẩu tạm, tài khoản xuất hiện trong Firebase Auth.
6. [ ] CRUD các module (Công việc, KH, Nhân viên, Lịch thuế) → kiểm tra Firestore cập nhật.
7. [ ] Đăng xuất → quay về màn đăng nhập sạch.

## ĐÃ LÀM THÊM (deploy & quản trị)
- [x] **Deploy Firebase Hosting** → https://fir-tax-7d374.web.app (firebase.json + .firebaserc).
- [x] **Vá login public:** gỡ khung "Tài khoản demo" (lộ mật khẩu) + bỏ nút SĐT/Mã NV khỏi màn đăng nhập.
- [x] **Tự đổi mật khẩu:** menu người dùng → "Đổi mật khẩu" (`App.showChangePasswordModal` → `Auth.changePassword` reauth+update).
- [x] **Xóa/Khóa tài khoản:** bảng Quản lý người dùng có nút 🗑 (`Auth.deleteUser` — xóa hồ sơ+roles, chặn tự xóa/admin cuối; nhắc xóa Auth account ở Console) + 🔒 khóa (suspend).

## CÒN LẠI (chưa làm)
- [x] Mật khẩu admin đã được đổi khỏi giá trị mặc định cũ. (Tùy chọn) Đổi/xóa các tài khoản demo nếu không dùng.
- [x] Tên miền đẹp `.web.app`: ĐÃ tạo site `5stax` → https://5stax.web.app (free, Spark). Còn lại tùy chọn: custom domain riêng khi mua được.
- [ ] (Tùy chọn) Khóa tài khoản (suspended) hiệu lực tức thì ở tầng DB — hiện chỉ chặn lúc đăng nhập; rules chưa kiểm `status`; chưa disable tài khoản Firebase (cần Admin SDK).
- [ ] (Tùy chọn) Ẩn field nhạy cảm (số tài khoản NH, CCCD) trong `users` khỏi người không có quyền payroll — cần tách hồ sơ public/private (Firestore phân quyền theo document, không theo field).
- [ ] (Tùy chọn) Đăng nhập bằng mã NV/SĐT (hiện chỉ email vì rules chặn đọc users trước khi login).

## LƯU Ý QUAN TRỌNG
- Khi thêm **collection MỚI**: phải thêm tên vào mảng `COLLECTIONS` trong `js/store.js` VÀ thêm match rule trong `firestore.rules`.
- Sửa Rules phải **Publish** trên Firebase Console (hoặc deploy).
- Seed chỉ chạy 1 lần (khi DB trống) → sửa seedData không tự cập nhật cloud.
- Cache: các script versioned bằng `?v=fbN` trong index.html (hiện ~fb8) — **bump số này khi sửa** store/auth/app/permissions/pages để ép tải mới (kể cả khi deploy, nếu không bump thì trình duyệt dùng bản cache cũ).
- ⚠️ KHÔNG dùng PowerShell `Set-Content -Encoding utf8` lên index.html (làm hỏng font tiếng Việt) — dùng công cụ Edit.
- Thêm vai trò/đổi quyền: dùng trang **/permissions** (admin). KHÔNG sửa roleDefinitions thủ công trên Firestore (app sẽ tính lại roles/{uid}).
- Khi đổi định nghĩa vai trò hoặc vai trò của user: quyền có hiệu lực sau khi user **đăng nhập lại** (session chụp lúc login); rules thì cập nhật ngay (đọc roles/{uid}).
