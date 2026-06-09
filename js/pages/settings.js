/* ========================================
   ASMS - Settings Page
   System configuration & data management
   ======================================== */
window.ASMS = window.ASMS || {};
ASMS.Pages = ASMS.Pages || {};

ASMS.Pages.Settings = {

  render() {
    const currentTheme = document.documentElement.getAttribute('data-theme') || 'dark';
    const apiConfig = ASMS.API.getConfig();

    return `
      <div class="page-header">
        <div>
          <h2>Cài đặt Hệ thống</h2>
          <p style="color: var(--text-secondary); margin-top: 4px;">Quản lý cấu hình và dữ liệu hệ thống</p>
        </div>
      </div>

      <div class="page-content">
        <div class="settings-layout">

          <!-- CÀI ĐẶT CHUNG -->
          <div class="settings-section">
            <div class="settings-section__header">
              <div class="settings-section__icon" style="background:rgba(88,166,255,0.15);color:#58a6ff;">
                <i data-lucide="sliders-horizontal" style="width:20px;height:20px;"></i>
              </div>
              <div>
                <h3>Cài đặt chung</h3>
                <p style="color:var(--text-secondary);font-size:0.85rem;">Giao diện, ngôn ngữ và thông tin công ty</p>
              </div>
            </div>
            <div class="settings-section__body">
              <div class="settings-item">
                <div class="settings-item__info">
                  <label class="settings-item__label">Giao diện</label>
                  <p class="settings-item__desc">Chuyển đổi giữa giao diện sáng và tối</p>
                </div>
                <div class="settings-item__control">
                  <div class="toggle-switch" id="settings-theme-toggle">
                    <div class="toggle-switch__option ${currentTheme === 'light' ? 'active' : ''}" data-value="light">
                      <i data-lucide="sun" style="width:14px;height:14px;"></i> Sáng
                    </div>
                    <div class="toggle-switch__option ${currentTheme === 'dark' ? 'active' : ''}" data-value="dark">
                      <i data-lucide="moon" style="width:14px;height:14px;"></i> Tối
                    </div>
                  </div>
                </div>
              </div>
              <div class="settings-item">
                <div class="settings-item__info">
                  <label class="settings-item__label">Ngôn ngữ hiển thị</label>
                  <p class="settings-item__desc">Ngôn ngữ giao diện của hệ thống</p>
                </div>
                <div class="settings-item__control">
                  <select class="form-select" id="settings-language" disabled>
                    <option value="vi" selected>🇻🇳 Tiếng Việt</option>
                    <option value="en">🇬🇧 English</option>
                  </select>
                  <small style="color:var(--text-muted);display:block;margin-top:4px;">Chỉ hỗ trợ Tiếng Việt</small>
                </div>
              </div>
              <div class="settings-item">
                <div class="settings-item__info">
                  <label class="settings-item__label">Tên công ty</label>
                  <p class="settings-item__desc">Tên công ty hiển thị trên báo cáo</p>
                </div>
                <div class="settings-item__control">
                  <input type="text" class="form-input" id="settings-company-name" value="${ASMS.Utils.escapeHtml(localStorage.getItem('asms_company_name') || 'Công ty Dịch vụ Kế toán 5S Tax')}" placeholder="Tên công ty">
                  <button class="btn btn--sm btn--primary" id="settings-save-company" style="margin-top:8px;">
                    <i data-lucide="save" style="width:14px;height:14px;"></i> Lưu
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- QUẢN LÝ DỮ LIỆU -->
          <div class="settings-section">
            <div class="settings-section__header">
              <div class="settings-section__icon" style="background:rgba(63,185,80,0.15);color:#3fb950;">
                <i data-lucide="database" style="width:20px;height:20px;"></i>
              </div>
              <div>
                <h3>Quản lý Dữ liệu</h3>
                <p style="color:var(--text-secondary);font-size:0.85rem;">Sao lưu, khôi phục và quản lý dữ liệu hệ thống</p>
              </div>
            </div>
            <div class="settings-section__body">
              <div class="settings-item">
                <div class="settings-item__info">
                  <label class="settings-item__label">Xuất dữ liệu (JSON)</label>
                  <p class="settings-item__desc">Tải xuống toàn bộ dữ liệu hệ thống dưới dạng file JSON để sao lưu</p>
                </div>
                <div class="settings-item__control">
                  <button class="btn btn--secondary" id="settings-export-json">
                    <i data-lucide="download" style="width:14px;height:14px;"></i> Xuất JSON
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- API CONFIGURATION -->
          <div class="settings-section">
            <div class="settings-section__header">
              <div class="settings-section__icon" style="background:rgba(210,153,34,0.15);color:#d29922;">
                <i data-lucide="cloud" style="width:20px;height:20px;"></i>
              </div>
              <div>
                <h3>API Configuration</h3>
                <p style="color:var(--text-secondary);font-size:0.85rem;">Cấu hình kết nối API bên ngoài</p>
              </div>
            </div>
            <div class="settings-section__body">
              <div class="settings-item">
                <div class="settings-item__info">
                  <label class="settings-item__label">Chế độ API</label>
                  <p class="settings-item__desc">Chế độ hiện tại: Dữ liệu lưu trữ cục bộ (localStorage)</p>
                </div>
                <div class="settings-item__control">
                  <span class="badge badge--success">
                    <i data-lucide="hard-drive" style="width:12px;height:12px;"></i> ${apiConfig.mode === 'local' ? 'Local Mode' : 'Remote Mode'}
                  </span>
                </div>
              </div>
              <div class="settings-item">
                <div class="settings-item__info">
                  <label class="settings-item__label">API Endpoint</label>
                  <p class="settings-item__desc">Địa chỉ máy chủ API (chỉ dùng khi bật Remote Mode)</p>
                </div>
                <div class="settings-item__control">
                  <input type="text" class="form-input" id="settings-api-url" value="${ASMS.Utils.escapeHtml(apiConfig.baseUrl || '')}" placeholder="https://api.example.com" disabled>
                </div>
              </div>
              <div class="settings-item">
                <div class="settings-item__info">
                  <label class="settings-item__label">Payroll API Endpoint</label>
                  <p class="settings-item__desc">Địa chỉ API tính lương bên ngoài</p>
                </div>
                <div class="settings-item__control">
                  <input type="text" class="form-input" id="settings-payroll-url" value="${ASMS.Utils.escapeHtml(apiConfig.payrollApiUrl || '')}" placeholder="https://payroll.example.com" disabled>
                </div>
              </div>
              <div class="settings-item">
                <div class="settings-item__info">
                  <label class="settings-item__label">API Key</label>
                  <p class="settings-item__desc">Khóa xác thực API</p>
                </div>
                <div class="settings-item__control">
                  <input type="password" class="form-input" id="settings-api-key" value="${apiConfig.apiKey ? '••••••••••' : ''}" placeholder="Nhập API key" disabled>
                </div>
              </div>
              <div style="padding:12px 0;">
                <p style="color:var(--text-muted);font-size:0.8rem;">
                  <i data-lucide="info" style="width:12px;height:12px;vertical-align:middle;"></i>
                  Đây là phiên bản demo. Các trường API bị tắt. Khi triển khai thực tế, bạn có thể bật Remote Mode để kết nối với backend.
                </p>
              </div>
            </div>
          </div>

          <!-- THÔNG TIN HỆ THỐNG -->
          <div class="settings-section">
            <div class="settings-section__header">
              <div class="settings-section__icon" style="background:rgba(163,113,247,0.15);color:#a371f7;">
                <i data-lucide="info" style="width:20px;height:20px;"></i>
              </div>
              <div>
                <h3>Thông tin Hệ thống</h3>
                <p style="color:var(--text-secondary);font-size:0.85rem;">Phiên bản, bộ nhớ và thống kê dữ liệu</p>
              </div>
            </div>
            <div class="settings-section__body">
              <div class="settings-item">
                <div class="settings-item__info">
                  <label class="settings-item__label">Phiên bản</label>
                </div>
                <div class="settings-item__control">
                  <span style="color:var(--text-primary);font-weight:600;">5S Tax v1.0.0</span>
                  <small style="color:var(--text-muted);display:block;">Build: 2026.05.31</small>
                </div>
              </div>
              <div class="settings-item">
                <div class="settings-item__info">
                  <label class="settings-item__label">Dung lượng lưu trữ</label>
                  <p class="settings-item__desc">Dung lượng localStorage đang sử dụng</p>
                </div>
                <div class="settings-item__control">
                  <span id="settings-storage-size" style="font-weight:600;color:var(--text-primary);">Đang tính...</span>
                </div>
              </div>
              <div class="settings-item" style="flex-direction:column;align-items:stretch;">
                <div class="settings-item__info" style="margin-bottom:12px;">
                  <label class="settings-item__label">Thống kê dữ liệu</label>
                  <p class="settings-item__desc">Số lượng bản ghi trong từng bộ sưu tập</p>
                </div>
                <div id="settings-data-stats"></div>
              </div>
            </div>
          </div>

          <!-- QUẢN LÝ NGƯỜI DÙNG (Admin only) -->
          ${ASMS.Auth.hasRole('admin') ? `
          <div class="settings-section" id="settings-user-mgmt">
            <div class="settings-section__header">
              <div class="settings-section__icon" style="background:rgba(163,113,247,0.15);color:#a371f7;">
                <i data-lucide="users" style="width:20px;height:20px;"></i>
              </div>
              <div>
                <h3>Quản lý người dùng</h3>
                <p style="color:var(--color-text-secondary);font-size:0.85rem;">Tạo tài khoản, phân quyền, kích hoạt và khóa tài khoản</p>
              </div>
            </div>
            <div class="settings-section__body">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
                <span style="font-size:0.85rem;color:var(--color-text-secondary);" id="user-count-label"></span>
                ${ASMS.Auth.canDo('manage_users') ? `<button class="btn btn--primary btn--sm" id="btn-create-user" style="gap:6px;">
                  <i data-lucide="user-plus" style="width:14px;height:14px;"></i> Thêm người dùng
                </button>` : ''}
              </div>
              <div id="users-table-wrap"></div>
            </div>
          </div>

          <!-- VỊ TRÍ & QUYỀN MẪU (Admin only) -->
          ${ASMS.Auth.hasRole('admin') ? `
          <div class="settings-section" id="settings-roles">
            <div class="settings-section__header">
              <div class="settings-section__icon" style="background:rgba(88,166,255,0.15);color:#58a6ff;">
                <i data-lucide="shield-check" style="width:20px;height:20px;"></i>
              </div>
              <div>
                <h3>Vị trí & quyền mẫu</h3>
                <p style="color:var(--color-text-secondary);font-size:0.85rem;">Định nghĩa bộ quyền mẫu (vị trí) dùng lại. Gán & tinh chỉnh cho từng người ở mục Quản lý người dùng phía trên.</p>
              </div>
            </div>
            <div class="settings-section__body">
              <div id="roles-embed-wrap"></div>
            </div>
          </div>` : ''}

          <!-- CẤU HÌNH EMAILJS -->
          <div class="settings-section">
            <div class="settings-section__header">
              <div class="settings-section__icon" style="background:rgba(63,185,80,0.15);color:#3fb950;">
                <i data-lucide="mail" style="width:20px;height:20px;"></i>
              </div>
              <div>
                <h3>Cấu hình Email (EmailJS)</h3>
                <p style="color:var(--color-text-secondary);font-size:0.85rem;">Để gửi email xác thực tài khoản thật — tạo tài khoản tại <a href="https://emailjs.com" target="_blank">emailjs.com</a></p>
              </div>
            </div>
            <div class="settings-section__body">
              <div id="emailjs-status-badge" style="display:inline-flex;align-items:center;gap:6px;padding:5px 12px;border-radius:20px;font-size:0.78rem;font-weight:600;margin-bottom:16px;"></div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
                <div><label class="form-label" style="font-size:0.75rem;">Public Key</label><input type="text" id="ejs-public-key" class="form-input" style="font-size:0.78rem;" placeholder="YOUR_PUBLIC_KEY"></div>
                <div><label class="form-label" style="font-size:0.75rem;">Service ID</label><input type="text" id="ejs-service-id" class="form-input" style="font-size:0.78rem;" placeholder="service_xxxxxxx"></div>
                <div><label class="form-label" style="font-size:0.75rem;">Template ID — Kích hoạt</label><input type="text" id="ejs-tpl-activate" class="form-input" style="font-size:0.78rem;" placeholder="template_xxxxxxx"></div>
                <div><label class="form-label" style="font-size:0.75rem;">Template ID — Reset mật khẩu</label><input type="text" id="ejs-tpl-reset" class="form-input" style="font-size:0.78rem;" placeholder="template_xxxxxxx"></div>
              </div>
              <div style="margin-top:14px;display:flex;gap:10px;align-items:center;">
                <button class="btn btn--primary btn--sm" id="btn-save-emailjs">Lưu cấu hình</button>
                <label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:0.8rem;">
                  <input type="checkbox" id="ejs-enabled" style="width:14px;height:14px;"> Bật gửi email thật
                </label>
              </div>
            </div>
          </div>
          ` : ''}

        </div>
      </div>
    `;
  },

  init() {
    this._calculateStorageSize();
    this._renderDataStats();

    // ── User Management ──────────────────────────────────────────────
    if (ASMS.Auth.hasRole('admin')) {
      this._renderUsersTable();
      this._initEmailJSSettings();

      document.getElementById('btn-create-user')?.addEventListener('click', () => this._showCreateUserModal());

      // Nhúng "Vị trí & quyền mẫu" (trang roles) vào Cài đặt
      const rolesWrap = document.getElementById('roles-embed-wrap');
      if (rolesWrap && ASMS.Pages.Roles) {
        rolesWrap.innerHTML = ASMS.Pages.Roles.renderEmbed();
        ASMS.Pages.Roles.init();
      }
    }

    // Theme toggle
    document.querySelectorAll('#settings-theme-toggle .toggle-switch__option').forEach(opt => {
      opt.addEventListener('click', () => {
        const value = opt.dataset.value;
        document.querySelectorAll('#settings-theme-toggle .toggle-switch__option').forEach(o => o.classList.remove('active'));
        opt.classList.add('active');
        document.documentElement.setAttribute('data-theme', value);
        localStorage.setItem('asms_theme', value);
        // Update header theme icons
        document.querySelectorAll('.theme-icon-dark').forEach(el => el.style.display = value === 'dark' ? '' : 'none');
        document.querySelectorAll('.theme-icon-light').forEach(el => el.style.display = value === 'dark' ? 'none' : '');
        ASMS.ActivityLog.log('Thay đổi giao diện', 'system', `Chuyển sang giao diện ${value === 'dark' ? 'Tối' : 'Sáng'}`);
      });
    });

    // Save company name
    document.getElementById('settings-save-company')?.addEventListener('click', () => {
      const name = document.getElementById('settings-company-name').value.trim();
      if (name) {
        localStorage.setItem('asms_company_name', name);
        ASMS.Utils.showNotification('Đã lưu tên công ty!', 'success');
        ASMS.ActivityLog.log('Cập nhật tên công ty', 'system', `Tên công ty: "${name}"`);
      }
    });

    // Export JSON (sao lưu)
    document.getElementById('settings-export-json')?.addEventListener('click', () => this._exportJSON());

    if (window.lucide) lucide.createIcons();
  },

  destroy() {
    // cleanup
  },

  _calculateStorageSize() {
    const el = document.getElementById('settings-storage-size');
    if (!el) return;

    try {
      let totalSize = 0;
      for (let key in localStorage) {
        if (localStorage.hasOwnProperty(key)) {
          totalSize += localStorage[key].length * 2; // UTF-16
        }
      }

      const asmsSize = (localStorage.getItem('asms_data') || '').length * 2;
      const formatBytes = (bytes) => {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
      };

      el.innerHTML = `
        ${formatBytes(asmsSize)} <span style="color:var(--text-muted);font-weight:400;">(5S Tax data)</span>
        <br><small style="color:var(--text-muted);font-weight:400;">Tổng localStorage: ${formatBytes(totalSize)} / ~5 MB</small>
      `;
    } catch (e) {
      el.textContent = 'Không thể tính';
    }
  },

  _renderDataStats() {
    const container = document.getElementById('settings-data-stats');
    if (!container) return;

    const collections = [
      { key: 'customers', label: 'Khách hàng', icon: 'building-2', color: '#58a6ff' },
      { key: 'employees', label: 'Nhân viên', icon: 'users', color: '#3fb950' },
      { key: 'tasks', label: 'Công việc', icon: 'clipboard-check', color: '#a371f7' },
      { key: 'invoices', label: 'Hóa đơn', icon: 'file-text', color: '#d29922' },
      { key: 'expenses', label: 'Chi phí', icon: 'trending-down', color: '#f85149' },
      { key: 'risks', label: 'Đánh giá rủi ro', icon: 'shield-alert', color: '#f778ba' },
      { key: 'activityLogs', label: 'Nhật ký', icon: 'scroll-text', color: '#79c0ff' },
      { key: 'categories', label: 'Danh mục DV', icon: 'tag', color: '#8b949e' }
    ];

    container.innerHTML = `
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px;">
        ${collections.map(col => {
          const count = ASMS.Store.count(col.key);
          return `
            <div style="display:flex;align-items:center;gap:10px;padding:10px 14px;background:var(--bg-tertiary);border-radius:8px;border:1px solid var(--border-primary);">
              <div style="width:32px;height:32px;border-radius:8px;display:flex;align-items:center;justify-content:center;background:${col.color}22;color:${col.color};">
                <i data-lucide="${col.icon}" style="width:16px;height:16px;"></i>
              </div>
              <div>
                <div style="font-weight:600;color:var(--text-primary);font-size:1.1em;">${count}</div>
                <div style="font-size:0.75rem;color:var(--text-muted);">${col.label}</div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;

    if (window.lucide) lucide.createIcons();
  },

  _exportJSON() {
    try {
      const raw = localStorage.getItem('asms_data');
      if (!raw) {
        ASMS.Utils.showNotification('Không có dữ liệu để xuất', 'warning');
        return;
      }

      const blob = new Blob([raw], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `asms_backup_${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      ASMS.Utils.showNotification('Đã xuất dữ liệu JSON thành công!', 'success');
      ASMS.ActivityLog.log('Xuất dữ liệu JSON', 'system', 'Sao lưu toàn bộ dữ liệu hệ thống');
    } catch (e) {
      ASMS.Utils.showNotification('Lỗi xuất dữ liệu: ' + e.message, 'error');
    }
  },

  // ══════════════════════════════════════════════════════════════════
  //  USER MANAGEMENT
  // ══════════════════════════════════════════════════════════════════

  _renderUsersTable() {
    const users = ASMS.Store.getAll('users');
    const employees = ASMS.Store.getAll('employees');
    const wrap = document.getElementById('users-table-wrap');
    const label = document.getElementById('user-count-label');
    if (!wrap) return;

    const active   = users.filter(u => u.status === 'active').length;
    const pending  = users.filter(u => u.status === 'pending_verification' || u.status === 'pending_password').length;
    if (label) label.textContent = `${users.length} tài khoản · ${active} hoạt động · ${pending} chờ kích hoạt`;

    const statusBadge = s => {
      const map = {
        active:                '<span class="badge badge--success" style="font-size:0.7rem;">Hoạt động</span>',
        pending_verification:  '<span class="badge badge--warning" style="font-size:0.7rem;">Chờ xác thực</span>',
        pending_password:      '<span class="badge badge--info"    style="font-size:0.7rem;">Chờ đặt mật khẩu</span>',
        suspended:             '<span class="badge badge--danger"  style="font-size:0.7rem;">Đã khoá</span>',
        inactive:              '<span class="badge badge--secondary" style="font-size:0.7rem;">Không hoạt động</span>'
      };
      return map[s] || `<span class="badge" style="font-size:0.7rem;">${s}</span>`;
    };
    const roleBadge = r => {
      const map = { admin: '#a371f7', manager: '#58a6ff', staff: '#3fb950' };
      const label = { admin: 'Admin', manager: 'Quản lý', staff: 'Nhân viên' };
      return `<span style="padding:2px 8px;border-radius:10px;font-size:0.72rem;font-weight:600;background:${map[r]}22;color:${map[r]}">${label[r]||r}</span>`;
    };

    wrap.innerHTML = `
      <div style="overflow-x:auto;">
        <table style="width:100%;border-collapse:collapse;font-size:0.82rem;">
          <thead>
            <tr style="border-bottom:2px solid var(--color-border);">
              <th style="text-align:left;padding:8px 10px;font-size:0.72rem;color:var(--color-text-tertiary);font-weight:700;text-transform:uppercase;">Người dùng</th>
              <th style="text-align:left;padding:8px 10px;font-size:0.72rem;color:var(--color-text-tertiary);font-weight:700;text-transform:uppercase;">Liên hệ</th>
              <th style="text-align:left;padding:8px 10px;font-size:0.72rem;color:var(--color-text-tertiary);font-weight:700;text-transform:uppercase;">Vai trò</th>
              <th style="text-align:left;padding:8px 10px;font-size:0.72rem;color:var(--color-text-tertiary);font-weight:700;text-transform:uppercase;">Trạng thái</th>
              <th style="text-align:right;padding:8px 10px;font-size:0.72rem;color:var(--color-text-tertiary);font-weight:700;text-transform:uppercase;">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            ${users.map(u => {
              const emp = u.employeeId ? employees.find(e => e.id === u.employeeId) : null;
              const isPending = u.status === 'pending_verification' || u.status === 'pending_password';
              return `
              <tr style="border-bottom:1px solid var(--color-border-light);transition:background 0.15s;" onmouseover="this.style.background='var(--color-bg-hover)'" onmouseout="this.style.background=''">
                <td style="padding:10px;">
                  <div style="display:flex;align-items:center;gap:10px;">
                    ${ASMS.Utils.getAvatarHtml(u.avatar||'??', u.color||'#58a6ff', 'sm')}
                    <div>
                      <div style="font-weight:600;">${ASMS.Utils.escapeHtml(u.fullName)}</div>
                      <div style="font-size:0.72rem;color:var(--color-text-tertiary);">@${ASMS.Utils.escapeHtml(u.username||'')} ${u.employeeCode ? '· ' + u.employeeCode : ''}</div>
                    </div>
                  </div>
                </td>
                <td style="padding:10px;">
                  <div style="font-size:0.8rem;">${ASMS.Utils.escapeHtml(u.email||'—')}</div>
                  <div style="font-size:0.72rem;color:var(--color-text-tertiary);">${ASMS.Utils.escapeHtml(u.phone||'')}</div>
                </td>
                <td style="padding:10px;">${roleBadge(u.role)}</td>
                <td style="padding:10px;">${statusBadge(u.status||'active')}</td>
                <td style="padding:10px;text-align:right;">
                  <div style="display:flex;gap:4px;justify-content:flex-end;">
                    ${ASMS.Auth.canDo('manage_users') ? `
                    <button class="btn btn--sm btn--secondary btn-user-edit" data-uid="${u.id}" title="Chỉnh sửa" style="padding:4px 8px;">
                      <i data-lucide="pencil" style="width:13px;height:13px;"></i>
                    </button>
                    ${isPending ? `
                    <button class="btn btn--sm btn--secondary btn-user-resend" data-uid="${u.id}" data-email="${ASMS.Utils.escapeHtml(u.email)}" title="Gửi lại email kích hoạt" style="padding:4px 8px;color:var(--color-warning);">
                      <i data-lucide="mail" style="width:13px;height:13px;"></i>
                    </button>` : `
                    <button class="btn btn--sm btn--secondary btn-user-reset-pwd" data-uid="${u.id}" title="Đặt lại mật khẩu" style="padding:4px 8px;">
                      <i data-lucide="key" style="width:13px;height:13px;"></i>
                    </button>`}
                    <button class="btn btn--sm btn-user-toggle-status ${u.status === 'suspended' ? 'btn--success' : 'btn--danger'}" data-uid="${u.id}" data-status="${u.status}" title="${u.status === 'suspended' ? 'Mở khoá' : 'Khoá tài khoản'}" style="padding:4px 8px;">
                      <i data-lucide="${u.status === 'suspended' ? 'unlock' : 'lock'}" style="width:13px;height:13px;"></i>
                    </button>
                    ${u.id !== (ASMS.Auth.getCurrentUser() && ASMS.Auth.getCurrentUser().id) ? `
                    <button class="btn btn--sm btn--danger btn-user-delete" data-uid="${u.id}" data-name="${ASMS.Utils.escapeHtml(u.fullName)}" data-email="${ASMS.Utils.escapeHtml(u.email||'')}" title="Xóa tài khoản" style="padding:4px 8px;">
                      <i data-lucide="trash-2" style="width:13px;height:13px;"></i>
                    </button>` : ''}` : '<span style="color:var(--color-text-tertiary);font-size:0.75rem;">—</span>'}
                  </div>
                </td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;

    if (window.lucide) lucide.createIcons({ nodes: [wrap] });
    this._bindUserTableEvents();
  },

  _bindUserTableEvents() {
    // Edit user
    document.querySelectorAll('.btn-user-edit').forEach(btn => {
      btn.addEventListener('click', () => this._showEditUserModal(btn.dataset.uid));
    });
    // Reset password (áp dụng cho cả pending và active)
    const handleResetPwd = async (uid) => {
      const confirmed = await ASMS.Utils.showConfirm(
        'Đặt lại mật khẩu?',
        'Hệ thống sẽ tạo mật khẩu ngẫu nhiên. Nhân viên phải đổi mật khẩu khi đăng nhập lần tiếp theo.'
      );
      if (!confirmed) return;
      const r = await ASMS.Auth.adminResetPassword(uid);
      if (!r.success) { ASMS.Utils.showNotification(r.error || 'Lỗi!', 'error'); return; }
      // Firebase đã gửi email đặt lại mật khẩu cho nhân viên
      const modal = ASMS.Utils.createModal({
        title: `<i data-lucide="mail" style="width:16px;height:16px;vertical-align:middle;margin-right:6px;"></i>Đã gửi email đặt lại — ${ASMS.Utils.escapeHtml(r.fullName)}`,
        body: `
          <p style="font-size:0.85rem;color:var(--color-text-secondary);line-height:1.7;">
            Hệ thống đã gửi <strong>email đặt lại mật khẩu</strong> tới:
          </p>
          <p style="font-size:0.95rem;font-weight:700;color:var(--color-accent);margin:10px 0;">${ASMS.Utils.escapeHtml(r.email)}</p>
          <p style="font-size:0.78rem;color:var(--color-text-tertiary);">
            Nhân viên mở email, bấm liên kết để tự đặt mật khẩu mới. (Email phải là địa chỉ thật để nhận được thư.)
          </p>
        `,
        footer: `<button class="btn btn--primary" data-modal-close>Đã hiểu</button>`
      });
      modal.show();
      if (window.lucide) lucide.createIcons();
      this._renderUsersTable();
    };
    document.querySelectorAll('.btn-user-resend').forEach(btn => {
      btn.addEventListener('click', () => handleResetPwd(btn.dataset.uid));
    });
    document.querySelectorAll('.btn-user-reset-pwd').forEach(btn => {
      btn.addEventListener('click', () => handleResetPwd(btn.dataset.uid));
    });
    // Toggle suspend
    document.querySelectorAll('.btn-user-toggle-status').forEach(btn => {
      btn.addEventListener('click', async () => {
        const isSuspended = btn.dataset.status === 'suspended';
        const action = isSuspended ? 'Mở khoá tài khoản này?' : 'Khoá tài khoản này?';
        const confirmed = await ASMS.Utils.showConfirm(action, '');
        if (!confirmed) return;
        ASMS.Auth.setUserStatus(btn.dataset.uid, isSuspended ? 'active' : 'suspended');
        this._renderUsersTable();
      });
    });
    // Xóa vĩnh viễn tài khoản
    document.querySelectorAll('.btn-user-delete').forEach(btn => {
      btn.addEventListener('click', async () => {
        const name = btn.dataset.name || 'tài khoản này';
        const email = btn.dataset.email || '';
        const confirmed = await ASMS.Utils.showConfirm(
          `Xóa tài khoản "${name}"?`,
          'Hồ sơ + vai trò sẽ bị xóa khỏi hệ thống. Hành động KHÔNG THỂ hoàn tác. Nếu chỉ muốn tạm vô hiệu, hãy dùng nút Khoá thay vì Xóa.'
        );
        if (!confirmed) return;
        const r = await ASMS.Auth.deleteUser(btn.dataset.uid);
        if (!r || !r.success) { ASMS.Utils.showNotification((r && r.error) || 'Lỗi xóa tài khoản!', 'error'); return; }
        this._renderUsersTable();
        // Nhắc xóa nốt tài khoản đăng nhập trong Console (client không tự xóa được)
        if (r.hadAuth) {
          const modal = ASMS.Utils.createModal({
            title: '<i data-lucide="alert-triangle" style="width:18px;height:18px;vertical-align:middle;margin-right:6px;color:var(--color-warning);"></i> Đã xóa hồ sơ — còn 1 bước',
            width: '460px',
            body: `
              <p style="font-size:0.86rem;color:var(--color-text-secondary);line-height:1.7;">
                Hồ sơ của <strong>${ASMS.Utils.escapeHtml(name)}</strong> đã được xóa khỏi hệ thống.
              </p>
              <p style="font-size:0.86rem;color:var(--color-text-secondary);line-height:1.7;">
                Để xóa <strong>triệt để tài khoản đăng nhập</strong> (và cho phép tạo lại email này sau), vào:
              </p>
              <div style="margin:10px 0;padding:10px 14px;background:var(--color-bg-tertiary);border-radius:8px;font-size:0.82rem;">
                Firebase Console → <strong>Authentication → Users</strong> → tìm <strong>${ASMS.Utils.escapeHtml(email)}</strong> → bấm <strong>Delete account</strong>.
              </div>
              <p style="font-size:0.78rem;color:var(--color-text-tertiary);">Chưa xóa ở Console thì email này vẫn "đăng nhập được" nhưng sẽ bị chặn (không còn hồ sơ), và không tạo lại được email đó.</p>
            `,
            footer: `<button class="btn btn--primary" data-modal-close>Đã hiểu</button>`
          });
          modal.show();
          if (window.lucide) lucide.createIcons();
        } else {
          ASMS.Utils.showNotification('Đã xóa tài khoản.', 'success');
        }
      });
    });
  },

  _showCreateUserModal() {
    const employees = ASMS.Store.getAll('employees');
    const modal = ASMS.Utils.createModal({
      title: '<i data-lucide="user-plus" style="width:18px;height:18px;vertical-align:middle;margin-right:6px;"></i> Tạo tài khoản mới',
      width: '520px',
      body: `
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;">
          <div style="grid-column:1/-1;">
            <label class="form-label">Họ và tên <span style="color:var(--color-danger)">*</span></label>
            <input type="text" id="nu-fullname" class="form-input" placeholder="Nguyễn Văn A">
          </div>
          <div>
            <label class="form-label">Email <span style="color:var(--color-danger)">*</span></label>
            <input type="email" id="nu-email" class="form-input" placeholder="email@asms.vn">
          </div>
          <div>
            <label class="form-label">Số điện thoại</label>
            <input type="tel" id="nu-phone" class="form-input" placeholder="0901234567">
          </div>
          <div>
            <label class="form-label">Vai trò</label>
            <select id="nu-role" class="form-select">
              ${ASMS.Store.getAll('roleDefinitions').map(r =>
                `<option value="${r.id}" ${r.id === 'staff' ? 'selected' : ''}>${ASMS.Utils.escapeHtml(r.name)}</option>`
              ).join('')}
            </select>
          </div>
          <div>
            <label class="form-label">Liên kết nhân viên</label>
            <select id="nu-employee" class="form-select">
              <option value="">— Không liên kết —</option>
              ${employees.map(e => `<option value="${e.id}">${ASMS.Utils.escapeHtml(e.fullName)} (${e.id})</option>`).join('')}
            </select>
          </div>
        </div>
        <div id="nu-error" style="display:none;margin-top:14px;padding:10px 14px;background:var(--color-danger-bg);border:1px solid var(--color-danger);border-radius:8px;font-size:0.8rem;color:var(--color-danger);"></div>
        <div id="nu-demo-result" style="display:none;margin-top:14px;padding:14px;background:var(--color-success-bg);border:1px solid var(--color-success);border-radius:8px;">
          <div style="font-size:0.75rem;font-weight:700;color:var(--color-success);margin-bottom:8px;">✅ Tài khoản đã tạo — Mật khẩu tạm thời:</div>
          <div style="display:flex;align-items:center;gap:8px;">
            <code id="nu-demo-otp" style="flex:1;font-size:1.1rem;font-weight:700;letter-spacing:3px;padding:8px 12px;background:var(--color-card-bg);border:1px solid var(--color-border);border-radius:6px;color:var(--color-accent);"></code>
            <button id="nu-copy-pwd" type="button" class="btn btn--sm btn--secondary"><i data-lucide="copy" style="width:14px;height:14px;"></i></button>
          </div>
          <div style="font-size:0.72rem;color:var(--color-text-tertiary);margin-top:8px;">⚠ Cấp mật khẩu này cho nhân viên. Họ sẽ phải đổi khi đăng nhập lần đầu.</div>
        </div>
      `,
      footer: `
        <button class="btn btn--secondary" data-modal-close>Huỷ</button>
        <button class="btn btn--primary" id="btn-nu-submit"><i data-lucide="user-plus" style="width:14px;height:14px;margin-right:5px;"></i> Tạo tài khoản</button>
      `
    });

    modal.show();

    document.getElementById('btn-nu-submit')?.addEventListener('click', async () => {
      const fullName  = document.getElementById('nu-fullname').value.trim();
      const email     = document.getElementById('nu-email').value.trim();
      const phone     = document.getElementById('nu-phone').value.trim();
      const role      = document.getElementById('nu-role').value;
      const empId     = document.getElementById('nu-employee').value;
      const errEl     = document.getElementById('nu-error');

      errEl.style.display = 'none';
      if (!fullName) { errEl.textContent = 'Vui lòng nhập họ và tên.'; errEl.style.display = ''; return; }
      if (!email)    { errEl.textContent = 'Vui lòng nhập email.';     errEl.style.display = ''; return; }

      const submitBtnEarly = document.getElementById('btn-nu-submit');
      if (submitBtnEarly) { submitBtnEarly.disabled = true; submitBtnEarly.textContent = 'Đang tạo...'; }
      const createResult = await ASMS.Auth.createUser({ email, phone, fullName, role, employeeId: empId || null });
      if (!createResult.success) {
        errEl.textContent = createResult.error; errEl.style.display = '';
        if (submitBtnEarly) { submitBtnEarly.disabled = false; submitBtnEarly.innerHTML = '<i data-lucide="user-plus" style="width:14px;height:14px;margin-right:5px;"></i> Tạo tài khoản'; if (window.lucide) lucide.createIcons(); }
        return;
      }

      // Hiện mật khẩu tạm thời
      const submitBtn = document.getElementById('btn-nu-submit');
      submitBtn.textContent = '✅ Đã tạo';
      submitBtn.disabled = true;
      const demoBox = document.getElementById('nu-demo-result');
      const demoOtp = document.getElementById('nu-demo-otp');
      if (demoBox && demoOtp) {
        demoOtp.textContent = createResult.rawPassword;
        demoBox.style.display = '';
        // Sao chép
        const copyBtn = demoBox.querySelector('#nu-copy-pwd');
        if (copyBtn) {
          copyBtn.addEventListener('click', () => {
            navigator.clipboard.writeText(createResult.rawPassword).then(() => {
              ASMS.Utils.showNotification('Đã sao chép mật khẩu!', 'success');
            });
          });
        }
      }
      ASMS.Utils.showNotification(`Đã tạo tài khoản cho ${fullName}`, 'success');
      this._renderUsersTable();
    });
  },

  _showEditUserModal(userId) {
    const user = ASMS.Store.getById('users', userId);
    if (!user) return;

    const modal = ASMS.Utils.createModal({
      title: `<i data-lucide="user-cog" style="width:18px;height:18px;vertical-align:middle;margin-right:6px;"></i> Chỉnh sửa: ${ASMS.Utils.escapeHtml(user.fullName)}`,
      width: '560px',
      body: `
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;">
          <div style="grid-column:1/-1;">
            <label class="form-label">Họ và tên</label>
            <input type="text" id="eu-fullname" class="form-input" value="${ASMS.Utils.escapeHtml(user.fullName||'')}">
          </div>
          <div>
            <label class="form-label">Email</label>
            <input type="text" class="form-input" value="${ASMS.Utils.escapeHtml(user.email||'')}" disabled style="opacity:0.6;">
          </div>
          <div>
            <label class="form-label">Số điện thoại</label>
            <input type="tel" id="eu-phone" class="form-input" value="${ASMS.Utils.escapeHtml(user.phone||'')}">
          </div>
          <div>
            <label class="form-label">Ngày sinh</label>
            <input type="date" id="eu-dob" class="form-input" value="${user.dateOfBirth||''}">
          </div>
          <div>
            <label class="form-label">Giới tính</label>
            <select id="eu-gender" class="form-select">
              <option value="">— Không chọn —</option>
              <option value="male"   ${user.gender==='male'?'selected':''}>Nam</option>
              <option value="female" ${user.gender==='female'?'selected':''}>Nữ</option>
              <option value="other"  ${user.gender==='other'?'selected':''}>Khác</option>
            </select>
          </div>
          <div>
            <label class="form-label">Số CCCD</label>
            <input type="text" id="eu-nationalid" class="form-input" placeholder="12 số" maxlength="12" value="${ASMS.Utils.escapeHtml(user.nationalId||'')}">
          </div>
          <div style="grid-column:1/-1;">
            <label class="form-label">Địa chỉ cư trú</label>
            <input type="text" id="eu-address" class="form-input" placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/TP" value="${ASMS.Utils.escapeHtml(user.address||'')}">
          </div>
          <div>
            <label class="form-label">Số tài khoản ngân hàng</label>
            <input type="text" id="eu-bankaccount" class="form-input" placeholder="Số tài khoản" value="${ASMS.Utils.escapeHtml(user.bankAccount||'')}">
          </div>
          <div>
            <label class="form-label">Ngân hàng</label>
            <input type="text" id="eu-bankname" class="form-input" placeholder="Vietcombank, BIDV, …" value="${ASMS.Utils.escapeHtml(user.bankName||'')}">
          </div>
          <div style="grid-column:1/-1;border-top:1px solid var(--color-border);padding-top:14px;">
            <label class="form-label" style="margin-bottom:6px;">Vị trí <span style="font-weight:400;color:var(--color-text-tertiary);font-size:0.78rem;">(bộ quyền mẫu — chọn nhiều thì lấy hợp các vị trí)</span></label>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              ${ASMS.Store.getAll('roleDefinitions').map(rd => {
                const r = rd.id;
                const has = (ASMS.Permissions.rolesOf(user)).includes(r);
                return `<label style="display:flex;align-items:center;gap:6px;cursor:pointer;padding:6px 12px;border:1px solid var(--color-border);border-radius:8px;font-size:0.82rem;${has?'background:var(--color-accent-bg);border-color:var(--color-accent);color:var(--color-accent);':''}">
                  <input type="checkbox" class="eu-role" value="${r}" ${has?'checked':''} style="margin:0;"> ${ASMS.Utils.escapeHtml(rd.name)}
                </label>`;
              }).join('')}
            </div>
          </div>
          <div style="grid-column:1/-1;border-top:1px solid var(--color-border);padding-top:14px;">
            <label class="form-label" style="margin-bottom:6px;">Quyền truy cập của nhân viên <span style="font-weight:400;color:var(--color-text-tertiary);font-size:0.78rem;">(mặc định theo vị trí; mở ra tinh chỉnh thêm/bớt nếu cần)</span></label>
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
              <span class="badge ${user.customPermissions ? 'badge--warning' : 'badge--secondary'}" style="font-size:0.72rem;">
                ${user.customPermissions ? '⚙️ Đã tinh chỉnh riêng' : 'Theo vị trí'}
              </span>
              ${ASMS.Permissions.rolesOf(user).includes('admin')
                ? '<span style="font-size:0.78rem;color:var(--color-text-tertiary);">Quản trị viên luôn toàn quyền</span>'
                : `<button type="button" class="btn btn--secondary btn--sm" id="eu-perm-btn"><i data-lucide="sliders-horizontal" style="width:13px;height:13px;margin-right:4px;"></i>Xem & tinh chỉnh quyền…</button>
                   ${user.customPermissions ? `<button type="button" class="btn btn--secondary btn--sm" id="eu-perm-clear">Về mặc định theo vị trí</button>` : ''}`}
            </div>
          </div>
          <div style="grid-column:1/-1;border-top:1px solid var(--color-border);padding-top:14px;">
            <label class="form-label" style="margin-bottom:6px;">Phạm vi dự án <span style="font-weight:400;color:var(--color-text-tertiary);font-size:0.78rem;">(giới hạn nhân viên chỉ thấy khách hàng & công việc của dự án được giao)</span></label>
            ${ASMS.Permissions.rolesOf(user).includes('admin')
              ? '<div style="font-size:0.78rem;color:var(--color-text-tertiary);">Quản trị viên luôn thấy toàn bộ dự án.</div>'
              : `<label style="display:flex;align-items:center;gap:8px;font-size:0.84rem;cursor:pointer;margin-bottom:8px;">
                  <input type="checkbox" id="eu-scoped" ${user.scoped ? 'checked' : ''}> Giới hạn theo dự án được giao <span style="color:var(--color-text-tertiary);">(tắt = thấy tất cả)</span>
                </label>
                <div id="eu-scope-list" style="display:${user.scoped ? 'block' : 'none'};max-height:220px;overflow:auto;border:1px solid var(--color-border);border-radius:8px;padding:8px 12px;">
                  ${(() => {
                    const projects = ASMS.Store.getAll('projects');
                    if (!projects.length) return '<div style="color:var(--color-text-tertiary);font-size:0.8rem;">Chưa có dự án nào.</div>';
                    return projects.map(p => {
                      const sc = (user.projectScope || []).find(s => s.projectId === p.id);
                      const mode = sc ? sc.mode : 'full';
                      const cust = p.customerId ? ASMS.Store.getById('customers', p.customerId) : null;
                      return `<div style="display:flex;align-items:center;gap:8px;padding:4px 0;">
                        <label style="flex:1;display:flex;gap:6px;align-items:center;font-size:0.82rem;min-width:0;cursor:pointer;">
                          <input type="checkbox" class="eu-proj" value="${p.id}" ${sc ? 'checked' : ''}>
                          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${ASMS.Utils.escapeHtml(p.name)}${cust ? ` <span style="color:var(--color-text-tertiary)">· ${ASMS.Utils.escapeHtml(cust.shortName || cust.companyName)}</span>` : ''}</span>
                        </label>
                        <select class="eu-proj-mode form-select form-select--sm" data-proj="${p.id}" style="max-width:155px;">
                          <option value="full" ${mode === 'full' ? 'selected' : ''}>Toàn bộ việc</option>
                          <option value="assigned" ${mode === 'assigned' ? 'selected' : ''}>Chỉ việc của mình</option>
                        </select>
                      </div>`;
                    }).join('');
                  })()}
                </div>`}
          </div>
        </div>
      `,
      footer: `
        <button class="btn btn--secondary" data-modal-close>Huỷ</button>
        <button class="btn btn--primary" id="btn-eu-save"><i data-lucide="save" style="width:14px;height:14px;margin-right:5px;"></i> Lưu thay đổi</button>
      `
    });

    modal.show();

    document.getElementById('btn-eu-save')?.addEventListener('click', () => {
      const roleIds = [...document.querySelectorAll('.eu-role:checked')].map(c => c.value);
      ASMS.Auth.updateProfile(userId, {
        fullName:    document.getElementById('eu-fullname').value.trim(),
        phone:       document.getElementById('eu-phone').value.trim(),
        dateOfBirth: document.getElementById('eu-dob').value,
        gender:      document.getElementById('eu-gender').value,
        nationalId:  document.getElementById('eu-nationalid').value.trim(),
        address:     document.getElementById('eu-address').value.trim(),
        bankAccount: document.getElementById('eu-bankaccount').value.trim(),
        bankName:    document.getElementById('eu-bankname').value.trim()
      });
      if (roleIds.length) {
        const rr = ASMS.Auth.setUserRoles(userId, roleIds);
        if (rr && rr.error) { ASMS.Utils.showNotification(rr.error, 'error'); return; }
      }
      // Pha 4: lưu phạm vi dự án (bỏ qua nếu là admin — không có ô)
      const scopedEl = document.getElementById('eu-scoped');
      if (scopedEl) {
        const projectScope = [...document.querySelectorAll('.eu-proj:checked')].map(c => ({
          projectId: c.value,
          mode: (document.querySelector(`.eu-proj-mode[data-proj="${c.value}"]`) || {}).value || 'full'
        }));
        ASMS.Auth.setUserScope(userId, scopedEl.checked, projectScope);
      }
      ASMS.Utils.showNotification('Đã cập nhật thông tin người dùng.', 'success');
      modal.hide();
      this._renderUsersTable();
    });

    // Pha 4: bật/tắt danh sách dự án theo công tắc giới hạn
    document.getElementById('eu-scoped')?.addEventListener('change', (e) => {
      const list = document.getElementById('eu-scope-list');
      if (list) list.style.display = e.target.checked ? 'block' : 'none';
    });

    // Tầng 2: phân quyền riêng cho nhân viên này
    document.getElementById('eu-perm-btn')?.addEventListener('click', () => this._showUserPermModal(userId));
    document.getElementById('eu-perm-clear')?.addEventListener('click', async () => {
      const ok = await ASMS.Utils.showConfirm('Bỏ quyền riêng?', 'Nhân viên sẽ quay về quyền theo vị trí (vai trò). Có hiệu lực sau khi họ đăng nhập lại.');
      if (!ok) return;
      const r = ASMS.Auth.clearUserPermissions(userId);
      if (r && r.error) { ASMS.Utils.showNotification(r.error, 'error'); return; }
      ASMS.Utils.showNotification('Đã bỏ quyền riêng — quay về theo vị trí.', 'success');
      modal.hide();
      this._renderUsersTable();
    });
  },

  // Modal ma trận quyền RIÊNG cho 1 nhân viên (ghi đè vị trí)
  _showUserPermModal(userId) {
    const user = ASMS.Store.getById('users', userId);
    if (!user) return;
    if (ASMS.Permissions.rolesOf(user).includes('admin')) {
      ASMS.Utils.showNotification('Quản trị viên luôn toàn quyền, không cần phân quyền riêng.', 'info');
      return;
    }
    // Điền sẵn: quyền riêng nếu đã có, ngược lại lấy baseline theo vị trí
    const grants   = (user.customPermissions && user.grants)   ? user.grants   : ASMS.Permissions.baselineGrantsForUser(user);
    const sections = (user.customPermissions && user.sections) ? user.sections : ASMS.Permissions.baselineSectionsForUser(user);
    const matrixHtml = ASMS.PermMatrix.bodyHtml(grants, sections, { lock: false, title: 'Quyền của nhân viên' });
    const roleDefs = ASMS.Store.getAll('roleDefinitions').filter(r => r.id !== 'admin');

    const modal = ASMS.Utils.createModal({
      title: `<i data-lucide="sliders-horizontal" style="width:18px;height:18px;vertical-align:middle;margin-right:6px;"></i>Quyền của nhân viên: ${ASMS.Utils.escapeHtml(user.fullName || '')}`,
      width: '920px',
      body: `
        <div style="margin-bottom:12px;padding:10px 14px;background:var(--color-bg-tertiary);border:1px solid var(--color-border);border-radius:8px;font-size:0.8rem;color:var(--color-text-secondary);display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          <span><i data-lucide="copy" style="width:14px;height:14px;vertical-align:middle;"></i> Áp dụng mẫu vị trí:</span>
          <select id="uperm-template" class="form-select form-select--sm" style="max-width:240px;">
            <option value="">— Chọn vị trí để lấy bộ quyền mẫu —</option>
            ${roleDefs.map(r => `<option value="${r.id}">${ASMS.Utils.escapeHtml(r.name)}</option>`).join('')}
          </select>
          <span style="color:var(--color-text-tertiary);">rồi tinh chỉnh thêm/bớt bên dưới. Lưu = quyền của riêng nhân viên này. Hiệu lực sau khi họ đăng nhập lại.</span>
        </div>
        ${matrixHtml}
      `,
      footer: `
        <button class="btn btn--secondary" data-modal-close>Hủy</button>
        <button class="btn btn--primary" id="btn-uperm-save"><i data-lucide="save" style="width:14px;height:14px;margin-right:5px;"></i> Lưu quyền riêng</button>
      `
    });
    modal.show();
    if (window.lucide) lucide.createIcons();
    ASMS.PermMatrix.wireToggles(document);

    // Áp dụng mẫu vị trí: điền ma trận theo bộ quyền của vị trí được chọn
    document.getElementById('uperm-template')?.addEventListener('change', (e) => {
      const rd = ASMS.Store.getById('roleDefinitions', e.target.value);
      if (!rd) return;
      ASMS.PermMatrix.fill(ASMS.Permissions.grantsOfRole(rd), ASMS.Permissions.sectionsOfRole(rd), document);
    });

    document.getElementById('btn-uperm-save').addEventListener('click', () => {
      const collected = ASMS.PermMatrix.collect(document);
      const r = ASMS.Auth.setUserPermissions(userId, collected.grants, collected.sections);
      if (r && r.error) { ASMS.Utils.showNotification(r.error, 'error'); return; }
      ASMS.Utils.showNotification('Đã lưu quyền riêng cho nhân viên.', 'success');
      modal.hide();
      this._renderUsersTable();
    });
  },

  _initEmailJSSettings() {
    const cfg = ASMS.Email.getConfig();
    document.getElementById('ejs-public-key')?.setAttribute('value', cfg.publicKey !== 'YOUR_PUBLIC_KEY' ? cfg.publicKey : '');
    document.getElementById('ejs-service-id')?.setAttribute('value', cfg.serviceId !== 'YOUR_SERVICE_ID' ? cfg.serviceId : '');
    document.getElementById('ejs-tpl-activate')?.setAttribute('value', cfg.templateActivate !== 'YOUR_ACTIVATE_TPL' ? cfg.templateActivate : '');
    document.getElementById('ejs-tpl-reset')?.setAttribute('value', cfg.templateReset !== 'YOUR_RESET_TPL' ? cfg.templateReset : '');
    if (document.getElementById('ejs-enabled')) document.getElementById('ejs-enabled').checked = cfg.configured;

    const badge = document.getElementById('emailjs-status-badge');
    if (badge) {
      if (cfg.isReady) {
        badge.style.background = 'var(--color-success-bg)'; badge.style.color = 'var(--color-success)';
        badge.innerHTML = '✅ EmailJS đã cấu hình — email sẽ được gửi thật';
      } else {
        badge.style.background = 'var(--color-warning-bg)'; badge.style.color = 'var(--color-warning)';
        badge.innerHTML = '⚠ Demo mode — mã OTP sẽ hiện trực tiếp trên màn hình';
      }
    }

    document.getElementById('btn-save-emailjs')?.addEventListener('click', () => {
      ASMS.Email.configure({
        publicKey:        document.getElementById('ejs-public-key').value.trim(),
        serviceId:        document.getElementById('ejs-service-id').value.trim(),
        templateActivate: document.getElementById('ejs-tpl-activate').value.trim(),
        templateReset:    document.getElementById('ejs-tpl-reset').value.trim(),
        configured:       document.getElementById('ejs-enabled').checked
      });
      ASMS.Utils.showNotification('Đã lưu cấu hình EmailJS.', 'success');
      this._initEmailJSSettings(); // refresh badge
    });
  }
};
