/* ========================================
   ASMS - Router (Hash-based SPA)
   ======================================== */
window.ASMS = window.ASMS || {};

ASMS.Router = (() => {
  const routes = {};
  let currentPage = null;
  let currentPath = '';

  function on(path, handler) {
    routes[path] = handler;
  }

  function navigate(path) {
    window.location.hash = '#' + path;
  }

  function getCurrentPath() {
    return currentPath;
  }

  function handleRoute() {
    const hash = window.location.hash.slice(1) || '/dashboard';
    currentPath = hash;

    // Destroy previous page
    if (currentPage && currentPage.destroy) {
      currentPage.destroy();
    }

    const contentEl = document.getElementById('app-content');
    if (!contentEl) return;

    // Find matching route
    const handler = routes[hash];
    if (handler) {
      // Guard phân quyền: chặn render nếu vai trò không có quyền truy cập
      if (window.ASMS.App && ASMS.App.canAccessRoute && !ASMS.App.canAccessRoute(hash)) {
        currentPage = null;
        contentEl.innerHTML = `
          <div class="empty-state">
            <div class="empty-state__icon"><i data-lucide="shield-x"></i></div>
            <h3 class="empty-state__title">Không có quyền truy cập</h3>
            <p class="empty-state__text">Tài khoản của bạn không được cấp quyền vào mục này. Liên hệ quản trị viên nếu cần.</p>
            <button class="btn btn--primary" onclick="ASMS.Router.navigate('/dashboard')">
              <i data-lucide="home"></i> Về Trang chủ
            </button>
          </div>
        `;
        document.querySelectorAll('.sidebar__nav-item').forEach(item => item.classList.remove('sidebar__nav-item--active'));
        updateHeaderTitle(hash);
        if (window.lucide) lucide.createIcons();
        return;
      }
      currentPage = handler;
      contentEl.innerHTML = handler.render();
      if (handler.init) handler.init();

      // Update sidebar active
      document.querySelectorAll('.sidebar__nav-item').forEach(item => {
        item.classList.remove('sidebar__nav-item--active');
        if (item.dataset.path === hash) {
          item.classList.add('sidebar__nav-item--active');
        }
      });

      // Update header title
      updateHeaderTitle(hash);

      // Re-render icons
      if (window.lucide) lucide.createIcons();
    } else {
      contentEl.innerHTML = `
        <div class="empty-state">
          <div class="empty-state__icon"><i data-lucide="file-question"></i></div>
          <h3 class="empty-state__title">Trang không tìm thấy</h3>
          <p class="empty-state__text">Đường dẫn "${ASMS.Utils.escapeHtml(hash)}" không tồn tại</p>
          <button class="btn btn--primary" onclick="ASMS.Router.navigate('/dashboard')">
            <i data-lucide="home"></i> Về Trang chủ
          </button>
        </div>
      `;
      if (window.lucide) lucide.createIcons();
    }
  }

  function updateHeaderTitle(path) {
    const titles = {
      '/dashboard': 'Tổng quan',
      '/tasks': 'Quản lý Công việc',
      '/project-templates': 'Thư viện Dự án mẫu',
      '/tax-calendar': 'Lịch & Nghĩa vụ thuế',
      '/customers': 'Quản lý Khách hàng',
      '/finance': 'Quản lý Tài chính',
      '/debt': 'Quản lý Công nợ',
      '/risk': 'Đánh giá Rủi ro',
      '/employees': 'Nhân viên & Lương',
      '/salary-config': 'Cấu hình Lương',
      '/benefits-config': 'Cấu hình Phúc lợi',
      '/payroll-report': 'Báo cáo Lương',
      '/payroll-history': 'Lịch sử Lương',
      '/activity': 'Nhật ký Hoạt động',
      '/reports': 'Báo cáo',
      '/guide': 'Hướng dẫn & Cẩm nang',
      '/processes': 'Quy trình công ty',
      '/settings': 'Cài đặt',
      '/permissions': 'Phân quyền'
    };
    const headerTitle = document.getElementById('header-page-title');
    if (headerTitle) {
      headerTitle.textContent = titles[path] || '5S Tax';
    }
  }

  function init() {
    window.addEventListener('hashchange', handleRoute);
    // Initial route
    if (!window.location.hash) {
      window.location.hash = '#/dashboard';
    } else {
      handleRoute();
    }
  }

  return { on, navigate, getCurrentPath, handleRoute, init };
})();
