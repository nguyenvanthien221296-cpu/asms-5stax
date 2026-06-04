/* ========================================
   ASMS - Main Application
   Initialization, Layout, Theme
   ======================================== */
window.ASMS = window.ASMS || {};

ASMS.App = (() => {
  const THEME_KEY = 'asms_theme';
  const SIDEBAR_KEY = 'asms_sidebar';

  function init() {
    // Init store first
    ASMS.Store.init();

    // Setup theme
    initTheme();

    // Check auth
    if (ASMS.Auth.isLoggedIn()) {
      showApp();
    } else {
      showLogin();
    }
  }

  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY) || 'dark';
    document.documentElement.setAttribute('data-theme', saved);
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem(THEME_KEY, next);
  }

  function showLogin() {
    document.getElementById('login-screen').classList.remove('hidden');
    document.getElementById('app-screen').classList.add('hidden');
    setupLoginForm();
  }

  function showApp() {
    document.getElementById('login-screen').classList.add('hidden');
    document.getElementById('app-screen').classList.remove('hidden');
    renderSidebar();
    renderHeader();
    setupRoutes();
    ASMS.Router.init();
    updateNotificationBadges();
  }

  function setupLoginForm() {
    // Login form submit được xử lý bởi auth flow script inline trong index.html
    // App.js chỉ lắng nghe custom event loginSuccess
    window.addEventListener('asms:loginSuccess', (e) => {
      ASMS.Utils.showNotification(`Xin chào, ${e.detail.fullName}! 👋`, 'success');
      showApp();
    });
  }

  function renderSidebar() {
    const sidebar = document.getElementById('sidebar');
    const collapsed = localStorage.getItem(SIDEBAR_KEY) === 'collapsed';
    if (collapsed) sidebar.classList.add('sidebar--collapsed');

    const user = ASMS.Auth.getCurrentUser();
    const isAdmin = user && user.role === 'admin';
    const isManager = user && (user.role === 'admin' || user.role === 'manager');
    const overdueTasks = ASMS.Store.count('tasks', t => t.status === 'overdue');
    const overdueInvoices = ASMS.Store.count('invoices', i => i.status === 'overdue');
    const overdueTax = (ASMS.TaxCalendar && ASMS.TaxCalendar.getOverdueCount) ? ASMS.TaxCalendar.getOverdueCount() : 0;

    // Apply saved width — always sync app-main margin with actual sidebar state
    const savedSidebarW = localStorage.getItem('app_sidebar_width');
    const appMain = document.querySelector('.app-main');
    if (collapsed) {
      // Collapsed: clear any inline style so CSS class takes over
      sidebar.style.width = '';
      if (appMain) appMain.style.marginLeft = '';
    } else if (savedSidebarW) {
      const parsedW = parseInt(savedSidebarW, 10);
      if (!isNaN(parsedW) && parsedW >= 160 && parsedW <= 480) {
        sidebar.style.width = parsedW + 'px';
        if (appMain) appMain.style.marginLeft = parsedW + 'px';
      } else {
        sidebar.style.width = '';
        if (appMain) appMain.style.marginLeft = '';
      }
    }

    sidebar.innerHTML = `
      <div class="sidebar__brand">
        <div class="sidebar__logo"><i data-lucide="calculator"></i></div>
        <div class="sidebar__brand-text">
          <span class="sidebar__brand-name">5S Tax</span>
          <span class="sidebar__brand-desc">Kế Toán Dịch Vụ</span>
        </div>
      </div>
      <button class="sidebar__toggle" id="sidebar-toggle" data-tooltip="Thu gọn">
        <i data-lucide="chevrons-left"></i>
      </button>
      <nav class="sidebar__nav">
        <div class="sidebar__section">
          <div class="sidebar__section-title">TỔNG QUAN</div>
          <button class="sidebar__nav-item" data-path="/dashboard">
            <span class="sidebar__nav-icon"><i data-lucide="layout-dashboard"></i></span>
            <span class="sidebar__nav-text">Dashboard</span>
          </button>
        </div>
        <div class="sidebar__section">
          <div class="sidebar__section-title">QUẢN LÝ</div>
          <button class="sidebar__nav-item" data-path="/tasks">
            <span class="sidebar__nav-icon"><i data-lucide="clipboard-check"></i></span>
            <span class="sidebar__nav-text">Công việc</span>
            ${overdueTasks > 0 ? `<span class="sidebar__nav-badge">${overdueTasks}</span>` : ''}
          </button>
          <button class="sidebar__nav-item" data-path="/customers">
            <span class="sidebar__nav-icon"><i data-lucide="building-2"></i></span>
            <span class="sidebar__nav-text">Khách hàng</span>
          </button>
          <button class="sidebar__nav-item" data-path="/project-templates">
            <span class="sidebar__nav-icon"><i data-lucide="layout-template"></i></span>
            <span class="sidebar__nav-text">Thư viện mẫu</span>
          </button>
          <button class="sidebar__nav-item" data-path="/tax-calendar">
            <span class="sidebar__nav-icon"><i data-lucide="calendar-clock"></i></span>
            <span class="sidebar__nav-text">Lịch thuế</span>
            ${overdueTax > 0 ? `<span class="sidebar__nav-badge">${overdueTax}</span>` : ''}
          </button>
        </div>
        ${isManager ? `
        <div class="sidebar__section">
          <div class="sidebar__section-title">NHÂN SỰ</div>
          <button class="sidebar__nav-item" data-path="/payroll-report">
            <span class="sidebar__nav-icon"><i data-lucide="bar-chart-2"></i></span>
            <span class="sidebar__nav-text">Báo cáo Lương</span>
          </button>
          <button class="sidebar__nav-item" data-path="/employees">
            <span class="sidebar__nav-icon"><i data-lucide="users"></i></span>
            <span class="sidebar__nav-text">Nhân viên</span>
          </button>
          <button class="sidebar__nav-item" data-path="/payroll-history">
            <span class="sidebar__nav-icon"><i data-lucide="history"></i></span>
            <span class="sidebar__nav-text">Lịch sử Lương</span>
          </button>
          ${isAdmin ? `
          <button class="sidebar__nav-item" data-path="/salary-config">
            <span class="sidebar__nav-icon"><i data-lucide="cog"></i></span>
            <span class="sidebar__nav-text">Cấu hình Lương</span>
          </button>
          <button class="sidebar__nav-item" data-path="/benefits-config">
            <span class="sidebar__nav-icon"><i data-lucide="gift"></i></span>
            <span class="sidebar__nav-text">Cấu hình Phúc lợi</span>
          </button>` : ''}
        </div>` : ''}
        ${isManager ? `
        <div class="sidebar__section">
          <div class="sidebar__section-title">TÀI CHÍNH</div>
          <button class="sidebar__nav-item" data-path="/finance">
            <span class="sidebar__nav-icon"><i data-lucide="wallet"></i></span>
            <span class="sidebar__nav-text">Tài chính</span>
          </button>
          <button class="sidebar__nav-item" data-path="/debt">
            <span class="sidebar__nav-icon"><i data-lucide="receipt"></i></span>
            <span class="sidebar__nav-text">Công nợ</span>
            ${overdueInvoices > 0 ? `<span class="sidebar__nav-badge">${overdueInvoices}</span>` : ''}
          </button>
        </div>
        <div class="sidebar__section">
          <div class="sidebar__section-title">PHÂN TÍCH</div>
          <button class="sidebar__nav-item" data-path="/risk">
            <span class="sidebar__nav-icon"><i data-lucide="shield-alert"></i></span>
            <span class="sidebar__nav-text">Rủi ro KH</span>
          </button>
          <button class="sidebar__nav-item" data-path="/reports">
            <span class="sidebar__nav-icon"><i data-lucide="bar-chart-3"></i></span>
            <span class="sidebar__nav-text">Báo cáo</span>
          </button>
        </div>` : ''}
        <div class="sidebar__section">
          <div class="sidebar__section-title">HỆ THỐNG</div>
          <button class="sidebar__nav-item" data-path="/activity">
            <span class="sidebar__nav-icon"><i data-lucide="scroll-text"></i></span>
            <span class="sidebar__nav-text">Nhật ký</span>
          </button>
          ${isAdmin ? `
          <button class="sidebar__nav-item" data-path="/settings">
            <span class="sidebar__nav-icon"><i data-lucide="settings"></i></span>
            <span class="sidebar__nav-text">Cài đặt</span>
          </button>` : ''}
        </div>
      </nav>
      <div class="sidebar__footer">
        <div class="sidebar__version">5S Tax v1.0 © 2026</div>
      </div>
      <div id="sidebar-resizer" style="
        position: absolute; top: 0; right: 0; width: 5px; height: 100%;
        cursor: col-resize; z-index: 10; background: transparent;
        transition: background 0.15s;
      "></div>
    `;

    // Sidebar toggle
    document.getElementById('sidebar-toggle').addEventListener('click', () => {
      sidebar.classList.toggle('sidebar--collapsed');
      const isCollapsed = sidebar.classList.contains('sidebar--collapsed');
      localStorage.setItem(SIDEBAR_KEY, isCollapsed ? 'collapsed' : 'expanded');
      const appMain = document.querySelector('.app-main');
      appMain.classList.toggle('app-main--collapsed', isCollapsed);
      // Reset inline width so CSS variable takes over
      sidebar.style.width = '';
      appMain.style.marginLeft = '';
      if (!isCollapsed) {
        const savedW = localStorage.getItem('app_sidebar_width');
        if (savedW) {
          sidebar.style.width = savedW + 'px';
          appMain.style.marginLeft = savedW + 'px';
        }
      }
    });

    // Nav clicks
    sidebar.querySelectorAll('.sidebar__nav-item').forEach(item => {
      item.addEventListener('click', () => {
        ASMS.Router.navigate(item.dataset.path);
        // Mobile: close sidebar
        sidebar.classList.remove('sidebar--mobile-open');
        document.querySelector('.sidebar-overlay')?.classList.remove('sidebar-overlay--visible');
      });
    });

    // Collapsed state for main
    if (collapsed) {
      document.querySelector('.app-main')?.classList.add('app-main--collapsed');
    }

    // Sidebar resize drag
    const resizer = document.getElementById('sidebar-resizer');
    if (resizer) {
      resizer.addEventListener('mouseenter', () => { resizer.style.background = 'var(--color-accent, #3b82f6)'; });
      resizer.addEventListener('mouseleave', () => { resizer.style.background = 'transparent'; });

      resizer.addEventListener('mousedown', (e) => {
        if (sidebar.classList.contains('sidebar--collapsed')) return;
        e.preventDefault();
        const startX = e.clientX;
        const startW = sidebar.offsetWidth;
        const appMain = document.querySelector('.app-main');

        document.body.style.cursor = 'col-resize';
        document.body.style.userSelect = 'none';
        resizer.style.background = 'var(--color-accent, #3b82f6)';

        const onMove = (e) => {
          const newW = Math.min(480, Math.max(160, startW + e.clientX - startX));
          sidebar.style.width = newW + 'px';
          if (appMain) appMain.style.marginLeft = newW + 'px';
        };

        const onUp = () => {
          let finalW = sidebar.offsetWidth;
          if (finalW < 160) finalW = 160;
          if (finalW > 480) finalW = 480;
          localStorage.setItem('app_sidebar_width', finalW);
          document.body.style.cursor = '';
          document.body.style.userSelect = '';
          resizer.style.background = 'transparent';
          document.removeEventListener('mousemove', onMove);
          document.removeEventListener('mouseup', onUp);
        };

        document.addEventListener('mousemove', onMove);
        document.addEventListener('mouseup', onUp);
      });
    }

    if (window.lucide) lucide.createIcons();
  }

  function renderHeader() {
    const header = document.getElementById('app-header');
    const user = ASMS.Auth.getCurrentUser();
    header.innerHTML = `
      <div class="header-left">
        <button class="btn btn--icon btn--ghost mobile-menu-btn" id="mobile-menu-btn" style="display:none;">
          <i data-lucide="menu"></i>
        </button>
        <h2 class="header-title" id="header-page-title">Tổng quan</h2>
      </div>
      <div class="header-right">
        <div class="notif-bell" id="notif-wrap" style="position:relative;">
          <button class="btn btn--icon btn--ghost" id="notif-bell-btn" data-tooltip="Thông báo" style="position:relative;">
            <i data-lucide="bell"></i>
            <span id="notif-badge" style="display:none;position:absolute;top:-2px;right:-2px;min-width:16px;height:16px;padding:0 4px;border-radius:8px;background:var(--color-danger);color:#fff;font-size:0.62rem;font-weight:700;line-height:16px;text-align:center;">0</span>
          </button>
          <div id="notif-dropdown" style="display:none;position:absolute;top:calc(100% + 8px);right:0;width:360px;max-height:440px;background:var(--color-card-bg);border:1px solid var(--color-border);border-radius:10px;box-shadow:0 12px 32px rgba(0,0,0,0.22);z-index:9999;flex-direction:column;overflow:hidden;"></div>
        </div>
        <div class="theme-toggle" id="theme-toggle" data-tooltip="Chuyển giao diện">
          <div class="theme-toggle__indicator">
            <i data-lucide="moon" class="theme-icon-dark"></i>
            <i data-lucide="sun" class="theme-icon-light" style="display:none;"></i>
          </div>
        </div>
        <div class="user-menu" id="user-menu">
          <button class="user-menu__trigger" id="user-menu-trigger">
            <div class="user-menu__avatar">${user ? ASMS.Utils.escapeHtml(user.avatar) : '?'}</div>
            <div style="text-align:left;">
              <div class="user-menu__name">${user ? ASMS.Utils.escapeHtml(user.fullName) : ''}</div>
              <div class="user-menu__role">${user ? getRoleName(user.role) : ''}</div>
            </div>
            <i data-lucide="chevron-down" style="width:14px;height:14px;"></i>
          </button>
          <div class="user-menu__dropdown" id="user-dropdown">
            <button class="user-menu__dropdown-item" id="btn-profile">
              <i data-lucide="user" style="width:16px;height:16px;"></i> Hồ sơ
            </button>
            <button class="user-menu__dropdown-item" onclick="ASMS.Router.navigate('/settings')">
              <i data-lucide="settings" style="width:16px;height:16px;"></i> Cài đặt
            </button>
            <div class="user-menu__dropdown-divider"></div>
            <button class="user-menu__dropdown-item user-menu__dropdown-item--danger" id="btn-logout">
              <i data-lucide="log-out" style="width:16px;height:16px;"></i> Đăng xuất
            </button>
          </div>
        </div>
      </div>
    `;

    // Theme toggle
    document.getElementById('theme-toggle').addEventListener('click', () => {
      toggleTheme();
      updateThemeIcons();
    });
    updateThemeIcons();

    // User menu
    document.getElementById('user-menu-trigger').addEventListener('click', (e) => {
      e.stopPropagation();
      document.getElementById('user-dropdown').classList.toggle('active');
    });
    document.addEventListener('click', () => {
      document.getElementById('user-dropdown')?.classList.remove('active');
    });

    // Logout
    document.getElementById('btn-logout').addEventListener('click', () => {
      ASMS.Auth.logout();
      showLogin();
      ASMS.Utils.showNotification('Đã đăng xuất', 'info');
    });

    // Mobile menu
    document.getElementById('mobile-menu-btn')?.addEventListener('click', () => {
      document.getElementById('sidebar').classList.toggle('sidebar--mobile-open');
      let overlay = document.querySelector('.sidebar-overlay');
      if (!overlay) {
        overlay = document.createElement('div');
        overlay.className = 'sidebar-overlay';
        document.body.appendChild(overlay);
        overlay.addEventListener('click', () => {
          document.getElementById('sidebar').classList.remove('sidebar--mobile-open');
          overlay.classList.remove('sidebar-overlay--visible');
        });
      }
      overlay.classList.toggle('sidebar-overlay--visible');
    });

    // ── Notifications bell ──────────────────────────────────────────
    const bellBtn = document.getElementById('notif-bell-btn');
    if (bellBtn) {
      bellBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const dd = document.getElementById('notif-dropdown');
        if (!dd) return;
        if (dd.style.display === 'flex') { dd.style.display = 'none'; return; }
        renderNotifList();
        dd.style.display = 'flex';
      });
      document.addEventListener('click', (e) => {
        const wrap = document.getElementById('notif-wrap');
        const dd = document.getElementById('notif-dropdown');
        if (dd && wrap && !wrap.contains(e.target)) dd.style.display = 'none';
      });
    }
    window.addEventListener('asms:notify-changed', refreshNotifBadge);
    if (ASMS.Notify) {
      ASMS.Notify.pruneOld();
      ASMS.Notify.scanDeadlines(_notifEmpId());
      refreshNotifBadge();
      // Quét nhắc hạn định kỳ mỗi 60s khi app đang mở (để nhắc đúng mốc 30 phút trước hạn)
      if (_notifTimer) clearInterval(_notifTimer);
      _notifTimer = setInterval(() => {
        try { ASMS.Notify.scanDeadlines(_notifEmpId()); refreshNotifBadge(); } catch (e) {}
      }, 60000);
    }

    if (window.lucide) lucide.createIcons();
  }

  // ─── Notification bell helpers ────────────────────────────────────
  let _notifTimer = null;
  function _notifEmpId() { return ASMS.Auth.getCurrentUser()?.employeeId || null; }

  function refreshNotifBadge() {
    const badge = document.getElementById('notif-badge');
    if (!badge || !ASMS.Notify) return;
    const n = ASMS.Notify.unreadCount(_notifEmpId());
    badge.textContent = n > 99 ? '99+' : n;
    badge.style.display = n > 0 ? '' : 'none';
  }

  function renderNotifList() {
    const dd = document.getElementById('notif-dropdown');
    if (!dd || !ASMS.Notify) return;
    const empId = _notifEmpId();
    const items = ASMS.Notify.listFor(empId, 30);
    const header = `
      <div style="display:flex;align-items:center;justify-content:space-between;padding:12px 14px;border-bottom:1px solid var(--color-border);flex-shrink:0;">
        <strong style="font-size:0.9rem;">Thông báo</strong>
        <div style="display:flex;gap:6px;">
          <button id="notif-mark-all" class="btn btn--xs btn--ghost" style="font-size:0.72rem;border:1px solid var(--color-border);">Đọc hết</button>
          <button id="notif-prefs" class="btn btn--xs btn--ghost" title="Tùy chọn" style="font-size:0.72rem;border:1px solid var(--color-border);">⚙</button>
        </div>
      </div>`;
    let body;
    if (!empId) {
      body = `<div style="padding:30px;text-align:center;color:var(--color-text-muted);font-size:0.82rem;">Tài khoản này không gắn nhân viên nên không nhận thông báo công việc.</div>`;
    } else if (items.length === 0) {
      body = `<div style="padding:30px;text-align:center;color:var(--color-text-muted);font-size:0.82rem;">Chưa có thông báo nào.</div>`;
    } else {
      body = `<div style="overflow-y:auto;max-height:380px;">${items.map(n => {
        const m = ASMS.Notify.meta(n.type);
        return `<button class="notif-item" data-id="${n.id}" data-task="${n.taskId || ''}" style="width:100%;display:flex;gap:10px;padding:10px 14px;background:${n.read ? 'transparent' : 'var(--color-accent-bg)'};border:none;border-bottom:1px solid var(--color-border);cursor:pointer;text-align:left;">
          <span style="width:30px;height:30px;border-radius:50%;background:${m.color}1f;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;"><i data-lucide="${m.icon}" style="width:16px;height:16px;color:${m.color};"></i></span>
          <span style="flex:1;min-width:0;">
            <span style="display:block;font-size:0.8rem;font-weight:${n.read ? '500' : '700'};color:var(--color-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${ASMS.Utils.escapeHtml(n.title)}</span>
            <span style="display:block;font-size:0.72rem;color:var(--color-text-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${ASMS.Utils.escapeHtml(n.message || '')}</span>
            <span style="display:block;font-size:0.66rem;color:var(--color-text-tertiary);margin-top:2px;">${ASMS.Utils.formatDate(n.createdAt)}</span>
          </span>
          ${n.read ? '' : '<span style="width:8px;height:8px;border-radius:50%;background:var(--color-accent);flex-shrink:0;margin-top:6px;"></span>'}
        </button>`;
      }).join('')}</div>`;
    }
    dd.innerHTML = header + body;
    if (window.lucide) lucide.createIcons({ nodes: [dd] });

    dd.querySelector('#notif-mark-all')?.addEventListener('click', (e) => {
      e.stopPropagation(); ASMS.Notify.markAllRead(empId); renderNotifList(); refreshNotifBadge();
    });
    dd.querySelector('#notif-prefs')?.addEventListener('click', (e) => { e.stopPropagation(); showNotifPrefs(); });
    dd.querySelectorAll('.notif-item').forEach(btn => {
      btn.addEventListener('click', () => {
        ASMS.Notify.markRead(btn.dataset.id);
        const taskId = btn.dataset.task;
        dd.style.display = 'none';
        refreshNotifBadge();
        if (taskId) {
          ASMS.Router.navigate('/tasks');
          setTimeout(() => { try { ASMS.Pages.Tasks._openSlidePanel(taskId); } catch (e) {} }, 220);
        }
      });
    });
  }

  function showNotifPrefs() {
    const p = ASMS.Notify.getPrefs();
    const TM = ASMS.Notify.TYPE_META;
    const emailReady = !!(ASMS.Email && ASMS.Email.isReady && ASMS.Email.isReady());

    const rows = Object.keys(TM).map(k => `
      <div style="display:grid;grid-template-columns:1fr 64px 64px;align-items:center;gap:6px;padding:6px 0;border-bottom:1px solid var(--color-border);font-size:0.82rem;">
        <span style="display:inline-flex;align-items:center;gap:7px;"><i data-lucide="${TM[k].icon}" style="width:14px;height:14px;color:${TM[k].color};"></i>${TM[k].label}</span>
        <span style="text-align:center;"><input type="checkbox" class="np-inapp" data-k="${k}" ${p.types[k] !== false ? 'checked' : ''} style="width:15px;height:15px;"></span>
        <span style="text-align:center;"><input type="checkbox" class="np-email" data-k="${k}" ${p.emailTypes[k] !== false ? 'checked' : ''} style="width:15px;height:15px;"></span>
      </div>`).join('');

    const modal = ASMS.Utils.createModal({
      title: '<i data-lucide="bell" style="width:16px;height:16px;vertical-align:middle;margin-right:6px;"></i>Tùy chọn thông báo',
      content: `<div style="display:flex;flex-direction:column;gap:4px;">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;font-size:0.85rem;">Nhắc trước hạn mặc định <input type="number" id="np-offset" value="${p.reminderOffsetMinutes}" min="5" max="10080" step="5" class="form-input" style="width:80px;"> phút <span style="color:var(--color-text-tertiary);font-size:0.72rem;">(mỗi việc chỉnh riêng được)</span></div>
        <div style="display:grid;grid-template-columns:1fr 64px 64px;gap:6px;padding-bottom:6px;border-bottom:2px solid var(--color-border);font-size:0.74rem;font-weight:700;text-transform:uppercase;color:var(--color-text-secondary);">
          <span>Loại thông báo</span><span style="text-align:center;">Trong app</span><span style="text-align:center;">Email</span>
        </div>
        ${rows}
        <div style="font-size:0.74rem;margin-top:10px;color:${emailReady ? 'var(--color-success)' : 'var(--color-warning)'};">
          ${emailReady ? '✓ EmailJS đã cấu hình — email sẽ được gửi thật.' : '⚠ EmailJS chưa cấu hình (vào Cài đặt). Khi chưa cấu hình, email chỉ chạy thử (ghi log), không gửi thật.'}
        </div>
      </div>`,
      saveText: 'Lưu',
      onSave: (ov, hide) => {
        const types = {}, emailTypes = {};
        ov.querySelectorAll('.np-inapp').forEach(cb => types[cb.dataset.k] = cb.checked);
        ov.querySelectorAll('.np-email').forEach(cb => emailTypes[cb.dataset.k] = cb.checked);
        ASMS.Notify.setPrefs({
          reminderOffsetMinutes: parseInt(ov.querySelector('#np-offset').value) || 30,
          types, emailTypes
        });
        hide();
        ASMS.Utils.showNotification('Đã lưu tùy chọn thông báo', 'success');
      }
    });
    modal.show();
    if (window.lucide) lucide.createIcons();
  }

  function updateThemeIcons() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    document.querySelectorAll('.theme-icon-dark').forEach(el => el.style.display = isDark ? '' : 'none');
    document.querySelectorAll('.theme-icon-light').forEach(el => el.style.display = isDark ? 'none' : '');
  }

  function getRoleName(role) {
    const map = { admin: 'Quản trị viên', manager: 'Trưởng nhóm', staff: 'Nhân viên' };
    return map[role] || role;
  }

  function updateNotificationBadges() {
    // Could be called periodically to update sidebar badges
  }

  function setupRoutes() {
    const P = ASMS.Pages;
    ASMS.Router.on('/dashboard', P.Dashboard);
    ASMS.Router.on('/tasks', P.Tasks);
    ASMS.Router.on('/project-templates', P.ProjectTemplates);
    ASMS.Router.on('/tax-calendar', P.TaxCalendar);
    ASMS.Router.on('/customers', P.Customers);
    ASMS.Router.on('/finance', P.Finance);
    ASMS.Router.on('/debt', P.Debt);
    ASMS.Router.on('/risk', P.Risk);
    ASMS.Router.on('/employees', P.Employees);
    ASMS.Router.on('/salary-config', P.SalaryConfig);
    ASMS.Router.on('/benefits-config', P.BenefitsConfig);
    ASMS.Router.on('/payroll-report', P.PayrollReport);
    ASMS.Router.on('/payroll-history', P.PayrollHistory);
    ASMS.Router.on('/activity', P.Activity);
    ASMS.Router.on('/reports', P.Reports);
    ASMS.Router.on('/settings', P.Settings);
  }

  return { init, toggleTheme, showLogin, showApp, renderSidebar };
})();

// Boot
document.addEventListener('DOMContentLoaded', () => {
  ASMS.App.init();
});
