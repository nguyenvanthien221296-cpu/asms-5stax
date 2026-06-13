# 5S Tax — Phần mềm Quản lý Kế toán Dịch vụ

Ứng dụng web quản trị toàn diện cho **công ty kế toán dịch vụ**: quản lý công việc, khách hàng, lịch & nghĩa vụ thuế, nhân sự, lương, tài chính, công nợ, báo cáo và phân quyền. Chạy thật, đa người dùng trên Firebase.

> File này là **tài liệu gốc** của dự án. Các tài liệu trạng thái chi tiết: [FIREBASE_MIGRATION_STATUS.md](FIREBASE_MIGRATION_STATUS.md), [PAYROLL_SYSTEM_STATUS.md](PAYROLL_SYSTEM_STATUS.md).

---

## 🌐 Bản chạy thật (live)

- **https://5stax.web.app** ⭐ (URL chính)
- https://fir-tax-7d374.web.app (URL phụ, cùng nội dung)

Sau mỗi lần deploy, người dùng nên **Ctrl + F5** để nạp bản mới (xem mục Cache-busting).

---

## 🧱 Công nghệ

| Lớp | Công nghệ |
|---|---|
| Frontend | **Vanilla JS thuần** (không framework), HTML, CSS — không build step |
| Namespace toàn cục | `window.ASMS` (mọi module gắn vào đây) |
| Dữ liệu | **Firebase Firestore** (qua lớp trừu tượng `ASMS.Store`) |
| Đăng nhập | **Firebase Auth** (email + mật khẩu) |
| Thư viện CDN | Chart.js (biểu đồ), XLSX/SheetJS (Excel), Lucide (icon), EmailJS (gửi mail), Inter font |
| Hosting | Firebase Hosting (gói Spark/free), project `fir-tax-7d374`, 2 site: `5stax` + `fir-tax-7d374` |

---

## ▶️ Chạy & Deploy

**Chạy local** (tĩnh, cần server vì dùng module + Firebase):
```bash
npx http-server -p 8123 -c-1
# rồi mở http://localhost:8123
```
(Cấu hình sẵn trong `.claude/launch.json` — tên server "asms".)

**Deploy lên Firebase Hosting:**
```bash
firebase deploy --only hosting
```
> `firebase.json` đã `ignore` `**/*.md`, `firestore.rules`, `node_modules`, file ẩn — nên tài liệu & rules không bị đẩy lên hosting. Deploy đẩy lên **cả 2 site** cùng lúc.

---

## 🏗️ Kiến trúc

- **SPA, hash-based router** (`js/router.js`): route dạng `#/tasks`, `#/customers`… `ASMS.Router.on(path, pageModule)`; mỗi page có `render()` → set `#app-content`, rồi `init()` để gắn sự kiện, `destroy()` (tùy chọn) dọn dẹp.
- **Lớp Store** (`js/store.js`): `ASMS.Store.getAll/getById/query/add/update/remove(collection, …)` — bọc Firestore, đồng thời giữ cache cục bộ để render đồng bộ. (Khi chưa đăng nhập, ghi Firestore bị từ chối quyền nhưng cache cục bộ vẫn hoạt động — hữu ích khi test.)
- **RBAC động** (`js/auth.js`, `js/permissions.js`, `js/perm-matrix.js`, `js/scope.js`): phân quyền ma trận kiểu MISA (đối tượng × thao tác), vai trò tùy chỉnh đa vai trò, giới hạn phạm vi dữ liệu theo dự án. Gate ở cả UI lẫn Firestore Rules (`firestore.rules`).
- **Bộ nhớ trợ lý AI**: thư mục `.claude/projects/.../memory/` (NGOÀI codebase) chứa ghi chú giữa các phiên Claude Code — không phải file của ứng dụng.

### Thư mục
```
asms/
├── index.html              # Điểm vào — khai báo toàn bộ <script> + màn đăng nhập
├── css/                    # variables · base · components · sidebar · pages
├── js/
│   ├── firebase-config.js  # Cấu hình Firebase
│   ├── store.js            # Lớp Store (Firestore + cache) + seed dữ liệu mẫu
│   ├── auth.js · permissions.js · perm-matrix.js · scope.js   # Đăng nhập + RBAC
│   ├── router.js · app.js  # Router + khởi tạo app, dựng sidebar theo quyền
│   ├── utils.js            # Tiện ích: modal, confirm, format, escapeHtml, export Excel…
│   ├── store/api · activity-log · notify · email           # Hạ tầng
│   ├── payroll-calculator.js   # Tính lương + phân bổ chi phí dự án (PCA)
│   ├── tax-calendar.js     # Sinh deadline & nghĩa vụ thuế
│   └── pages/              # Mỗi phân hệ 1 file (ASMS.Pages.*)
└── firebase.json · .firebaserc · firestore.rules
```

---

## 🧩 Các phân hệ (route → file)

| Route | Phân hệ | File |
|---|---|---|
| `/dashboard` | Tổng quan | `pages/dashboard.js` |
| `/tasks` | **Công việc** (list/kanban/gantt, slide panel, báo cáo tiến độ, hiệu suất NS, cân tải, duyệt + chấm điểm) | `pages/tasks.js` |
| `/project-templates` | Thư viện dự án mẫu | `pages/project-templates.js` |
| `/processes` | **Quy trình công ty** (bàn giao công việc / gán lại hàng loạt) | `pages/processes.js` |
| `/customers` | Khách hàng (hồ sơ, nghĩa vụ thuế, độ phức tạp 4 cấp + phần hành) | `pages/customers.js` |
| `/tax-calendar` | Lịch & nghĩa vụ thuế (ma trận nộp, tự sinh việc định kỳ) | `pages/tax-calendar.js` |
| `/finance` · `/debt` · `/risk` | Tài chính · Công nợ · Rủi ro KH | `pages/finance.js` · `debt.js` · `risk.js` |
| `/employees` | Nhân viên + bảng lương | `pages/employees.js` |
| `/salary-config` · `/benefits-config` | Cấu hình Lương · Phúc lợi | `pages/salary-config.js` · `benefits-config.js` |
| `/payroll-report` · `/payroll-history` | Báo cáo & lịch sử lương | `pages/payroll-report.js` · `payroll-history.js` |
| `/reports` | **Báo cáo** (7 loại: công việc, tài chính, công nợ, nhân viên, khách hàng, tổng quan KD, hiệu suất NS) | `pages/reports.js` |
| `/guide` | Hướng dẫn & cẩm nang (tài liệu công thức báo cáo) | `pages/guide.js` |
| `/activity` · `/settings` · `/permissions` | Nhật ký · Cài đặt · Phân quyền | `pages/activity.js` · `settings.js` · `roles.js` |

---

## 📐 Quy ước & điểm cần biết

- **Cache-busting:** mỗi `<script>` trong `index.html` có `?v=...` (vd `tasks.js?v=misa16`). **Mỗi lần sửa 1 file JS, PHẢI tăng `?v=`** để trình duyệt nạp bản mới. (Quy ước hiện tại dùng tiền tố `misa` + số tăng dần, vd `misa19`.)
- **Báo cáo dùng chung công thức /guide:** `reports.js` có `_formulaBox(...sectionIds)` đọc công thức từ `ASMS.Pages.Guide._sections[].metrics` → trang Hướng dẫn là **nguồn duy nhất**, sửa công thức ở guide thì ô "Giải thích công thức" dưới báo cáo tự đồng bộ.
- **Lợi nhuận dự án (PCA):** chi phí dự án = lương phân bổ (`projectCostAllocations`, từ `payroll-calculator.js`) **cộng dồn theo kỳ** + overhead (chi phí không-phải-lương hấp thụ theo tỉ lệ lương); doanh thu KH chia về dự án theo tỉ lệ chi phí. Helper chung `reports.js::_projectPnlFromPCA(from,to)`. Cần chạy "Tính lương & Phân bổ" hàng kỳ thì chi phí mới có số.
- **GOTCHA tên khách hàng:** KH tạo qua form lưu `companyName`; seed/cũ dùng `name`. Luôn đọc `c.companyName || c.name || c.id` để tránh hiển thị trống / crash.
- **GOTCHA `expenses`:** chứa **cả lương** (category "Lương") lẫn overhead (Văn phòng, Phần mềm…). Khi tính overhead phải loại các khoản lương để tránh đếm trùng với PCA.
- **Phân loại dự án:** `project.type` = `client | general | internal` (suy diễn: có `customerId` ⇒ client). Dự án general/internal là cost-center.

---

## 🗃️ Một số collection Firestore chính

`users`, `roles` · `employees`, `employeeBenefits`, `employeeSalaryDetails` · `customers` · `projects`, `sections`, `tasks`, `projectTemplates` · `invoices`, `payments`, `expenses`, `categories`, `revenuePlans`, `projectCostAllocations` · `taxObligationTypes`, `taxObligationConfigs`, `taxFilings` · `notifications`, `activityLogs`.

---

## 🔥 Cài đặt Firebase từ đầu (cho project mới)

Khi clone về dùng cho một Firebase project khác:

1. **Tạo project** tại [console.firebase.google.com](https://console.firebase.google.com) → thêm **Web app** → copy config.
2. **Dán config** vào [js/firebase-config.js](js/firebase-config.js) (object `firebaseConfig`). Đây **không phải bí mật** — bảo mật thật nằm ở Firestore Rules.
3. **Bật Authentication** → Sign-in method → **Email/Password**.
4. **Tạo Firestore Database** (chế độ production).
5. **Cài CLI & đăng nhập:**
   ```bash
   npm install -g firebase-tools
   firebase login
   ```
6. **Trỏ project:** sửa [.firebaserc](.firebaserc) (`projects.default`) và 2 `site` trong [firebase.json](firebase.json) cho khớp project/hosting site của bạn.
7. **Deploy Security Rules:**
   ```bash
   firebase deploy --only firestore:rules
   ```
8. **Tạo admin đầu tiên** — cần **2 thứ** khớp email:
   - **Tài khoản Auth**: Console → Authentication → Add user (email + mật khẩu).
   - **Hồ sơ `users`** trong Firestore: 1 document có `email` trùng, `status: 'active'`, và vai trò admin. Vì `resolveProfile()` ánh xạ *email Auth → doc `users`* để dựng quyền; **không có doc `users` thì đăng nhập được Firebase nhưng bị chặn vào app.**
9. **Deploy app:** `firebase deploy --only hosting`.

---

## 🔐 Luồng đăng nhập

```mermaid
flowchart TD
    A[Người dùng nhập email + mật khẩu] --> B[ASMS.Auth.signIn]
    B --> C[Firebase signInWithEmailAndPassword<br/>persistence = LOCAL]
    C -->|sai| C1[Trả lỗi: email/mật khẩu không đúng]
    C -->|đúng| D[ASMS.Store tải dữ liệu Firestore]
    D --> E[resolveProfile: map email Auth → doc users]
    E -->|không có doc / status suspended-inactive| E1[Chặn — không vào app]
    E -->|hợp lệ| F[Dựng session: roleIds, grants,<br/>permissions, sections, scope dự án]
    F --> G[app.js dựng sidebar theo quyền + vào app]
```

- **Giữ đăng nhập** kể cả khi đóng/mở lại trình duyệt (`Auth.Persistence.LOCAL`).
- **Quyền hiệu lực** = hợp các vị trí (role) + quyền RIÊNG ghi đè từng người (`Permissions.computeEffectiveForUser`).
- **Tạo tài khoản cho nhân viên** (admin): `_createAuthAccount` dùng **secondary Firebase app** để tạo user mới mà **không làm admin bị đăng xuất**. (Chi tiết thao tác: trang /guide mục "Tạo tài khoản & cấp quyền".)

---

## 🚀 Quy trình release (chuẩn của dự án)

Mỗi lần sửa code JS, theo đúng các bước:

1. **Sửa** file trong `js/`.
2. **Tăng `?v=`** của file đó trong [index.html](index.html) (vd `tasks.js?v=misa16` → `misa17`) — bắt buộc, để trình duyệt nạp bản mới.
3. **Kiểm cú pháp:** `node --check js/pages/<file>.js`.
4. **Verify trên preview** (`npx http-server -p 8123`): reload, kiểm console không lỗi, test nhanh logic.
5. **Deploy:** `firebase deploy --only hosting`.
6. **Commit:** message tiếng Việt theo conventional prefix (`feat(...)`, `fix(...)`, `docs(...)`), kết bằng dòng `Co-Authored-By`.
7. Báo người dùng **Ctrl + F5** trên bản live để nhận bản mới.

> Mẹo: commit message tiếng Việt có dấu dễ vỡ khi truyền inline trên PowerShell → ghi message ra file tạm rồi `git commit -F <file>`.

---

## 📌 Trạng thái dự án

- Đã **chuyển hoàn toàn sang Firebase** (Firestore + Auth), bỏ localStorage thuần — chi tiết: [FIREBASE_MIGRATION_STATUS.md](FIREBASE_MIGRATION_STATUS.md).
- Phân hệ Lương: [PAYROLL_SYSTEM_STATUS.md](PAYROLL_SYSTEM_STATUS.md).
- Đã hoàn tất lộ trình **quản trị hiệu suất nhân sự** (phân hạng KH, chỉ số chất lượng điểm duyệt + tỉ lệ trả lại, bảng cân tải, leo thang cảnh báo, quy trình bàn giao) và chuẩn hóa **lợi nhuận dự án về PCA + overhead**.
