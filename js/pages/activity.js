/* ========================================
   ASMS - Activity Log Page
   Timeline view of all system activities + Personal Journal
   ======================================== */
window.ASMS = window.ASMS || {};
ASMS.Pages = ASMS.Pages || {};

ASMS.Pages.Activity = {
  _displayCount: 20,
  _activeTab: 'all',  // 'all' | 'mine'

  render() {
    const user = ASMS.Auth.getCurrentUser();
    return `
      <div class="page-header">
        <div>
          <h2>Nhật ký Hoạt động</h2>
          <p style="color: var(--text-secondary); margin-top: 4px;">Theo dõi mọi thao tác trong hệ thống</p>
        </div>
        <div class="page-actions">
          <button class="btn btn--secondary" id="activity-export-btn">
            <i data-lucide="download"></i> Xuất Excel
          </button>
        </div>
      </div>

      <div class="page-content">
        <!-- Tabs -->
        <div style="display:flex;gap:0;border-bottom:1px solid var(--color-border);margin-bottom:16px;background:var(--color-card-bg);border-radius:8px 8px 0 0;padding:0 4px;">
          <button class="activity-main-tab ${this._activeTab === 'all' ? 'active' : ''}" data-tab="all"
            style="padding:10px 20px;background:none;border:none;border-bottom:2px solid ${this._activeTab==='all'?'var(--color-accent)':'transparent'};
            color:${this._activeTab==='all'?'var(--color-accent)':'var(--color-text-secondary)'};font-size:0.88rem;font-weight:${this._activeTab==='all'?700:500};cursor:pointer;display:flex;align-items:center;gap:6px;margin-bottom:-1px;transition:all 0.15s;">
            <i data-lucide="globe" style="width:14px;height:14px;"></i> Tất cả
          </button>
          <button class="activity-main-tab ${this._activeTab === 'mine' ? 'active' : ''}" data-tab="mine"
            style="padding:10px 20px;background:none;border:none;border-bottom:2px solid ${this._activeTab==='mine'?'var(--color-accent)':'transparent'};
            color:${this._activeTab==='mine'?'var(--color-accent)':'var(--color-text-secondary)'};font-size:0.88rem;font-weight:${this._activeTab==='mine'?700:500};cursor:pointer;display:flex;align-items:center;gap:6px;margin-bottom:-1px;transition:all 0.15s;">
            <i data-lucide="user-check" style="width:14px;height:14px;"></i> Của tôi
            ${user ? `<span style="background:var(--color-accent);color:#fff;border-radius:8px;padding:0 6px;font-size:0.7rem;">${ASMS.ActivityLog.getAll({ userId: user.id }).length}</span>` : ''}
          </button>
        </div>

        <!-- Filter Bar -->
        <div class="filter-bar">
          <div class="filter-group">
            <div class="search-box" style="min-width:260px;">
              <i data-lucide="search" style="width:16px;height:16px;color:var(--text-muted);"></i>
              <input type="text" class="form-input" placeholder="🔍 Tìm kiếm hoạt động..." id="activity-search">
            </div>
          </div>
          <div class="filter-group">
            <select class="form-select" id="activity-category-filter">
              <option value="">Tất cả danh mục</option>
              <option value="task">Công việc</option>
              <option value="customer">Khách hàng</option>
              <option value="finance">Tài chính</option>
              <option value="debt">Công nợ</option>
              <option value="risk">Rủi ro</option>
              <option value="employee">Nhân viên</option>
              <option value="system">Hệ thống</option>
            </select>
            <select class="form-select" id="activity-user-filter" ${this._activeTab === 'mine' ? 'style="display:none;"' : ''}>
              <option value="">Tất cả người dùng</option>
            </select>
            <input type="date" class="form-input" id="activity-from-date" title="Từ ngày" style="max-width:160px;">
            <input type="date" class="form-input" id="activity-to-date" title="Đến ngày" style="max-width:160px;">
          </div>
        </div>

        <!-- Summary -->
        <div id="activity-summary" style="margin-top:16px;"></div>

        <!-- Timeline -->
        <div id="activity-timeline" style="margin-top: 24px;"></div>

        <!-- Load More -->
        <div id="activity-load-more" style="text-align:center;margin-top:24px;display:none;">
          <button class="btn btn--secondary" id="activity-load-more-btn">
            <i data-lucide="chevron-down" style="width:16px;height:16px;"></i> Tải thêm
          </button>
        </div>
      </div>
    `;
  },

  init() {
    this._displayCount = 20;

    // Populate user filter
    this._populateUserFilter();

    // Render
    this._renderTimeline();

    // Tab switching
    document.querySelectorAll('.activity-main-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        this._activeTab = btn.dataset.tab;
        this._displayCount = 20;
        document.querySelectorAll('.activity-main-tab').forEach(b => {
          const isActive = b === btn;
          b.style.borderBottomColor = isActive ? 'var(--color-accent)' : 'transparent';
          b.style.color = isActive ? 'var(--color-accent)' : 'var(--color-text-secondary)';
          b.style.fontWeight = isActive ? '700' : '500';
        });
        // Hide user filter in "mine" mode
        const userFilter = document.getElementById('activity-user-filter');
        if (userFilter) userFilter.style.display = this._activeTab === 'mine' ? 'none' : '';
        this._renderTimeline();
      });
    });

    // Search
    document.getElementById('activity-search')?.addEventListener('input', ASMS.Utils.debounce(() => {
      this._displayCount = 20;
      this._renderTimeline();
    }, 300));

    document.getElementById('activity-category-filter')?.addEventListener('change', () => {
      this._displayCount = 20;
      this._renderTimeline();
    });

    document.getElementById('activity-user-filter')?.addEventListener('change', () => {
      this._displayCount = 20;
      this._renderTimeline();
    });

    document.getElementById('activity-from-date')?.addEventListener('change', () => {
      this._displayCount = 20;
      this._renderTimeline();
    });

    document.getElementById('activity-to-date')?.addEventListener('change', () => {
      this._displayCount = 20;
      this._renderTimeline();
    });

    document.getElementById('activity-load-more-btn')?.addEventListener('click', () => {
      this._displayCount += 20;
      this._renderTimeline();
    });

    document.getElementById('activity-export-btn')?.addEventListener('click', () => this._exportToExcel());

    // Navigate to task/project on "Xem" click
    document.getElementById('activity-timeline')?.addEventListener('click', e => {
      const btn = e.target.closest('.activity-goto-btn');
      if (btn) {
        const relatedId = btn.dataset.relatedId;
        const relatedType = btn.dataset.relatedType;
        if (relatedType === 'task') {
          ASMS.Router.navigate('/tasks');
          setTimeout(() => {
            const P = ASMS.Pages.Tasks;
            if (P && typeof P._openSlidePanel === 'function') P._openSlidePanel(relatedId);
          }, 300);
        } else if (relatedType === 'project') {
          ASMS.Router.navigate('/tasks');
        }
      }
    });

    if (window.lucide) lucide.createIcons();
  },

  destroy() {},



  _populateUserFilter() {
    const select = document.getElementById('activity-user-filter');
    if (!select) return;

    const logs = ASMS.Store.getAll('activityLogs');
    const users = new Map();
    logs.forEach(l => {
      if (l.userId && l.userName && !users.has(l.userId)) {
        users.set(l.userId, l.userName);
      }
    });

    users.forEach((name, id) => {
      const opt = document.createElement('option');
      opt.value = id;
      opt.textContent = name;
      select.appendChild(opt);
    });
  },

  _getFilteredLogs() {
    const filters = {};
    const search   = document.getElementById('activity-search')?.value || '';
    const category = document.getElementById('activity-category-filter')?.value || '';
    const userId   = document.getElementById('activity-user-filter')?.value || '';
    const fromDate = document.getElementById('activity-from-date')?.value || '';
    const toDate   = document.getElementById('activity-to-date')?.value || '';

    if (search)   filters.search   = search;
    if (category) filters.category = category;
    if (fromDate) filters.fromDate = fromDate + 'T00:00:00';
    if (toDate)   filters.toDate   = toDate   + 'T23:59:59';

    // In "mine" tab, force filter by current user
    if (this._activeTab === 'mine') {
      const user = ASMS.Auth.getCurrentUser();
      if (user) filters.userId = user.id;
    } else {
      if (userId) filters.userId = userId;
    }

    return ASMS.ActivityLog.getAll(filters);
  },

  _renderTimeline() {
    const container          = document.getElementById('activity-timeline');
    const loadMoreContainer  = document.getElementById('activity-load-more');
    const summaryContainer   = document.getElementById('activity-summary');
    if (!container) return;

    const user        = ASMS.Auth.getCurrentUser();
    const allLogs     = this._getFilteredLogs();
    const displayLogs = allLogs.slice(0, this._displayCount);
    const hasMore     = allLogs.length > this._displayCount;

    // ── Summary banner for "mine" tab ──────────────────────────────
    if (summaryContainer) {
      if (this._activeTab === 'mine' && user) {
        const myLogs = ASMS.ActivityLog.getAll({ userId: user.id });
        const today  = new Date().toDateString();
        const todayCount = myLogs.filter(l => new Date(l.timestamp).toDateString() === today).length;
        summaryContainer.innerHTML = `
          <div style="background:linear-gradient(135deg,var(--color-accent-bg),var(--color-bg-tertiary));border:1px solid var(--color-accent);border-radius:10px;padding:14px 20px;display:flex;gap:20px;align-items:center;flex-wrap:wrap;">
            <div style="display:flex;align-items:center;gap:10px;">
              <div style="width:38px;height:38px;border-radius:50%;background:var(--color-accent);display:flex;align-items:center;justify-content:center;font-size:1rem;font-weight:700;color:#fff;">${ASMS.Utils.escapeHtml(user.avatar||user.fullName.slice(0,2))}</div>
              <div>
                <div style="font-weight:700;font-size:0.9rem;color:var(--color-text);">${ASMS.Utils.escapeHtml(user.fullName)}</div>
                <div style="font-size:0.75rem;color:var(--color-text-secondary);">Nhật ký hoạt động cá nhân</div>
              </div>
            </div>
            <div style="display:flex;gap:20px;flex-wrap:wrap;margin-left:auto;">
              <div style="text-align:center;">
                <div style="font-size:1.4rem;font-weight:700;color:var(--color-accent);">${myLogs.length}</div>
                <div style="font-size:0.72rem;color:var(--color-text-secondary);">Tổng hoạt động</div>
              </div>
              <div style="text-align:center;">
                <div style="font-size:1.4rem;font-weight:700;color:var(--color-success);">${todayCount}</div>
                <div style="font-size:0.72rem;color:var(--color-text-secondary);">Hôm nay</div>
              </div>
              <div style="text-align:center;">
                <div style="font-size:1.4rem;font-weight:700;color:var(--color-text);">${allLogs.length}</div>
                <div style="font-size:0.72rem;color:var(--color-text-secondary);">Kết quả lọc</div>
              </div>
            </div>
          </div>
        `;
      } else {
        summaryContainer.innerHTML = `
          <div style="display:flex;gap:16px;flex-wrap:wrap;align-items:center;">
            <span style="color:var(--text-secondary);font-size:0.9rem;">
              <strong style="color:var(--text-primary);">${allLogs.length}</strong> hoạt động
              ${this._displayCount < allLogs.length ? ` — Đang hiển thị ${Math.min(this._displayCount, allLogs.length)}` : ''}
            </span>
          </div>
        `;
      }
    }

    if (displayLogs.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state__icon"><i data-lucide="scroll-text"></i></div>
          <h3 class="empty-state__title">Không có hoạt động nào</h3>
          <p class="empty-state__text">${this._activeTab === 'mine' ? 'Bạn chưa có hoạt động nào được ghi lại.' : 'Thay đổi bộ lọc để xem các hoạt động khác'}</p>
        </div>
      `;
      if (loadMoreContainer) loadMoreContainer.style.display = 'none';
      if (window.lucide) lucide.createIcons();
      return;
    }

    // Group by date
    const groups = {};
    displayLogs.forEach(log => {
      const dateKey = new Date(log.timestamp).toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' });
      if (!groups[dateKey]) groups[dateKey] = [];
      groups[dateKey].push(log);
    });

    let html = '<div class="activity-timeline">';

    Object.entries(groups).forEach(([dateLabel, logs]) => {
      html += `
        <div class="activity-timeline__date-group">
          <div class="activity-timeline__date-label">${dateLabel}</div>
          <div class="activity-timeline__items">
      `;

      logs.forEach(log => {
        const info         = ASMS.ActivityLog.getCategoryInfo(log.category);
        const relativeTime = ASMS.Utils.formatRelativeTime(log.timestamp);
        const exactTime    = ASMS.Utils.formatDateTime(log.timestamp);
        const isMe         = ASMS.Auth.getCurrentUser()?.id === log.userId;

        // Resolve related link label
        let relatedLabel = '';
        let relatedLink  = '';
        if (log.relatedId && (log.relatedType === 'task' || log.relatedType === 'project')) {
          const isTask = log.relatedType === 'task';
          const entity = ASMS.Store.getById(isTask ? 'tasks' : 'projects', log.relatedId);
          relatedLabel = entity ? (isTask ? entity.title : entity.name) : log.relatedId;
          relatedLink  = `<button class="activity-goto-btn btn btn--ghost btn--sm" data-related-id="${log.relatedId}" data-related-type="${log.relatedType}"
            style="padding:2px 8px;font-size:0.7rem;border-radius:4px;margin-left:4px;border:1px solid var(--color-border);">
            <i data-lucide="external-link" style="width:10px;height:10px;vertical-align:middle;"></i> Xem ${isTask ? 'task' : 'dự án'}
          </button>`;
        }

        html += `
          <div class="activity-timeline__item" style="${isMe && this._activeTab === 'mine' ? 'border-left:3px solid var(--color-accent);padding-left:12px;margin-left:-3px;' : ''}">
            <div class="activity-timeline__icon" style="background:${info.bg};color:${info.color};">
              <i data-lucide="${info.icon}" style="width:16px;height:16px;"></i>
            </div>
            <div class="activity-timeline__content">
              <div class="activity-timeline__action">
                <strong>${ASMS.Utils.escapeHtml(log.action)}</strong>
                <span class="badge" style="background:${info.bg};color:${info.color};font-size:0.7rem;padding:2px 6px;">${info.label}</span>
                ${relatedLink}
              </div>
              <div class="activity-timeline__details">${ASMS.Utils.escapeHtml(log.details || '')}
                ${relatedLabel ? `<span style="font-size:0.72rem;color:var(--color-text-tertiary);margin-left:6px;">(${ASMS.Utils.escapeHtml(relatedLabel.slice(0,40))})</span>` : ''}
              </div>
              <div class="activity-timeline__meta">
                <span><i data-lucide="user" style="width:12px;height:12px;vertical-align:middle;"></i> ${ASMS.Utils.escapeHtml(log.userName || 'Hệ thống')}</span>
                <span title="${exactTime}"><i data-lucide="clock" style="width:12px;height:12px;vertical-align:middle;"></i> ${relativeTime}</span>
              </div>
            </div>
          </div>
        `;
      });

      html += `
          </div>
        </div>
      `;
    });

    html += '</div>';
    container.innerHTML = html;

    if (loadMoreContainer) {
      loadMoreContainer.style.display = hasMore ? '' : 'none';
    }

    if (window.lucide) lucide.createIcons();
  },

  _exportToExcel() {
    const logs = this._getFilteredLogs();
    const columns = [
      { label: 'Thời gian',        value: l => ASMS.Utils.formatDateTime(l.timestamp) },
      { label: 'Danh mục',         value: l => ASMS.ActivityLog.getCategoryInfo(l.category).label },
      { label: 'Hành động',        key: 'action' },
      { label: 'Chi tiết',         key: 'details' },
      { label: 'Người thực hiện',  key: 'userName' },
      { label: 'ID liên quan',     key: 'relatedId' }
    ];
    ASMS.Utils.exportToExcel(logs, columns, 'NhatKy_HoatDong');
  }
};
