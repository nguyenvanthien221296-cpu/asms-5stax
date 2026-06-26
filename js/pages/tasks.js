window.ASMS = window.ASMS || {};
window.ASMS.Pages = window.ASMS.Pages || {};

ASMS.Pages.Tasks = {
  _currentSidebarFilter: 'assigned_to_me', // 'assigned_to_me', 'created_by_me', 'review_by_me', 'following', 'project_progress', 'all_tasks', 'project_PRO-001', etc.
  _currentView: 'list', // 'list', 'kanban', 'performance'
  _searchQuery: '',
  _statusFilter: '',
  _priorityFilter: '',
  _sortField: 'dueDate',
  _sortDir: 'asc',
  _assigneeFilter: '',
  _dueDateFilter: '',
  _kanbanGroupBy: 'status',
  _draggedTaskId: null,
  _charts: [],
  _selectedPerfEmployeeId: '',
  _modalIsChanged: false,
  _colFilters: {},
  _uiStateLoaded: false, // §3.5: chỉ restore prefs từ localStorage 1 lần/phiên
  _openFilterCol: null,
  _projectViewMode: 'card',
  _slideOpenTaskId: null,
  _spKeyHandler: null,
  _projectTab: 'tasks',       // 'tasks' | 'activity'
  _projCompletionFilter: 'all', // 'all' | 'active' | 'completed'
  _activitySearch: '',        // search query for activity logs // 'card' | 'list' | 'gantt'

  render() {
    const user = ASMS.Auth.getCurrentUser();
    if (!user) return `<div class="empty-state">Vui lòng đăng nhập</div>`;

    // §3.5: khôi phục bộ lọc/sắp xếp đã lưu (1 lần/phiên), rồi lưu lại trạng thái hiện tại.
    if (!this._uiStateLoaded) { this._loadTasksPrefs(); this._uiStateLoaded = true; }
    this._saveTasksPrefs();

    const now = new Date();
    const allTasks = ASMS.Store.getAll('tasks').filter(t => !t.parentId);
    const _myStepParentIds = new Set(ASMS.Store.getAll('tasks').filter(s => s.parentId && s.assigneeId === user.employeeId).map(s => s.parentId));
    const badgeAssigned = allTasks.filter(t => (t.assigneeId === user.employeeId || _myStepParentIds.has(t.id)) && t.status !== 'completed').length;
    const badgeCreated = allTasks.filter(t => (t.creatorId === user.employeeId || (!t.creatorId && user.role === 'admin')) && t.status !== 'completed').length;
    const badgeReview = allTasks.filter(t => t.approverId === user.employeeId && t.status === 'review').length;
    const badgeOverdue = allTasks.filter(t => t.status !== 'completed' && t.dueDate && new Date(t.dueDate) < now).length;

    const renderBadge = (count, color = 'var(--color-danger)') => count > 0 ? `<span class="tsb-badge" style="background:${color};color:#fff;border-radius:10px;padding:2px 6px;font-size:0.65rem;font-weight:700;margin-left:auto;">${count > 99 ? '99+' : count}</span>` : '';

    return `
      <div class="tasks-layout" style="display: flex; gap: 0px; height: calc(100vh - 75px); overflow: hidden; margin: -20px; background: var(--color-bg);">
        <!-- LEFT INNER SIDEBAR (LARK SPACE DIALOG) -->
        <aside class="tasks-sidebar" id="tasks-sidebar-panel" style="width: ${this._getSidebarWidth()}px; min-width: 52px; max-width: 480px; background: var(--color-card-bg); border-right: 1px solid var(--color-border); padding: 14px 4px 14px 8px; display: flex; flex-direction: column; gap: 16px; overflow-y: auto; overflow-x: hidden; height: 100%; flex-shrink: 0; position: relative;">

          <!-- My Space section -->
          <div>
            <div class="tsb-section-title" style="font-size: 0.68rem; font-weight: 700; color: var(--color-text-tertiary); margin-bottom: 6px; letter-spacing: 0.6px; text-transform: uppercase; padding: 0 6px; white-space: nowrap; overflow: hidden;">KHÔNG GIAN CỦA TÔI</div>
            <div style="display: flex; flex-direction: column; gap: 2px;">
              <button class="btn-sidebar-filter ${this._currentSidebarFilter === 'assigned_to_me' ? 'active' : ''}" data-filter="assigned_to_me" title="Việc giao cho tôi">
                <i data-lucide="inbox" class="tsb-icon" style="width:16px;height:16px;flex-shrink:0;"></i><span class="tsb-label">Việc giao cho tôi</span>
                ${renderBadge(badgeAssigned, 'var(--color-accent)')}
              </button>
              <button class="btn-sidebar-filter ${this._currentSidebarFilter === 'created_by_me' ? 'active' : ''}" data-filter="created_by_me" title="Việc tôi đã giao">
                <i data-lucide="send" class="tsb-icon" style="width:16px;height:16px;flex-shrink:0;"></i><span class="tsb-label">Việc tôi đã giao</span>
                ${renderBadge(badgeCreated, 'var(--color-text-secondary)')}
              </button>
              <button class="btn-sidebar-filter ${this._currentSidebarFilter === 'review_by_me' ? 'active' : ''}" data-filter="review_by_me" title="Việc cần tôi duyệt">
                <i data-lucide="clipboard-check" class="tsb-icon" style="width:16px;height:16px;flex-shrink:0;"></i><span class="tsb-label">Việc cần tôi duyệt</span>
                ${renderBadge(badgeReview, 'var(--color-warning)')}
              </button>
              <button class="btn-sidebar-filter ${this._currentSidebarFilter === 'following' ? 'active' : ''}" data-filter="following" title="Việc tôi theo dõi">
                <i data-lucide="eye" class="tsb-icon" style="width:16px;height:16px;flex-shrink:0;"></i><span class="tsb-label">Việc tôi theo dõi</span>
              </button>
              <button class="btn-sidebar-filter ${this._currentSidebarFilter === 'important_tasks' ? 'active' : ''}" data-filter="important_tasks" title="Việc quan trọng">
                <i data-lucide="alert-circle" class="tsb-icon" style="width:16px;height:16px;flex-shrink:0;color:var(--color-danger);"></i><span class="tsb-label">Việc quan trọng</span>
              </button>
              <button class="btn-sidebar-filter ${this._currentSidebarFilter === 'overdue_tasks' ? 'active' : ''}" data-filter="overdue_tasks" title="Việc quá hạn">
                <i data-lucide="clock" class="tsb-icon" style="width:16px;height:16px;flex-shrink:0;color:var(--color-danger);"></i><span class="tsb-label">Việc quá hạn</span>
                ${renderBadge(badgeOverdue, 'var(--color-danger)')}
              </button>
              <button class="btn-sidebar-filter ${this._currentSidebarFilter === 'completed_tasks' ? 'active' : ''}" data-filter="completed_tasks" title="Việc đã hoàn thành">
                <i data-lucide="check-circle-2" class="tsb-icon" style="width:16px;height:16px;flex-shrink:0;color:var(--color-success);"></i><span class="tsb-label">Việc đã hoàn thành</span>
              </button>
            </div>
          </div>

          <!-- Projects section -->
          <div>
            <div class="tsb-section-title" style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 6px; padding: 0 6px;">
              <span style="font-size: 0.68rem; font-weight: 700; color: var(--color-text-tertiary); letter-spacing: 0.6px; text-transform: uppercase; white-space:nowrap; overflow:hidden;">DỰ ÁN</span>
              ${ASMS.Auth.canEdit('operations') ? `<button class="btn btn--icon btn--ghost" id="btn-add-project" style="width:18px;height:18px;padding:0;flex-shrink:0;" title="Tạo dự án mới">
                <i data-lucide="plus" style="width:12px;height:12px;"></i>
              </button>` : ''}
            </div>
            <div style="display: flex; flex-direction: column; gap: 2px;">
              <button class="btn-sidebar-filter ${this._currentSidebarFilter === 'project_progress' ? 'active' : ''}" data-filter="project_progress" title="Báo cáo tiến độ dự án">
                <i data-lucide="trending-up" class="tsb-icon" style="width:16px;height:16px;flex-shrink:0;color:var(--color-success)"></i><span class="tsb-label">Báo cáo tiến độ</span>
              </button>
              <button class="btn-sidebar-filter ${this._currentSidebarFilter === 'all_tasks' ? 'active' : ''}" data-filter="all_tasks" title="Tất cả công việc">
                <i data-lucide="layers" class="tsb-icon" style="width:16px;height:16px;flex-shrink:0;"></i><span class="tsb-label">Tất cả công việc</span>
              </button>
              <div id="projects-list-container" style="display:flex;flex-direction:column;gap:2px;">
                ${this._renderProjectsSidebarList()}
              </div>
            </div>
          </div>

          <!-- Performance section -->
          <div style="margin-top: auto;">
            <div class="tsb-section-title" style="font-size: 0.68rem; font-weight: 700; color: var(--color-text-tertiary); margin-bottom: 6px; letter-spacing: 0.6px; text-transform: uppercase; padding: 0 6px; white-space:nowrap; overflow:hidden;">PHÂN TÍCH</div>
            <button class="btn-sidebar-filter ${this._currentSidebarFilter === 'performance' ? 'active' : ''}" data-filter="performance" title="Báo cáo hiệu suất">
              <i data-lucide="bar-chart-2" class="tsb-icon" style="width:16px;height:16px;flex-shrink:0;color:var(--color-accent);"></i><span class="tsb-label">Báo cáo hiệu suất</span>
            </button>
            <button class="btn-sidebar-filter ${this._currentSidebarFilter === 'workload' ? 'active' : ''}" data-filter="workload" title="Cân tải công việc">
              <i data-lucide="gauge" class="tsb-icon" style="width:16px;height:16px;flex-shrink:0;color:var(--color-warning);"></i><span class="tsb-label">Cân tải công việc</span>
            </button>
          </div>
        </aside>

        <!-- RESIZE HANDLE for tasks sidebar -->
        <div id="tasks-sidebar-resizer" style="width: 5px; cursor: col-resize; background: transparent; flex-shrink: 0; position: relative; z-index: 10; transition: background 0.15s;"
          onmouseenter="this.style.background='var(--color-accent)'"
          onmouseleave="this.style.background='transparent'">
        </div>

        <!-- RIGHT CONTENT AREA (shrinks when slide panel open) -->
        <main class="tasks-body" id="tasks-body-main" style="flex: 1; display: flex; flex-direction: column; height: 100%; overflow: hidden; background: var(--color-bg); transition: margin-right 0.3s ease; min-width: 0;">
          ${this._renderMainContent()}
        </main>
      </div>

      <!-- SLIDE DETAIL PANEL (fixed, slides from right) -->
      <div id="task-slide-panel-backdrop"></div>
      <div id="task-slide-panel">
        <div class="sp-header">
          <div style="display:flex;align-items:center;gap:8px;">
            <button id="sp-close-btn" style="background:none;border:none;cursor:pointer;padding:4px;border-radius:5px;color:var(--color-text-secondary);display:flex;align-items:center;">
              <i data-lucide="x" style="width:18px;height:18px;"></i>
            </button>
            <span id="sp-task-id" style="font-size:0.75rem;color:var(--color-text-tertiary);font-weight:600;"></span>
          </div>
          <div style="display:flex;gap:6px;">
            <button id="sp-open-full-btn" title="Mở toàn màn hình" style="background:none;border:1px solid var(--color-border);border-radius:5px;padding:4px 8px;cursor:pointer;font-size:0.72rem;color:var(--color-text-secondary);display:flex;align-items:center;gap:4px;">
              <i data-lucide="maximize-2" style="width:12px;height:12px;"></i> Toàn màn hình
            </button>
          </div>
        </div>
        <div class="sp-body" id="sp-body-content">
          <!-- Filled dynamically -->
        </div>
      </div>

      <!-- STYLES FOR THE LARK TASK WORKSPACE -->
      <style>
        /* ── Slide Detail Panel ── */
        #task-slide-panel {
          position: fixed; top: 0; right: -520px; width: 520px; height: 100vh;
          background: var(--color-card-bg); border-left: 1px solid var(--color-border);
          z-index: 800; display: flex; flex-direction: column;
          box-shadow: -4px 0 24px rgba(0,0,0,0.15);
          transition: right 0.3s cubic-bezier(0.4,0,0.2,1);
          overflow: hidden;
        }
        #task-slide-panel.open { right: 0; }
        #task-slide-panel .sp-header {
          display: flex; align-items: center; justify-content: space-between;
          padding: 14px 18px; border-bottom: 1px solid var(--color-border);
          background: var(--color-bg-tertiary); flex-shrink: 0;
        }
        #task-slide-panel .sp-body { flex: 1; overflow-y: auto; padding: 0; }
        #task-slide-panel-backdrop {
          display: none; position: fixed; inset: 0; z-index: 799;
          background: rgba(0,0,0,0.15);
        }
        #task-slide-panel-backdrop.open { display: block; }

        /* ── Section headers in project view ── */
        .section-header {
          display: flex; align-items: center; gap: 8px;
          padding: 10px 15px; cursor: pointer;
          border-radius: 6px; margin: 4px 0;
          font-weight: 700; font-size: 0.82rem;
          user-select: none;
        }
        .section-header:hover { background: var(--color-bg-hover); }
        .section-dot { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }
        .section-add-btn {
          margin-left: auto; padding: 2px 8px; border: 1px dashed var(--color-border);
          background: none; border-radius: 5px; font-size: 0.72rem; cursor: pointer;
          color: var(--color-text-tertiary); display: flex; align-items: center; gap: 3px;
        }
        .section-add-btn:hover { border-color: var(--color-accent); color: var(--color-accent); }
        .col-header-cell:hover { background: var(--color-bg-hover); }
        .col-filter-btn:hover { background: var(--color-border-light) !important; color: var(--color-accent) !important; }
        .col-label:hover { text-decoration: underline dotted; }
        .cf-item-label:hover { background: var(--color-bg-hover); }
        .col-resizer {
          position: absolute;
          right: 0; top: 0; bottom: 0;
          width: 4px;
          cursor: col-resize;
          background: transparent;
          transition: background 0.15s;
          z-index: 1;
        }
        .col-resizer:hover, .col-resizer:active {
          background: var(--color-accent);
        }
        .resizable-th { position: relative; }
        #tasks-list-table td { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
        /* Task completion circle (Lark-style) */
        .task-complete-btn {
          width: 17px; height: 17px; border-radius: 50%;
          border: 2px solid #94a3b8;
          background: transparent;
          cursor: pointer; flex-shrink: 0;
          display: inline-flex; align-items: center; justify-content: center;
          transition: border-color 0.18s, background 0.18s, transform 0.15s;
          padding: 0; line-height: 1; vertical-align: middle;
        }
        .task-complete-btn:hover { border-color: var(--color-accent); background: rgba(99,102,241,0.12); transform: scale(1.12); }
        .task-complete-btn.is-done { border-color: #22c55e; background: #22c55e; }
        .task-complete-btn.is-done:hover { border-color: #22c55e; background: #22c55e; }
        .task-complete-btn.is-review { border-color: #f59e0b; background: #f59e0b; }
        .task-complete-btn.is-review:hover { border-color: #f59e0b; background: #f59e0b; }
        .task-complete-btn.completing { animation: completeCircle 0.25s ease; }
        @keyframes completeCircle {
          0% { transform: scale(1); }
          50% { transform: scale(1.35); }
          100% { transform: scale(1); }
        }
        .btn-sidebar-filter {
          display: flex;
          align-items: center;
          justify-content: flex-start;
          gap: 8px;
          width: 100%;
          padding: 7px 8px;
          background: transparent;
          border: none;
          border-radius: 6px;
          color: var(--color-text-secondary);
          font-size: 0.82rem;
          font-weight: 500;
          text-align: left;
          cursor: pointer;
          transition: all 0.15s ease;
          white-space: nowrap;
          overflow: hidden;
        }
        .btn-sidebar-filter:hover {
          background: var(--color-border-light);
          color: var(--color-text);
        }
        .btn-sidebar-filter.active {
          background: var(--color-accent-bg);
          color: var(--color-accent);
          font-weight: 600;
        }
        .btn-sidebar-filter .tsb-icon { opacity: 0.85; }
        .btn-sidebar-filter .tsb-label { overflow: hidden; text-overflow: ellipsis; }

        /* ── Compact mode (narrow sidebar) ── */
        .tasks-sidebar--compact .tsb-label { display: none; }
        .tasks-sidebar--compact .tsb-section-title { visibility: hidden; height: 4px; margin: 0; padding: 0; overflow: hidden; }
        .tasks-sidebar--compact .btn-sidebar-filter {
          justify-content: center;
          padding: 8px;
          border-radius: 8px;
        }
        .tasks-sidebar--compact #btn-add-project { display: none; }
        .tab-tasks-btn {
          padding: 8px 16px;
          background: transparent;
          border: none;
          border-bottom: 2px solid transparent;
          font-size: 0.9rem;
          font-weight: 600;
          color: var(--color-text-secondary);
          cursor: pointer;
          transition: all 0.2s ease;
        }
        .tab-tasks-btn:hover {
          color: var(--color-text);
        }
        .tab-tasks-btn.active {
          color: var(--color-accent);
          border-bottom-color: var(--color-accent);
        }
        .kanban-column__body--drag-over {
          background: var(--color-border-light) !important;
          border: 2px dashed var(--color-accent) !important;
          border-radius: 6px;
        }
        .row--overdue {
          background: rgba(248, 81, 73, 0.05) !important;
        }
        .row--overdue td {
          color: var(--color-danger) !important;
        }
        .subtasks-list-item {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 6px 5px;
          border-radius: 6px;
          transition: background 0.15s;
        }
        .subtasks-list-item:hover {
          background: var(--color-bg);
        }
        .subtasks-list-item:hover .btn-subtask-delete {
          opacity: 1 !important;
        }
        .comment-item {
          display: flex;
          gap: 10px;
          padding: 10px;
          border-radius: 6px;
          background: var(--color-bg);
          border: 1px solid var(--color-border-light);
        }
        .comment-item-chat img { cursor: zoom-in; }
        #modal-pending-atts, #sp-pending-atts { padding-bottom: 6px; }
        #modal-link-form, #sp-link-form { display: none; }
        #modal-link-form input:focus, #sp-link-form input:focus { outline: none; }

        /* ── Project tree in sidebar ── */
        .proj-tree-row {
          display: flex;
          align-items: center;
          gap: 2px;
          border-radius: 6px;
          transition: background 0.1s;
        }
        .proj-tree-row:hover { background: var(--color-border-light); }
        .proj-tree-row--active { background: var(--color-accent-bg); }
        .proj-tree-row--active:hover { background: var(--color-accent-bg); }
        .proj-filter-btn {
          padding: 5px 4px !important;
          min-width: 0;
          background: transparent !important;
          border-radius: 4px;
        }
        .proj-filter-btn:hover { background: transparent !important; }
        .proj-filter-btn.active { background: transparent !important; color: var(--color-accent); font-weight: 600; }
        .proj-chevron-btn {
          background: none;
          border: none;
          cursor: pointer;
          padding: 2px 3px;
          border-radius: 3px;
          color: var(--color-text-tertiary);
          display: flex;
          align-items: center;
          flex-shrink: 0;
          transition: background 0.1s;
          height: 20px;
        }
        .proj-chevron-btn:hover { background: var(--color-bg-hover); color: var(--color-text); }
        .proj-row-actions {
          display: flex;
          gap: 1px;
          opacity: 0;
          transition: opacity 0.12s;
          flex-shrink: 0;
          margin-right: 2px;
        }
        .proj-tree-row:hover .proj-row-actions,
        .proj-tree-row--active .proj-row-actions { opacity: 1; }
        .proj-dots-btn, .proj-addchild-btn {
          background: none;
          border: none;
          cursor: pointer;
          padding: 2px 4px;
          border-radius: 4px;
          color: var(--color-text-tertiary);
          display: flex;
          align-items: center;
          transition: background 0.1s, color 0.1s;
          height: 20px;
        }
        .proj-dots-btn:hover, .proj-addchild-btn:hover {
          background: var(--color-bg-hover);
          color: var(--color-accent);
        }
        .proj-tree-children { margin-top: 1px; }
        /* ── Folder nhóm danh mục (Khách hàng / Dự án Chung / Nội bộ) ── */
        .proj-group-label {
          font-size: 0.7rem;
          font-weight: 700;
          letter-spacing: 0.3px;
          text-transform: uppercase;
          color: var(--color-text-secondary);
          cursor: default;
        }
        .proj-group-label--cust {
          font-weight: 600;
          letter-spacing: 0;
          text-transform: none;
          font-size: 0.8rem;
          color: var(--color-text);
        }
        .proj-group-count {
          flex-shrink: 0;
          font-size: 0.66rem;
          font-weight: 600;
          color: var(--color-text-tertiary);
          background: var(--color-border-light);
          border-radius: 9px;
          padding: 0 7px;
          line-height: 16px;
          min-width: 16px;
          text-align: center;
        }
        .tasks-sidebar--compact .proj-group-count { display: none; }
        /* Compact mode: hide actions & chevron text */
        .tasks-sidebar--compact .proj-row-actions { display: none; }
        .tasks-sidebar--compact .proj-chevron-btn { display: none; }
        .tasks-sidebar--compact .proj-tree-row { padding-left: 4px !important; }

        /* ── Tasks list table: monochromatic, no column borders ── */
        #tasks-list-table {
          border-collapse: collapse;
        }
        #tasks-list-table thead th {
          border-right: none;
          border-left: none;
          background: var(--color-bg-tertiary);
          border-bottom: 1px solid var(--color-border-light) !important;
        }
        #tasks-list-table tbody td {
          border-right: none;
          border-left: none;
        }
        /* Remove zebra stripe inside this table */
        #tasks-list-table tbody tr:nth-child(even) {
          background: none !important;
        }
        /* Row divider: very subtle */
        #tasks-list-table tbody tr {
          border-bottom: none !important;
        }
        #tasks-list-table tbody td {
          border-bottom: 1px solid var(--color-border-light);
        }
        /* Hover row highlight */
        #tasks-list-table tbody tr:hover td {
          background: var(--color-bg-hover);
        }
        /* overdue row override */
        .row--overdue td {
          background: rgba(248, 81, 73, 0.04) !important;
        }
        #tasks-list-table tbody tr.row--overdue:hover td {
          background: rgba(248, 81, 73, 0.09) !important;
        }
        /* Column resizer: only show on th hover, not always */
        #tasks-list-table .col-resizer,
        #proj-tasks-table .col-resizer {
          background: transparent;
          width: 3px;
        }
        #tasks-list-table th.resizable-th:hover .col-resizer,
        #proj-tasks-table th.resizable-th:hover .col-resizer {
          background: var(--color-border);
        }
        /* Drag indicator: accent line stays on drop target */
      </style>
    `;
  },

  _getColWidth(colId, defaultW) {
    return parseInt(localStorage.getItem('tasks_col_' + colId) || defaultW, 10);
  },

  _getColDefs() {
    return [
      { id: 'project',     label: 'Dự án',           icon: 'folder',        defaultOn: true,  w: 130 },
      { id: 'customer',    label: 'Khách hàng',       icon: 'building-2',    defaultOn: true,  w: 140 },
      { id: 'assignee',    label: 'Phụ trách',        icon: 'user',          defaultOn: true,  w: 120 },
      { id: 'approver',    label: 'Người duyệt',      icon: 'shield-check',  defaultOn: false, w: 120 },
      { id: 'priority',    label: 'Ưu tiên',          icon: 'flag',          defaultOn: true,  w: 90  },
      { id: 'status',      label: 'Trạng thái',       icon: 'circle-dot',    defaultOn: true,  w: 110 },
      { id: 'subtasks',    label: 'CV con',           icon: 'check-square',  defaultOn: true,  w: 90  },
      { id: 'progress',    label: 'Tiến độ',          icon: 'bar-chart-2',   defaultOn: true,  w: 120 },
      { id: 'startDate',   label: 'Ngày bắt đầu',     icon: 'calendar',      defaultOn: false, w: 120 },
      { id: 'dueDate',     label: 'Hạn chót',         icon: 'clock',         defaultOn: true,  w: 110 },
      { id: 'estimated',   label: 'Dự kiến (h)',       icon: 'timer',         defaultOn: false, w: 100 },
      { id: 'actual',      label: 'Thực tế (h)',       icon: 'activity',      defaultOn: false, w: 100 },
      { id: 'createdAt',   label: 'Ngày tạo',          icon: 'calendar-plus', defaultOn: false, w: 110 },
      { id: 'completedAt', label: 'Hoàn thành lúc',    icon: 'check-circle',  defaultOn: false, w: 130 },
    ];
  },

  _getVisibleCols() {
    const saved = localStorage.getItem('tasks_visible_cols');
    if (saved) {
      try { return new Set(JSON.parse(saved)); } catch(e) {}
    }
    return new Set(this._getColDefs().filter(c => c.defaultOn).map(c => c.id));
  },

  _setColVisible(colId, visible) {
    const vis = this._getVisibleCols();
    if (visible) vis.add(colId); else vis.delete(colId);
    localStorage.setItem('tasks_visible_cols', JSON.stringify([...vis]));
  },

  _getColOrder() {
    const saved = localStorage.getItem('tasks_col_order');
    if (saved) { try { return JSON.parse(saved); } catch(e) {} }
    return this._getColDefs().map(c => c.id);
  },

  _setColOrder(order) {
    localStorage.setItem('tasks_col_order', JSON.stringify(order));
  },

  _initColResize() {
    const table = document.getElementById('tasks-list-table');
    if (!table) return;
    const handles = table.querySelectorAll('.col-resizer');
    handles.forEach(handle => {
      handle.addEventListener('mousedown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const th = handle.closest('th');
        const colId = th.dataset.col;
        const col = document.getElementById(colId);
        if (!col) return;
        const startX = e.clientX;
        const startW = col.offsetWidth;

        document.body.style.cursor = 'col-resize';
        document.body.style.userSelect = 'none';
        handle.style.background = 'var(--color-accent)';

        const onMove = (e) => {
          const newW = Math.max(50, startW + e.clientX - startX);
          col.style.width = newW + 'px';
        };
        const onUp = () => {
          const finalW = parseInt(col.style.width, 10);
          localStorage.setItem('tasks_col_' + colId, finalW);
          document.body.style.cursor = '';
          document.body.style.userSelect = '';
          handle.style.background = '';
          document.removeEventListener('mousemove', onMove);
          document.removeEventListener('mouseup', onUp);
        };
        document.addEventListener('mousemove', onMove);
        document.addEventListener('mouseup', onUp);
      });
    });
  },

  _initColDrag() {
    const table = document.getElementById('tasks-list-table');
    if (!table) return;

    let dragColId  = null;
    let overColId  = null;
    let overBefore = true; // drop before or after target

    const clearIndicators = () => {
      table.querySelectorAll('th[data-order-col]').forEach(h => {
        h.style.borderLeft  = '';
        h.style.borderRight = '';
        h.style.background  = '';
      });
    };

    table.querySelectorAll('th[data-order-col]').forEach(th => {
      // Prevent resize-handle from starting a drag
      th.querySelector('.col-resizer')?.addEventListener('mousedown', e => e.stopPropagation());
      th.querySelector('.col-filter-btn')?.addEventListener('mousedown', e => e.stopPropagation());

      th.addEventListener('dragstart', e => {
        dragColId = th.dataset.orderCol;
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', dragColId);
        setTimeout(() => { th.style.opacity = '0.4'; }, 0);
      });

      th.addEventListener('dragend', () => {
        th.style.opacity = '';
        clearIndicators();
        dragColId = null; overColId = null;
      });

      th.addEventListener('dragover', e => {
        if (!dragColId || th.dataset.orderCol === dragColId) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        overColId  = th.dataset.orderCol;
        const rect = th.getBoundingClientRect();
        overBefore = e.clientX < rect.left + rect.width / 2;
        clearIndicators();
        if (overBefore) {
          th.style.borderLeft = '2px solid var(--color-accent)';
        } else {
          th.style.borderRight = '2px solid var(--color-accent)';
        }
        th.style.background = 'var(--color-accent-bg)';
      });

      th.addEventListener('dragleave', e => {
        if (!th.contains(e.relatedTarget)) {
          th.style.borderLeft = th.style.borderRight = th.style.background = '';
        }
      });

      th.addEventListener('drop', e => {
        e.preventDefault();
        if (!dragColId || !overColId || dragColId === overColId) { clearIndicators(); return; }

        const order = this._getColOrder();
        // Ensure all defined col ids are in the order array
        this._getColDefs().forEach(c => { if (!order.includes(c.id)) order.push(c.id); });

        const fromIdx = order.indexOf(dragColId);
        let   toIdx   = order.indexOf(overColId);
        if (fromIdx === -1 || toIdx === -1) { clearIndicators(); return; }

        order.splice(fromIdx, 1);
        toIdx = order.indexOf(overColId); // recalc after splice
        const insertAt = overBefore ? toIdx : toIdx + 1;
        order.splice(insertAt, 0, dragColId);

        this._setColOrder(order);
        clearIndicators();

        // Refresh table only
        const container = document.getElementById('tasks-data-container');
        if (container) {
          container.innerHTML = this._renderListView();
          if (window.lucide) lucide.createIcons();
          this._initColResize();
          this._initColDrag();
        }
      });
    });
  },

  _initProjColResize() {
    const table = document.getElementById('proj-tasks-table');
    if (!table) return;
    table.querySelectorAll('.col-resizer').forEach(handle => {
      handle.addEventListener('mousedown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const th = handle.closest('th');
        const colId = th.dataset.col;
        const col = document.getElementById(colId);
        if (!col) return;
        const startX = e.clientX;
        const startW = col.offsetWidth;
        document.body.style.cursor = 'col-resize';
        document.body.style.userSelect = 'none';
        handle.style.background = 'var(--color-accent)';
        const onMove = (ev) => {
          col.style.width = Math.max(50, startW + ev.clientX - startX) + 'px';
        };
        const onUp = () => {
          localStorage.setItem('tasks_col_' + colId, parseInt(col.style.width, 10));
          document.body.style.cursor = '';
          document.body.style.userSelect = '';
          handle.style.background = '';
          document.removeEventListener('mousemove', onMove);
          document.removeEventListener('mouseup', onUp);
        };
        document.addEventListener('mousemove', onMove);
        document.addEventListener('mouseup', onUp);
      });
    });
  },

  _initProjColDrag() {
    const table = document.getElementById('proj-tasks-table');
    if (!table) return;
    let dragColId = null, overColId = null, overBefore = true;
    const clearInd = () => table.querySelectorAll('th[data-order-col]').forEach(h => {
      h.style.borderLeft = h.style.borderRight = h.style.background = '';
    });
    table.querySelectorAll('th[data-order-col]').forEach(th => {
      th.querySelector('.col-resizer')?.addEventListener('mousedown', e => e.stopPropagation());
      th.addEventListener('dragstart', e => {
        dragColId = th.dataset.orderCol;
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', dragColId);
        setTimeout(() => { th.style.opacity = '0.4'; }, 0);
      });
      th.addEventListener('dragend', () => {
        th.style.opacity = '';
        clearInd();
        dragColId = overColId = null;
      });
      th.addEventListener('dragover', e => {
        if (!dragColId || th.dataset.orderCol === dragColId) return;
        e.preventDefault();
        overColId  = th.dataset.orderCol;
        const rect = th.getBoundingClientRect();
        overBefore = e.clientX < rect.left + rect.width / 2;
        clearInd();
        th.style[overBefore ? 'borderLeft' : 'borderRight'] = '2px solid var(--color-accent)';
        th.style.background = 'var(--color-accent-bg)';
      });
      th.addEventListener('dragleave', e => {
        if (!th.contains(e.relatedTarget)) {
          th.style.borderLeft = th.style.borderRight = th.style.background = '';
        }
      });
      th.addEventListener('drop', e => {
        e.preventDefault();
        if (!dragColId || !overColId || dragColId === overColId) { clearInd(); return; }
        const order = this._getColOrder();
        this._getColDefs().forEach(c => { if (!order.includes(c.id)) order.push(c.id); });
        const fi = order.indexOf(dragColId);
        let ti = order.indexOf(overColId);
        if (fi === -1 || ti === -1) { clearInd(); return; }
        order.splice(fi, 1);
        ti = order.indexOf(overColId);
        order.splice(overBefore ? ti : ti + 1, 0, dragColId);
        this._setColOrder(order);
        clearInd();
        this._reRenderPage();
      });
    });
  },

  // Render a column header <th> with filter icon + resize handle
  _renderColHeader(colId, label, filterKey, hasFilter, sortKey, extraAttrs = '') {
    const isFiltered = filterKey && this._colFilters[filterKey] && this._colFilters[filterKey].size > 0;
    const isSorted = sortKey && this._sortField === sortKey;
    const sortArrow = isSorted ? (this._sortDir === 'asc' ? ' ↑' : ' ↓') : '';
    const filterDot = isFiltered ? `<span style="display:inline-block;width:6px;height:6px;border-radius:50%;background:var(--color-accent);margin-left:3px;vertical-align:middle;"></span>` : '';
    return `
      <th data-col="${colId}" data-filter-key="${filterKey||''}" data-sort-key="${sortKey||''}"
          class="resizable-th col-header-cell"
          style="padding:8px 10px; position:relative; white-space:nowrap; user-select:none; cursor:default;"
          ${extraAttrs}>
        <div style="display:flex; align-items:center; gap:4px;">
          ${extraAttrs.includes('draggable') ? `<span class="col-drag-handle" title="Kéo để sắp xếp" style="cursor:grab;color:var(--color-text-tertiary);font-size:0.85rem;padding-right:2px;flex-shrink:0;line-height:1;">⠿</span>` : ''}
          <span class="col-label" style="${sortKey ? 'cursor:pointer;' : ''}">${label}${sortArrow}</span>
          ${filterDot}
          ${hasFilter ? `<button class="col-filter-btn" data-filter-col="${filterKey}" title="Lọc" style="
            margin-left:auto; background:none; border:none; cursor:pointer; padding:1px 3px; border-radius:3px;
            color:${isFiltered ? 'var(--color-accent)' : 'var(--color-text-tertiary)'}; font-size:0.8rem; line-height:1;
          ">▼</button>` : ''}
        </div>
        <span class="col-resizer"></span>
      </th>`;
  },

  // Build & show the filter dropdown for a column
  _showColFilterDropdown(filterKey, anchorEl) {
    // Close any existing
    document.getElementById('col-filter-dropdown')?.remove();
    if (this._openFilterCol === filterKey) { this._openFilterCol = null; return; }
    this._openFilterCol = filterKey;

    const tasks = this._getAllTasksForFilter();
    const current = this._colFilters[filterKey] || new Set();

    // Get unique values for this column
    const valMap = {};
    tasks.forEach(t => {
      let val = '', label = '';
      const emp  = ASMS.Store.getAll('employees').find(e => e.id === t.assigneeId);
      const cust = ASMS.Store.getAll('customers').find(c => c.id === t.customerId);
      const proj = ASMS.Store.getAll('projects').find(p => p.id === t.projectId);
      if (filterKey === 'status')   { val = t.status||''; label = {pending:'Chờ làm',in_progress:'Đang làm',review:'Chờ duyệt',completed:'Hoàn thành',overdue:'Trễ hạn'}[val]||val; }
      else if (filterKey === 'priority') { val = t.priority||''; label = {high:'Cao',medium:'Trung bình',low:'Thấp'}[val]||val; }
      else if (filterKey === 'assignee') { val = t.assigneeId||''; label = emp ? emp.fullName : '(Chưa giao)'; }
      else if (filterKey === 'customer') { val = t.customerId||''; label = cust ? (cust.companyName||cust.name) : '(Không có)'; }
      else if (filterKey === 'project')  { val = t.projectId||'';  label = proj ? proj.name : '(Không có)'; }
      else if (filterKey === 'title')    { val = t.title||''; label = val; }
      else if (filterKey === 'dueDate')  { val = t.dueDate ? t.dueDate.substring(0,10) : ''; label = val || '(Chưa có)'; }
      if (val !== undefined) valMap[val] = label || val;
    });

    const isText = filterKey === 'title';
    const searchVal = isText && current.size === 1 ? [...current][0] : '';

    const rect = anchorEl.getBoundingClientRect();
    const dd = document.createElement('div');
    dd.id = 'col-filter-dropdown';
    dd.style.cssText = `position:fixed; z-index:9999; background:var(--color-card-bg); border:1px solid var(--color-border);
      border-radius:8px; box-shadow:0 4px 20px rgba(0,0,0,0.2); min-width:200px; max-width:280px;
      top:${rect.bottom + 4}px; left:${rect.left}px; font-size:0.85rem; overflow:hidden;`;

    const sortBlock = `
      <div style="padding:8px; border-bottom:1px solid var(--color-border-light);">
        <button class="cf-sort-btn" data-dir="asc" style="width:100%;text-align:left;padding:5px 8px;background:none;border:none;cursor:pointer;border-radius:4px;color:var(--color-text);">
          ↑ Sắp xếp tăng dần (A → Z)
        </button>
        <button class="cf-sort-btn" data-dir="desc" style="width:100%;text-align:left;padding:5px 8px;background:none;border:none;cursor:pointer;border-radius:4px;color:var(--color-text);">
          ↓ Sắp xếp giảm dần (Z → A)
        </button>
      </div>`;

    let filterBlock = '';
    if (isText) {
      filterBlock = `
        <div style="padding:8px;">
          <input id="cf-text-search" type="text" placeholder="Tìm kiếm..." value="${ASMS.Utils.escapeHtml(searchVal)}"
            style="width:100%;padding:5px 8px;border:1px solid var(--color-border);border-radius:4px;background:var(--color-bg);color:var(--color-text);font-size:0.8rem;box-sizing:border-box;">
        </div>`;
    } else {
      const items = Object.entries(valMap).map(([v, l]) => `
        <label style="display:flex;align-items:center;gap:6px;padding:4px 8px;cursor:pointer;border-radius:4px;" class="cf-item-label">
          <input type="checkbox" class="cf-checkbox" value="${ASMS.Utils.escapeHtml(v)}" ${current.has(v) ? 'checked' : ''}
            style="width:13px;height:13px;cursor:pointer;">
          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${ASMS.Utils.escapeHtml(l)}</span>
        </label>`).join('');
      filterBlock = `
        <div style="padding:6px 8px; border-bottom:1px solid var(--color-border-light);">
          <input id="cf-item-search" type="text" placeholder="Tìm trong danh sách..."
            style="width:100%;padding:4px 7px;border:1px solid var(--color-border);border-radius:4px;background:var(--color-bg);color:var(--color-text);font-size:0.78rem;box-sizing:border-box;">
        </div>
        <div style="max-height:200px;overflow-y:auto;padding:4px 0;" id="cf-items-list">
          <label style="display:flex;align-items:center;gap:6px;padding:4px 8px;cursor:pointer;font-weight:600;" class="cf-item-label">
            <input type="checkbox" id="cf-check-all" ${current.size===0?'checked':''} style="width:13px;height:13px;cursor:pointer;">
            <span>(Chọn tất cả)</span>
          </label>
          ${items}
        </div>`;
    }

    dd.innerHTML = sortBlock + filterBlock + `
      <div style="padding:8px; border-top:1px solid var(--color-border-light); display:flex; gap:6px; justify-content:flex-end;">
        <button id="cf-btn-clear" style="padding:4px 10px;border:1px solid var(--color-border);background:none;border-radius:4px;cursor:pointer;color:var(--color-text);font-size:0.78rem;">Xóa lọc</button>
        <button id="cf-btn-apply" style="padding:4px 10px;background:var(--color-accent);border:none;border-radius:4px;cursor:pointer;color:#fff;font-size:0.78rem;">Áp dụng</button>
      </div>`;

    document.body.appendChild(dd);

    // Sort buttons
    dd.querySelectorAll('.cf-sort-btn').forEach(btn => {
      btn.addEventListener('mouseenter', () => btn.style.background = 'var(--color-bg-hover)');
      btn.addEventListener('mouseleave', () => btn.style.background = 'none');
      btn.addEventListener('click', () => {
        this._sortField = filterKey === 'title' ? 'title' : filterKey === 'dueDate' ? 'dueDate' : filterKey;
        this._sortDir = btn.dataset.dir;
        dd.remove(); this._openFilterCol = null;
        this._refreshDataContainer();
      });
    });

    // Check-all
    const checkAll = dd.querySelector('#cf-check-all');
    if (checkAll) {
      checkAll.addEventListener('change', () => {
        dd.querySelectorAll('.cf-checkbox').forEach(cb => cb.checked = checkAll.checked);
      });
      dd.querySelectorAll('.cf-checkbox').forEach(cb => {
        cb.addEventListener('change', () => {
          const allChecked = [...dd.querySelectorAll('.cf-checkbox')].every(c => c.checked);
          checkAll.checked = allChecked;
        });
      });
    }

    // Item search filter
    const itemSearch = dd.querySelector('#cf-item-search');
    if (itemSearch) {
      itemSearch.addEventListener('input', () => {
        const q = itemSearch.value.toLowerCase();
        dd.querySelectorAll('.cf-item-label').forEach(lbl => {
          const txt = lbl.textContent.toLowerCase();
          lbl.style.display = txt.includes(q) || lbl.querySelector('#cf-check-all') ? '' : 'none';
        });
      });
    }

    // Apply
    dd.querySelector('#cf-btn-apply').addEventListener('click', () => {
      if (isText) {
        const v = dd.querySelector('#cf-text-search').value.trim();
        this._colFilters[filterKey] = v ? new Set([v]) : new Set();
      } else {
        const checked = [...dd.querySelectorAll('.cf-checkbox:checked')].map(c => c.value);
        const allVals = [...dd.querySelectorAll('.cf-checkbox')].map(c => c.value);
        this._colFilters[filterKey] = checked.length === allVals.length ? new Set() : new Set(checked);
      }
      dd.remove(); this._openFilterCol = null;
      this._refreshDataContainer();
    });

    // Clear
    dd.querySelector('#cf-btn-clear').addEventListener('click', () => {
      delete this._colFilters[filterKey];
      dd.remove(); this._openFilterCol = null;
      this._refreshDataContainer();
    });

    // Close on outside click
    setTimeout(() => {
      const close = (e) => {
        if (!dd.contains(e.target) && !anchorEl.contains(e.target)) {
          dd.remove(); this._openFilterCol = null;
          document.removeEventListener('mousedown', close);
        }
      };
      document.addEventListener('mousedown', close);
    }, 50);
  },

  // ─── COMMENT RENDER HELPERS ──────────────────────────────────────

  _renderAttachmentChip(att, isMe) {
    const bg = isMe ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.06)';
    const color = isMe ? '#fff' : 'var(--color-text)';
    if (att.type === 'image') {
      return `<img src="${att.data}" alt="${ASMS.Utils.escapeHtml(att.name)}" style="max-width:220px;max-height:160px;border-radius:8px;display:block;margin-top:6px;cursor:pointer;border:2px solid rgba(255,255,255,0.3);" onclick="window.open(this.src,'_blank')">`;
    }
    if (att.type === 'link') {
      return `<a href="${ASMS.Utils.escapeHtml(att.url)}" target="_blank" rel="noopener noreferrer" style="display:inline-flex;align-items:center;gap:5px;padding:3px 9px;background:${bg};border-radius:10px;font-size:0.72rem;text-decoration:none;color:${isMe?'#fff':'var(--color-accent)'};margin-top:5px;border:1px solid rgba(${isMe?'255,255,255':'0,0,0'},0.12);"><i data-lucide="link-2" style="width:11px;height:11px;flex-shrink:0;"></i> ${ASMS.Utils.escapeHtml(att.name || att.url)}</a>`;
    }
    const ext = (att.name.split('.').pop()||'').toUpperCase();
    return `<a href="${att.data}" download="${ASMS.Utils.escapeHtml(att.name)}" style="display:inline-flex;align-items:center;gap:5px;padding:4px 10px;background:${bg};border-radius:10px;font-size:0.72rem;text-decoration:none;color:${color};margin-top:5px;border:1px solid rgba(${isMe?'255,255,255':'0,0,0'},0.12);"><i data-lucide="file-text" style="width:12px;height:12px;flex-shrink:0;"></i> <span style="max-width:130px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${ASMS.Utils.escapeHtml(att.name)}</span> <span style="opacity:0.55;font-size:0.65rem;">${ext}</span></a>`;
  },

  _renderCommentBubble(c, currentUserId) {
    const isMe = c.userId === currentUserId;
    const attsHtml = (c.attachments || []).map(a => this._renderAttachmentChip(a, isMe)).join('');
    return `
    <div class="comment-item-chat" style="display:flex;gap:8px;align-items:flex-end;flex-direction:${isMe?'row-reverse':'row'};">
      ${ASMS.Utils.getAvatarHtml(c.userName.split(' ').pop().slice(0,2), isMe?'#22c55e':'#3b82f6', 'sm')}
      <div style="display:flex;flex-direction:column;align-items:${isMe?'flex-end':'flex-start'};max-width:80%;">
        <div style="font-size:0.65rem;color:var(--color-text-tertiary);margin-bottom:3px;padding:0 4px;">
          ${isMe?'Bạn':ASMS.Utils.escapeHtml(c.userName)} • ${new Date(c.createdAt).toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'})} ${ASMS.Utils.formatDate(c.createdAt)}
        </div>
        <div style="background:${isMe?'var(--color-accent)':'var(--color-bg-tertiary)'};color:${isMe?'#fff':'var(--color-text)'};padding:8px 12px;border-radius:14px;border-bottom-${isMe?'right':'left'}-radius:4px;font-size:0.8rem;line-height:1.5;word-break:break-word;box-shadow:0 1px 2px rgba(0,0,0,0.05);">
          ${c.content ? `<span>${ASMS.Utils.escapeHtml(c.content).replace(/\n/g,'<br>')}</span>` : ''}
          ${attsHtml}
        </div>
      </div>
    </div>`;
  },

  // ─── TASK HISTORY HELPERS ────────────────────────────────────────

  _addTaskHistory(taskId, action, detail, type = 'edit') {
    const task = ASMS.Store.getById('tasks', taskId);
    if (!task) return;
    const user = ASMS.Auth.getCurrentUser();
    const entry = {
      id: ASMS.Utils.generateId('HIS'),
      type,           // 'create' | 'edit' | 'status' | 'subtask' | 'approve' | 'reject' | 'comment'
      action,
      detail,
      userId: user ? user.id : null,
      userName: user ? user.fullName : 'Hệ thống',
      timestamp: new Date().toISOString()
    };
    const history = task.history ? [...task.history, entry] : [entry];
    ASMS.Store.update('tasks', taskId, { history });
  },

  _renderHistoryItem(h) {
    const icons = {
      create:  { icon: '✨', color: '#22c55e' },
      edit:    { icon: '✏️', color: '#3b82f6' },
      status:  { icon: '🔄', color: '#f59e0b' },
      subtask: { icon: '☑️', color: '#8b5cf6' },
      approve: { icon: '✅', color: '#22c55e' },
      reject:  { icon: '❌', color: '#ef4444' },
      comment: { icon: '💬', color: '#64748b' },
    };
    const ic = icons[h.type] || icons.edit;
    const timeStr = ASMS.Utils.formatDate(h.timestamp) + ' ' + new Date(h.timestamp).toLocaleTimeString('vi-VN', {hour:'2-digit', minute:'2-digit'});
    return `
      <div style="display:flex;gap:10px;padding:8px 0;border-bottom:1px solid var(--color-border-light);">
        <div style="width:28px;height:28px;border-radius:50%;background:${ic.color}22;display:flex;align-items:center;justify-content:center;font-size:0.85rem;flex-shrink:0;">${ic.icon}</div>
        <div style="flex:1;min-width:0;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:2px;">
            <span style="font-weight:600;font-size:0.8rem;color:var(--color-text);">${ASMS.Utils.escapeHtml(h.userName)}</span>
            <span style="font-size:0.72rem;color:var(--color-text-tertiary);white-space:nowrap;flex-shrink:0;">${timeStr}</span>
          </div>
          <div style="font-size:0.78rem;color:var(--color-text-secondary);">${ASMS.Utils.escapeHtml(h.action)}</div>
          ${h.detail ? `<div style="font-size:0.75rem;color:var(--color-text-tertiary);margin-top:4px;">${h.detail.split('\n').map(l=>`<div style="padding:1px 0;border-left:2px solid var(--color-border);padding-left:6px;margin-bottom:2px;">${ASMS.Utils.escapeHtml(l)}</div>`).join('')}</div>` : ''}
        </div>
      </div>`;
  },

  _getAllTasksForFilter() {
    let tasks = ASMS.Store.getAll('tasks').filter(t => !t.parentId);
    return tasks;
  },

  _getSidebarWidth() {
    const saved = parseInt(localStorage.getItem('tasks_sidebar_width'), 10);
    if (!isNaN(saved) && saved >= 52 && saved <= 480 && saved !== 220) {
      return saved;
    }
    return 185;
  },

  _initSlidePanel() {
    document.getElementById('sp-close-btn')?.addEventListener('click', () => this._closeSlidePanel());
    document.getElementById('task-slide-panel-backdrop')?.addEventListener('click', () => this._closeSlidePanel());
    // ESC key
    document.addEventListener('keydown', this._spKeyHandler = (e) => {
      if (e.key === 'Escape') this._closeSlidePanel();
    });
  },

  _updateSidebarCompact(sidebar) {
    const w = parseInt(sidebar.style.width, 10) || sidebar.offsetWidth;
    sidebar.classList.toggle('tasks-sidebar--compact', w < 120);
    // Adjust padding
    sidebar.style.padding = w < 120 ? '14px 4px' : '14px 4px 14px 8px';
  },

  _initSidebarResize() {
    const resizer = document.getElementById('tasks-sidebar-resizer');
    const sidebar = document.getElementById('tasks-sidebar-panel');
    if (!resizer || !sidebar) return;

    // Apply compact on init
    this._updateSidebarCompact(sidebar);

    let startX, startWidth;

    const onMouseMove = (e) => {
      const delta = e.clientX - startX;
      const newWidth = Math.min(480, Math.max(52, startWidth + delta));
      sidebar.style.width = newWidth + 'px';
      this._updateSidebarCompact(sidebar);
    };

    const onMouseUp = () => {
      const currentWidth = parseInt(sidebar.style.width, 10);
      localStorage.setItem('tasks_sidebar_width', currentWidth);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
      resizer.style.background = 'transparent';
    };

    resizer.addEventListener('mousedown', (e) => {
      startX = e.clientX;
      startWidth = parseInt(sidebar.style.width, 10);
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
      resizer.style.background = 'var(--color-accent)';
      document.addEventListener('mousemove', onMouseMove);
      document.addEventListener('mouseup', onMouseUp);
    });
  },

  init() {
    if (window.lucide) lucide.createIcons();
    this._bindSidebarEvents();
    this._bindMainEvents();
    this._initSidebarResize();
    this._initColResize();
    this._initColDrag();
    this._initProjColResize();
    this._initProjColDrag();
    this._initGanttDrag();
    this._initSlidePanel();
    if (this._currentSidebarFilter === 'performance' || this._currentView === 'performance') {
      this._initPerformanceCharts();
    }
    if (this._currentSidebarFilter === 'workload') {
      const capInput = document.getElementById('workload-capacity');
      if (capInput) {
        capInput.addEventListener('change', () => {
          const v = parseFloat(capInput.value);
          if (v > 0) localStorage.setItem('tasks_capacity_per_week', v);
          this._reRenderPage();
        });
      }
    }
  },

  destroy() {
    this._destroyCharts();
    this._closeSlidePanel();
    if (this._spKeyHandler) document.removeEventListener('keydown', this._spKeyHandler);
  },

  // ─── RENDER SUB-COMPONENTS ──────────────────────────────────────

  _isProjExpanded(projId) {
    return localStorage.getItem('tasks_proj_expanded_' + projId) !== 'false';
  },

  _setProjExpanded(projId, val) {
    localStorage.setItem('tasks_proj_expanded_' + projId, val ? 'true' : 'false');
  },

  // Phân loại dự án → 'client' | 'general' | 'internal'
  // (suy diễn cho dữ liệu cũ chưa có trường type: có customerId ⇒ client, ngược lại ⇒ general)
  _projGroupType(proj) {
    if (proj.type === 'client' || proj.type === 'general' || proj.type === 'internal') return proj.type;
    return proj.customerId ? 'client' : 'general';
  },

  _renderProjectsSidebarList() {
    // Pha 4: chỉ hiện dự án trong phạm vi được giao
    const projects = (ASMS.Scope && ASMS.Scope.isScoped()) ? ASMS.Scope.visibleProjects() : ASMS.Store.getAll('projects');
    // §3.4: dựng index con-theo-cha 1 lần (O(n)) thay vì filter lồng trong đệ quy (O(n²)).
    const kidsByParent = new Map();
    projects.forEach(p => {
      if (!p.parentId) return;
      if (!kidsByParent.has(p.parentId)) kidsByParent.set(p.parentId, []);
      kidsByParent.get(p.parentId).push(p);
    });
    const roots    = projects.filter(p => !p.parentId);
    const getKids  = (pid) => kidsByParent.get(pid) || [];

    const renderNode = (proj, depth) => {
      const kids       = getKids(proj.id);
      const hasKids    = kids.length > 0;
      const expanded   = hasKids && this._isProjExpanded(proj.id);
      const isActive   = this._currentSidebarFilter === 'project_' + proj.id;
      const indent     = 8 + depth * 14;

      return `
        <div class="proj-tree-node" data-proj-id="${proj.id}">
          <div class="proj-tree-row${isActive ? ' proj-tree-row--active' : ''}" style="padding-left:${indent}px;">
            <button class="proj-chevron-btn${hasKids ? '' : ' proj-chevron-empty'}"
              data-chevron-proj="${proj.id}"
              style="${hasKids ? '' : 'opacity:0;pointer-events:none;'}">
              <i data-lucide="chevron-right" style="width:12px;height:12px;transition:transform 0.15s;${expanded ? 'transform:rotate(90deg)' : ''}"></i>
            </button>
            <button class="btn-sidebar-filter proj-filter-btn${isActive ? ' active' : ''}"
              data-filter="project_${proj.id}"
              title="${ASMS.Utils.escapeHtml(proj.name)}"
              style="flex:1;min-width:0;padding:5px 4px;">
              <span style="display:inline-flex;align-items:center;justify-content:center;width:14px;height:14px;flex-shrink:0;">
                <span style="width:7px;height:7px;border-radius:50%;background:${proj.color||'var(--color-accent)'};"></span>
              </span>
              <span class="tsb-label" style="overflow:hidden;text-overflow:ellipsis;">${ASMS.Utils.escapeHtml(proj.name)}</span>
            </button>
            <div class="proj-row-actions">
              <button class="proj-dots-btn" data-proj-id="${proj.id}" title="Tùy chọn">
                <i data-lucide="more-horizontal" style="width:13px;height:13px;pointer-events:none;"></i>
              </button>
              ${ASMS.Auth.canEdit('operations') ? `<button class="proj-addchild-btn" data-proj-id="${proj.id}" title="Thêm dự án con">
                <i data-lucide="plus" style="width:13px;height:13px;pointer-events:none;"></i>
              </button>` : ''}
            </div>
          </div>
          ${hasKids ? `
          <div class="proj-tree-children" data-proj-parent="${proj.id}" style="display:${expanded ? '' : 'none'};">
            ${kids.map(c => renderNode(c, depth + 1)).join('')}
          </div>` : ''}
        </div>`;
    };

    // ── Folder nhóm (id tổng hợp, tái dùng cơ chế chevron expand/collapse) ──
    const renderFolder = (gid, label, icon, color, indent, count, innerHtml, isCustomer) => {
      const hasItems = !!innerHtml;
      const expanded = this._isProjExpanded(gid);
      return `
        <div class="proj-tree-node">
          <div class="proj-tree-row proj-group-row" style="padding-left:${indent}px;">
            <button class="proj-chevron-btn"
              data-chevron-proj="${gid}"
              style="${hasItems ? '' : 'opacity:0.35;pointer-events:none;'}">
              <i data-lucide="chevron-right" style="width:12px;height:12px;transition:transform 0.15s;${expanded ? 'transform:rotate(90deg)' : ''}"></i>
            </button>
            <span class="proj-group-label${isCustomer ? ' proj-group-label--cust' : ''}" style="flex:1;min-width:0;display:flex;align-items:center;gap:6px;padding:5px 4px;">
              <i data-lucide="${icon}" style="width:14px;height:14px;flex-shrink:0;color:${color};"></i>
              <span class="tsb-label" style="overflow:hidden;text-overflow:ellipsis;">${ASMS.Utils.escapeHtml(label)}</span>
              <span class="proj-group-count">${count}</span>
            </span>
          </div>
          <div class="proj-tree-children" data-proj-parent="${gid}" style="display:${expanded ? '' : 'none'};">
            ${innerHtml || ''}
          </div>
        </div>`;
    };

    // ── Phân loại root theo 3 nhóm ──
    const clientRoots = [], generalRoots = [], internalRoots = [];
    roots.forEach(p => {
      const t = this._projGroupType(p);
      if (t === 'internal') internalRoots.push(p);
      else if (t === 'general') generalRoots.push(p);
      else clientRoots.push(p);
    });

    // Khách hàng: gom theo customerId; KH không tồn tại ⇒ dồn vào "Dự án Chung"
    const byCust = new Map();
    clientRoots.forEach(p => {
      const cust = p.customerId ? ASMS.Store.getById('customers', p.customerId) : null;
      if (!cust) { generalRoots.push(p); return; }
      if (!byCust.has(cust.id)) byCust.set(cust.id, { cust, items: [] });
      byCust.get(cust.id).items.push(p);
    });

    // Phân quyền theo nhóm: ẩn cả folder nếu vai trò không có quyền "use" nhóm đó
    const A = ASMS.Auth;
    const canUse = obj => !A || !A.canPerform || A.canPerform(obj, 'use');

    const out = [];

    // 1) KHÁCH HÀNG (đối tượng quyền: projects)
    if (canUse('projects')) {
      const custName = c => c.companyName || c.name || '';
      const custFolders = [...byCust.values()]
        .sort((a, b) => custName(a.cust).localeCompare(custName(b.cust), 'vi'))
        .map(({ cust, items }) => renderFolder(
          'cust_' + cust.id, custName(cust), 'building', 'var(--color-text-secondary)',
          22, items.length, items.map(p => renderNode(p, 2)).join(''), true
        )).join('');
      out.push(renderFolder('grp_clients', 'Khách hàng', 'users', 'var(--color-accent)', 8, byCust.size, custFolders, false));
    }

    // 2) DỰ ÁN CHUNG (đối tượng quyền: projects_general)
    if (canUse('projects_general')) {
      out.push(renderFolder('grp_general', 'Dự án Chung', 'layout-grid', '#BA7517', 8,
        generalRoots.length, generalRoots.map(p => renderNode(p, 1)).join(''), false));
    }

    // 3) NỘI BỘ (đối tượng quyền: projects_internal)
    if (canUse('projects_internal')) {
      out.push(renderFolder('grp_internal', 'Nội bộ', 'home', '#0F6E56', 8,
        internalRoots.length, internalRoots.map(p => renderNode(p, 1)).join(''), false));
    }

    return out.join('');
  },

  _renderMainContent() {
    // Determine title
    let title = 'Công việc';
    let subtitle = 'Theo dõi và quản lý công việc kế toán';
    const filter = this._currentSidebarFilter;

    if (filter === 'assigned_to_me') {
      title = '📥 Việc giao cho tôi';
      subtitle = 'Công việc bạn được giao phụ trách chính';
    } else if (filter === 'created_by_me') {
      title = '📤 Việc tôi đã giao';
      subtitle = 'Công việc do chính bạn khởi tạo';
    } else if (filter === 'review_by_me') {
      title = '📋 Việc cần tôi duyệt';
      subtitle = 'Công việc đang chờ bạn kiểm tra phê duyệt hoàn thành';
    } else if (filter === 'following') {
      title = '🔔 Việc tôi theo dõi';
      subtitle = 'Công việc bạn được gán làm follower';
    } else if (filter === 'all_tasks') {
      title = 'Layers Tất cả công việc';
      subtitle = 'Toàn bộ công việc trong hệ thống';
    } else if (filter === 'important_tasks') {
      title = '🔥 Việc quan trọng';
      subtitle = 'Các công việc ưu tiên mức độ Cao';
    } else if (filter === 'overdue_tasks') {
      title = '⏰ Việc quá hạn';
      subtitle = 'Các công việc đã trễ hạn so với Due Date';
    } else if (filter === 'completed_tasks') {
      title = '✅ Việc đã hoàn thành';
      subtitle = 'Danh sách các công việc đã kết thúc';
    } else if (filter === 'project_progress') {
      title = '📈 Báo cáo tiến độ dự án';
      subtitle = 'Bức tranh tổng thể tiến độ tất cả dự án dịch vụ khách hàng';
    } else if (filter.startsWith('project_')) {
      const projId = filter.split('_')[1];
      const proj = ASMS.Store.getById('projects', projId);
      title = proj ? `📁 Dự án: ${proj.name}` : 'Chi tiết Dự án';
      subtitle = proj ? (proj.description || 'Quản lý công việc trong dự án') : '';
    } else if (filter === 'performance') {
      title = '📊 Báo cáo năng suất nhân sự';
      subtitle = 'Đánh giá chi tiết KPIs và năng lực đội ngũ kế toán viên';
    } else if (filter === 'workload') {
      title = '⚖️ Cân tải công việc';
      subtitle = 'Khối lượng việc sắp đến hạn theo từng nhân viên & tuần — phát hiện quá tải trước khi trễ hạn';
    }

    // Special View: Project Progress Dashboard
    if (filter === 'project_progress') {
      return this._renderProjectProgressDashboard(title, subtitle);
    }

    // Special View: Employee Performance Dashboard
    if (filter === 'performance' || this._currentView === 'performance') {
      return this._renderPerformanceDashboard(title, subtitle);
    }

    // Special View: Workload / Capacity Dashboard
    if (filter === 'workload') {
      return this._renderWorkloadDashboard(title, subtitle);
    }

    // Special View: Single Project with Sections (P2 grouping)
    if (filter.startsWith('project_')) {
      const projId = filter.replace('project_', '');
      return this._renderProjectSectionView(projId, title, subtitle);
    }

    // Normal views: List or Kanban
    return `
      <!-- Normal Page Header -->
      <div class="page-header" style="padding: 15px 25px; border-bottom: 1px solid var(--color-border); background: var(--color-card-bg); display:flex; justify-content:space-between; align-items:center;">
        <div>
          <h2 style="margin:0; font-size:1.3rem; font-weight:700; display:flex; align-items:center; gap:8px;">${title}</h2>
          <p style="margin:4px 0 0 0; font-size:0.8rem; color:var(--color-text-secondary);">${subtitle}</p>
        </div>
        <div style="display:flex; gap:8px; align-items:center;">
          <button class="btn btn--secondary btn--sm" id="btn-template-tasks" style="padding: 8px 12px; font-size:0.8rem; border-color: var(--color-success); color: var(--color-success);" title="Tải file Excel mẫu để chuẩn bị dữ liệu nhập hàng loạt">
            <i data-lucide="file-spreadsheet" style="width:14px;height:14px;"></i> Excel Mẫu
          </button>
          ${ASMS.Auth.canEdit('operations') ? `<button class="btn btn--secondary btn--sm" id="btn-import-tasks" style="padding: 8px 12px; font-size:0.8rem; border-color: var(--color-accent); color: var(--color-accent);" title="Nhập danh sách công việc hàng loạt từ file Excel">
            <i data-lucide="upload-cloud" style="width:14px;height:14px;"></i> Nhập Excel
          </button>
          <input type="file" id="excel-import-file" accept=".xlsx, .xls" style="display:none;">` : ''}
          ${ASMS.Auth.canDo('export_data') ? `<button class="btn btn--secondary btn--sm" id="btn-export-tasks" style="padding: 8px 12px; font-size:0.8rem;" title="Xuất toàn bộ công việc hiện tại ra file Excel">
            <i data-lucide="download" style="width:14px;height:14px;"></i> Xuất Excel
          </button>` : ''}
          ${ASMS.Auth.canEdit('operations') ? `<button class="btn btn--primary btn--sm" id="btn-add-task" style="padding: 8px 12px; font-size:0.8rem;" title="Thêm một công việc mới thủ công">
            <i data-lucide="plus" style="width:14px;height:14px;"></i> Thêm công việc
          </button>` : ''}
        </div>
      </div>

      <!-- Tab view selector & filters -->
      <div style="padding: 10px 25px; border-bottom: 1px solid var(--color-border); background: var(--color-card-bg); display:flex; align-items:center; gap:4px;">
        <div class="view-tabs" style="display:flex; gap:4px;">
          <button class="tab-tasks-btn ${this._currentView === 'list' ? 'active' : ''}" data-view="list">
            <i data-lucide="list" style="width:14px;height:14px;vertical-align:middle;margin-right:4px;"></i> Danh sách
          </button>
          <button class="tab-tasks-btn ${this._currentView === 'kanban' ? 'active' : ''}" data-view="kanban">
            <i data-lucide="kanban" style="width:14px;height:14px;vertical-align:middle;margin-right:4px;"></i> Kanban Bảng
          </button>
          <button class="tab-tasks-btn ${this._currentView === 'gantt' ? 'active' : ''}" data-view="gantt">
            <i data-lucide="milestone" style="width:14px;height:14px;vertical-align:middle;margin-right:4px;"></i> Biểu đồ Gantt
          </button>
        </div>
        ${this._currentView === 'list' ? `
        <div style="margin-left:auto;">
          <button id="btn-col-customize" style="display:flex;align-items:center;gap:5px;padding:5px 10px;background:none;border:1px solid var(--color-border);border-radius:6px;cursor:pointer;font-size:0.78rem;color:var(--color-text-secondary);transition:all 0.15s;"
            onmouseenter="this.style.borderColor='var(--color-accent)';this.style.color='var(--color-accent)'"
            onmouseleave="this.style.borderColor='var(--color-border)';this.style.color='var(--color-text-secondary)'">
            <i data-lucide="settings-2" style="width:13px;height:13px;"></i> Tùy chỉnh cột
          </button>
        </div>` : ''}
      </div>

      <!-- Main workspace data container -->
      <div style="flex:1; overflow-y:auto; padding:20px;">
        <div id="tasks-data-container" style="height:100%;">
          ${this._currentView === 'list' ? this._renderListView() : 
            this._currentView === 'kanban' ? this._renderKanbanView() : this._renderGanttView()}
        </div>
      </div>
    `;
  },

  // ─── DATA QUERY & ROLES FILTER ──────────────────────────────────

  _getFilteredTasks() {
    const user = ASMS.Auth.getCurrentUser();
    if (!user) return [];

    let tasks = ASMS.Store.getAll('tasks');
    // Pha 4: giới hạn theo phạm vi dự án được giao (mode 'assigned' -> chỉ việc của mình)
    if (ASMS.Scope && ASMS.Scope.isScoped()) tasks = tasks.filter(t => ASMS.Scope.canSeeTask(t));
    const now = new Date();

    // 1. Sidebar filter
    const filter = this._currentSidebarFilter;
    if (filter === 'assigned_to_me') {
      const _myStepParents = new Set(ASMS.Store.query('tasks', s => s.parentId && s.assigneeId === user.employeeId).map(s => s.parentId));
      tasks = tasks.filter(t => t.assigneeId === user.employeeId || _myStepParents.has(t.id));
    } else if (filter === 'created_by_me') {
      tasks = tasks.filter(t => t.creatorId === user.employeeId || (!t.creatorId && user.role === 'admin'));
    } else if (filter === 'review_by_me') {
      tasks = tasks.filter(t => t.approverId === user.employeeId && t.status === 'review');
    } else if (filter === 'following') {
      tasks = tasks.filter(t => {
        const effectiveFollowers = (t.followers && t.followers.length > 0)
          ? t.followers
          : [t.assigneeId, t.approverId].filter(Boolean);
        return effectiveFollowers.includes(user.employeeId);
      });
    } else if (filter === 'important_tasks') {
      tasks = tasks.filter(t => t.priority === 'high' && t.status !== 'completed');
    } else if (filter === 'overdue_tasks') {
      tasks = tasks.filter(t => t.status !== 'completed' && t.dueDate && new Date(t.dueDate) < now);
    } else if (filter === 'completed_tasks') {
      tasks = tasks.filter(t => t.status === 'completed');
    } else if (filter.startsWith('project_')) {
      const projId = filter.split('_')[1];
      tasks = tasks.filter(t => t.projectId === projId);
    }

    // 2. Hide subtasks in the main workspace view (Lark Task standard: show parent tasks only, drill subtasks inside parent modal)
    tasks = tasks.filter(t => !t.parentId);

    // 3. Search filter
    if (this._searchQuery) {
      const q = this._searchQuery.toLowerCase();
      tasks = tasks.filter(t => t.title.toLowerCase().includes(q) || t.id.toLowerCase().includes(q));
    }

    // 4. Status filter
    if (this._statusFilter) {
      if (this._statusFilter === 'overdue') {
        tasks = tasks.filter(t => t.status !== 'completed' && t.dueDate && new Date(t.dueDate) < now);
      } else {
        tasks = tasks.filter(t => t.status === this._statusFilter);
      }
    }

    // 5. Priority, Assignee, Due Date filters
    if (this._priorityFilter) {
      tasks = tasks.filter(t => t.priority === this._priorityFilter);
    }
    if (this._assigneeFilter) {
      tasks = tasks.filter(t => t.assigneeId === this._assigneeFilter);
    }
    if (this._dueDateFilter) {
      const today = new Date();
      today.setHours(0,0,0,0);
      if (this._dueDateFilter === 'today') {
        tasks = tasks.filter(t => t.dueDate && new Date(t.dueDate).toDateString() === today.toDateString());
      } else if (this._dueDateFilter === 'week') {
        const endOfWeek = new Date(today);
        endOfWeek.setDate(today.getDate() + (7 - today.getDay())); // up to end of week
        tasks = tasks.filter(t => {
          if (!t.dueDate) return false;
          const d = new Date(t.dueDate);
          return d >= today && d <= endOfWeek;
        });
      }
    }

    // 6. Column filters (Excel-style)
    const cf = this._colFilters || {};
    if (cf.title && cf.title.size > 0) {
      const q = [...cf.title][0].toLowerCase();
      tasks = tasks.filter(t => (t.title||'').toLowerCase().includes(q));
    }
    if (cf.status && cf.status.size > 0)   tasks = tasks.filter(t => cf.status.has(t.status||''));
    if (cf.priority && cf.priority.size > 0) tasks = tasks.filter(t => cf.priority.has(t.priority||''));
    if (cf.assignee && cf.assignee.size > 0) tasks = tasks.filter(t => cf.assignee.has(t.assigneeId||''));
    if (cf.customer && cf.customer.size > 0) tasks = tasks.filter(t => cf.customer.has(t.customerId||''));
    if (cf.project && cf.project.size > 0)   tasks = tasks.filter(t => cf.project.has(t.projectId||''));
    if (cf.dueDate && cf.dueDate.size > 0)   tasks = tasks.filter(t => cf.dueDate.has(t.dueDate ? t.dueDate.substring(0,10) : ''));

    // Sort
    const dir = this._sortDir === 'asc' ? 1 : -1;
    tasks.sort((a, b) => {
      let va = a[this._sortField] || '';
      let vb = b[this._sortField] || '';
      if (this._sortField === 'dueDate' || this._sortField === 'startDate') {
        va = va ? new Date(va).getTime() : Infinity;
        vb = vb ? new Date(vb).getTime() : Infinity;
      }
      if (va < vb) return -1 * dir;
      if (va > vb) return 1 * dir;
      return 0;
    });

    return tasks;
  },

  // ─── VIEW 1: LIST VIEW ──────────────────────────────────────────

  _renderListView() {
    const tasks = this._getFilteredTasks();
    if (tasks.length === 0) {
      return `
        <div class="empty-state" style="padding:50px 20px;text-align:center;background:var(--color-card-bg);border-radius:8px;">
          <div class="empty-state__icon" style="font-size:2.5rem;margin-bottom:12px;">📥</div>
          <div class="empty-state__title" style="font-size:1.1rem;font-weight:600;margin-bottom:8px;">Không có công việc nào</div>
          <div class="empty-state__text" style="color:var(--color-text-secondary);font-size:0.85rem;">Bạn không có công việc nào thuộc diện bộ lọc hiện tại.</div>
        </div>
      `;
    }

    const employees = ASMS.Store.getAll('employees');
    const customers = ASMS.Store.getAll('customers');
    const projects = ASMS.Store.getAll('projects');

    const getEmp = (id) => employees.find(e => e.id === id);
    const getCust = (id) => customers.find(c => c.id === id);
    const getProj = (id) => projects.find(p => p.id === id);

    const sortIcon = (field) => {
      if (this._sortField !== field) return '<i data-lucide="arrow-up-down" style="width:12px;height:12px;opacity:0.3;vertical-align:middle;margin-left:4px;"></i>';
      return this._sortDir === 'asc'
        ? '<i data-lucide="arrow-up" style="width:12px;height:12px;vertical-align:middle;margin-left:4px;color:var(--color-accent)"></i>'
        : '<i data-lucide="arrow-down" style="width:12px;height:12px;vertical-align:middle;margin-left:4px;color:var(--color-accent)"></i>';
    };

    const vis     = this._getVisibleCols();
    const order   = this._getColOrder();
    const colDefs = this._getColDefs()
      .filter(c => vis.has(c.id))
      .sort((a, b) => {
        const ia = order.indexOf(a.id); const ib = order.indexOf(b.id);
        return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
      });

    // Column header map: colDef.id → { colId, label, filterKey, sortKey }
    const colMeta = {
      project:     { colId: 'col-da',  label: 'DỰ ÁN',       filterKey: 'project',  sortKey: null      },
      customer:    { colId: 'col-kh',  label: 'KHÁCH HÀNG',  filterKey: 'customer', sortKey: null      },
      assignee:    { colId: 'col-pt',  label: 'PHỤ TRÁCH',   filterKey: 'assignee', sortKey: null      },
      approver:    { colId: 'col-ap',  label: 'NGƯỜI DUYỆT', filterKey: null,        sortKey: null      },
      priority:    { colId: 'col-ut',  label: 'ƯU TIÊN',     filterKey: 'priority', sortKey: null      },
      status:      { colId: 'col-tt',  label: 'TRẠNG THÁI',  filterKey: 'status',   sortKey: null      },
      subtasks:    { colId: 'col-cvc', label: 'CV CON',      filterKey: null,        sortKey: null      },
      progress:    { colId: 'col-td',  label: 'TIẾN ĐỘ',    filterKey: null,        sortKey: null      },
      startDate:   { colId: 'col-sd',  label: 'BẮT ĐẦU',    filterKey: null,        sortKey: 'startDate'},
      dueDate:     { colId: 'col-hc',  label: 'HẠN CHÓT',   filterKey: 'dueDate',  sortKey: 'dueDate' },
      estimated:   { colId: 'col-es',  label: 'DỰ KIẾN',    filterKey: null,        sortKey: null      },
      actual:      { colId: 'col-ac',  label: 'THỰC TẾ',    filterKey: null,        sortKey: null      },
      createdAt:   { colId: 'col-cr',  label: 'NGÀY TẠO',   filterKey: null,        sortKey: 'createdAt'},
      completedAt: { colId: 'col-co',  label: 'HT LÚC',     filterKey: null,        sortKey: null      },
    };

    return `
      <div class="table-responsive" style="background: var(--color-card-bg); overflow-x: auto;">
        <table class="data-table" id="tasks-list-table" style="width:100%; border-collapse: collapse; text-align:left; table-layout: fixed;">
          <colgroup>
            <col id="col-ma" style="width:${this._getColWidth('col-ma', 80)}px">
            <col id="col-cv" style="width:${this._getColWidth('col-cv', 220)}px">
            ${colDefs.map(c => {
              const m = colMeta[c.id];
              return `<col id="${m.colId}" style="width:${this._getColWidth(m.colId, c.w)}px">`;
            }).join('')}
            <col id="col-thaotac" style="width:${this._getColWidth('col-thaotac', 80)}px">
          </colgroup>
          <thead>
            <tr style="background: var(--color-bg-tertiary); border-bottom: 1px solid var(--color-border); font-size:0.8rem; color:var(--color-text-secondary);">
              ${this._renderColHeader('col-ma', '', null, false)}
              ${this._renderColHeader('col-cv', 'CÔNG VIỆC', 'title', true, 'title')}
              ${colDefs.map(c => {
                const m = colMeta[c.id];
                return this._renderColHeader(m.colId, m.label, m.filterKey, !!m.filterKey, m.sortKey,
                  `draggable="true" data-order-col="${c.id}"`);
              }).join('')}
              <th data-col="col-thaotac" class="resizable-th" style="padding:8px 10px;text-align:center;position:relative;white-space:nowrap;">THAO TÁC</th>
            </tr>
          </thead>
          <tbody style="font-size:0.85rem;">
            ${tasks.map(t => {
              const emp      = getEmp(t.assigneeId);
              const appr     = employees.find(e => e.id === t.approverId);
              const cust     = getCust(t.customerId);
              const proj     = getProj(t.projectId);
              const subs     = ASMS.Store.query('tasks', s => s.parentId === t.id);
              const subsDone = subs.filter(s => s.status === 'completed').length;
              const subtaskBadge = subs.length > 0
                ? `<span class="badge ${subsDone === subs.length ? 'badge--success' : 'badge--info'}" style="font-size:0.7rem;padding:2px 6px;">${subsDone}/${subs.length}</span>`
                : `<span style="color:var(--color-text-tertiary)">—</span>`;
              const isOverdue = t.status !== 'completed' && t.dueDate && new Date(t.dueDate) < new Date();
              const badgeClass = isOverdue ? 'badge--danger' :
                t.status === 'completed' ? 'badge--success' :
                t.status === 'review'    ? 'badge--warning' :
                t.status === 'in_progress' ? 'badge--info' : 'badge--secondary';
              const statusText = isOverdue ? 'Trễ hạn' :
                t.status === 'completed'   ? 'Hoàn thành' :
                t.status === 'review'      ? 'Chờ duyệt'  :
                t.status === 'in_progress' ? 'Đang làm'   : 'Chờ làm';

              // Build dynamic cells
              const cellFor = {
                project:     `<td style="padding:10px 12px;color:var(--color-text-secondary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${proj ? ASMS.Utils.escapeHtml(proj.name) : '<span style="color:var(--color-text-tertiary)">—</span>'}</td>`,
                customer:    `<td style="padding:10px 12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${cust ? ASMS.Utils.escapeHtml(cust.companyName||cust.name) : '—'}</td>`,
                assignee:    `<td style="padding:10px 12px;"><div style="display:flex;align-items:center;gap:6px;">${ASMS.Utils.getAvatarHtml(emp?emp.avatar:'?',emp?emp.color:'#94a3b8','sm')}<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${emp ? ASMS.Utils.escapeHtml(emp.fullName) : 'Chưa giao'}</span></div></td>`,
                approver:    `<td style="padding:10px 12px;"><div style="display:flex;align-items:center;gap:6px;">${appr ? ASMS.Utils.getAvatarHtml(appr.avatar,appr.color,'sm') : ''}<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:0.8rem;">${appr ? ASMS.Utils.escapeHtml(appr.fullName) : '—'}</span></div></td>`,
                priority:    `<td style="padding:10px 12px;">${ASMS.Utils.getPriorityBadge(t.priority)}</td>`,
                status:      `<td style="padding:10px 12px;"><span class="badge ${badgeClass}">${statusText}</span></td>`,
                subtasks:    `<td style="padding:10px 12px;text-align:center;">${subtaskBadge}</td>`,
                progress:    `<td style="padding:10px 12px;"><div style="display:flex;align-items:center;gap:6px;"><div style="width:60px;height:5px;background:var(--color-border);border-radius:3px;overflow:hidden;"><div style="height:100%;width:${t.progress||0}%;background:var(--color-success);"></div></div><span style="font-size:0.72rem;font-weight:600;">${t.progress||0}%</span></div></td>`,
                startDate:   `<td style="padding:10px 12px;font-size:0.8rem;">${t.startDate ? ASMS.Utils.formatDate(t.startDate) : '—'}</td>`,
                dueDate:     `<td style="padding:10px 12px;font-weight:500;${isOverdue?'color:#ef4444;':''}">${t.dueDate ? ASMS.Utils.formatDate(t.dueDate) : '—'}</td>`,
                estimated:   `<td style="padding:10px 12px;font-size:0.8rem;text-align:center;">${(t.estimatedHours||0)}h</td>`,
                actual:      `<td style="padding:10px 12px;font-size:0.8rem;text-align:center;">${(t.actualHours||0)}h</td>`,
                createdAt:   `<td style="padding:10px 12px;font-size:0.8rem;">${t.createdAt ? ASMS.Utils.formatDate(t.createdAt) : '—'}</td>`,
                completedAt: `<td style="padding:10px 12px;font-size:0.8rem;">${t.completedDate ? ASMS.Utils.formatDate(t.completedDate) : '—'}</td>`,
              };

              return `
                <tr class="${isOverdue ? 'row--overdue' : ''}" style="border-bottom:1px solid var(--color-border-light);transition:background 0.15s;" onmouseenter="this.querySelector('.task-row-actions').style.opacity='1'" onmouseleave="this.querySelector('.task-row-actions').style.opacity='0'">
                  <td style="padding:10px 12px;text-align:center;overflow:visible;">
                    ${ASMS.Pages.Tasks._completeBtnHtml(t)}
                  </td>
                  <td style="padding:10px 12px;">
                    <div style="display:flex;align-items:center;gap:5px;overflow:hidden;">
                      <a href="#" class="task-link-view" data-id="${t.id}" style="font-weight:600;color:${t.status==='completed'?'var(--color-text-tertiary)':'var(--color-text)'};text-decoration:${t.status==='completed'?'line-through':'none'};overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;">
                        ${ASMS.Utils.escapeHtml(t.title)}
                      </a>
                      ${t.recurring && t.recurring !== 'none' ? `<span title="Lặp lại định kỳ" style="font-size:0.68rem;color:var(--color-accent);flex-shrink:0;">🔁</span>` : ''}
                    </div>
                  </td>
                  ${colDefs.map(c => cellFor[c.id] || '<td>—</td>').join('')}
                  <td style="padding:10px 12px;text-align:center;">
                    <div class="task-row-actions" style="display:flex;justify-content:center;gap:4px;opacity:0;transition:opacity 0.15s;">
                      ${ASMS.Auth.canEdit('operations') ? `
                      <button class="btn btn--sm btn--icon task-btn-edit" data-id="${t.id}" title="Sửa"><i data-lucide="pencil" style="width:13px;height:13px;"></i></button>` : ''}
                      ${ASMS.Auth.canEdit('operations') && ASMS.Auth.canDo('delete_task') ? `
                      <button class="btn btn--sm btn--icon btn--danger task-btn-delete" data-id="${t.id}" title="Xóa"><i data-lucide="trash-2" style="width:13px;height:13px;"></i></button>` : ''}
                    </div>
                  </td>
                </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  },

  // ─── VIEW 2: KANBAN BOARD ────────────────────────────────────────

  _renderKanbanView() {
    const tasks = this._getFilteredTasks();
    const employees = ASMS.Store.getAll('employees');
    const customers = ASMS.Store.getAll('customers');
    const projects = ASMS.Store.getAll('projects');

    const getEmp = (id) => employees.find(e => e.id === id);
    const getCust = (id) => customers.find(c => c.id === id);
    const getProj = (id) => projects.find(p => p.id === id);

    let columns = [];
    const buckets = {};

    if (this._kanbanGroupBy === 'assignee') {
      const unassigned = { status: 'unassigned', label: 'Chưa giao', icon: 'user-x', color: '#94a3b8' };
      columns.push(unassigned);
      buckets['unassigned'] = [];
      employees.forEach(e => {
        columns.push({ status: e.id, label: e.fullName.split(' ').pop(), icon: 'user', color: e.color || '#3b82f6' });
        buckets[e.id] = [];
      });
      tasks.forEach(t => {
        if (t.assigneeId && buckets[t.assigneeId]) {
          buckets[t.assigneeId].push(t);
        } else {
          buckets['unassigned'].push(t);
        }
      });
    } else if (this._kanbanGroupBy === 'priority') {
      columns = [
        { status: 'high', label: 'Cao', icon: 'alert-circle', color: '#f85149' },
        { status: 'medium', label: 'Trung bình', icon: 'alert-triangle', color: '#d29922' },
        { status: 'low', label: 'Thấp', icon: 'arrow-down', color: '#58a6ff' }
      ];
      buckets['high'] = []; buckets['medium'] = []; buckets['low'] = [];
      tasks.forEach(t => {
        if (t.priority && buckets[t.priority]) {
          buckets[t.priority].push(t);
        } else {
          buckets['medium'].push(t);
        }
      });
    } else {
      // default: status
      columns = [
        { status: 'pending', label: 'Chờ xử lý', icon: 'clock', color: '#94a3b8' },
        { status: 'in_progress', label: 'Đang làm', icon: 'play-circle', color: '#3b82f6' },
        { status: 'review', label: 'Chờ duyệt', icon: 'help-circle', color: '#f59e0b' },
        { status: 'completed', label: 'Hoàn thành', icon: 'check-circle', color: '#22c55e' }
      ];
      buckets['pending'] = []; buckets['in_progress'] = []; buckets['review'] = []; buckets['completed'] = [];
      tasks.forEach(t => {
        if (t.status && buckets[t.status]) {
          buckets[t.status].push(t);
        } else {
          buckets['pending'].push(t);
        }
      });
    }

    const priorityColors = { high: '#f85149', medium: '#d29922', low: '#58a6ff' };

    return `
      <div class="kanban-board" style="display: flex; gap: 15px; height: 100%; overflow-x: auto; padding-bottom:10px; align-items: flex-start;">
        ${columns.map(col => {
          const colTasks = buckets[col.status];
          return `
            <div class="kanban-column" data-status="${col.status}" style="flex: 1; min-width: 250px; background: var(--color-bg-tertiary); border-radius: 8px; border: 1px solid var(--color-border); display: flex; flex-direction: column; max-height: calc(100vh - 230px);">
              <div class="kanban-column__header" style="padding: 12px 15px; border-bottom: 2px solid ${col.color}; display: flex; justify-content: space-between; align-items: center; background: var(--color-card-bg); border-top-left-radius: 8px; border-top-right-radius: 8px;">
                <span style="font-weight: 700; font-size: 0.85rem; display: flex; align-items: center; gap: 6px; color: var(--color-text);">
                  <i data-lucide="${col.icon}" style="width:15px;height:15px;color:${col.color}"></i> ${col.label}
                </span>
                <span class="badge" style="background:var(--color-border); color:var(--color-text-secondary); font-size:0.75rem;">${colTasks.length}</span>
              </div>
              <div class="kanban-column__body" data-status="${col.status}" style="flex: 1; overflow-y: auto; padding: 12px; display: flex; flex-direction: column; gap: 10px; min-height: 200px;">
                ${colTasks.map(t => {
                  const emp = getEmp(t.assigneeId);
                  const cust = getCust(t.customerId);
                  const proj = getProj(t.projectId);
                  const isOverdue = t.status !== 'completed' && t.dueDate && new Date(t.dueDate) < new Date();
                  
                  // Subtask counts
                  const subs = ASMS.Store.query('tasks', s => s.parentId === t.id);
                  const completedSubs = subs.filter(s => s.status === 'completed').length;

                  return `
                    <div class="kanban-card" draggable="true" data-task-id="${t.id}" style="background: var(--color-card-bg); border: 1px solid ${isOverdue ? 'var(--color-danger)' : 'var(--color-border)'}; border-left: 3px solid ${priorityColors[t.priority] || '#94a3b8'}; padding: 12px; border-radius: 6px; cursor: grab; display: flex; flex-direction: column; gap: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.05); position: relative; transition: transform 0.2s, box-shadow 0.2s;">
                      
                      <!-- Header: Task ID & Project -->
                      <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.7rem; color:var(--color-text-tertiary);">
                        <code>${t.id}</code>
                        <span>${proj ? ASMS.Utils.escapeHtml(proj.name.slice(0, 15)) : ''}</span>
                      </div>

                      <!-- Title -->
                      <div style="font-weight: 600; font-size: 0.85rem; line-height: 1.3;">
                        <a href="#" class="task-link-view" data-id="${t.id}" style="color:var(--color-text); text-decoration:none;">
                          ${ASMS.Utils.escapeHtml(t.title)}
                        </a>
                      </div>

                      <!-- Customer info -->
                      ${cust ? `<div style="font-size:0.75rem; color:var(--color-text-secondary); display:flex; align-items:center; gap:4px;"><i data-lucide="building-2" style="width:12px;height:12px;"></i> ${ASMS.Utils.escapeHtml((cust.companyName||cust.name||'').slice(0, 25))}</div>` : ''}

                      <!-- Subtasks summary -->
                      ${subs.length > 0 ? `
                        <div style="display:flex;align-items:center;gap:4px;font-size:0.7rem;color:var(--color-accent);font-weight:600;">
                          <i data-lucide="check-square" style="width:12px;height:12px;"></i> Task con: ${completedSubs}/${subs.length} (${t.progress}%)
                        </div>
                      ` : ''}

                      <!-- Divider -->
                      <div style="border-top: 1px solid var(--color-border-light); margin: 4px 0;"></div>

                      <!-- Footer: Assignee & Deadline -->
                      <div style="display:flex; justify-content:space-between; align-items:center;">
                        <div style="display:flex; align-items:center; gap:4px;">
                          ${ASMS.Utils.getAvatarHtml(emp ? emp.avatar : '?', emp ? emp.color : '#94a3b8', 'sm')}
                          <span style="font-size:0.75rem; color:var(--color-text-secondary); max-width:80px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
                            ${emp ? ASMS.Utils.escapeHtml(emp.fullName.split(' ').pop()) : 'Chưa giao'}
                          </span>
                        </div>
                        ${t.dueDate ? `
                          <div style="font-size:0.7rem; display:flex; align-items:center; gap:3px; color:${isOverdue ? 'var(--color-danger)' : 'var(--color-text-secondary)'}; font-weight:${isOverdue ? '700' : '500'};">
                            <i data-lucide="calendar" style="width:12px;height:12px;"></i> ${ASMS.Utils.formatDate(t.dueDate).slice(0, 5)}
                          </div>
                        ` : ''}
                      </div>
                    </div>
                  `;
                }).join('')}
                ${colTasks.length === 0 ? `<div style="text-align:center; padding:30px 10px; color:var(--color-text-tertiary); font-size:0.75rem; border: 1px dashed var(--color-border); border-radius:4px; background:rgba(0,0,0,0.02)">Không có việc</div>` : ''}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  },

  // ─── PROJECT SECTION VIEW (P1 → P2 → P3) ────────────────────────

  _renderProjectSectionView(projId, title, subtitle) {
    const project   = ASMS.Store.getById('projects', projId);
    const sections  = ASMS.Store.query('sections', s => s.projectId === projId).sort((a,b) => a.order - b.order);
    const allTasks  = ASMS.Store.query('tasks', t => t.projectId === projId && !t.parentId);
    const employees = ASMS.Store.getAll('employees');
    const customers = ASMS.Store.getAll('customers');
    const now       = new Date();

    const stColors = { pending:'#94a3b8', in_progress:'#f59e0b', review:'#8b5cf6', completed:'#22c55e' };
    const stLabels = { pending:'Chờ làm', in_progress:'Đang làm', review:'Chờ duyệt', completed:'Hoàn thành' };
    const prColors = { high:'#ef4444', medium:'#f59e0b', low:'#22c55e' };

    const totalTasks = allTasks.length;
    const doneTasks  = allTasks.filter(t=>t.status==='completed').length;
    const progress   = totalTasks>0?Math.round(allTasks.reduce((s,t)=>s+(t.progress||0),0)/totalTasks):0;
    const overdue    = allTasks.filter(t=>t.status!=='completed'&&t.dueDate&&new Date(t.dueDate)<now).length;

    // Apply completion filter
    const _cf = this._projCompletionFilter || 'all';
    const visibleTasks = _cf === 'active'    ? allTasks.filter(t => t.status !== 'completed')
                       : _cf === 'completed' ? allTasks.filter(t => t.status === 'completed')
                       : allTasks;

    // Tasks not assigned to any section
    const unassigned = visibleTasks.filter(t => !t.sectionId || !sections.find(s=>s.id===t.sectionId));

    // Column definitions (exclude 'project' since we're already inside a project)
    const _vis   = this._getVisibleCols();
    const _order = this._getColOrder();
    const colDefs = this._getColDefs()
      .filter(c => _vis.has(c.id) && c.id !== 'project')
      .sort((a, b) => {
        const ia = _order.indexOf(a.id); const ib = _order.indexOf(b.id);
        return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
      });

    const colMeta = {
      customer:    { label: 'KHÁCH HÀNG'  },
      assignee:    { label: 'PHỤ TRÁCH'   },
      approver:    { label: 'NGƯỜI DUYỆT' },
      priority:    { label: 'ƯU TIÊN'     },
      status:      { label: 'TRẠNG THÁI'  },
      subtasks:    { label: 'CV CON'       },
      progress:    { label: 'TIẾN ĐỘ'     },
      startDate:   { label: 'BẮT ĐẦU'     },
      dueDate:     { label: 'HẠN CHÓT'    },
      estimated:   { label: 'DỰ KIẾN'     },
      actual:      { label: 'THỰC TẾ'     },
      createdAt:   { label: 'NGÀY TẠO'    },
      completedAt: { label: 'HT LÚC'      },
    };

    // Total columns: task name + dynamic cols + actions
    const totalCols = 1 + colDefs.length + 1;

    const renderTaskRow = (task, sectionId) => {
      const emp  = employees.find(e => e.id === task.assigneeId);
      const appr = employees.find(e => e.id === task.approverId);
      const cust = customers.find(c => c.id === task.customerId);
      const isOD = task.status !== 'completed' && task.dueDate && new Date(task.dueDate) < now;
      const subs     = ASMS.Store.query('tasks', s => s.parentId === task.id);
      const subsDone = subs.filter(s => s.status === 'completed').length;

      const badgeClass = isOD ? 'badge--danger' :
        task.status === 'completed' ? 'badge--success' :
        task.status === 'review'    ? 'badge--warning' :
        task.status === 'in_progress' ? 'badge--info' : 'badge--secondary';
      const statusText = isOD ? 'Trễ hạn' :
        task.status === 'completed'   ? 'Hoàn thành' :
        task.status === 'review'      ? 'Chờ duyệt'  :
        task.status === 'in_progress' ? 'Đang làm'   : 'Chờ làm';
      const subtaskBadge = subs.length > 0
        ? `<span class="badge ${subsDone === subs.length ? 'badge--success' : 'badge--info'}" style="font-size:0.7rem;padding:2px 6px;">${subsDone}/${subs.length}</span>`
        : `<span style="color:var(--color-text-tertiary)">—</span>`;

      const cellFor = {
        customer:    `<td style="padding:8px 12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:0.82rem;">${cust ? ASMS.Utils.escapeHtml(cust.companyName||cust.name) : '—'}</td>`,
        assignee:    `<td style="padding:8px 12px;"><div style="display:flex;align-items:center;gap:6px;">${ASMS.Utils.getAvatarHtml(emp?emp.avatar:'?',emp?emp.color:'#94a3b8','sm')}<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:0.82rem;">${emp ? ASMS.Utils.escapeHtml(emp.fullName) : 'Chưa giao'}</span></div></td>`,
        approver:    `<td style="padding:8px 12px;"><div style="display:flex;align-items:center;gap:6px;">${appr ? ASMS.Utils.getAvatarHtml(appr.avatar,appr.color,'sm') : ''}<span style="font-size:0.8rem;">${appr ? ASMS.Utils.escapeHtml(appr.fullName) : '—'}</span></div></td>`,
        priority:    `<td style="padding:8px 12px;">${ASMS.Utils.getPriorityBadge(task.priority)}</td>`,
        status:      `<td style="padding:8px 12px;"><span class="badge ${badgeClass}">${statusText}</span></td>`,
        subtasks:    `<td style="padding:8px 12px;text-align:center;">${subtaskBadge}</td>`,
        progress:    `<td style="padding:8px 12px;"><div style="display:flex;align-items:center;gap:6px;"><div style="width:60px;height:5px;background:var(--color-border);border-radius:3px;overflow:hidden;"><div style="height:100%;width:${task.progress||0}%;background:var(--color-success);"></div></div><span style="font-size:0.72rem;font-weight:600;">${task.progress||0}%</span></div></td>`,
        startDate:   `<td style="padding:8px 12px;font-size:0.8rem;">${task.startDate ? ASMS.Utils.formatDate(task.startDate) : '—'}</td>`,
        dueDate:     `<td style="padding:8px 12px;font-size:0.8rem;font-weight:500;${isOD?'color:#ef4444;':''}">${task.dueDate ? ASMS.Utils.formatDate(task.dueDate) : '—'}</td>`,
        estimated:   `<td style="padding:8px 12px;font-size:0.8rem;text-align:center;">${(task.estimatedHours||0)}h</td>`,
        actual:      `<td style="padding:8px 12px;font-size:0.8rem;text-align:center;">${(task.actualHours||0)}h</td>`,
        createdAt:   `<td style="padding:8px 12px;font-size:0.8rem;">${task.createdAt ? ASMS.Utils.formatDate(task.createdAt) : '—'}</td>`,
        completedAt: `<td style="padding:8px 12px;font-size:0.8rem;">${task.completedDate ? ASMS.Utils.formatDate(task.completedDate) : '—'}</td>`,
      };

      return `
        <tr class="task-row-item section-task-row" data-task-id="${task.id}" data-section-id="${sectionId}"
            style="border-bottom:1px solid var(--color-border-light);cursor:pointer;transition:background 0.1s;">
          <td style="padding:8px 12px;padding-left:20px;">
            <div style="display:flex;align-items:center;gap:8px;">
              ${ASMS.Pages.Tasks._completeBtnHtml(task, 'flex-shrink:0;')}
              <span class="task-link-view" data-id="${task.id}" style="font-size:0.82rem;font-weight:600;color:${task.status==='completed'?'var(--color-text-tertiary)':'var(--color-text)'};text-decoration:${task.status==='completed'?'line-through':'none'};overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${ASMS.Utils.escapeHtml(task.title)}</span>
              ${task.recurring && task.recurring !== 'none' ? `<span title="Lặp lại định kỳ" style="font-size:0.68rem;color:var(--color-accent);flex-shrink:0;">🔁</span>` : ''}
            </div>
          </td>
          ${colDefs.map(c => cellFor[c.id] || '<td>—</td>').join('')}
          <td style="padding:8px 12px;text-align:center;">
            <button class="task-btn-edit" data-id="${task.id}" style="opacity:0;transition:opacity 0.15s;padding:3px 6px;background:none;border:1px solid var(--color-border);border-radius:5px;cursor:pointer;font-size:0.68rem;color:var(--color-text-secondary);">⋯</button>
          </td>
        </tr>`;
    };

    const renderSection = (section, tasks) => {
      const done = tasks.filter(t=>t.status==='completed').length;
      return `
        <tbody class="project-section" data-section-id="${section.id}">
          <tr class="section-header" data-section-id="${section.id}" style="cursor:pointer;user-select:none;">
            <td colspan="${totalCols}" style="padding:6px 14px;border-top:1px solid var(--color-border-light);">
              <div class="section-header-inner" style="display:flex;align-items:center;gap:8px;flex-wrap:nowrap;overflow:hidden;"
                  onmouseenter="this.querySelector('.section-rename-btn').style.opacity='1'"
                  onmouseleave="this.querySelector('.section-rename-btn').style.opacity='0'">
                <span class="section-chevron" style="font-size:0.7rem;color:var(--color-text-tertiary);transition:transform 0.2s;display:inline-block;transform:rotate(90deg);flex-shrink:0;">▶</span>
                <span style="width:10px;height:10px;border-radius:50%;background:${section.color};flex-shrink:0;display:inline-block;"></span>
                <span class="section-name-text" data-section-id="${section.id}" style="font-weight:700;font-size:0.82rem;color:var(--color-text);cursor:text;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex-shrink:1;min-width:40px;" title="${ASMS.Utils.escapeHtml(section.name)}">${ASMS.Utils.escapeHtml(section.name)}</span>
                <span style="font-size:0.72rem;color:var(--color-text-tertiary);background:var(--color-border);border-radius:8px;padding:0 6px;white-space:nowrap;flex-shrink:0;">${done}/${tasks.length}</span>
                <button class="section-rename-btn" data-section-id="${section.id}" title="Đổi tên nhóm"
                    style="opacity:0;transition:opacity 0.15s;padding:2px 6px;background:none;border:1px solid var(--color-border);border-radius:5px;font-size:0.75rem;cursor:pointer;color:var(--color-text-secondary);line-height:1;flex-shrink:0;white-space:nowrap;">···</button>
                <button class="section-add-task-btn" data-section-id="${section.id}" style="padding:2px 8px;border:1px dashed var(--color-border);background:none;border-radius:5px;font-size:0.72rem;cursor:pointer;color:var(--color-text-tertiary);flex-shrink:0;white-space:nowrap;">
                  + Thêm task
                </button>
              </div>
            </td>
          </tr>
          <tr class="section-inline-add" data-section-id="${section.id}" style="display:none;">
            <td colspan="${totalCols}" style="padding:6px 28px;">
              <input type="text" class="section-new-task-input" data-section-id="${section.id}"
                placeholder="Tên task mới... (Enter để lưu, Esc để hủy)"
                style="width:100%;padding:5px 8px;border:1px solid var(--color-accent);border-radius:5px;background:var(--color-bg);font-size:0.8rem;color:var(--color-text);outline:none;box-sizing:border-box;">
            </td>
          </tr>
          ${tasks.length > 0 ? tasks.map(t => renderTaskRow(t, section.id)).join('') : `
          <tr class="section-task-row" data-section-id="${section.id}">
            <td colspan="${totalCols}" style="padding:8px 28px;font-size:0.78rem;color:var(--color-text-tertiary);font-style:italic;">Chưa có task nào</td>
          </tr>`}
        </tbody>`;
    };

    const tab = this._projectTab || 'tasks';

    return `
      <!-- Project Header + Tabs -->
      <div style="background:var(--color-card-bg);border-bottom:1px solid var(--color-border);">
        <!-- Top info row -->
        <div style="padding:12px 20px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
          <div>
            <div style="font-size:0.68rem;color:var(--color-text-tertiary);text-transform:uppercase;font-weight:700;margin-bottom:2px;">DỰ ÁN</div>
            <h2 style="margin:0;font-size:1.05rem;font-weight:700;">${title}</h2>
          </div>
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <div style="display:flex;align-items:center;gap:6px;">
              <div style="width:70px;background:var(--color-border);border-radius:3px;height:5px;overflow:hidden;">
                <div style="height:100%;width:${progress}%;background:${progress>=80?'#22c55e':progress>=50?'#f59e0b':'#ef4444'};border-radius:3px;"></div>
              </div>
              <span style="font-size:0.75rem;font-weight:700;">${progress}%</span>
              <span style="font-size:0.7rem;color:var(--color-text-tertiary);">${doneTasks}/${totalTasks}</span>
              ${overdue>0?`<span style="font-size:0.7rem;color:#ef4444;font-weight:700;">⚠️${overdue} trễ</span>`:''}
            </div>
            <button id="btn-proj-excel-template" data-proj-id="${projId}" style="padding:5px 10px;background:none;border:1px solid var(--color-success);border-radius:5px;font-size:0.75rem;cursor:pointer;color:var(--color-success);display:flex;align-items:center;gap:4px;" title="Tải Excel mẫu (bao gồm dữ liệu hiện tại)">
              <i data-lucide="file-spreadsheet" style="width:12px;height:12px;"></i> Excel Mẫu
            </button>
            ${ASMS.Auth.canEdit('operations') ? `<button id="btn-proj-excel-import" data-proj-id="${projId}" style="padding:5px 10px;background:none;border:1px solid var(--color-accent);border-radius:5px;font-size:0.75rem;cursor:pointer;color:var(--color-accent);display:flex;align-items:center;gap:4px;" title="Nhập công việc từ Excel vào dự án này">
              <i data-lucide="upload-cloud" style="width:12px;height:12px;"></i> Nhập Excel
            </button>
            <input type="file" id="proj-excel-import-file" accept=".xlsx,.xls" style="display:none;" data-proj-id="${projId}">` : ''}
            <button id="btn-proj-excel-export" data-proj-id="${projId}" style="padding:5px 10px;background:none;border:1px solid var(--color-border);border-radius:5px;font-size:0.75rem;cursor:pointer;color:var(--color-text-secondary);display:flex;align-items:center;gap:4px;" title="Xuất toàn bộ công việc của dự án ra Excel">
              <i data-lucide="download" style="width:12px;height:12px;"></i> Xuất Excel
            </button>
            ${ASMS.Auth.canEdit('operations') && (tab==='tasks'||tab==='kanban'||tab==='gantt')?`
            <button class="btn btn--primary btn--sm" id="btn-add-task" style="padding:5px 10px;font-size:0.75rem;display:flex;align-items:center;gap:4px;">
              <i data-lucide="plus" style="width:12px;height:12px;"></i> Task
            </button>`:''}
            ${tab==='tasks'?`
            <button id="btn-proj-completion-filter" style="padding:5px 10px;background:none;border:1px solid ${this._projCompletionFilter!=='all'?'var(--color-accent)':'var(--color-border)'};border-radius:5px;font-size:0.75rem;cursor:pointer;color:${this._projCompletionFilter!=='all'?'var(--color-accent)':'var(--color-text-secondary)'};display:flex;align-items:center;gap:4px;" title="Lọc theo trạng thái hoàn thành">
              <i data-lucide="filter" style="width:12px;height:12px;"></i>
              ${{all:'Tất cả tác vụ',active:'Đang diễn ra',completed:'Đã hoàn thành'}[this._projCompletionFilter]}
              ${this._projCompletionFilter!=='all'?'<span style="width:6px;height:6px;border-radius:50%;background:var(--color-accent);flex-shrink:0;"></span>':''}
            </button>
            ${ASMS.Auth.canEdit('operations') ? `<button id="btn-add-section" style="padding:5px 10px;background:none;border:1px dashed var(--color-border);border-radius:5px;font-size:0.75rem;cursor:pointer;color:var(--color-text-secondary);display:flex;align-items:center;gap:4px;">
              <i data-lucide="folder-plus" style="width:12px;height:12px;"></i> Nhóm
            </button>` : ''}
            <button id="btn-proj-col-customize" style="padding:5px 10px;background:none;border:1px solid var(--color-border);border-radius:5px;font-size:0.75rem;cursor:pointer;color:var(--color-text-secondary);display:flex;align-items:center;gap:4px;"
              onmouseenter="this.style.borderColor='var(--color-accent)';this.style.color='var(--color-accent)'"
              onmouseleave="this.style.borderColor='var(--color-border)';this.style.color='var(--color-text-secondary)'"
              title="Tùy chỉnh các cột hiển thị">
              <i data-lucide="settings-2" style="width:12px;height:12px;"></i> Tùy chỉnh cột
            </button>`:''}
          </div>
        </div>
        <!-- Tabs -->
        <div style="display:flex;gap:0;padding:0 20px;">
          ${[
            {id:'tasks',     icon:'list',          label:'Danh sách'},
            {id:'kanban',    icon:'kanban',         label:'Kanban'},
            {id:'gantt',     icon:'milestone',      label:'Gantt'},
            {id:'dashboard', icon:'layout-dashboard',label:'Bảng điều khiển'},
            {id:'activity',  icon:'activity',       label:'Hoạt động'},
          ].map(t=>`
            <button class="proj-tab-btn" data-tab="${t.id}" style="padding:8px 14px;background:none;border:none;border-bottom:2px solid ${tab===t.id?'var(--color-accent)':'transparent'};
              color:${tab===t.id?'var(--color-accent)':'var(--color-text-secondary)'};font-size:0.8rem;font-weight:${tab===t.id?700:500};cursor:pointer;display:flex;align-items:center;gap:5px;margin-bottom:-1px;">
              <i data-lucide="${t.icon}" style="width:13px;height:13px;"></i> ${t.label}
            </button>`).join('')}
        </div>
      </div>

      <!-- Tab content -->
      <div style="flex:1;overflow:hidden;display:flex;flex-direction:column;">
        ${tab === 'tasks' ? `
        <!-- TASKS TAB -->
        <div style="flex:1;overflow:auto;">
          <table id="proj-tasks-table" style="width:100%;border-collapse:collapse;table-layout:fixed;min-width:500px;">
            <colgroup>
              <col id="proj_task_name" style="width:${this._getColWidth('proj_task_name', 220)}px;min-width:120px;">
              ${colDefs.map(c => `<col id="${c.id}" style="width:${this._getColWidth(c.id, c.w)}px;">`).join('')}
              <col style="width:50px;">
            </colgroup>
            <thead style="position:sticky;top:0;z-index:10;background:var(--color-bg-tertiary);border-bottom:2px solid var(--color-border);">
              <tr style="font-size:0.78rem;color:var(--color-text-secondary);">
                <th class="resizable-th" data-col="proj_task_name"
                    style="padding:8px 12px;padding-left:28px;text-align:left;font-weight:600;white-space:nowrap;position:relative;">
                  CÔNG VIỆC
                  <span class="col-resizer"></span>
                </th>
                ${colDefs.map(c => `
                  <th class="resizable-th" data-col="${c.id}" data-order-col="${c.id}" draggable="true"
                      style="padding:8px 6px 8px 12px;text-align:left;font-weight:600;white-space:nowrap;position:relative;cursor:default;user-select:none;">
                    <div style="display:flex;align-items:center;gap:3px;">
                      <span class="col-drag-handle" title="Kéo để sắp xếp" style="cursor:grab;color:var(--color-text-tertiary);font-size:0.85rem;padding-right:2px;flex-shrink:0;line-height:1;">⠿</span>
                      <span>${(colMeta[c.id]?.label||c.label).toUpperCase()}</span>
                    </div>
                    <span class="col-resizer"></span>
                  </th>`).join('')}
                <th style="padding:8px 12px;"></th>
              </tr>
            </thead>
            ${sections.map(sec => renderSection(sec, visibleTasks.filter(t=>t.sectionId===sec.id))).join('')}
            ${unassigned.length > 0 ? renderSection({id:'__none__',name:'Chưa phân nhóm',color:'#94a3b8',order:999}, unassigned) : ''}
          </table>
          <div id="add-section-form" style="display:none;margin:8px 20px;">
            <div style="display:flex;gap:8px;padding:10px 14px;border:1px dashed var(--color-accent);border-radius:8px;background:var(--color-accent-bg);">
              <input type="text" id="new-section-name" placeholder="Tên nhóm mới..." style="flex:1;padding:6px 10px;border:1px solid var(--color-border);border-radius:5px;font-size:0.82rem;background:var(--color-bg);color:var(--color-text);outline:none;">
              <button id="save-new-section" class="btn btn--primary btn--sm">Tạo nhóm</button>
              <button id="cancel-new-section" class="btn btn--secondary btn--sm">Hủy</button>
            </div>
          </div>
        </div>` :
        tab === 'kanban' ? `
        <!-- KANBAN TAB -->
        <div style="flex:1;overflow:auto;padding:16px 20px;">
          ${this._renderKanbanView()}
        </div>` :
        tab === 'gantt' ? `
        <!-- GANTT TAB -->
        <div style="flex:1;overflow:auto;padding:16px 20px;">
          ${this._renderGanttView()}
        </div>` :
        tab === 'dashboard' ? `
        <!-- DASHBOARD TAB -->
        ${this._renderProjectDashboardTab(projId, allTasks, sections, employees)}` : `
        <!-- ACTIVITY TAB -->
        ${this._renderProjectActivityTab(projId)}`}
      </div>`;
  },

  // ─── PROJECT ACTIVITY TAB ────────────────────────────────────────

  _buildProjActivityTimelineHtml(projId, search) {
    const allLogs = ASMS.ActivityLog.getByProject(projId);

    // Filter logs
    const filteredLogs = allLogs.filter(l => {
      if (!search) return true;
      const s = search.toLowerCase();
      return (
        (l.action  && l.action.toLowerCase().includes(s))  ||
        (l.details && l.details.toLowerCase().includes(s)) ||
        (l.userName && l.userName.toLowerCase().includes(s))
      );
    });

    // Group by date
    const groups = {};
    filteredLogs.forEach(log => {
      const key = new Date(log.timestamp).toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' });
      if (!groups[key]) groups[key] = [];
      groups[key].push(log);
    });

    const renderItem = (log) => {
      const info         = ASMS.ActivityLog.getCategoryInfo(log.category);
      const relativeTime = ASMS.Utils.formatRelativeTime(log.timestamp);
      const exactTime    = ASMS.Utils.formatDateTime(log.timestamp);
      let relatedLabel = '';
      if (log.relatedType === 'task' && log.relatedId) {
        const t = ASMS.Store.getById('tasks', log.relatedId);
        relatedLabel = t ? t.title : log.relatedId;
      }
      return `
        <div style="display:flex;gap:12px;padding:10px 0;border-bottom:1px solid var(--color-border-light);">
          <div style="width:32px;height:32px;border-radius:50%;background:${info.bg};color:${info.color};display:flex;align-items:center;justify-content:center;flex-shrink:0;">
            <i data-lucide="${info.icon}" style="width:14px;height:14px;"></i>
          </div>
          <div style="flex:1;min-width:0;">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:2px;">
              <strong style="font-size:0.82rem;color:var(--color-text);">${ASMS.Utils.escapeHtml(log.action)}</strong>
              <span style="background:${info.bg};color:${info.color};font-size:0.68rem;padding:1px 6px;border-radius:8px;">${info.label}</span>
            </div>
            ${log.details ? `<div style="font-size:0.78rem;color:var(--color-text-secondary);margin-bottom:2px;">${ASMS.Utils.escapeHtml(log.details)}</div>` : ''}
            ${relatedLabel ? `<div style="font-size:0.72rem;color:var(--color-accent);">📌 ${ASMS.Utils.escapeHtml(relatedLabel.slice(0,60))}</div>` : ''}
            <div style="display:flex;gap:12px;margin-top:4px;font-size:0.72rem;color:var(--color-text-tertiary);">
              <span><i data-lucide="user" style="width:11px;height:11px;vertical-align:middle;"></i> ${ASMS.Utils.escapeHtml(log.userName || 'Hệ thống')}</span>
              <span title="${exactTime}"><i data-lucide="clock" style="width:11px;height:11px;vertical-align:middle;"></i> ${relativeTime}</span>
            </div>
          </div>
        </div>`;
    };

    return Object.entries(groups).length > 0
      ? Object.entries(groups).map(([dateLabel, logs]) => `
          <div style="margin-bottom:20px;">
            <div style="font-size:0.72rem;font-weight:700;color:var(--color-text-tertiary);text-transform:uppercase;letter-spacing:0.5px;padding:6px 0;border-bottom:1px solid var(--color-border);margin-bottom:8px;">${dateLabel}</div>
            ${logs.map(renderItem).join('')}
          </div>`).join('')
      : `<div style="text-align:center;padding:40px 20px;color:var(--color-text-tertiary);"><i data-lucide="inbox" style="width:32px;height:32px;margin-bottom:8px;opacity:0.5;"></i><div>Không có hoạt động nào${search ? ` khớp "${ASMS.Utils.escapeHtml(search)}"` : ''}</div></div>`;
  },

  _renderProjectActivityTab(projId) {
    const project   = ASMS.Store.getById('projects', projId);
    const employees = ASMS.Store.getAll('employees');
    const users     = ASMS.Store.getAll('users');
    const search    = this._activitySearch || '';

    // Helper: get unique users who acted in this project
    const allLogs = ASMS.ActivityLog.getByProject(projId);
    const actorIds = [...new Set(allLogs.map(l => l.userId))];
    const uniqueActors = actorIds.map(uid => {
      const u = users.find(u => u.id === uid);
      return u ? { id: uid, name: u.fullName } : { id: uid, name: uid };
    });

    const filteredLogs = allLogs.filter(l => {
      if (!search) return true;
      const s = search.toLowerCase();
      return (
        (l.action  && l.action.toLowerCase().includes(s))  ||
        (l.details && l.details.toLowerCase().includes(s)) ||
        (l.userName && l.userName.toLowerCase().includes(s))
      );
    });

    const timelineHtml = this._buildProjActivityTimelineHtml(projId, search);

    return `
      <div style="flex:1;display:flex;flex-direction:column;height:100%;overflow:hidden;">
        <!-- Search bar -->
        <div style="padding:12px 20px;border-bottom:1px solid var(--color-border);background:var(--color-card-bg);flex-shrink:0;">
          <div style="display:flex;gap:10px;align-items:center;">
            <div style="display:flex;align-items:center;gap:8px;flex:1;background:var(--color-bg);border:1px solid var(--color-border);border-radius:8px;padding:7px 12px;">
              <i data-lucide="search" style="width:14px;height:14px;color:var(--color-text-tertiary);flex-shrink:0;"></i>
              <input type="text" id="proj-activity-search" value="${ASMS.Utils.escapeHtml(search)}" placeholder="Tìm kiếm trong nhật ký dự án..."
                style="border:none;background:transparent;color:var(--color-text);font-size:0.82rem;outline:none;flex:1;min-width:0;">
            </div>
            <div style="font-size:0.78rem;color:var(--color-text-tertiary);white-space:nowrap;"><strong style="color:var(--color-text);">${filteredLogs.length}</strong> hoạt động</div>
          </div>
        </div>
        <!-- Actors summary chips -->
        ${uniqueActors.length > 0 ? `
        <div style="padding:8px 20px;border-bottom:1px solid var(--color-border-light);display:flex;gap:6px;flex-wrap:wrap;align-items:center;background:var(--color-bg-tertiary);flex-shrink:0;">
          <span style="font-size:0.72rem;color:var(--color-text-tertiary);font-weight:700;">Người tham gia:</span>
          ${uniqueActors.map(a => {
            const emp = employees.find(e => e.fullName === a.name);
            return `<span style="display:inline-flex;align-items:center;gap:4px;padding:2px 8px;background:var(--color-accent-bg);color:var(--color-accent);border-radius:10px;font-size:0.72rem;font-weight:600;">
              ${emp ? ASMS.Utils.getAvatarHtml(emp.avatar, emp.color, 'sm') : ''}
              ${ASMS.Utils.escapeHtml(a.name.split(' ').pop())}
            </span>`;
          }).join('')}
        </div>` : ''}
        <!-- Timeline -->
        <div id="proj-activity-timeline" style="flex:1;overflow-y:auto;padding:16px 20px;">
          ${timelineHtml}
        </div>
      </div>`;
  },

  // ─── PROJECT DASHBOARD TAB ──────────────────────────────────────
  _renderProjectDashboardTab(projId, allTasks, sections, employees) {
    const now = new Date();
    const total     = allTasks.length;
    const completed = allTasks.filter(t => t.status === 'completed').length;
    const inProg    = allTasks.filter(t => t.status === 'in_progress').length;
    const review    = allTasks.filter(t => t.status === 'review').length;
    const pending   = allTasks.filter(t => t.status === 'pending').length;
    const overdue   = allTasks.filter(t => t.status !== 'completed' && t.dueDate && new Date(t.dueDate) < now).length;
    const progress  = total > 0 ? Math.round(allTasks.reduce((s,t) => s + (t.progress||0), 0) / total) : 0;

    // ── Thống kê thời gian THỰC TẾ (suy từ task) ───────────────────
    const _proj = ASMS.Store.getById('projects', projId);
    const _startArr = [];
    allTasks.forEach(t => { const d = t.startDate || t.createdAt; if (d) _startArr.push(new Date(d).getTime()); });
    if (_proj && _proj.startDate) _startArr.push(new Date(_proj.startDate).getTime());
    if (_proj && _proj.createdAt)  _startArr.push(new Date(_proj.createdAt).getTime());
    const _startMs   = _startArr.length ? Math.min(..._startArr) : null;
    const _finished  = (_proj && _proj.status === 'completed') || (total > 0 && completed === total);
    const _compArr   = allTasks.filter(t => t.status === 'completed' && t.completedDate).map(t => new Date(t.completedDate).getTime());
    const _endMs     = (_finished && _compArr.length) ? Math.max(..._compArr) : null;
    const _durDays   = (_startMs != null && _endMs != null) ? Math.max(0, Math.round((_endMs - _startMs) / 86400000)) : null;
    const _runDays   = (_startMs != null && _endMs == null) ? Math.max(0, Math.round((now.getTime() - _startMs) / 86400000)) : null;

    // Due soon (next 7 days, not completed)
    const soon = allTasks.filter(t => {
      if (t.status === 'completed' || !t.dueDate) return false;
      const d = new Date(t.dueDate); d.setHours(0,0,0,0);
      const diff = Math.ceil((d - now) / 86400000);
      return diff >= 0 && diff <= 7;
    });

    // By assignee stats
    const byAssignee = {};
    allTasks.forEach(t => {
      const id = t.assigneeId || '__none__';
      if (!byAssignee[id]) byAssignee[id] = { total: 0, done: 0 };
      byAssignee[id].total++;
      if (t.status === 'completed') byAssignee[id].done++;
    });

    // By section stats
    const sectionStats = sections.map(sec => {
      const ts = allTasks.filter(t => t.sectionId === sec.id);
      const d  = ts.filter(t => t.status === 'completed').length;
      return { name: sec.name, color: sec.color, total: ts.length, done: d };
    });
    const unsecTotal = allTasks.filter(t => !t.sectionId || !sections.find(s => s.id === t.sectionId)).length;
    if (unsecTotal > 0) {
      const ud = allTasks.filter(t => (!t.sectionId || !sections.find(s => s.id === t.sectionId)) && t.status === 'completed').length;
      sectionStats.push({ name: 'Chưa phân nhóm', color: '#94a3b8', total: unsecTotal, done: ud });
    }

    const kpiCard = (icon, label, value, color, sub = '') => `
      <div style="background:var(--color-card-bg);border:1px solid var(--color-border);border-radius:10px;padding:16px 18px;display:flex;flex-direction:column;gap:6px;min-width:0;">
        <div style="display:flex;align-items:center;gap:8px;">
          <div style="width:32px;height:32px;border-radius:8px;background:${color}22;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
            <i data-lucide="${icon}" style="width:16px;height:16px;color:${color};"></i>
          </div>
          <span style="font-size:0.75rem;color:var(--color-text-secondary);font-weight:500;">${label}</span>
        </div>
        <div style="font-size:1.6rem;font-weight:800;color:var(--color-text);line-height:1;">${value}</div>
        ${sub ? `<div style="font-size:0.7rem;color:var(--color-text-tertiary);">${sub}</div>` : ''}
      </div>`;

    return `
      <div style="flex:1;overflow-y:auto;padding:18px 20px;display:flex;flex-direction:column;gap:18px;">

        <!-- KPI Row -->
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:12px;">
          ${kpiCard('check-circle-2', 'Hoàn thành', completed, '#22c55e', `${total > 0 ? Math.round(completed/total*100) : 0}% tổng số`)}
          ${kpiCard('play-circle',    'Đang làm',   inProg,    '#3b82f6', `${inProg} task`)}
          ${kpiCard('clock',          'Chờ làm',    pending,   '#94a3b8', `${pending} task`)}
          ${kpiCard('help-circle',    'Chờ duyệt',  review,    '#f59e0b', `${review} task`)}
          ${kpiCard('alert-circle',   'Quá hạn',    overdue,   '#ef4444', overdue > 0 ? 'Cần xử lý gấp' : 'Tốt!')}
          ${kpiCard('bar-chart-2',    'Tiến độ TB', progress + '%', progress >= 70 ? '#22c55e' : progress >= 40 ? '#f59e0b' : '#ef4444', `${completed}/${total} task done`)}
          ${kpiCard('calendar-check', 'Ngày kết thúc', _endMs ? ASMS.Utils.formatDate(new Date(_endMs).toISOString()) : 'Chưa xong', _endMs ? '#22c55e' : '#94a3b8', _endMs ? 'Hoàn thành thực tế' : 'Đang thực hiện')}
          ${kpiCard('timer',          'Tổng thời gian', _durDays != null ? _durDays + ' ngày' : (_runDays != null ? _runDays + ' ngày' : '—'), '#8b5cf6', _durDays != null ? 'Bắt đầu → kết thúc' : (_runDays != null ? 'Đang chạy' : ''))}
        </div>

        <!-- Bottom row: sections + assignees + upcoming -->
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:14px;align-items:start;">

          <!-- Section breakdown -->
          <div style="background:var(--color-card-bg);border:1px solid var(--color-border);border-radius:10px;padding:16px;">
            <div style="font-size:0.78rem;font-weight:700;color:var(--color-text);margin-bottom:12px;display:flex;align-items:center;gap:6px;">
              <i data-lucide="layers" style="width:13px;height:13px;color:var(--color-accent);"></i> Theo nhóm công việc
            </div>
            ${sectionStats.length > 0 ? sectionStats.map(s => {
              const pct = s.total > 0 ? Math.round(s.done / s.total * 100) : 0;
              return `
              <div style="margin-bottom:10px;">
                <div style="display:flex;justify-content:space-between;margin-bottom:4px;font-size:0.75rem;">
                  <span style="color:var(--color-text);font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:130px;" title="${ASMS.Utils.escapeHtml(s.name)}">${ASMS.Utils.escapeHtml(s.name)}</span>
                  <span style="color:var(--color-text-tertiary);flex-shrink:0;">${s.done}/${s.total}</span>
                </div>
                <div style="height:6px;background:var(--color-border);border-radius:3px;overflow:hidden;">
                  <div style="height:100%;width:${pct}%;background:${s.color};border-radius:3px;transition:width 0.3s;"></div>
                </div>
              </div>`;
            }).join('') : '<div style="color:var(--color-text-tertiary);font-size:0.78rem;">Chưa có nhóm nào</div>'}
          </div>

          <!-- Assignee breakdown -->
          <div style="background:var(--color-card-bg);border:1px solid var(--color-border);border-radius:10px;padding:16px;">
            <div style="font-size:0.78rem;font-weight:700;color:var(--color-text);margin-bottom:12px;display:flex;align-items:center;gap:6px;">
              <i data-lucide="users" style="width:13px;height:13px;color:var(--color-accent);"></i> Theo người phụ trách
            </div>
            ${Object.entries(byAssignee).map(([id, stat]) => {
              const emp = employees.find(e => e.id === id);
              const name = emp ? emp.fullName.split(' ').pop() : 'Chưa giao';
              const color = emp ? (emp.color || '#3b82f6') : '#94a3b8';
              const pct = stat.total > 0 ? Math.round(stat.done / stat.total * 100) : 0;
              return `
              <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;">
                ${ASMS.Utils.getAvatarHtml(emp ? emp.avatar : '?', color, 'sm')}
                <div style="flex:1;min-width:0;">
                  <div style="display:flex;justify-content:space-between;font-size:0.72rem;margin-bottom:3px;">
                    <span style="color:var(--color-text);font-weight:600;">${ASMS.Utils.escapeHtml(name)}</span>
                    <span style="color:var(--color-text-tertiary);">${stat.done}/${stat.total}</span>
                  </div>
                  <div style="height:5px;background:var(--color-border);border-radius:3px;overflow:hidden;">
                    <div style="height:100%;width:${pct}%;background:${color};border-radius:3px;"></div>
                  </div>
                </div>
              </div>`;
            }).join('') || '<div style="color:var(--color-text-tertiary);font-size:0.78rem;">Chưa giao task</div>'}
          </div>

          <!-- Due soon -->
          <div style="background:var(--color-card-bg);border:1px solid var(--color-border);border-radius:10px;padding:16px;">
            <div style="font-size:0.78rem;font-weight:700;color:var(--color-text);margin-bottom:12px;display:flex;align-items:center;gap:6px;">
              <i data-lucide="calendar-clock" style="width:13px;height:13px;color:#f59e0b;"></i> Sắp đến hạn (7 ngày)
            </div>
            ${soon.length > 0 ? soon.slice(0, 8).map(t => {
              const emp = employees.find(e => e.id === t.assigneeId);
              const d = new Date(t.dueDate); d.setHours(0,0,0,0);
              const diff = Math.ceil((d - now) / 86400000);
              const urgentColor = diff === 0 ? '#ef4444' : diff <= 2 ? '#f59e0b' : 'var(--color-text-tertiary)';
              return `
              <div class="task-link-view" data-id="${t.id}" style="display:flex;align-items:center;gap:7px;padding:5px 0;border-bottom:1px solid var(--color-border-light);cursor:pointer;">
                ${ASMS.Utils.getAvatarHtml(emp ? emp.avatar : '?', emp ? (emp.color||'#3b82f6') : '#94a3b8', 'sm')}
                <span style="flex:1;font-size:0.75rem;color:var(--color-text);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${ASMS.Utils.escapeHtml(t.title)}">${ASMS.Utils.escapeHtml(t.title)}</span>
                <span style="font-size:0.68rem;color:${urgentColor};font-weight:700;white-space:nowrap;flex-shrink:0;">${diff === 0 ? 'Hôm nay' : diff + 'n'}</span>
              </div>`;
            }).join('') : `<div style="color:var(--color-text-tertiary);font-size:0.78rem;text-align:center;padding:12px 0;"><i data-lucide="check-circle-2" style="width:20px;height:20px;display:block;margin:0 auto 6px;color:#22c55e;"></i>Không có task sắp hết hạn</div>`}
          </div>

        </div>
      </div>`;
  },

  // ─── COLUMN CUSTOMIZE PANEL ─────────────────────────────────────
  _showColCustomizePanel(anchorEl) {
    document.getElementById('col-customize-panel')?.remove();
    const vis     = this._getVisibleCols();
    const colDefs = this._getColDefs();
    const rect    = anchorEl.getBoundingClientRect();

    const panel = document.createElement('div');
    panel.id = 'col-customize-panel';
    panel.style.cssText = `
      position:fixed; z-index:9999;
      top:${rect.bottom + 6}px; right:${window.innerWidth - rect.right}px;
      background:var(--color-card-bg); border:1px solid var(--color-border);
      border-radius:10px; box-shadow:0 8px 24px rgba(0,0,0,0.2);
      width:240px; padding:0; overflow:hidden;
      animation: notifPop 0.18s ease;
    `;

    panel.innerHTML = `
      <div style="padding:10px 14px 8px;border-bottom:1px solid var(--color-border);display:flex;align-items:center;justify-content:space-between;">
        <span style="font-size:0.82rem;font-weight:700;color:var(--color-text);">Tùy chỉnh cột</span>
        <button id="col-cust-reset" style="font-size:0.7rem;color:var(--color-accent);background:none;border:none;cursor:pointer;padding:0;">Đặt lại mặc định</button>
      </div>
      <div style="padding:6px 0;max-height:340px;overflow-y:auto;" id="col-cust-list">
        ${colDefs.map(c => `
          <div class="col-cust-row" data-cust-col-id="${c.id}" draggable="true"
            style="display:flex;align-items:center;gap:8px;padding:7px 14px;cursor:default;transition:background 0.1s;border:2px solid transparent;"
            onmouseenter="this.style.background='var(--color-bg-hover)'"
            onmouseleave="this.style.background=''">
            <span style="color:var(--color-text-tertiary);font-size:1rem;cursor:grab;flex-shrink:0;" title="Kéo để sắp xếp">⠿</span>
            <span style="flex:1;font-size:0.82rem;color:var(--color-text);">${c.label}</span>
            <div class="col-toggle" data-col-id="${c.id}" style="
              width:34px;height:18px;border-radius:9px;position:relative;cursor:pointer;transition:background 0.2s;
              background:${vis.has(c.id) ? 'var(--color-accent)' : 'var(--color-border)'};flex-shrink:0;">
              <div style="
                position:absolute;top:2px;left:${vis.has(c.id) ? '16px' : '2px'};
                width:14px;height:14px;border-radius:50%;background:#fff;
                transition:left 0.2s;box-shadow:0 1px 3px rgba(0,0,0,0.2);"></div>
            </div>
          </div>`).join('')}
      </div>
    `;

    document.body.appendChild(panel);
    if (window.lucide) lucide.createIcons({ nodes: [panel] });

    const _refreshAfterColChange = () => {
      const container = document.getElementById('tasks-data-container');
      if (container) {
        container.innerHTML = this._renderListView();
        if (window.lucide) lucide.createIcons();
        this._initColResize();
        this._initColDrag();
      } else {
        // Project view — header + colgroup must rebuild
        panel.remove();
        this._reRenderPage();
      }
    };

    // Toggle events
    panel.querySelectorAll('.col-toggle').forEach(tog => {
      tog.addEventListener('click', () => {
        const id    = tog.dataset.colId;
        const nowOn = !this._getVisibleCols().has(id);
        this._setColVisible(id, nowOn);
        tog.style.background = nowOn ? 'var(--color-accent)' : 'var(--color-border)';
        tog.querySelector('div').style.left = nowOn ? '16px' : '2px';
        _refreshAfterColChange();
      });
    });

    // Reset to default
    panel.querySelector('#col-cust-reset').addEventListener('click', () => {
      localStorage.removeItem('tasks_visible_cols');
      localStorage.removeItem('tasks_col_order');
      panel.remove();
      const container = document.getElementById('tasks-data-container');
      if (container) {
        container.innerHTML = this._renderListView();
        if (window.lucide) lucide.createIcons();
        this._initColResize();
        this._initColDrag();
      } else {
        this._reRenderPage();
      }
    });

    // ── Drag-to-reorder inside the panel ──────────────────────────
    let panelDragId = null;
    const refreshPanelAndTable = _refreshAfterColChange;

    panel.querySelectorAll('.col-cust-row').forEach(row => {
      row.addEventListener('dragstart', e => {
        panelDragId = row.dataset.custColId;
        e.dataTransfer.effectAllowed = 'move';
        setTimeout(() => row.style.opacity = '0.4', 0);
      });
      row.addEventListener('dragend', () => {
        row.style.opacity = '';
        panel.querySelectorAll('.col-cust-row').forEach(r => r.style.borderTop = r.style.borderBottom = '');
        panelDragId = null;
      });
      row.addEventListener('dragover', e => {
        if (!panelDragId || row.dataset.custColId === panelDragId) return;
        e.preventDefault();
        const rect   = row.getBoundingClientRect();
        const before = e.clientY < rect.top + rect.height / 2;
        panel.querySelectorAll('.col-cust-row').forEach(r => r.style.borderTop = r.style.borderBottom = '');
        row.style[before ? 'borderTop' : 'borderBottom'] = '2px solid var(--color-accent)';
      });
      row.addEventListener('drop', e => {
        e.preventDefault();
        const targetId = row.dataset.custColId;
        if (!panelDragId || panelDragId === targetId) return;
        const rect   = row.getBoundingClientRect();
        const before = e.clientY < rect.top + rect.height / 2;
        const order  = this._getColOrder();
        this._getColDefs().forEach(c => { if (!order.includes(c.id)) order.push(c.id); });
        const fi = order.indexOf(panelDragId);
        order.splice(fi, 1);
        let ti = order.indexOf(targetId);
        order.splice(before ? ti : ti + 1, 0, panelDragId);
        this._setColOrder(order);
        panel.remove();
        refreshPanelAndTable();
      });
    });

    // Close on outside click
    setTimeout(() => {
      const close = (e) => {
        if (!panel.contains(e.target) && !anchorEl.contains(e.target)) {
          panel.remove();
          document.removeEventListener('mousedown', close);
        }
      };
      document.addEventListener('mousedown', close);
    }, 50);
  },

  _renderProjActivityTimeline(container) {
    const filter = this._currentSidebarFilter;
    if (!filter.startsWith('project_')) return;
    const projId = filter.replace('project_', '');
    const search = this._activitySearch || '';

    // Update count indicator in DOM if it exists next to search box
    const allLogs = ASMS.ActivityLog.getByProject(projId);
    const filteredCount = allLogs.filter(l => {
      if (!search) return true;
      const s = search.toLowerCase();
      return (l.action||'').toLowerCase().includes(s) || (l.details||'').toLowerCase().includes(s) || (l.userName||'').toLowerCase().includes(s);
    }).length;
    const countEl = container.closest('.tasks-body')?.querySelector('#proj-activity-search')?.closest('div')?.nextElementSibling;
    if (countEl && countEl.innerHTML.includes('hoạt động')) {
      countEl.innerHTML = `<strong style="color:var(--color-text);">${filteredCount}</strong> hoạt động`;
    }

    container.innerHTML = this._buildProjActivityTimelineHtml(projId, search);
    if (window.lucide) lucide.createIcons({ nodes: [container] });
  },

  // ─── VIEW 3: PROJECT PROGRESS DASHBOARD ──────────────────────────

  _renderProjectProgressDashboard(title, subtitle) {
    const projects  = ASMS.Store.getAll('projects');
    const customers = ASMS.Store.getAll('customers');
    const employees = ASMS.Store.getAll('employees');
    const tasks     = ASMS.Store.getAll('tasks').filter(t => !t.parentId);
    const now       = new Date();

    const totalProjects     = projects.length;
    const activeProjects    = projects.filter(p => p.status === 'active').length;
    const completedProjects = projects.filter(p => p.status === 'completed').length;
    const overdueProjects   = projects.filter(p => p.status !== 'completed' && p.dueDate && new Date(p.dueDate) < now).length;

    const getProjStats = (projId) => {
      const pt = tasks.filter(t => t.projectId === projId);
      const done = pt.filter(t => t.status === 'completed').length;
      const over = pt.filter(t => t.status !== 'completed' && t.dueDate && new Date(t.dueDate) < now).length;
      const prog = pt.length > 0 ? Math.round(pt.reduce((s,t) => s+(t.progress||0),0)/pt.length) : 0;

      // ── Thống kê thời gian THỰC TẾ (suy ra từ task) ──────────────
      const proj = projects.find(p => p.id === projId);
      const startMsArr = [];
      pt.forEach(t => { const d = t.startDate || t.createdAt; if (d) startMsArr.push(new Date(d).getTime()); });
      if (proj && proj.startDate) startMsArr.push(new Date(proj.startDate).getTime());
      if (proj && proj.createdAt)  startMsArr.push(new Date(proj.createdAt).getTime());
      const startMs = startMsArr.length ? Math.min(...startMsArr) : null;
      // Đã hoàn thành = mọi task xong (hoặc dự án đánh dấu hoàn thành)
      const finished = (proj && proj.status === 'completed') || (pt.length > 0 && done === pt.length);
      const compMsArr = pt.filter(t => t.status === 'completed' && t.completedDate).map(t => new Date(t.completedDate).getTime());
      const actualEndMs = (finished && compMsArr.length) ? Math.max(...compMsArr) : null;
      const durationDays = (startMs != null && actualEndMs != null) ? Math.max(0, Math.round((actualEndMs - startMs) / 86400000)) : null;
      const runningDays  = (startMs != null && actualEndMs == null) ? Math.max(0, Math.round((now.getTime() - startMs) / 86400000)) : null;
      return { total: pt.length, done, over, prog, startMs, actualEndMs, durationDays, runningDays };
    };

    const mode = this._projectViewMode || 'card';
    const modeBtn = (m, icon, label) => `
      <button class="proj-view-btn ${mode===m?'active':''}" data-mode="${m}"
        style="display:flex;align-items:center;gap:5px;padding:6px 14px;border:1px solid var(--color-border);
        background:${mode===m?'var(--color-accent)':'var(--color-card-bg)'};color:${mode===m?'#fff':'var(--color-text-secondary)'};
        border-radius:6px;cursor:pointer;font-size:0.8rem;font-weight:600;transition:all 0.15s;">
        <i data-lucide="${icon}" style="width:14px;height:14px;"></i> ${label}
      </button>`;

    const header = `
      <div style="padding:15px 25px;border-bottom:1px solid var(--color-border);background:var(--color-card-bg);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
        <div>
          <h2 style="margin:0;font-size:1.3rem;font-weight:700;display:flex;align-items:center;gap:8px;">
            <i data-lucide="trending-up" style="color:var(--color-success)"></i> ${title}
          </h2>
          <p style="margin:4px 0 0;font-size:0.8rem;color:var(--color-text-secondary);">${subtitle}</p>
        </div>
        <div style="display:flex;gap:8px;">
          ${modeBtn('card','layout-grid','Thẻ')}
          ${modeBtn('list','table','Danh sách')}
          ${modeBtn('gantt','gantt-chart','Gantt')}
        </div>
      </div>`;

    const summaryCards = `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px;margin-bottom:20px;">
        <div class="stat-card stat-card--info"><div class="stat-card__value">${totalProjects}</div><div class="stat-card__label">Tổng số dự án</div></div>
        <div class="stat-card stat-card--success"><div class="stat-card__value">${activeProjects}</div><div class="stat-card__label">Đang triển khai</div></div>
        <div class="stat-card stat-card--secondary"><div class="stat-card__value">${completedProjects}</div><div class="stat-card__label">Hoàn thành</div></div>
        <div class="stat-card stat-card--danger"><div class="stat-card__value">${overdueProjects}</div><div class="stat-card__label">Trễ deadline</div></div>
      </div>`;

    // ── CARD VIEW ─────────────────────────────────────────────────
    const cardView = `
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:16px;">
        ${projects.map(p => {
          const cust = customers.find(c => c.id === p.customerId);
          const mgr  = employees.find(e => e.id === p.managerId);
          const s    = getProjStats(p.id);
          const isOverdue = p.status !== 'completed' && p.dueDate && new Date(p.dueDate) < now;
          const progColor = s.prog>=80?'#22c55e':s.prog>=50?'#f59e0b':'#ef4444';
          return `
            <div style="background:var(--color-card-bg);border:1px solid var(--color-border);border-left:4px solid ${p.color||'var(--color-accent)'};border-radius:8px;padding:16px;display:flex;flex-direction:column;gap:12px;position:relative;">
              <span class="badge ${p.status==='completed'?'badge--success':'badge--info'}" style="position:absolute;top:14px;right:14px;font-size:0.68rem;">${p.status==='completed'?'Hoàn thành':'Đang làm'}</span>
              <div>
                <h3 style="margin:0 0 5px;font-size:0.95rem;font-weight:700;width:80%;line-height:1.3;">${ASMS.Utils.escapeHtml(p.name)}</h3>
                <div style="font-size:0.75rem;color:var(--color-text-secondary);">🏢 ${cust?ASMS.Utils.escapeHtml(cust.companyName||cust.name):'Vãng lai'}</div>
              </div>
              <div>
                <div style="display:flex;justify-content:space-between;font-size:0.75rem;margin-bottom:5px;">
                  <span style="color:var(--color-text-secondary);">Tiến độ tổng thể</span>
                  <strong style="color:${progColor};">${s.prog}%</strong>
                </div>
                <div style="background:var(--color-border);border-radius:4px;height:8px;overflow:hidden;">
                  <div style="height:100%;width:${s.prog}%;background:${progColor};border-radius:4px;transition:width 0.4s;"></div>
                </div>
              </div>
              <div style="display:flex;justify-content:space-between;font-size:0.75rem;color:var(--color-text-secondary);">
                <span>✅ <strong>${s.done}/${s.total}</strong> task</span>
                <span style="color:${s.over>0?'var(--color-danger)':'inherit'};">⚠️ <strong>${s.over}</strong> trễ</span>
                <span>👤 <strong>${mgr?mgr.fullName.split(' ').pop():'—'}</strong></span>
              </div>
              ${p.dueDate?`<div style="font-size:0.72rem;color:${isOverdue?'var(--color-danger)':'var(--color-text-tertiary)'};">${isOverdue?'🔴':'📅'} Hạn: ${ASMS.Utils.formatDate(p.dueDate)}</div>`:''}
              <div style="display:flex;gap:6px;">
                <button class="btn btn--secondary btn--sm btn-project-report" data-project-id="${p.id}" style="flex:1;padding:7px;font-size:0.78rem;font-weight:600;display:flex;align-items:center;justify-content:center;gap:4px;">
                  <i data-lucide="bar-chart-2" style="width:13px;height:13px;"></i> Báo cáo
                </button>
                <button class="btn btn--primary btn--sm btn-space-go" data-project-id="${p.id}" style="flex:2;padding:7px;font-size:0.78rem;font-weight:600;display:flex;align-items:center;justify-content:center;gap:4px;">
                  <i data-lucide="arrow-right-circle" style="width:13px;height:13px;"></i> Vào dự án
                </button>
              </div>
            </div>`;
        }).join('')}
      </div>`;

    // ── LIST VIEW ─────────────────────────────────────────────────
    const listView = `
      <div style="background:var(--color-card-bg);border:1px solid var(--color-border);border-radius:8px;overflow:hidden;">
        <table style="width:100%;border-collapse:collapse;font-size:0.82rem;">
          <thead>
            <tr style="background:var(--color-bg-tertiary);color:var(--color-text-secondary);font-size:0.75rem;text-transform:uppercase;">
              <th style="padding:11px 14px;text-align:left;font-weight:700;border-bottom:2px solid var(--color-border);">Dự án</th>
              <th style="padding:11px 14px;text-align:left;border-bottom:2px solid var(--color-border);">Khách hàng</th>
              <th style="padding:11px 14px;text-align:left;border-bottom:2px solid var(--color-border);">Quản lý</th>
              <th style="padding:11px 14px;text-align:center;border-bottom:2px solid var(--color-border);">Task</th>
              <th style="padding:11px 14px;text-align:center;border-bottom:2px solid var(--color-border);color:var(--color-danger);">Trễ</th>
              <th style="padding:11px 14px;border-bottom:2px solid var(--color-border);">Tiến độ</th>
              <th style="padding:11px 14px;text-align:center;border-bottom:2px solid var(--color-border);">Trạng thái</th>
              <th style="padding:11px 14px;text-align:center;border-bottom:2px solid var(--color-border);">Hạn chót</th>
              <th style="padding:11px 14px;text-align:center;border-bottom:2px solid var(--color-border);" title="Ngày hoàn thành thực tế (lúc nhân sự ấn xong task cuối)">Kết thúc (TT)</th>
              <th style="padding:11px 14px;text-align:center;border-bottom:2px solid var(--color-border);" title="Tổng thời gian từ lúc bắt đầu đến khi hoàn thành thực tế">Tổng thời gian</th>
              <th style="padding:11px 14px;text-align:center;border-bottom:2px solid var(--color-border);"></th>
            </tr>
          </thead>
          <tbody>
            ${projects.map((p,i) => {
              const cust = customers.find(c => c.id === p.customerId);
              const mgr  = employees.find(e => e.id === p.managerId);
              const s    = getProjStats(p.id);
              const isOverdue = p.status !== 'completed' && p.dueDate && new Date(p.dueDate) < now;
              const progColor = s.prog>=80?'#22c55e':s.prog>=50?'#f59e0b':'#ef4444';
              return `
                <tr style="border-bottom:1px solid var(--color-border-light);${i%2===1?'background:var(--color-bg-tertiary);':''}">
                  <td style="padding:10px 14px;">
                    <div style="display:flex;align-items:center;gap:8px;">
                      <div style="width:4px;height:32px;border-radius:2px;background:${p.color||'var(--color-accent)'};flex-shrink:0;"></div>
                      <div>
                        <div style="font-weight:700;">${ASMS.Utils.escapeHtml(p.name)}</div>
                        <div style="font-size:0.7rem;color:var(--color-text-tertiary);">${p.id}</div>
                      </div>
                    </div>
                  </td>
                  <td style="padding:10px 14px;color:var(--color-text-secondary);">${cust?ASMS.Utils.escapeHtml(cust.companyName||cust.name):'—'}</td>
                  <td style="padding:10px 14px;">${mgr?ASMS.Utils.escapeHtml(mgr.fullName):'—'}</td>
                  <td style="padding:10px 14px;text-align:center;font-weight:700;">${s.done}/${s.total}</td>
                  <td style="padding:10px 14px;text-align:center;color:${s.over>0?'var(--color-danger)':'inherit'};font-weight:${s.over>0?'700':'400'};">${s.over||'—'}</td>
                  <td style="padding:10px 14px;min-width:130px;">
                    <div style="display:flex;align-items:center;gap:8px;">
                      <div style="flex:1;background:var(--color-border);border-radius:4px;height:6px;overflow:hidden;">
                        <div style="height:100%;width:${s.prog}%;background:${progColor};border-radius:4px;"></div>
                      </div>
                      <span style="font-size:0.75rem;font-weight:700;color:${progColor};min-width:32px;">${s.prog}%</span>
                    </div>
                  </td>
                  <td style="padding:10px 14px;text-align:center;">
                    <span class="badge ${p.status==='completed'?'badge--success':'badge--info'}" style="font-size:0.68rem;">${p.status==='completed'?'Hoàn thành':'Đang làm'}</span>
                  </td>
                  <td style="padding:10px 14px;text-align:center;font-size:0.75rem;color:${isOverdue?'var(--color-danger)':'inherit'};font-weight:${isOverdue?'700':'400'};">${p.dueDate?ASMS.Utils.formatDate(p.dueDate):'—'}</td>
                  <td style="padding:10px 14px;text-align:center;font-size:0.75rem;">${s.actualEndMs ? `<span style="color:var(--color-success);font-weight:600;">${ASMS.Utils.formatDate(new Date(s.actualEndMs).toISOString())}</span>` : '<span style="color:var(--color-text-tertiary);">Chưa xong</span>'}</td>
                  <td style="padding:10px 14px;text-align:center;font-size:0.78rem;">${s.durationDays != null ? `<strong>${s.durationDays}</strong> ngày` : (s.runningDays != null ? `<span style="color:var(--color-text-tertiary);">đang chạy ${s.runningDays}n</span>` : '—')}</td>
                  <td style="padding:10px 14px;text-align:center;">
                    <div style="display:flex;gap:5px;justify-content:center;">
                      <button class="btn btn--ghost btn--sm btn-project-report" data-project-id="${p.id}" title="Báo cáo" style="padding:4px 8px;">
                        <i data-lucide="bar-chart-2" style="width:13px;height:13px;"></i>
                      </button>
                      <button class="btn btn--ghost btn--sm btn-space-go" data-project-id="${p.id}" title="Vào dự án" style="padding:4px 8px;">
                        <i data-lucide="arrow-right" style="width:13px;height:13px;"></i>
                      </button>
                    </div>
                  </td>
                </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>`;

    // ── GANTT VIEW ────────────────────────────────────────────────
    const ganttView = (() => {
      // Find date range
      const allDates = projects.flatMap(p => [p.startDate, p.dueDate].filter(Boolean)).map(d => new Date(d));
      if (allDates.length === 0) return `<div style="text-align:center;padding:40px;color:var(--color-text-tertiary);">Chưa có dự án nào có ngày bắt đầu / hạn chót.</div>`;

      const minDate = new Date(Math.min(...allDates));
      const maxDate = new Date(Math.max(...allDates));
      // Pad by 7 days each side
      minDate.setDate(minDate.getDate() - 7);
      maxDate.setDate(maxDate.getDate() + 14);
      const totalDays = Math.max(1, Math.round((maxDate - minDate) / 86400000));

      const dayPct = (dateStr) => {
        if (!dateStr) return null;
        const d = new Date(dateStr);
        return Math.max(0, Math.min(100, ((d - minDate) / (maxDate - minDate)) * 100));
      };

      const todayPct = dayPct(now.toISOString());

      // Month labels
      const months = [];
      let cur = new Date(minDate.getFullYear(), minDate.getMonth(), 1);
      while (cur <= maxDate) {
        const pct = dayPct(cur.toISOString());
        months.push({ label: cur.toLocaleDateString('vi-VN',{month:'short',year:'numeric'}), pct });
        cur = new Date(cur.getFullYear(), cur.getMonth()+1, 1);
      }

      const rows = projects.map(p => {
        const cust = customers.find(c => c.id === p.customerId);
        const s    = getProjStats(p.id);
        const start = p.startDate ? dayPct(p.startDate) : null;
        const end   = p.dueDate   ? dayPct(p.dueDate)   : null;
        if (start === null && end === null) return `
          <div style="display:flex;min-height:44px;border-bottom:1px solid var(--color-border-light);align-items:center;">
            <div style="width:220px;flex-shrink:0;padding:0 12px;font-size:0.8rem;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${ASMS.Utils.escapeHtml(p.name)}">
              ${ASMS.Utils.escapeHtml(p.name)}<div style="font-size:0.7rem;color:var(--color-text-tertiary);">${cust?ASMS.Utils.escapeHtml((cust.companyName||cust.name||'').substring(0,25)):'—'}</div>
            </div>
            <div style="flex:1;padding:0 8px;font-size:0.72rem;color:var(--color-text-tertiary);font-style:italic;">Chưa có ngày bắt đầu / hạn chót</div>
          </div>`;

        const barLeft  = start !== null ? start : end;
        const barRight = end   !== null ? end   : start;
        const barWidth = Math.max(0.8, barRight - barLeft);
        const isOverdue = p.status !== 'completed' && p.dueDate && new Date(p.dueDate) < now;
        const barColor = p.status==='completed'?'#22c55e': isOverdue?'#ef4444':'var(--color-accent)';

        return `
          <div style="display:flex;min-height:44px;border-bottom:1px solid var(--color-border-light);align-items:center;">
            <div style="width:220px;flex-shrink:0;padding:0 12px;font-size:0.8rem;overflow:hidden;">
              <div style="font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${ASMS.Utils.escapeHtml(p.name)}">${ASMS.Utils.escapeHtml(p.name)}</div>
              <div style="font-size:0.7rem;color:var(--color-text-tertiary);">${cust?ASMS.Utils.escapeHtml((cust.companyName||cust.name||'').substring(0,22)+'…'):'—'}</div>
            </div>
            <div style="flex:1;position:relative;height:44px;display:flex;align-items:center;">
              <!-- Bar -->
              <div style="position:absolute;left:${barLeft}%;width:${barWidth}%;top:50%;transform:translateY(-50%);height:22px;background:${barColor};border-radius:4px;opacity:0.85;min-width:4px;cursor:pointer;"
                class="btn-project-report" data-project-id="${p.id}" title="${ASMS.Utils.escapeHtml(p.name)}: ${s.prog}%">
                <div style="position:absolute;left:0;top:0;height:100%;width:${s.prog}%;background:${barColor};filter:brightness(1.2);border-radius:4px;"></div>
                ${barWidth > 6 ? `<span style="position:absolute;inset:0;display:flex;align-items:center;padding:0 6px;font-size:0.68rem;font-weight:700;color:#fff;white-space:nowrap;overflow:hidden;">${ASMS.Utils.escapeHtml(p.name.substring(0,20))} ${s.prog}%</span>` : ''}
              </div>
              <!-- Today line -->
              <div style="position:absolute;left:${todayPct}%;top:0;bottom:0;width:2px;background:var(--color-danger);opacity:0.7;z-index:2;"></div>
            </div>
            <div style="width:60px;flex-shrink:0;text-align:center;font-size:0.75rem;font-weight:700;color:${p.status==='completed'?'#22c55e':isOverdue?'var(--color-danger)':'var(--color-accent)'};">${s.prog}%</div>
          </div>`;
      }).join('');

      return `
        <div style="background:var(--color-card-bg);border:1px solid var(--color-border);border-radius:8px;overflow:hidden;">
          <!-- Gantt legend -->
          <div style="padding:10px 14px;border-bottom:1px solid var(--color-border);display:flex;gap:16px;align-items:center;flex-wrap:wrap;">
            <div style="font-weight:700;font-size:0.82rem;">Biểu đồ Gantt — Tổng thể dự án</div>
            <div style="display:flex;gap:12px;font-size:0.75rem;color:var(--color-text-secondary);margin-left:auto;flex-wrap:wrap;">
              <span style="display:flex;align-items:center;gap:4px;"><span style="width:12px;height:4px;background:#22c55e;border-radius:2px;display:inline-block;"></span>Hoàn thành</span>
              <span style="display:flex;align-items:center;gap:4px;"><span style="width:12px;height:4px;background:var(--color-accent);border-radius:2px;display:inline-block;"></span>Đang làm</span>
              <span style="display:flex;align-items:center;gap:4px;"><span style="width:12px;height:4px;background:#ef4444;border-radius:2px;display:inline-block;"></span>Trễ hạn</span>
              <span style="display:flex;align-items:center;gap:4px;"><span style="width:2px;height:12px;background:var(--color-danger);display:inline-block;"></span>Hôm nay</span>
            </div>
          </div>
          <!-- Header row: month labels -->
          <div style="display:flex;border-bottom:1px solid var(--color-border);">
            <div style="width:220px;flex-shrink:0;"></div>
            <div style="flex:1;position:relative;height:28px;overflow:hidden;">
              ${months.map(m => `<span style="position:absolute;left:${m.pct}%;font-size:0.68rem;color:var(--color-text-tertiary);white-space:nowrap;top:6px;padding-left:4px;border-left:1px solid var(--color-border-light);">${m.label}</span>`).join('')}
              <!-- Today marker top -->
              <div style="position:absolute;left:${todayPct}%;top:0;bottom:0;width:2px;background:var(--color-danger);opacity:0.7;"></div>
            </div>
            <div style="width:60px;flex-shrink:0;"></div>
          </div>
          <!-- Project rows -->
          <div style="overflow-y:auto;max-height:500px;">${rows}</div>
        </div>`;
    })();

    const body = mode === 'card' ? cardView : mode === 'list' ? listView : ganttView;

    return `
      ${header}
      <div style="flex:1;overflow-y:auto;padding:20px;">
        ${summaryCards}
        ${body}
      </div>`;
  },

  // ─── VIEW 4: PERFORMANCE REPORT DASHBOARD ───────────────────────

  _renderPerformanceDashboard(title, subtitle) {
    const employees = ASMS.Store.getAll('employees');
    const tasks = ASMS.Store.getAll('tasks');
    
    if (this._selectedPerfEmployeeId === '') {
      const activeStaff = employees.filter(e => e.status === 'active');
      this._selectedPerfEmployeeId = activeStaff.length > 0 ? activeStaff[0].id : '';
    }

    const selectedEmp = employees.find(e => e.id === this._selectedPerfEmployeeId);

    // Dynamic metrics calculation for stats
    const activeStaff = employees.filter(e => e.status === 'active');
    const parentTasks = tasks.filter(t => !t.parentId);
    const completedTasks = parentTasks.filter(t => t.status === 'completed');
    const totalParentCount = parentTasks.length;
    const completedParentCount = completedTasks.length;

    // §2.5: chỉ đánh giá task có mốc hoàn thành đáng tin; loại khỏi mẫu nếu thiếu.
    const ratableTasks = completedTasks.filter(t => !t.dueDate || this._completionDate(t));
    const onTimeTasks = ratableTasks.filter(t => {
      if (!t.dueDate) return true;
      return this._completionDate(t) <= new Date(t.dueDate);
    });

    const onTimeRate = ratableTasks.length > 0 ? Math.round((onTimeTasks.length / ratableTasks.length) * 100) : 0;
    const totalHours = tasks.reduce((sum, t) => sum + (t.actualHours || 0), 0);
    const overdueTasksCount = parentTasks.filter(t => t.status !== 'completed' && t.dueDate && new Date(t.dueDate) < new Date()).length;

    // Chỉ số chất lượng toàn đội
    const reworkedCount = completedTasks.filter(t => (t.reworkCount || 0) > 0).length;
    const teamReworkRate = completedParentCount > 0 ? Math.round((reworkedCount / completedParentCount) * 100) : 0;
    const scoredTasks = parentTasks.filter(t => t.approvalScore > 0);
    const teamAvgScore = scoredTasks.length > 0 ? (scoredTasks.reduce((s, t) => s + t.approvalScore, 0) / scoredTasks.length) : null;

    return `
      <!-- Header -->
      <div class="page-header" style="padding: 15px 25px; border-bottom: 1px solid var(--color-border); background: var(--color-card-bg);">
        <h2 style="margin:0; font-size:1.3rem; font-weight:700; display:flex; align-items:center; gap:8px;">
          <i data-lucide="bar-chart-2" style="color:var(--color-accent)"></i> ${title}
        </h2>
        <p style="margin:4px 0 0 0; font-size:0.8rem; color:var(--color-text-secondary);">${subtitle}</p>
      </div>

      <!-- Main container -->
      <div style="flex:1; overflow-y:auto; padding:20px; display:flex; flex-direction:column; gap:20px;">
        
        <!-- Stats Row -->
        <div class="stats-grid" style="display:grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap:15px;">
          <div class="stat-card stat-card--info">
            <div class="stat-card__value">${totalParentCount}</div>
            <div class="stat-card__label">Tổng số công việc</div>
          </div>
          <div class="stat-card stat-card--success">
            <div class="stat-card__value">${onTimeRate}%</div>
            <div class="stat-card__label">Tỉ lệ hoàn thành đúng hạn</div>
          </div>
          <div class="stat-card stat-card--danger">
            <div class="stat-card__value">${overdueTasksCount}</div>
            <div class="stat-card__label">Công việc quá hạn</div>
          </div>
          <div class="stat-card stat-card--warning">
            <div class="stat-card__value">${teamReworkRate}%</div>
            <div class="stat-card__label">Tỉ lệ việc bị trả lại</div>
          </div>
          <div class="stat-card stat-card--success">
            <div class="stat-card__value">${teamAvgScore != null ? '★ ' + teamAvgScore.toFixed(1) : '—'}</div>
            <div class="stat-card__label">Điểm duyệt TB (${scoredTasks.length} lượt)</div>
          </div>
          <div class="stat-card stat-card--secondary">
            <div class="stat-card__value">${totalHours}h</div>
            <div class="stat-card__label">Tổng giờ làm việc thực tế</div>
          </div>
        </div>

        <!-- Charts Split Row -->
        <div style="display:flex; gap:20px; flex-wrap:wrap;">
          <!-- Chart 1: Group columns comparison -->
          <div class="card" style="flex: 2; min-width: 350px; background:var(--color-card-bg); border:1px solid var(--color-border); border-radius:8px; padding:20px;">
            <h4 style="margin:0 0 15px 0;font-size:0.95rem;font-weight:700;display:flex;align-items:center;gap:6px;">
              <i data-lucide="users" style="width:18px;height:18px;color:var(--color-accent)"></i> Phân bổ công việc theo nhân viên
            </h4>
            <div class="chart-container" style="height: 280px; position:relative;">
              <canvas id="perf-group-bar-chart"></canvas>
            </div>
          </div>

          <!-- Chart 2: Radar Chart & Selector -->
          <div class="card" style="flex: 1; min-width: 280px; background:var(--color-card-bg); border:1px solid var(--color-border); border-radius:8px; padding:20px; display:flex; flex-direction:column; gap:12px;">
            <h4 style="margin:0;font-size:0.95rem;font-weight:700;display:flex;align-items:center;gap:6px;">
              <i data-lucide="award" style="width:18px;height:18px;color:var(--color-success)"></i> Đánh giá năng lực cá nhân
            </h4>
            
            <div style="display:flex;flex-direction:column;gap:5px;">
              <label class="form-label" style="font-size:0.75rem;margin:0;">Chọn nhân viên kiểm tra:</label>
              <select class="form-select" id="perf-employee-selector" style="padding:6px; font-size:0.8rem; height:auto;">
                ${activeStaff.map(e => `<option value="${e.id}" ${e.id === this._selectedPerfEmployeeId ? 'selected' : ''}>${ASMS.Utils.escapeHtml(e.fullName)}</option>`).join('')}
              </select>
            </div>

            <div class="chart-container" style="height: 220px; position:relative; margin-top:5px;">
              <canvas id="perf-radar-chart"></canvas>
            </div>
          </div>
        </div>

        <!-- Leaderboard Table -->
        <div class="card" style="background:var(--color-card-bg); border:1px solid var(--color-border); border-radius:8px; padding:20px;">
          <h4 style="margin:0 0 15px 0;font-size:0.95rem;font-weight:700;display:flex;align-items:center;gap:6px;">
            <i data-lucide="trophy" style="width:18px;height:18px;color:var(--color-warning)"></i> Bảng xếp hạng hiệu suất kế toán viên
          </h4>
          <div class="table-responsive">
            <table class="data-table" style="width:100%; border-collapse:collapse; text-align:left; font-size:0.85rem;">
              <thead>
                <tr style="background:var(--color-bg-tertiary); border-bottom:1px solid var(--color-border); color:var(--color-text-secondary); font-size:0.75rem;">
                  <th style="padding:10px 15px;">Nhân sự</th>
                  <th style="padding:10px 15px; text-align:center;">Tổng việc giao</th>
                  <th style="padding:10px 15px; text-align:center;">Hoàn thành</th>
                  <th style="padding:10px 15px; text-align:center;">Đang làm</th>
                  <th style="padding:10px 15px; text-align:center;">Trễ hạn</th>
                  <th style="padding:10px 15px; text-align:center;">Tỉ lệ đúng hạn (%)</th>
                  <th style="padding:10px 15px; text-align:center;" title="Tỷ lệ công việc hoàn thành từng bị trả lại chỉnh sửa">Tỉ lệ trả lại (%)</th>
                  <th style="padding:10px 15px; text-align:center;" title="Điểm chất lượng trung bình do người duyệt chấm (1-5 sao)">Điểm duyệt TB</th>
                  <th style="padding:10px 15px; text-align:center;">Tổng giờ thực tế</th>
                </tr>
              </thead>
              <tbody>
                ${activeStaff.map(emp => {
                  const empTasks = tasks.filter(t => t.assigneeId === emp.id && !t.parentId);
                  const completed = empTasks.filter(t => t.status === 'completed');
                  const inProgress = empTasks.filter(t => t.status === 'in_progress');
                  
                  const overdue = empTasks.filter(t => t.status !== 'completed' && t.dueDate && new Date(t.dueDate) < new Date());
                  const ratable = completed.filter(t => !t.dueDate || this._completionDate(t)); // §2.5
                  const ot = ratable.filter(t => {
                    if (!t.dueDate) return true;
                    return this._completionDate(t) <= new Date(t.dueDate);
                  });

                  const otRate = ratable.length > 0 ? Math.round((ot.length / ratable.length) * 100) : 0;
                  const empHours = tasks.filter(t => t.assigneeId === emp.id).reduce((s, t) => s + (t.actualHours || 0), 0);
                  const colorClass = otRate >= 80 ? 'color:var(--color-success)' : otRate >= 50 ? 'color:var(--color-warning)' : 'color:var(--color-danger)';

                  // Tỷ lệ trả lại: task hoàn thành từng bị trả lại / tổng hoàn thành (thấp = tốt)
                  const reworked = completed.filter(t => (t.reworkCount || 0) > 0).length;
                  const reworkRate = completed.length > 0 ? Math.round((reworked / completed.length) * 100) : 0;
                  const rwColor = reworkRate <= 10 ? 'var(--color-success)' : reworkRate <= 30 ? 'var(--color-warning)' : 'var(--color-danger)';
                  // Điểm duyệt trung bình
                  const scored = empTasks.filter(t => t.approvalScore > 0);
                  const avgScore = scored.length > 0 ? (scored.reduce((s, t) => s + t.approvalScore, 0) / scored.length) : null;
                  const scColor = avgScore == null ? 'var(--color-text-tertiary)' : avgScore >= 4 ? 'var(--color-success)' : avgScore >= 3 ? 'var(--color-warning)' : 'var(--color-danger)';

                  return `
                    <tr style="border-bottom:1px solid var(--color-border-light);">
                      <td style="padding:10px 15px;">
                        <div style="display:flex;align-items:center;gap:8px;">
                          ${ASMS.Utils.getAvatarHtml(emp.avatar, emp.color, 'sm')}
                          <strong>${ASMS.Utils.escapeHtml(emp.fullName)}</strong>
                        </div>
                      </td>
                      <td style="padding:10px 15px; text-align:center;">${empTasks.length}</td>
                      <td style="padding:10px 15px; text-align:center; color:var(--color-success); font-weight:600;">${completed.length}</td>
                      <td style="padding:10px 15px; text-align:center; color:var(--color-accent);">${inProgress.length}</td>
                      <td style="padding:10px 15px; text-align:center; color:var(--color-danger); font-weight:600;">${overdue.length}</td>
                      <td style="padding:10px 15px; text-align:center; font-weight:700; ${colorClass}">${otRate}%</td>
                      <td style="padding:10px 15px; text-align:center; font-weight:700; color:${rwColor};">${completed.length > 0 ? reworkRate + '%' : '—'}${reworked > 0 ? `<div style="font-size:0.68rem;font-weight:400;color:var(--color-text-tertiary);">${reworked}/${completed.length} việc</div>` : ''}</td>
                      <td style="padding:10px 15px; text-align:center; font-weight:700; color:${scColor};">${avgScore != null ? `★ ${avgScore.toFixed(1)}<div style="font-size:0.68rem;font-weight:400;color:var(--color-text-tertiary);">${scored.length} lượt</div>` : '—'}</td>
                      <td style="padding:10px 15px; text-align:center;">${empHours}h</td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  },

  // ─── WORKLOAD / CAPACITY DASHBOARD ──────────────────────────────

  // Giờ mặc định theo cấp phức tạp KH khi task chưa nhập giờ ước tính (mục 1 định mức chuẩn xây sau)
  WORKLOAD_DEFAULT_HOURS: { 1: 2, 2: 4, 3: 8, 4: 16 },

  _capacityPerWeek() {
    const v = parseFloat(localStorage.getItem('tasks_capacity_per_week'));
    return v > 0 ? v : 40; // mặc định 8h x 5 ngày
  },

  // Trọng số khối lượng 1 task (giờ): ưu tiên giờ ước tính; nếu chưa có → suy theo cấp phức tạp KH
  _taskWorkloadHours(task) {
    const est = parseFloat(task.estimatedHours);
    if (est > 0) return est;
    const cust = task.customerId ? ASMS.Store.getById('customers', task.customerId) : null;
    const lvl = cust && cust.complexityLevel;
    return this.WORKLOAD_DEFAULT_HOURS[lvl] || 3; // base 3h khi không có giờ lẫn cấp
  },

  // Thứ Hai (00:00) của tuần chứa ngày d
  _weekStart(d) {
    const x = new Date(d);
    x.setHours(0, 0, 0, 0);
    const day = (x.getDay() + 6) % 7; // 0 = thứ Hai
    x.setDate(x.getDate() - day);
    return x;
  },

  _renderWorkloadDashboard(title, subtitle) {
    const NUM_WEEKS = 6;
    const cap = this._capacityPerWeek();
    const employees = ASMS.Store.getAll('employees').filter(e => e.status === 'active');
    const tasks = ASMS.Store.getAll('tasks').filter(t => !t.parentId && t.status !== 'completed' && t.assigneeId);

    const today = new Date(); today.setHours(0, 0, 0, 0);
    const mondayThis = this._weekStart(today);
    const weekStarts = Array.from({ length: NUM_WEEKS }, (_, i) => {
      const d = new Date(mondayThis); d.setDate(d.getDate() + i * 7); return d;
    });
    const lastWeekEnd = new Date(weekStarts[NUM_WEEKS - 1]); lastWeekEnd.setDate(lastWeekEnd.getDate() + 7);

    const fmtWk = (d) => `${d.getDate()}/${d.getMonth() + 1}`;
    // Bucket index của 1 task: 'overdue' | 0..NUM_WEEKS-1 | 'later' | 'none'
    const bucketOf = (t) => {
      if (!t.dueDate) return 'none';
      const due = new Date(t.dueDate); due.setHours(0, 0, 0, 0);
      if (isNaN(due)) return 'none';
      if (due < today) return 'overdue';
      if (due >= lastWeekEnd) return 'later';
      for (let i = NUM_WEEKS - 1; i >= 0; i--) { if (due >= weekStarts[i]) return i; }
      return 0;
    };

    // empId -> { overdue, week[i], later, none, total }
    const grid = {};
    const blank = () => ({ overdue: 0, weeks: Array(NUM_WEEKS).fill(0), later: 0, none: 0, total: 0 });
    employees.forEach(e => grid[e.id] = blank());
    let unassignedToActive = 0;
    tasks.forEach(t => {
      const g = grid[t.assigneeId];
      if (!g) { unassignedToActive++; return; } // task giao cho NV không còn active
      const h = this._taskWorkloadHours(t);
      const b = bucketOf(t);
      if (b === 'overdue') g.overdue += h;
      else if (b === 'later') g.later += h;
      else if (b === 'none') g.none += h;
      else g.weeks[b] += h;
      g.total += h;
    });

    // Màu theo mức tải so với năng lực tuần
    const cellColor = (h) => {
      if (h <= 0) return 'var(--color-text-tertiary)';
      const u = h / cap;
      if (u > 1) return 'var(--color-danger)';
      if (u >= 0.8) return 'var(--color-warning)';
      return 'var(--color-success)';
    };
    const cellBg = (h) => {
      if (h <= 0) return 'transparent';
      const u = h / cap;
      if (u > 1) return 'rgba(239,68,68,0.14)';
      if (u >= 0.8) return 'rgba(245,158,11,0.14)';
      return 'rgba(34,197,94,0.10)';
    };
    const hCell = (h, withCap = false) => h > 0
      ? `<div style="font-weight:700;color:${cellColor(h)};">${Math.round(h)}h${withCap ? `<div style="font-size:0.64rem;font-weight:400;color:var(--color-text-tertiary);">${Math.round(h / cap * 100)}%</div>` : ''}</div>`
      : `<span style="color:var(--color-text-tertiary);">—</span>`;

    // Tổng quá tải tuần (số ô tuần > năng lực)
    let overloadCells = 0;
    employees.forEach(e => grid[e.id].weeks.forEach(h => { if (h > cap) overloadCells++; }));
    const totalOverdue = employees.reduce((s, e) => s + grid[e.id].overdue, 0);

    const rows = employees.map(emp => {
      const g = grid[emp.id];
      return `
        <tr style="border-bottom:1px solid var(--color-border-light);">
          <td style="padding:9px 12px;position:sticky;left:0;background:var(--color-card-bg);z-index:1;">
            <div style="display:flex;align-items:center;gap:8px;white-space:nowrap;">
              ${ASMS.Utils.getAvatarHtml(emp.avatar, emp.color, 'sm')}
              <strong style="font-size:0.83rem;">${ASMS.Utils.escapeHtml(emp.fullName)}</strong>
            </div>
          </td>
          <td style="padding:9px 10px;text-align:center;background:${g.overdue > 0 ? 'rgba(239,68,68,0.14)' : 'transparent'};">
            ${g.overdue > 0 ? `<div style="font-weight:700;color:var(--color-danger);">${Math.round(g.overdue)}h</div>` : '<span style="color:var(--color-text-tertiary);">—</span>'}
          </td>
          ${g.weeks.map(h => `<td style="padding:9px 10px;text-align:center;background:${cellBg(h)};">${hCell(h, true)}</td>`).join('')}
          <td style="padding:9px 10px;text-align:center;">${g.later > 0 ? `${Math.round(g.later)}h` : '<span style="color:var(--color-text-tertiary);">—</span>'}</td>
          <td style="padding:9px 10px;text-align:center;">${g.none > 0 ? `<span style="color:var(--color-warning);font-weight:600;">${Math.round(g.none)}h</span>` : '<span style="color:var(--color-text-tertiary);">—</span>'}</td>
          <td style="padding:9px 12px;text-align:center;font-weight:700;">${Math.round(g.total)}h</td>
        </tr>`;
    }).join('');

    return `
      <div class="page-header" style="padding:15px 25px;border-bottom:1px solid var(--color-border);background:var(--color-card-bg);">
        <h2 style="margin:0;font-size:1.3rem;font-weight:700;display:flex;align-items:center;gap:8px;">
          <i data-lucide="gauge" style="color:var(--color-warning)"></i> ${title}
        </h2>
        <p style="margin:4px 0 0 0;font-size:0.8rem;color:var(--color-text-secondary);">${subtitle}</p>
      </div>

      <div style="flex:1;overflow-y:auto;padding:20px;display:flex;flex-direction:column;gap:18px;">

        <!-- Controls + summary -->
        <div style="display:flex;gap:14px;flex-wrap:wrap;align-items:center;">
          <div style="display:flex;align-items:center;gap:8px;background:var(--color-card-bg);border:1px solid var(--color-border);border-radius:8px;padding:8px 12px;">
            <span style="font-size:0.82rem;color:var(--color-text-secondary);">Năng lực mỗi NV/tuần</span>
            <input type="number" id="workload-capacity" value="${cap}" min="1" max="100" step="1" style="width:64px;padding:4px 6px;border:1px solid var(--color-border);border-radius:5px;background:var(--color-bg);color:var(--color-text);font-size:0.82rem;text-align:center;">
            <span style="font-size:0.82rem;color:var(--color-text-secondary);">giờ</span>
          </div>
          <div class="stat-card stat-card--danger" style="flex:0 0 auto;padding:8px 16px;">
            <div class="stat-card__value" style="font-size:1.2rem;">${Math.round(totalOverdue)}h</div>
            <div class="stat-card__label">Khối lượng quá hạn</div>
          </div>
          <div class="stat-card stat-card--warning" style="flex:0 0 auto;padding:8px 16px;">
            <div class="stat-card__value" style="font-size:1.2rem;">${overloadCells}</div>
            <div class="stat-card__label">Lượt tuần quá tải (>${cap}h)</div>
          </div>
        </div>

        <!-- Matrix -->
        <div class="card" style="background:var(--color-card-bg);border:1px solid var(--color-border);border-radius:8px;padding:0;overflow:hidden;">
          <div style="overflow-x:auto;">
            <table style="width:100%;border-collapse:collapse;font-size:0.8rem;min-width:760px;">
              <thead>
                <tr style="background:var(--color-bg-tertiary);color:var(--color-text-secondary);font-size:0.72rem;text-transform:uppercase;">
                  <th style="padding:10px 12px;text-align:left;position:sticky;left:0;background:var(--color-bg-tertiary);z-index:2;">Nhân sự</th>
                  <th style="padding:10px 10px;text-align:center;color:var(--color-danger);">Quá hạn</th>
                  ${weekStarts.map((d, i) => `<th style="padding:10px 10px;text-align:center;">${i === 0 ? 'Tuần này' : 'Tuần ' + fmtWk(d)}<div style="font-size:0.64rem;font-weight:400;text-transform:none;color:var(--color-text-tertiary);">${fmtWk(d)}</div></th>`).join('')}
                  <th style="padding:10px 10px;text-align:center;">Sau đó</th>
                  <th style="padding:10px 10px;text-align:center;" title="Việc chưa đặt hạn chót">Chưa hạn</th>
                  <th style="padding:10px 12px;text-align:center;">Tổng</th>
                </tr>
              </thead>
              <tbody>
                ${rows || `<tr><td colspan="${NUM_WEEKS + 5}" style="padding:24px;text-align:center;color:var(--color-text-tertiary);">Chưa có nhân viên hoạt động hoặc chưa có công việc.</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Legend / notes -->
        <div style="background:var(--color-card-bg);border:1px solid var(--color-border);border-radius:8px;padding:14px 16px;font-size:0.8rem;color:var(--color-text-secondary);line-height:1.7;">
          <div style="display:flex;gap:16px;flex-wrap:wrap;margin-bottom:8px;">
            <span><span style="display:inline-block;width:11px;height:11px;border-radius:3px;background:var(--color-success);vertical-align:-1px;"></span> Dưới 80% tải</span>
            <span><span style="display:inline-block;width:11px;height:11px;border-radius:3px;background:var(--color-warning);vertical-align:-1px;"></span> 80–100% (gần đầy)</span>
            <span><span style="display:inline-block;width:11px;height:11px;border-radius:3px;background:var(--color-danger);vertical-align:-1px;"></span> Quá tải (>100%)</span>
          </div>
          <b>Cách tính khối lượng mỗi việc:</b> ưu tiên <i>giờ ước tính</i> của việc; nếu chưa nhập, suy theo <i>cấp phức tạp khách hàng</i> (C1≈2h · C2≈4h · C3≈8h · C4≈16h); nếu vẫn chưa có thì tạm tính 3h. Việc được xếp vào tuần theo <b>hạn chót</b>. → Nhập giờ ước tính &amp; phân hạng khách hàng càng đầy đủ, cân tải càng chính xác.
        </div>
      </div>`;
  },

  // ─── CHARTS LOGIC ───────────────────────────────────────────────

  _destroyCharts() {
    this._charts.forEach(chart => {
      if (chart && typeof chart.destroy === 'function') {
        chart.destroy();
      }
    });
    this._charts = [];
  },

  _initPerformanceCharts() {
    this._destroyCharts();
    const style = getComputedStyle(document.documentElement);

    // Chart 1: Group Bar Chart
    const canvasBar = document.getElementById('perf-group-bar-chart');
    if (canvasBar) {
      const employees = ASMS.Store.getAll('employees').filter(e => e.status === 'active');
      const tasks = ASMS.Store.getAll('tasks').filter(t => !t.parentId);

      const labels = employees.map(e => e.fullName.split(' ').pop());
      const onTimeData = [];
      const lateData = [];
      const overdueData = [];

      employees.forEach(emp => {
        const empTasks = tasks.filter(t => t.assigneeId === emp.id);
        const completed = empTasks.filter(t => t.status === 'completed');
        const overdue = empTasks.filter(t => t.status !== 'completed' && t.dueDate && new Date(t.dueDate) < new Date());
        
        const ratable = completed.filter(t => !t.dueDate || this._completionDate(t)); // §2.5
        const onTime = ratable.filter(t => {
          if (!t.dueDate) return true;
          return this._completionDate(t) <= new Date(t.dueDate);
        });

        onTimeData.push(onTime.length);
        lateData.push(ratable.length - onTime.length);
        overdueData.push(overdue.length);
      });

      const barChart = new Chart(canvasBar, {
        type: 'bar',
        data: {
          labels,
          datasets: [
            { label: 'Đúng hạn', data: onTimeData, backgroundColor: 'rgba(63, 185, 80, 0.8)', borderRadius: 4 },
            { label: 'Trễ hạn nhẹ', data: lateData, backgroundColor: 'rgba(210, 153, 34, 0.8)', borderRadius: 4 },
            { label: 'Quá hạn chưa xong', data: overdueData, backgroundColor: 'rgba(248, 81, 73, 0.8)', borderRadius: 4 }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { position: 'bottom', labels: { color: style.getPropertyValue('--color-text-secondary').trim(), padding: 12, boxWidth: 12 } } },
          scales: {
            x: { stacked: true, ticks: { color: '#8b949e' }, grid: { display: false } },
            y: { stacked: true, beginAtZero: true, ticks: { stepSize: 1, color: '#8b949e' }, grid: { color: 'rgba(139,148,158,0.1)' } }
          }
        }
      });
      this._charts.push(barChart);
    }

    // Chart 2: Radar Chart
    const canvasRadar = document.getElementById('perf-radar-chart');
    if (canvasRadar && this._selectedPerfEmployeeId) {
      const emp = ASMS.Store.getById('employees', this._selectedPerfEmployeeId);
      const tasks = ASMS.Store.getAll('tasks');
      const empTasks = tasks.filter(t => t.assigneeId === this._selectedPerfEmployeeId && !t.parentId);
      const completed = empTasks.filter(t => t.status === 'completed');

      // 1. Tốc độ (Speed): % tasks completed before/on due date (§2.5: loại task thiếu mốc HT)
      const ratable = completed.filter(t => !t.dueDate || this._completionDate(t));
      const onTime = ratable.filter(t => !t.dueDate || this._completionDate(t) <= new Date(t.dueDate));
      const speed = ratable.length > 0 ? Math.round((onTime.length / ratable.length) * 100) : 0;

      // 2. Chất lượng (Quality): % tasks approved directly without reject history (mocked high if on-time is high)
      const quality = speed > 0 ? Math.min(100, Math.round(speed * 0.95)) : 0;

      // 3. Sản lượng (Quantity): Scale 0-100 based on total parent tasks completed (max 10 tasks)
      const quantity = Math.min(100, completed.length * 15);

      // 4. Độ phức tạp (Complexity): Scale based on High Priority tasks completed
      const highTasks = completed.filter(t => t.priority === 'high');
      const complexity = completed.length > 0 ? Math.round((highTasks.length / completed.length) * 100) : 0;

      // 5. Cống hiến (Effort): Scale based on total hours logged (max 40h)
      const empHours = tasks.filter(t => t.assigneeId === this._selectedPerfEmployeeId).reduce((s, t) => s + (t.actualHours || 0), 0);
      const effort = Math.min(100, Math.round((empHours / 40) * 100));

      const radarChart = new Chart(canvasRadar, {
        type: 'radar',
        data: {
          labels: ['Tốc độ ⚡', 'Chất lượng 🛡️', 'Sản lượng 📦', 'Độ phức tạp 🧩', 'Cống hiến 🏋️'],
          datasets: [{
            label: emp ? emp.fullName : 'Nhân sự',
            data: [speed, quality, quantity, complexity, effort],
            backgroundColor: 'rgba(88, 166, 255, 0.25)',
            borderColor: 'rgba(88, 166, 255, 1)',
            borderWidth: 2,
            pointBackgroundColor: 'rgba(88, 166, 255, 1)',
            pointHoverRadius: 6
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            r: {
              beginAtZero: true,
              min: 0,
              max: 100,
              ticks: { stepSize: 20, display: false, backdropColor: 'transparent' },
              grid: { color: 'rgba(139,148,158,0.15)' },
              angleLines: { color: 'rgba(139,148,158,0.15)' },
              pointLabels: { color: style.getPropertyValue('--color-text-secondary').trim(), font: { size: 10, weight: 'bold' } }
            }
          }
        }
      });
      this._charts.push(radarChart);
    }
  },

  // ─── EVENT BINDING ──────────────────────────────────────────────

  _bindSidebarEvents() {
    document.querySelectorAll('.btn-sidebar-filter').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const filter = btn.dataset.filter;
        
        // Remove active class from all
        document.querySelectorAll('.btn-sidebar-filter').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        this._currentSidebarFilter = filter;

        // Reset views depending on filter selection
        if (filter === 'performance') {
          this._currentView = 'performance';
        } else if (filter === 'project_progress') {
          // Normal list reset
        } else {
          if (this._currentView === 'performance') {
            this._currentView = 'list';
          }
        }

        this._reRenderPage();
      });
    });

    // Add project button (root level)
    document.getElementById('btn-add-project')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this._showAddProjectModal(null);
    });

    // Project tree: chevron expand/collapse
    document.getElementById('projects-list-container')?.addEventListener('click', (e) => {
      const chevronBtn = e.target.closest('[data-chevron-proj]');
      if (chevronBtn) {
        e.stopPropagation();
        const projId   = chevronBtn.dataset.chevronProj;
        const expanded = this._isProjExpanded(projId);
        this._setProjExpanded(projId, !expanded);
        // Toggle DOM without full re-render
        const children = document.querySelector(`.proj-tree-children[data-proj-parent="${projId}"]`);
        const icon     = chevronBtn.querySelector('i[data-lucide]');
        if (children) children.style.display = expanded ? 'none' : '';
        if (icon) icon.style.transform = expanded ? '' : 'rotate(90deg)';
        return;
      }

      // Add sub-project
      const addChildBtn = e.target.closest('.proj-addchild-btn');
      if (addChildBtn) {
        e.stopPropagation();
        this._showAddProjectModal(addChildBtn.dataset.projId);
        return;
      }

      // Context menu (···)
      const dotsBtn = e.target.closest('.proj-dots-btn');
      if (dotsBtn) {
        e.stopPropagation();
        this._showProjectContextMenu(dotsBtn.dataset.projId, dotsBtn);
        return;
      }
    });
  },

  _showProjectContextMenu(projId, anchor) {
    document.getElementById('proj-context-menu')?.remove();
    const proj = ASMS.Store.getById('projects', projId);
    if (!proj) return;

    const rect = anchor.getBoundingClientRect();
    const menu = document.createElement('div');
    menu.id = 'proj-context-menu';
    menu.style.cssText = `position:fixed;z-index:9999;background:var(--color-card-bg);border:1px solid var(--color-border);
      border-radius:8px;box-shadow:0 4px 20px rgba(0,0,0,0.2);min-width:180px;overflow:hidden;
      top:${rect.bottom + 4}px;left:${rect.left}px;font-size:0.82rem;`;

    const item = (icon, label, danger, handler) => {
      const btn = document.createElement('button');
      btn.style.cssText = `display:flex;align-items:center;gap:8px;width:100%;padding:8px 12px;background:none;
        border:none;cursor:pointer;color:${danger ? 'var(--color-danger)' : 'var(--color-text)'};text-align:left;
        transition:background 0.1s;`;
      btn.innerHTML = `<i data-lucide="${icon}" style="width:14px;height:14px;flex-shrink:0;"></i>${ASMS.Utils.escapeHtml(label)}`;
      btn.addEventListener('mouseenter', () => btn.style.background = 'var(--color-bg-hover)');
      btn.addEventListener('mouseleave', () => btn.style.background = 'none');
      btn.addEventListener('click', () => { menu.remove(); handler(); });
      return btn;
    };

    const canEditOps  = ASMS.Auth.canEdit('operations');
    const canDelProj  = canEditOps && ASMS.Auth.canDo('delete_project');
    if (canEditOps) {
      menu.appendChild(item('plus', 'Thêm dự án con', false, () => this._showAddProjectModal(projId)));
      menu.appendChild(item('pencil', 'Đổi tên dự án', false, () => this._showRenameProjectModal(projId)));
    }
    if (ASMS.Auth.canDo('manage_users')) {
      menu.appendChild(item('users', 'Thành viên dự án', false, () => this._showProjectMembersModal(projId)));
    }

    if (canDelProj) {
      // Divider
      const div = document.createElement('div');
      div.style.cssText = 'height:1px;background:var(--color-border-light);margin:4px 0;';
      menu.appendChild(div);
      menu.appendChild(item('trash-2', 'Xóa dự án', true, () => this._deleteProject(projId)));
    }

    if (!menu.children.length) {
      menu.appendChild(item('eye', 'Chỉ xem — không có quyền sửa', false, () => {}));
    }

    document.body.appendChild(menu);
    if (window.lucide) lucide.createIcons({ nodes: [menu] });

    // Close on outside click
    setTimeout(() => {
      const close = (ev) => {
        if (!menu.contains(ev.target) && !anchor.contains(ev.target)) {
          menu.remove();
          document.removeEventListener('mousedown', close);
        }
      };
      document.addEventListener('mousedown', close);
    }, 50);
  },

  // PHA 4 — gán thành viên cho dự án (phía dự án). Cập nhật projectScope của user.
  _showProjectMembersModal(projId) {
    const proj = ASMS.Store.getById('projects', projId);
    if (!proj) return;
    const esc = (s) => ASMS.Utils.escapeHtml(s == null ? '' : String(s));
    const users = ASMS.Store.getAll('users').filter(u => !ASMS.Permissions.rolesOf(u).includes('admin'));
    const rows = users.length === 0
      ? '<div style="color:var(--color-text-tertiary);font-size:0.82rem;padding:8px;">Chưa có nhân viên nào.</div>'
      : users.map(u => {
        const sc = (u.projectScope || []).find(s => s.projectId === projId);
        const mode = sc ? sc.mode : 'full';
        return `<div style="display:flex;align-items:center;gap:8px;padding:5px 0;">
          <label style="flex:1;display:flex;gap:6px;align-items:center;font-size:0.84rem;min-width:0;cursor:pointer;">
            <input type="checkbox" class="pm-user" value="${u.id}" ${sc ? 'checked' : ''}>
            <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(u.fullName)}${u.scoped ? '' : ' <span style="color:var(--color-text-tertiary);font-size:0.72rem;">(chưa bật giới hạn)</span>'}</span>
          </label>
          <select class="pm-mode form-select form-select--sm" data-user="${u.id}" style="max-width:155px;">
            <option value="full" ${mode === 'full' ? 'selected' : ''}>Toàn bộ việc</option>
            <option value="assigned" ${mode === 'assigned' ? 'selected' : ''}>Chỉ việc của mình</option>
          </select>
        </div>`;
      }).join('');

    const modal = ASMS.Utils.createModal({
      title: `<i data-lucide="users" style="width:18px;height:18px;vertical-align:middle;margin-right:6px;"></i>Thành viên dự án: ${esc(proj.name)}`,
      width: '560px',
      body: `
        <div style="margin-bottom:10px;font-size:0.8rem;color:var(--color-text-secondary);">
          Chọn nhân viên được tham gia dự án này. Chỉ ảnh hưởng tới người đã bật <b>"Giới hạn theo dự án"</b> (ở Cài đặt → Quản lý người dùng). "Chỉ việc của mình" = chỉ thấy công việc được giao cho họ trong dự án.
        </div>
        <div style="max-height:340px;overflow:auto;border:1px solid var(--color-border);border-radius:8px;padding:8px 12px;">${rows}</div>
      `,
      footer: `<button class="btn btn--secondary" data-modal-close>Hủy</button>
               <button class="btn btn--primary" id="btn-pm-save"><i data-lucide="save" style="width:14px;height:14px;margin-right:5px;"></i>Lưu thành viên</button>`
    });
    modal.show();
    if (window.lucide) lucide.createIcons();
    document.getElementById('btn-pm-save')?.addEventListener('click', () => {
      const members = [...document.querySelectorAll('.pm-user:checked')].map(c => ({
        userId: c.value,
        mode: (document.querySelector(`.pm-mode[data-user="${c.value}"]`) || {}).value || 'full'
      }));
      const r = ASMS.Auth.setProjectMembers(projId, members);
      if (r && r.error) { ASMS.Utils.showNotification(r.error, 'error'); return; }
      ASMS.Utils.showNotification(`Đã cập nhật thành viên dự án (${r.changed} thay đổi).`, 'success');
      modal.hide();
    });
  },

  _showRenameProjectModal(projId) {
    const proj = ASMS.Store.getById('projects', projId);
    if (!proj) return;
    const content = `
      <div class="form-group">
        <label class="form-label">Tên dự án</label>
        <input type="text" class="form-input" id="rename-proj-input" value="${ASMS.Utils.escapeHtml(proj.name)}" style="font-size:0.9rem;">
      </div>`;
    const modal = ASMS.Utils.createModal({
      title: 'Đổi tên dự án',
      content,
      saveText: 'Lưu',
      onSave: (overlay, hide) => {
        const name = overlay.querySelector('#rename-proj-input').value.trim();
        if (!name) { ASMS.Utils.showNotification('Tên dự án không được trống', 'warning'); return; }
        ASMS.Store.update('projects', projId, { name });
        ASMS.Utils.showNotification('Đã đổi tên dự án', 'success');
        hide();
        this._reRenderPage();
      }
    });
    modal.show();
  },

  _deleteProject(projId) {
    const proj = ASMS.Store.getById('projects', projId);
    if (!proj) return;
    if (!ASMS.Auth.canDo('delete_project')) { ASMS.Utils.showNotification('Bạn không có quyền xóa dự án.', 'error'); return; }
    const allProjects = ASMS.Store.getAll('projects');
    const hasChildren = allProjects.some(p => p.parentId === projId);
    const hasTasks    = ASMS.Store.getAll('tasks').some(t => t.projectId === projId);

    const warning = hasChildren
      ? 'Dự án này có dự án con bên trong. '
      : hasTasks
        ? 'Dự án này đang có công việc gắn vào. '
        : '';

    if (!confirm(`${warning}Bạn có chắc muốn xóa dự án "${proj.name}" không? Thao tác này không thể hoàn tác.`)) return;

    // Remove children first
    allProjects.filter(p => p.parentId === projId).forEach(c => this._deleteProject(c.id));
    ASMS.Store.remove('projects', projId);

    if (this._currentSidebarFilter === 'project_' + projId) {
      this._currentSidebarFilter = 'assigned_to_me';
    }
    ASMS.Utils.showNotification('Đã xóa dự án', 'success');
    this._reRenderPage();
  },

  _bindMainEvents() {
    // Column customize button (normal view)
    document.getElementById('btn-col-customize')?.addEventListener('click', (e) => {
      this._showColCustomizePanel(e.currentTarget);
    });

    // Column customize button (project view)
    document.getElementById('btn-proj-col-customize')?.addEventListener('click', (e) => {
      this._showColCustomizePanel(e.currentTarget);
    });

    // Add task
    document.getElementById('btn-add-task')?.addEventListener('click', () => {
      this._showTaskModal(null);
    });

    // Task row hover effect
    document.getElementById('tasks-body-main')?.addEventListener('mouseover', e => {
      const row = e.target.closest('.task-row-item');
      if (row) { const btn = row.querySelector('.task-btn-edit'); if (btn) btn.style.opacity='1'; }
    });
    document.getElementById('tasks-body-main')?.addEventListener('mouseout', e => {
      const row = e.target.closest('.task-row-item');
      if (row) { const btn = row.querySelector('.task-btn-edit'); if (btn) btn.style.opacity='0'; }
    });

    // Section header collapse toggle
    document.getElementById('tasks-body-main')?.addEventListener('click', e => {
      const hdr = e.target.closest('.section-header');
      if (hdr && !e.target.closest('.section-add-task-btn') && !e.target.closest('.section-rename-btn') && !e.target.closest('.section-name-text')) {
        const sid = hdr.dataset.sectionId;
        const chevron = hdr.querySelector('.section-chevron');
        // Table-based section rows (project list view)
        const taskRows = document.querySelectorAll(`.section-task-row[data-section-id="${sid}"]`);
        if (taskRows.length > 0) {
          const hidden = taskRows[0].style.display === 'none';
          taskRows.forEach(r => r.style.display = hidden ? '' : 'none');
          if (!hidden) {
            const inlineAdd = document.querySelector(`.section-inline-add[data-section-id="${sid}"]`);
            if (inlineAdd) inlineAdd.style.display = 'none';
          }
          if (chevron) chevron.style.transform = hidden ? 'rotate(90deg)' : '';
          if (sid !== '__none__') ASMS.Store.update('sections', sid, { collapsed: !hidden });
        } else {
          // div-based section (legacy fallback)
          const body = document.querySelector(`.section-tasks-body[data-section-id="${sid}"]`);
          if (body) {
            const hidden = body.style.display === 'none';
            body.style.display = hidden ? '' : 'none';
            if (chevron) chevron.style.transform = hidden ? 'rotate(90deg)' : '';
            if (sid !== '__none__') ASMS.Store.update('sections', sid, { collapsed: !hidden });
          }
        }
      }
    });

    // Section "Add task" button → show inline input
    document.getElementById('tasks-body-main')?.addEventListener('click', e => {
      const addBtn = e.target.closest('.section-add-task-btn');
      if (addBtn) {
        e.stopPropagation();
        const sid = addBtn.dataset.sectionId;
        const inlineAdd = document.querySelector(`.section-inline-add[data-section-id="${sid}"]`);
        if (inlineAdd) {
          inlineAdd.style.display = '';
          const inp = inlineAdd.querySelector('.section-new-task-input');
          if (inp) { inp.focus(); }
        }
      }
    });

    // Section new task input — Enter to save, Esc to cancel
    document.getElementById('tasks-body-main')?.addEventListener('keyup', e => {
      if (!e.target.classList.contains('section-new-task-input')) return;
      const sid = e.target.dataset.sectionId;
      if (e.key === 'Enter' || e.keyCode === 13) {
        e.preventDefault();
        const title = e.target.value.trim();
        if (!title) return;
        const user = ASMS.Auth.getCurrentUser();
        const filter = this._currentSidebarFilter;
        const projId = filter.startsWith('project_') ? filter.replace('project_','') : null;
        ASMS.Store.add('tasks', {
          title, sectionId: sid === '__none__' ? null : sid, projectId: projId,
          status:'pending', progress:0, priority:'medium',
          creatorId: user?.employeeId, assigneeId: user?.employeeId,
          createdAt: new Date().toISOString(), updatedAt: new Date().toISOString()
        });
        this._refreshDataContainer();
      }
      if (e.key === 'Escape' || e.keyCode === 27) {
        const inlineAdd = e.target.closest('.section-inline-add');
        if (inlineAdd) { inlineAdd.style.display='none'; e.target.value=''; }
      }
    });

    // Section rename — click on name text or ··· button
    const startSectionRename = (sid) => {
      const nameSpan = document.querySelector(`.section-name-text[data-section-id="${sid}"]`);
      if (!nameSpan || nameSpan.querySelector('input')) return; // already editing
      const section = ASMS.Store.getById('sections', sid);
      if (!section) return;
      const current = section.name;
      const inp = document.createElement('input');
      inp.type = 'text';
      inp.value = current;
      inp.style.cssText = 'padding:2px 6px;border:1px solid var(--color-accent);border-radius:4px;font-size:0.82rem;font-weight:700;color:var(--color-text);background:var(--color-bg);outline:none;width:180px;';
      nameSpan.textContent = '';
      nameSpan.appendChild(inp);
      inp.focus(); inp.select();
      const commit = () => {
        const val = inp.value.trim();
        if (val && val !== current) ASMS.Store.update('sections', sid, { name: val });
        this._refreshDataContainer();
      };
      inp.addEventListener('keydown', e => {
        if (e.key === 'Enter') { e.preventDefault(); commit(); }
        if (e.key === 'Escape') { this._refreshDataContainer(); }
      });
      inp.addEventListener('blur', commit);
    };
    document.getElementById('tasks-body-main')?.addEventListener('click', e => {
      const nameEl = e.target.closest('.section-name-text');
      if (nameEl) { e.stopPropagation(); startSectionRename(nameEl.dataset.sectionId); return; }
      const renameBtn = e.target.closest('.section-rename-btn');
      if (renameBtn) {
        e.stopPropagation();
        const sid = renameBtn.dataset.sectionId;
        // Close any existing section menu
        document.querySelectorAll('.section-ctx-menu').forEach(m => m.remove());
        const rect = renameBtn.getBoundingClientRect();
        const menu = document.createElement('div');
        menu.className = 'section-ctx-menu';
        menu.style.cssText = `position:fixed;z-index:9999;background:var(--color-bg);border:1px solid var(--color-border);border-radius:6px;box-shadow:0 4px 12px rgba(0,0,0,0.15);min-width:160px;padding:4px 0;`;
        menu.style.top = `${rect.bottom + 4}px`;
        menu.style.left = `${rect.left}px`;
        menu.innerHTML = `
          <div class="section-ctx-item" data-action="rename" data-sid="${sid}" style="padding:7px 14px;cursor:pointer;font-size:0.82rem;color:var(--color-text);display:flex;align-items:center;gap:8px;">
            <span style="font-size:0.9rem;">✏️</span> Đổi tên mục tiêu
          </div>
          <div style="height:1px;background:var(--color-border-light);margin:3px 0;"></div>
          <div class="section-ctx-item" data-action="delete" data-sid="${sid}" style="padding:7px 14px;cursor:pointer;font-size:0.82rem;color:#ef4444;display:flex;align-items:center;gap:8px;">
            <span style="font-size:0.9rem;">🗑️</span> Xóa mục tiêu
          </div>`;
        document.body.appendChild(menu);
        const closeMenu = () => menu.remove();
        setTimeout(() => document.addEventListener('click', closeMenu, { once: true }), 0);
        menu.addEventListener('click', ev => {
          ev.stopPropagation();
          const item = ev.target.closest('.section-ctx-item');
          if (!item) return;
          closeMenu();
          if (item.dataset.action === 'rename') {
            startSectionRename(item.dataset.sid);
          } else if (item.dataset.action === 'delete') {
            const tasks = ASMS.Store.query('tasks', t => t.sectionId === item.dataset.sid && !t.parentId);
            const msg = tasks.length > 0
              ? `Mục tiêu này có ${tasks.length} task. Xóa mục tiêu sẽ xóa toàn bộ task bên trong.\nBạn có chắc chắn muốn xóa?`
              : 'Bạn có chắc chắn muốn xóa mục tiêu này?';
            if (!confirm(msg)) return;
            tasks.forEach(t => ASMS.Store.remove('tasks', t.id));
            ASMS.Store.remove('sections', item.dataset.sid);
            this._refreshDataContainer();
          }
        });
        return;
      }
    });

    // Add section button
    document.getElementById('tasks-body-main')?.addEventListener('click', e => {
      if (e.target.closest('#btn-add-section')) {
        const form = document.getElementById('add-section-form');
        if (form) { form.style.display=''; form.querySelector('#new-section-name')?.focus(); }
      }
      if (e.target.closest('#save-new-section')) {
        const name = document.getElementById('new-section-name')?.value.trim();
        if (!name) return;
        const filter = this._currentSidebarFilter;
        const projId = filter.startsWith('project_') ? filter.replace('project_','') : null;
        const sections = ASMS.Store.query('sections', s=>s.projectId===projId);
        const colors = ['#3b82f6','#22c55e','#f59e0b','#8b5cf6','#ef4444','#06b6d4'];
        ASMS.Store.add('sections', { projectId:projId, name, order: sections.length+1, color: colors[sections.length%colors.length], collapsed:false });
        this._reRenderPage();
      }
      if (e.target.closest('#cancel-new-section')) {
        const form = document.getElementById('add-section-form');
        if (form) form.style.display='none';
      }
    });

    // Column filter buttons
    document.getElementById('tasks-body-main')?.addEventListener('click', (e) => {
      const filterBtn = e.target.closest('.col-filter-btn');
      if (filterBtn) {
        e.stopPropagation();
        this._showColFilterDropdown(filterBtn.dataset.filterCol, filterBtn);
        return;
      }
      // Sort by clicking label
      const label = e.target.closest('.col-label');
      if (label) {
        const th = label.closest('th');
        const sortKey = th?.dataset.sortKey;
        if (sortKey) {
          if (this._sortField === sortKey) this._sortDir = this._sortDir === 'asc' ? 'desc' : 'asc';
          else { this._sortField = sortKey; this._sortDir = 'asc'; }
          this._refreshDataContainer();
          return;
        }
      }
    });

    // Excel template
    document.getElementById('btn-template-tasks')?.addEventListener('click', () => {
      this._downloadExcelTemplate();
    });

    // Excel import button click triggers file input
    const fileInput = document.getElementById('excel-import-file');
    document.getElementById('btn-import-tasks')?.addEventListener('click', () => {
      fileInput?.click();
    });

    // Excel file input change
    fileInput?.addEventListener('change', (e) => {
      this._importTasksFromExcel(e);
    });

    // Export tasks
    document.getElementById('btn-export-tasks')?.addEventListener('click', () => {
      this._exportTasksToExcel();
    });

    // Project completion filter dropdown
    document.getElementById('btn-proj-completion-filter')?.addEventListener('click', (e) => {
      document.getElementById('proj-completion-dropdown')?.remove();
      const anchor = e.currentTarget;
      const rect   = anchor.getBoundingClientRect();

      const options = [
        { value: 'all',       label: 'Tất cả tác vụ',  icon: 'layers' },
        { value: 'active',    label: 'Đang diễn ra',    icon: 'circle-dot' },
        { value: 'completed', label: 'Đã hoàn thành',   icon: 'check-circle' },
      ];

      const dd = document.createElement('div');
      dd.id = 'proj-completion-dropdown';
      dd.style.cssText = `
        position:fixed;z-index:9999;
        top:${rect.bottom + 5}px;left:${rect.left}px;
        background:var(--color-card-bg);border:1px solid var(--color-border);
        border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,0.18);
        min-width:180px;padding:4px 0;
        animation:notifPop 0.15s ease;
      `;
      dd.innerHTML = options.map(o => `
        <button data-val="${o.value}" style="
          width:100%;display:flex;align-items:center;justify-content:space-between;gap:8px;
          padding:9px 14px;background:none;border:none;cursor:pointer;font-size:0.82rem;
          color:${this._projCompletionFilter===o.value?'var(--color-accent)':'var(--color-text)'};
          font-weight:${this._projCompletionFilter===o.value?700:400};
          transition:background 0.1s;text-align:left;
        " onmouseenter="this.style.background='var(--color-bg-hover)'" onmouseleave="this.style.background=''">
          <span>${o.label}</span>
          ${this._projCompletionFilter===o.value?'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--color-accent)" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>':''}
        </button>`).join('');
      document.body.appendChild(dd);
      if (window.lucide) lucide.createIcons({ nodes: [dd] });

      dd.querySelectorAll('button[data-val]').forEach(btn => {
        btn.addEventListener('click', () => {
          this._projCompletionFilter = btn.dataset.val;
          dd.remove();
          this._reRenderPage();
        });
      });

      setTimeout(() => {
        const close = (ev) => {
          if (!dd.contains(ev.target) && !anchor.contains(ev.target)) {
            dd.remove(); document.removeEventListener('mousedown', close);
          }
        };
        document.addEventListener('mousedown', close);
      }, 50);
    });

    // Project Excel buttons (project view)
    document.getElementById('btn-proj-excel-template')?.addEventListener('click', (e) => {
      const projId = e.currentTarget.dataset.projId;
      this._downloadProjectExcelTemplate(projId);
    });
    document.getElementById('btn-proj-excel-import')?.addEventListener('click', () => {
      document.getElementById('proj-excel-import-file')?.click();
    });
    document.getElementById('proj-excel-import-file')?.addEventListener('change', (e) => {
      const projId = e.target.dataset.projId;
      this._importProjectFromExcel(e, projId);
    });
    document.getElementById('btn-proj-excel-export')?.addEventListener('click', (e) => {
      const projId = e.currentTarget.dataset.projId;
      this._exportProjectToExcel(projId);
    });

    // View switcher tabs
    document.querySelectorAll('.tab-tasks-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this._currentView = btn.dataset.view;
        this._reRenderPage();
      });
    });

    // Search query
    const searchInput = document.getElementById('task-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', ASMS.Utils.debounce((e) => {
        this._searchQuery = e.target.value;
        this._refreshDataContainer();
      }, 300));
    }

    // Global Filters
    document.getElementById('tasks-body-main')?.addEventListener('change', (e) => {
      if (e.target.classList.contains('global-filter-select')) {
        if (e.target.id === 'gf-status') this._statusFilter = e.target.value;
        if (e.target.id === 'gf-assignee') this._assigneeFilter = e.target.value;
        if (e.target.id === 'gf-priority') this._priorityFilter = e.target.value;
        if (e.target.id === 'gf-due') this._dueDateFilter = e.target.value;
        this._refreshDataContainer();
      }
      if (e.target.classList.contains('global-sort-select')) {
        this._sortField = e.target.value;
        this._refreshDataContainer();
      }
      if (e.target.classList.contains('global-group-select')) {
        this._kanbanGroupBy = e.target.value;
        this._refreshDataContainer();
      }
    });

    // View task link detail view (Delegation)
    document.getElementById('tasks-body-main')?.addEventListener('click', (e) => {
      // ── Completion circle (Lark-style) ──────────────────────────
      const completeBtn = e.target.closest('.task-complete-btn');
      if (completeBtn) {
        e.stopPropagation();
        const taskId = completeBtn.dataset.taskId;
        const task   = ASMS.Store.getById('tasks', taskId);
        if (!task) return;

        if (task.status === 'completed') {
          // Đang hoàn thành → bấm để mở lại (về chờ xử lý)
          this._changeTaskStatus(taskId, 'pending');
        } else {
          // Chưa xong → mở menu chọn: Đẩy duyệt / Hoàn thành (hoặc Duyệt / Trả lại nếu đang chờ duyệt)
          this._showCompletionMenu(taskId, completeBtn);
        }
        return;
      }

      // Sortable columns click
      const sortTh = e.target.closest('.sortable');
      if (sortTh) {
        const col = sortTh.dataset.sort;
        if (this._sortField === col) {
          this._sortDir = this._sortDir === 'asc' ? 'desc' : 'asc';
        } else {
          this._sortField = col;
          this._sortDir = 'asc';
        }
        this._reRenderPage();
        return;
      }

      // Link view
      const viewLink = e.target.closest('.task-link-view');
      if (viewLink) {
        e.preventDefault();
        this._modalIsChanged = false;
        this._openSlidePanel(viewLink.dataset.id);
        return;
      }

      // Edit buttons
      const editBtn = e.target.closest('.task-btn-edit');
      if (editBtn) {
        this._showTaskModal(editBtn.dataset.id);
        return;
      }

      // Delete buttons
      const delBtn = e.target.closest('.task-btn-delete');
      if (delBtn) {
        this._deleteTask(delBtn.dataset.id);
        return;
      }

      // Click on row (tr) to view detail modal
      const tr = e.target.closest('tr');
      if (tr && !e.target.closest('button') && !e.target.closest('a') && !e.target.closest('input') && !e.target.closest('select')) {
        const link = tr.querySelector('.task-link-view');
        if (link) {
          e.preventDefault();
          this._modalIsChanged = false;
          this._openSlidePanel(link.dataset.id);
          return;
        }
      }
    });

    // Project view mode switcher (card / list / gantt)
    document.querySelectorAll('.proj-view-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this._projectViewMode = btn.dataset.mode;
        this._reRenderPage();
      });
    });

    // Project report button
    document.querySelectorAll('.btn-project-report').forEach(btn => {
      btn.addEventListener('click', () => this._showProjectReportModal(btn.dataset.projectId));
    });

    // Project progress dashboard space link (Go to Space)
    document.querySelectorAll('.btn-space-go').forEach(btn => {
      btn.addEventListener('click', () => {
        const projId = btn.dataset.projectId;
        this._currentSidebarFilter = 'project_' + projId;
        this._currentView = 'list';
        this._reRenderPage();
      });
    });

    // Project tab switcher (tasks / activity)
    document.querySelectorAll('.proj-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this._projectTab = btn.dataset.tab;
        this._reRenderPage();
      });
    });

    // Project activity tab search
    document.getElementById('proj-activity-search')?.addEventListener('input', ASMS.Utils.debounce(() => {
      this._activitySearch = document.getElementById('proj-activity-search')?.value || '';
      const container = document.getElementById('proj-activity-timeline');
      if (container) this._renderProjActivityTimeline(container);
    }, 300));

    // Performance employee selector
    document.getElementById('perf-employee-selector')?.addEventListener('change', (e) => {
      this._selectedPerfEmployeeId = e.target.value;
      this._initPerformanceCharts();
    });

    // Kanban drag & drop
    if (this._currentView === 'kanban') {
      this._bindKanbanDragEvents();
    }
  },

  _refreshDataContainer() {
    const container = document.getElementById('tasks-data-container');
    if (!container) {
      // In project view — refresh project tasks table in-place
      this._refreshProjectTasksTable();
      return;
    }
    container.innerHTML = this._currentView === 'list'   ? this._renderListView()   :
                          this._currentView === 'gantt'  ? this._renderGanttView()  :
                          this._renderKanbanView();
    if (window.lucide) lucide.createIcons();
    if (this._currentView === 'list') {
      this._initColResize();
      this._initColDrag();
    }
    if (this._currentView === 'kanban') {
      this._bindKanbanDragEvents();
    }
    if (this._currentView === 'gantt') {
      this._initGanttDrag();
    }
  },

  _refreshProjectTasksTable() {
    const projId = this._currentSidebarFilter?.startsWith('project_')
      ? this._currentSidebarFilter.replace('project_', '') : null;
    if (!projId) return;

    const table = document.getElementById('proj-tasks-table');
    if (!table) return;

    const sections  = ASMS.Store.query('sections', s => s.projectId === projId).sort((a,b) => a.order - b.order);
    const allTasks  = ASMS.Store.query('tasks', t => t.projectId === projId && !t.parentId);
    const employees = ASMS.Store.getAll('employees');
    const customers = ASMS.Store.getAll('customers');
    const now       = new Date();
    const _cf2 = this._projCompletionFilter || 'all';
    const visibleTasks2 = _cf2 === 'active'    ? allTasks.filter(t => t.status !== 'completed')
                        : _cf2 === 'completed' ? allTasks.filter(t => t.status === 'completed')
                        : allTasks;
    const unassigned = visibleTasks2.filter(t => !t.sectionId || !sections.find(s=>s.id===t.sectionId));

    const stColors = { pending:'#94a3b8', in_progress:'#f59e0b', review:'#8b5cf6', completed:'#22c55e' };
    const prMap = { high:'Cao', medium:'Trung bình', low:'Thấp' };
    const stMap = { pending:'Chờ làm', in_progress:'Đang làm', review:'Chờ duyệt', completed:'Hoàn thành' };

    const _vis   = this._getVisibleCols();
    const _order = this._getColOrder();
    const colDefs = this._getColDefs()
      .filter(c => _vis.has(c.id) && c.id !== 'project')
      .sort((a, b) => {
        const ia = _order.indexOf(a.id); const ib = _order.indexOf(b.id);
        return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
      });

    const colMeta = {
      customer:'KHÁCH HÀNG', assignee:'PHỤ TRÁCH', approver:'NGƯỜI DUYỆT',
      priority:'ƯU TIÊN', status:'TRẠNG THÁI', subtasks:'CV CON', progress:'TIẾN ĐỘ',
      startDate:'BẮT ĐẦU', dueDate:'HẠN CHÓT', estimated:'DỰ KIẾN',
      actual:'THỰC TẾ', createdAt:'NGÀY TẠO', completedAt:'HT LÚC',
    };
    const totalCols = 1 + colDefs.length + 1;

    const buildRow = (task, sectionId) => {
      const emp  = employees.find(e => e.id === task.assigneeId);
      const appr = employees.find(e => e.id === task.approverId);
      const cust = customers.find(c => c.id === task.customerId);
      const isOD = task.status !== 'completed' && task.dueDate && new Date(task.dueDate) < now;
      const subs     = ASMS.Store.query('tasks', s => s.parentId === task.id);
      const subsDone = subs.filter(s => s.status === 'completed').length;

      const badgeClass = isOD ? 'badge--danger' :
        task.status === 'completed' ? 'badge--success' :
        task.status === 'review'    ? 'badge--warning' :
        task.status === 'in_progress' ? 'badge--info' : 'badge--secondary';
      const statusText = isOD ? 'Trễ hạn' : stMap[task.status] || task.status;
      const subtaskBadge = subs.length > 0
        ? `<span class="badge ${subsDone===subs.length?'badge--success':'badge--info'}">${subsDone}/${subs.length}</span>`
        : `<span style="color:var(--color-text-tertiary)">—</span>`;

      const cellFor = {
        customer:    `<td style="padding:8px 12px;font-size:0.82rem;">${cust ? ASMS.Utils.escapeHtml(cust.companyName||cust.name) : '—'}</td>`,
        assignee:    `<td style="padding:8px 12px;"><div style="display:flex;align-items:center;gap:6px;">${ASMS.Utils.getAvatarHtml(emp?emp.avatar:'?',emp?emp.color:'#94a3b8','sm')}<span style="font-size:0.82rem;">${emp ? ASMS.Utils.escapeHtml(emp.fullName) : 'Chưa giao'}</span></div></td>`,
        approver:    `<td style="padding:8px 12px;"><div style="display:flex;align-items:center;gap:6px;">${appr ? ASMS.Utils.getAvatarHtml(appr.avatar,appr.color,'sm') : ''}<span style="font-size:0.8rem;">${appr ? ASMS.Utils.escapeHtml(appr.fullName) : '—'}</span></div></td>`,
        priority:    `<td style="padding:8px 12px;">${ASMS.Utils.getPriorityBadge(task.priority)}</td>`,
        status:      `<td style="padding:8px 12px;"><span class="badge ${badgeClass}">${statusText}</span></td>`,
        subtasks:    `<td style="padding:8px 12px;text-align:center;">${subtaskBadge}</td>`,
        progress:    `<td style="padding:8px 12px;"><div style="display:flex;align-items:center;gap:6px;"><div style="width:60px;height:5px;background:var(--color-border);border-radius:3px;overflow:hidden;"><div style="height:100%;width:${task.progress||0}%;background:var(--color-success);"></div></div><span style="font-size:0.72rem;font-weight:600;">${task.progress||0}%</span></div></td>`,
        startDate:   `<td style="padding:8px 12px;font-size:0.8rem;">${task.startDate ? ASMS.Utils.formatDate(task.startDate) : '—'}</td>`,
        dueDate:     `<td style="padding:8px 12px;font-size:0.8rem;font-weight:500;${isOD?'color:#ef4444;':''}">${task.dueDate ? ASMS.Utils.formatDate(task.dueDate) : '—'}</td>`,
        estimated:   `<td style="padding:8px 12px;font-size:0.8rem;text-align:center;">${(task.estimatedHours||0)}h</td>`,
        actual:      `<td style="padding:8px 12px;font-size:0.8rem;text-align:center;">${(task.actualHours||0)}h</td>`,
        createdAt:   `<td style="padding:8px 12px;font-size:0.8rem;">${task.createdAt ? ASMS.Utils.formatDate(task.createdAt) : '—'}</td>`,
        completedAt: `<td style="padding:8px 12px;font-size:0.8rem;">${task.completedDate ? ASMS.Utils.formatDate(task.completedDate) : '—'}</td>`,
      };

      return `<tr class="task-row-item section-task-row" data-task-id="${task.id}" data-section-id="${sectionId}"
          style="border-bottom:1px solid var(--color-border-light);cursor:pointer;transition:background 0.1s;">
        <td style="padding:8px 12px;padding-left:20px;">
          <div style="display:flex;align-items:center;gap:8px;">
            ${ASMS.Pages.Tasks._completeBtnHtml(task, 'flex-shrink:0;')}
            <span class="task-link-view" data-id="${task.id}" style="font-size:0.82rem;font-weight:600;color:${task.status==='completed'?'var(--color-text-tertiary)':'var(--color-text)'};text-decoration:${task.status==='completed'?'line-through':'none'};overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${ASMS.Utils.escapeHtml(task.title)}</span>
          </div>
        </td>
        ${colDefs.map(c => cellFor[c.id] || '<td>—</td>').join('')}
        <td style="padding:8px 12px;text-align:center;">
          <button class="task-btn-edit" data-id="${task.id}" style="opacity:0;transition:opacity 0.15s;padding:3px 6px;background:none;border:1px solid var(--color-border);border-radius:5px;cursor:pointer;font-size:0.68rem;color:var(--color-text-secondary);">⋯</button>
        </td>
      </tr>`;
    };

    // Remove existing tbodies and re-insert
    table.querySelectorAll('tbody').forEach(b => b.remove());

    const buildSectionHtml = (section, tasks) => {
      const done = tasks.filter(t=>t.status==='completed').length;
      const rows = tasks.length > 0
        ? tasks.map(t => buildRow(t, section.id)).join('')
        : `<tr class="section-task-row" data-section-id="${section.id}"><td colspan="${totalCols}" style="padding:8px 28px;font-size:0.78rem;color:var(--color-text-tertiary);font-style:italic;">Chưa có task nào</td></tr>`;
      return `<tbody class="project-section" data-section-id="${section.id}">
        <tr class="section-header" data-section-id="${section.id}" style="cursor:pointer;user-select:none;">
          <td colspan="${totalCols}" style="padding:6px 14px;border-top:1px solid var(--color-border-light);">
            <div class="section-header-inner" style="display:flex;align-items:center;gap:8px;flex-wrap:nowrap;overflow:hidden;"
                onmouseenter="this.querySelector('.section-rename-btn').style.opacity='1'"
                onmouseleave="this.querySelector('.section-rename-btn').style.opacity='0'">
              <span class="section-chevron" style="font-size:0.7rem;color:var(--color-text-tertiary);transition:transform 0.2s;display:inline-block;transform:rotate(90deg);flex-shrink:0;">▶</span>
              <span style="width:10px;height:10px;border-radius:50%;background:${section.color};flex-shrink:0;display:inline-block;"></span>
              <span class="section-name-text" data-section-id="${section.id}" style="font-weight:700;font-size:0.82rem;color:var(--color-text);cursor:text;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex-shrink:1;min-width:40px;" title="${ASMS.Utils.escapeHtml(section.name)}">${ASMS.Utils.escapeHtml(section.name)}</span>
              <span style="font-size:0.72rem;color:var(--color-text-tertiary);background:var(--color-border);border-radius:8px;padding:0 6px;white-space:nowrap;flex-shrink:0;">${done}/${tasks.length}</span>
              <button class="section-rename-btn" data-section-id="${section.id}" style="opacity:0;transition:opacity 0.15s;padding:2px 6px;background:none;border:1px solid var(--color-border);border-radius:5px;font-size:0.75rem;cursor:pointer;color:var(--color-text-secondary);line-height:1;flex-shrink:0;white-space:nowrap;">···</button>
              <button class="section-add-task-btn" data-section-id="${section.id}" style="padding:2px 8px;border:1px dashed var(--color-border);background:none;border-radius:5px;font-size:0.72rem;cursor:pointer;color:var(--color-text-tertiary);flex-shrink:0;white-space:nowrap;">+ Thêm task</button>
            </div>
          </td>
        </tr>
        <tr class="section-inline-add" data-section-id="${section.id}" style="display:none;">
          <td colspan="${totalCols}" style="padding:6px 28px;">
            <input type="text" class="section-new-task-input" data-section-id="${section.id}"
              placeholder="Tên task mới... (Enter để lưu, Esc để hủy)"
              style="width:100%;padding:5px 8px;border:1px solid var(--color-accent);border-radius:5px;background:var(--color-bg);font-size:0.8rem;color:var(--color-text);outline:none;box-sizing:border-box;">
          </td>
        </tr>
        ${rows}
      </tbody>`;
    };

    let html = sections.map(sec => buildSectionHtml(sec, visibleTasks2.filter(t => t.sectionId === sec.id))).join('');
    if (unassigned.length > 0) html += buildSectionHtml({id:'__none__',name:'Chưa phân nhóm',color:'#94a3b8',order:999}, unassigned);

    table.insertAdjacentHTML('beforeend', html);
    if (window.lucide) lucide.createIcons({ nodes: [table] });
  },

  _reRenderPage() {
    const content = document.getElementById('app-content');
    if (content) {
      content.innerHTML = this.render();
      this.init();
    }
  },

  // §3.5: lưu/khôi phục bộ lọc + sắp xếp giữa các lần điều hướng / F5.
  _saveTasksPrefs() {
    try {
      const cf = {};
      Object.keys(this._colFilters || {}).forEach(k => {
        const s = this._colFilters[k];
        if (s && s.size) cf[k] = [...s];
      });
      localStorage.setItem('tasks_prefs', JSON.stringify({
        sidebarFilter: this._currentSidebarFilter,
        view:          this._currentView,
        sortField:     this._sortField,
        sortDir:       this._sortDir,
        colFilters:    cf
      }));
    } catch (e) { /* localStorage đầy/bị chặn -> bỏ qua */ }
  },

  _loadTasksPrefs() {
    try {
      const raw = localStorage.getItem('tasks_prefs');
      if (!raw) return;
      const p = JSON.parse(raw);
      if (p.sidebarFilter) this._currentSidebarFilter = p.sidebarFilter;
      if (p.view)          this._currentView = p.view;
      if (p.sortField)     this._sortField = p.sortField;
      if (p.sortDir === 'asc' || p.sortDir === 'desc') this._sortDir = p.sortDir;
      if (p.colFilters && typeof p.colFilters === 'object') {
        this._colFilters = {};
        Object.keys(p.colFilters).forEach(k => {
          if (Array.isArray(p.colFilters[k])) this._colFilters[k] = new Set(p.colFilters[k]);
        });
      }
    } catch (e) { /* dữ liệu hỏng -> dùng mặc định */ }
  },

  // §2.5: mốc hoàn thành đáng tin của 1 task (KHÔNG dùng "hôm nay" làm mốc).
  // Trả Date hoặc null nếu không có dữ liệu để đánh giá đúng/trễ hạn.
  _completionDate(t) {
    const d = t.completedDate || t.completedAt || t.updatedAt;
    return d ? new Date(d) : null;
  },

  // ─── KANBAN DRAG & DROP ──────────────────────────────────────────

  _bindKanbanDragEvents() {
    const cards = document.querySelectorAll('.kanban-card[draggable]');
    const columns = document.querySelectorAll('.kanban-column__body');

    cards.forEach(card => {
      card.addEventListener('dragstart', (e) => {
        this._draggedTaskId = card.dataset.taskId;
        card.style.transform = 'scale(0.95)';
        card.style.opacity = '0.5';
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', card.dataset.taskId);
      });

      card.addEventListener('dragend', () => {
        card.style.transform = '';
        card.style.opacity = '';
        this._draggedTaskId = null;
        document.querySelectorAll('.kanban-column__body').forEach(el => el.classList.remove('kanban-column__body--drag-over'));
      });
    });

    columns.forEach(col => {
      col.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        col.classList.add('kanban-column__body--drag-over');
      });

      col.addEventListener('dragleave', (e) => {
        if (!col.contains(e.relatedTarget)) {
          col.classList.remove('kanban-column__body--drag-over');
        }
      });

      col.addEventListener('drop', (e) => {
        e.preventDefault();
        col.classList.remove('kanban-column__body--drag-over');

        const id = e.dataTransfer.getData('text/plain');
        const nextStatus = col.dataset.status;
        if (!id || !nextStatus) return;

        const task = ASMS.Store.getById('tasks', id);
        if (!task) return;

        if (task.status === nextStatus) return;

        // Dùng chung logic với vòng tròn trạng thái: kéo sang "Chờ duyệt"/"Hoàn thành"
        // sẽ bắt nhập giờ thực tế trước (nếu chưa có).
        this._changeTaskStatus(id, nextStatus);
      });
    });
  },

  // ─── SLIDE PANEL ─────────────────────────────────────────────────

  _openSlidePanel(taskId) {
    const panel    = document.getElementById('task-slide-panel');
    const backdrop = document.getElementById('task-slide-panel-backdrop');
    const body     = document.getElementById('sp-body-content');
    const idLabel  = document.getElementById('sp-task-id');
    if (!panel || !body) return;

    const task = ASMS.Store.getById('tasks', taskId);
    if (!task) return;

    if (idLabel) idLabel.textContent = task.id;
    body.innerHTML = this._buildSlideContent(taskId);
    panel.classList.add('open');
    if (backdrop) backdrop.classList.add('open');
    if (window.lucide) lucide.createIcons({ nodes: [panel] });
    this._wireSlideEvents(taskId);

    // Shrink main area
    const main = document.getElementById('tasks-body-main');
    if (main) main.style.marginRight = '520px';

    // Store current open id
    this._slideOpenTaskId = taskId;
  },

  _closeSlidePanel() {
    const panel    = document.getElementById('task-slide-panel');
    const backdrop = document.getElementById('task-slide-panel-backdrop');
    if (panel) panel.classList.remove('open');
    if (backdrop) backdrop.classList.remove('open');
    const main = document.getElementById('tasks-body-main');
    if (main) main.style.marginRight = '';
    this._slideOpenTaskId = null;
  },

  _buildSlideContent(taskId) {
    const task      = ASMS.Store.getById('tasks', taskId);
    if (!task) return '';
    const employees = ASMS.Store.getAll('employees');
    const customers = ASMS.Store.getAll('customers');
    const projects  = ASMS.Store.getAll('projects');
    const sections  = ASMS.Store.getAll('sections');
    const subtasks  = ASMS.Store.query('tasks', s => s.parentId === taskId);
    const user      = ASMS.Auth.getCurrentUser();
    const section   = sections.find(s => s.id === task.sectionId);
    const project   = projects.find(p => p.id === task.projectId);
    const assignee  = employees.find(e => e.id === task.assigneeId);
    const approver  = employees.find(e => e.id === task.approverId);
    const customer  = customers.find(c => c.id === task.customerId);
    const now       = new Date();
    const isOverdue = task.status !== 'completed' && task.dueDate && new Date(task.dueDate) < now;
    const stMap = { pending:{l:'Chờ làm',c:'#94a3b8'}, in_progress:{l:'Đang làm',c:'#f59e0b'}, review:{l:'Chờ duyệt',c:'#8b5cf6'}, completed:{l:'Hoàn thành',c:'#22c55e'} };
    const st = stMap[task.status] || stMap.pending;
    const prMap = { high:{l:'Cao',c:'#ef4444'}, medium:{l:'Trung bình',c:'#f59e0b'}, low:{l:'Thấp',c:'#22c55e'} };
    const pr = prMap[task.priority] || prMap.medium;

    const followerIds = (task.followers && task.followers.length > 0) ? task.followers : [task.assigneeId, task.approverId].filter(Boolean);
    const stepDoneCount = subtasks.filter(s => s.status === 'completed').length;
    const stepPct       = subtasks.length > 0 ? Math.round(stepDoneCount / subtasks.length * 100) : 0;
    const stepEstH      = subtasks.reduce((s, t) => s + (t.estimatedHours || 0), 0);
    const stepActH      = subtasks.reduce((s, t) => s + (t.actualHours || 0), 0);

    return `
      <div style="display:flex;flex-direction:column;height:100%;">
        <!-- Task title area -->
        <div style="padding:20px 20px 0;">
          <!-- Breadcrumb -->
          <div style="display:flex;align-items:center;gap:6px;font-size:0.72rem;color:var(--color-text-tertiary);margin-bottom:12px;flex-wrap:wrap;">
            ${project ? `<span style="color:var(--color-accent);font-weight:600;">${ASMS.Utils.escapeHtml(project.name)}</span>` : ''}
            ${section ? `<span>›</span><span style="color:${section.color};font-weight:600;">${ASMS.Utils.escapeHtml(section.name)}</span>` : ''}
            <span>›</span><span>${ASMS.Utils.escapeHtml(task.id)}</span>
          </div>

          <!-- Status + Priority pills -->
          <div style="display:flex;gap:6px;margin-bottom:12px;flex-wrap:wrap;">
            <span style="padding:3px 10px;border-radius:12px;background:${st.c}22;color:${st.c};font-size:0.75rem;font-weight:700;">${st.l}</span>
            <span style="padding:3px 10px;border-radius:12px;background:${pr.c}22;color:${pr.c};font-size:0.75rem;font-weight:700;">${pr.l}</span>
            ${isOverdue ? `<span style="padding:3px 10px;border-radius:12px;background:#ef444422;color:#ef4444;font-size:0.75rem;font-weight:700;">⚠️ Trễ hạn</span>` : ''}
          </div>

          <!-- Title editable -->
          <input type="text" id="sp-edit-title" value="${ASMS.Utils.escapeHtml(task.title)}"
            style="width:100%;font-size:1.05rem;font-weight:700;border:none;border-bottom:2px solid transparent;background:transparent;color:var(--color-text);padding:4px 0;outline:none;margin-bottom:8px;"
            onfocus="this.style.borderBottomColor='var(--color-accent)'"
            onblur="this.style.borderBottomColor='transparent'">
          <!-- Description -->
          <textarea id="sp-edit-desc" rows="2"
            style="width:100%;border:none;border-bottom:2px solid transparent;background:transparent;color:var(--color-text-secondary);font-size:0.82rem;padding:4px 0;outline:none;resize:none;line-height:1.5;"
            placeholder="Thêm mô tả..."
            onfocus="this.style.borderBottomColor='var(--color-accent)'"
            onblur="this.style.borderBottomColor='transparent'">${ASMS.Utils.escapeHtml(task.description||'')}</textarea>
        </div>

        <!-- Properties grid (editable) -->
        <div style="padding:16px 20px;border-top:1px solid var(--color-border-light);display:grid;grid-template-columns:1fr 1fr;gap:12px;">
          ${this._spEditField('Người làm','user',`<select id="sp-edit-assignee" class="sp-field-input"><option value="">— Chưa giao</option>${employees.map(e=>`<option value="${e.id}"${task.assigneeId===e.id?' selected':''}>${ASMS.Utils.escapeHtml(e.fullName)}</option>`).join('')}</select>`)}
          ${this._spEditField('Người duyệt','shield-check',`<select id="sp-edit-approver" class="sp-field-input"><option value="">—</option>${employees.map(e=>`<option value="${e.id}"${task.approverId===e.id?' selected':''}>${ASMS.Utils.escapeHtml(e.fullName)}</option>`).join('')}</select>`)}
          ${this._spEditField('Trạng thái','circle-dot',`<select id="sp-edit-status" class="sp-field-input"><option value="pending"${task.status==='pending'?' selected':''}>Chờ làm</option><option value="in_progress"${task.status==='in_progress'?' selected':''}>Đang làm</option><option value="review"${task.status==='review'?' selected':''}>Chờ duyệt</option><option value="completed"${task.status==='completed'?' selected':''}>Hoàn thành</option></select>`)}
          ${this._spEditField('Ưu tiên','flag',`<select id="sp-edit-priority" class="sp-field-input"><option value="low"${task.priority==='low'?' selected':''}>Thấp</option><option value="medium"${task.priority==='medium'?' selected':''}>Trung bình</option><option value="high"${task.priority==='high'?' selected':''}>Cao</option></select>`)}
          ${this._spEditField('Ngày bắt đầu','calendar',`<input type="date" id="sp-edit-startdate" class="sp-field-input" value="${task.startDate||''}">`)}
          ${this._spEditField('Hạn chót','clock',`<input type="date" id="sp-edit-duedate" class="sp-field-input" value="${task.dueDate||''}" style="${isOverdue?'color:#ef4444;':''}">`)}
          ${this._spEditField('Giờ hạn','clock-3',`<input type="time" id="sp-edit-duetime" class="sp-field-input" value="${task.dueTime||''}" title="Để trống = 17:00">`)}
          ${this._spEditField('Nhắc trước hạn','bell',`<select id="sp-edit-reminder" class="sp-field-input">${[[15,'15 phút'],[30,'30 phút'],[60,'1 giờ'],[120,'2 giờ'],[240,'4 giờ'],[480,'8 giờ'],[1440,'1 ngày']].map(([v,l])=>`<option value="${v}"${(task.reminderOffset!=null?task.reminderOffset:30)===v?' selected':''}>${l}</option>`).join('')}</select>`)}
          ${this._spEditField('Dự kiến (h)','timer',`<input type="number" id="sp-edit-estimated" class="sp-field-input" value="${task.estimatedHours||0}" min="0" step="0.5">`)}
          ${this._spEditField('Thực tế (h)','activity',`<input type="number" id="sp-edit-actual" class="sp-field-input" value="${task.actualHours||0}" min="0" step="0.5">`)}
          ${this._spEditField('Khách hàng','building-2',`<select id="sp-edit-customer" class="sp-field-input"><option value="">—</option>${customers.map(c=>`<option value="${c.id}"${task.customerId===c.id?' selected':''}>${ASMS.Utils.escapeHtml(c.companyName||c.name)}</option>`).join('')}</select>`)}
          ${this._spEditField('Tiến độ (%)','bar-chart-2',`<input type="number" id="sp-edit-progress" class="sp-field-input" value="${task.progress||0}" min="0" max="100" step="5">`)}
          <!-- Recurring - full width -->
          <div style="grid-column:1/-1;display:flex;flex-direction:column;gap:6px;">
            <div style="font-size:0.68rem;color:var(--color-text-tertiary);font-weight:700;text-transform:uppercase;display:flex;align-items:center;gap:4px;">
              <i data-lucide="repeat" style="width:11px;height:11px;"></i> Lặp lại định kỳ
            </div>
            <select id="sp-edit-recurring" class="sp-field-input">
              <option value="none"   ${(!task.recurring||task.recurring==='none')   ?'selected':''}>Không lặp lại</option>
              <option value="daily"  ${task.recurring==='daily'   ?'selected':''}>Hàng ngày</option>
              <option value="weekly" ${task.recurring==='weekly'  ?'selected':''}>Hàng tuần</option>
              <option value="monthly"${task.recurring==='monthly' ?'selected':''}>Hàng tháng</option>
              <option value="custom" ${task.recurring==='custom'  ?'selected':''}>Tùy chỉnh...</option>
            </select>
            <!-- Weekly day picker -->
            <div id="sp-recur-weekly" style="display:${task.recurring==='weekly'?'flex':'none'};gap:4px;flex-wrap:wrap;">
              ${[['CN',0],['T2',1],['T3',2],['T4',3],['T5',4],['T6',5],['T7',6]].map(([lbl,v])=>`
                <label style="display:inline-flex;align-items:center;gap:3px;padding:3px 8px;border:1px solid var(--color-border);border-radius:12px;cursor:pointer;font-size:0.72rem;font-weight:600;transition:all 0.15s;" class="sp-day-label" data-day="${v}">
                  <input type="checkbox" class="sp-recur-day-cb" value="${v}" ${(task.recurringDays||[]).includes(v)?'checked':''} style="display:none;">
                  ${lbl}
                </label>`).join('')}
            </div>
            <!-- Custom interval -->
            <div id="sp-recur-custom" style="display:${task.recurring==='custom'?'flex':'none'};align-items:center;gap:6px;">
              <span style="font-size:0.75rem;color:var(--color-text-secondary);white-space:nowrap;">Mỗi</span>
              <input type="number" id="sp-recur-interval" class="sp-field-input" value="${task.recurringCustomInterval||1}" min="1" max="99" style="width:56px;flex-shrink:0;">
              <select id="sp-recur-unit" class="sp-field-input">
                <option value="day"  ${(task.recurringCustomUnit||'day')==='day'  ?'selected':''}>ngày</option>
                <option value="week" ${task.recurringCustomUnit==='week' ?'selected':''}>tuần</option>
                <option value="month"${task.recurringCustomUnit==='month'?'selected':''}>tháng</option>
              </select>
            </div>
          </div>
        </div>
        <style>
          .sp-field-input { width:100%; padding:4px 6px; border:1px solid var(--color-border); border-radius:5px; background:var(--color-bg); color:var(--color-text); font-size:0.78rem; outline:none; transition:border-color 0.15s; }
          .sp-field-input:focus { border-color:var(--color-accent); }
          .sp-day-label.active { background:var(--color-accent-bg);border-color:var(--color-accent);color:var(--color-accent); }
        </style>

        <!-- Followers -->
        <div style="padding:0 20px 14px;border-bottom:1px solid var(--color-border-light);">
          <div style="font-size:0.7rem;color:var(--color-text-tertiary);font-weight:700;text-transform:uppercase;margin-bottom:6px;">Người theo dõi</div>
          <div style="display:flex;flex-wrap:wrap;gap:4px;">
            ${followerIds.map(fid => { const e = employees.find(em=>em.id===fid); return e ? `<span style="display:inline-flex;align-items:center;gap:3px;padding:2px 7px;background:var(--color-accent-bg);color:var(--color-accent);border-radius:10px;font-size:0.72rem;font-weight:600;">${ASMS.Utils.escapeHtml(e.fullName.split(' ').pop())}</span>` : ''; }).join('')}
          </div>
        </div>

        <!-- Công đoạn -->
        <div style="padding:14px 20px;border-bottom:1px solid var(--color-border-light);">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
            <div style="font-size:0.72rem;font-weight:700;color:var(--color-text-tertiary);text-transform:uppercase;display:flex;align-items:center;gap:5px;">
              <i data-lucide="list-checks" style="width:13px;height:13px;"></i> Công đoạn
              <span class="sp-subtask-count" style="background:var(--color-border);color:var(--color-text-secondary);border-radius:8px;padding:0 5px;font-size:0.7rem;">${stepDoneCount}/${subtasks.length}</span>
            </div>
            <div style="display:flex;align-items:center;gap:8px;">
              <span class="sp-step-hours-total" style="font-size:0.7rem;color:var(--color-text-secondary);">${stepEstH > 0 ? `DK: ${stepEstH}h · ` : ''}TT: <b style="color:var(--color-accent);">${stepActH}h</b></span>
              <span class="sp-progress-pct" style="font-size:0.7rem;font-weight:700;color:var(--color-success);">${stepPct}%</span>
            </div>
          </div>
          ${subtasks.length > 0 ? `<div style="height:4px;background:var(--color-border);border-radius:2px;margin-bottom:10px;overflow:hidden;"><div id="sp-progress-bar-fill" style="height:100%;width:${stepPct}%;background:var(--color-success);border-radius:2px;transition:width 0.3s ease;"></div></div>` : ''}
          <div id="sp-subtasks-list" style="display:flex;flex-direction:column;gap:1px;max-height:200px;overflow-y:auto;">
            ${subtasks.map((sub, i) => `
              <div class="sp-step-row" data-step-id="${sub.id}" style="display:flex;align-items:center;gap:5px;padding:4px 3px;border-radius:5px;transition:background 0.15s;" onmouseover="this.style.background='var(--color-border-light)'" onmouseout="this.style.background='transparent'">
                <span style="font-size:0.62rem;color:var(--color-text-tertiary);width:13px;text-align:right;flex-shrink:0;">${i+1}</span>
                <input type="checkbox" class="sp-sub-cb" data-sub-id="${sub.id}" ${sub.status==='completed'?'checked':''} style="width:14px;height:14px;cursor:pointer;flex-shrink:0;accent-color:var(--color-success);">
                <span class="sp-step-label" style="flex:1;font-size:0.78rem;line-height:1.3;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;${sub.status==='completed'?'text-decoration:line-through;color:var(--color-text-tertiary);':'color:var(--color-text);'}" title="${ASMS.Utils.escapeHtml(sub.title)}">${ASMS.Utils.escapeHtml(sub.title)}</span>
                <select class="sp-step-assignee sp-field-input" data-sub-id="${sub.id}" style="width:88px;font-size:0.7rem;padding:2px 3px;flex-shrink:0;" title="Người làm công đoạn này">
                  <option value="">— NV</option>
                  ${employees.map(e=>`<option value="${e.id}"${sub.assigneeId===e.id?' selected':''}>${ASMS.Utils.escapeHtml(e.fullName.split(' ').slice(-1)[0])}</option>`).join('')}
                </select>
                <input type="number" class="sp-step-hours sp-field-input" data-sub-id="${sub.id}" value="${sub.actualHours||0}" min="0" step="0.5" placeholder="0" style="width:46px;font-size:0.7rem;padding:2px 4px;flex-shrink:0;" title="Giờ thực tế công đoạn này">
                <button class="sp-step-delete" data-sub-id="${sub.id}" style="background:none;border:none;cursor:pointer;color:var(--color-text-tertiary);padding:2px;width:18px;height:18px;display:flex;align-items:center;justify-content:center;border-radius:3px;flex-shrink:0;opacity:0.5;" title="Xóa công đoạn" onmouseover="this.style.opacity='1';this.style.color='var(--color-danger)'" onmouseout="this.style.opacity='0.5';this.style.color='var(--color-text-tertiary)'">
                  <i data-lucide="x" style="width:11px;height:11px;pointer-events:none;"></i>
                </button>
              </div>`).join('')}
          </div>
          <!-- Add step form -->
          <div id="sp-add-step-form" style="display:flex;gap:5px;margin-top:8px;flex-wrap:wrap;align-items:center;">
            <input type="text" id="sp-new-step-title" placeholder="+ Thêm công đoạn..." style="flex:1;min-width:110px;padding:5px 8px;border:1px dashed var(--color-border);border-radius:5px;background:transparent;font-size:0.78rem;color:var(--color-text);outline:none;">
            <select id="sp-new-step-assignee" class="sp-field-input" style="width:96px;font-size:0.72rem;" title="Người làm">
              <option value="">— Người làm</option>
              ${employees.map(e=>`<option value="${e.id}">${ASMS.Utils.escapeHtml(e.fullName.split(' ').slice(-1)[0])}</option>`).join('')}
            </select>
            <input type="number" id="sp-new-step-hours" value="" min="0" step="0.5" placeholder="DK (h)" class="sp-field-input" style="width:58px;font-size:0.72px;" title="Giờ dự kiến">
            <input type="date" id="sp-new-step-due" class="sp-field-input" style="width:115px;font-size:0.72rem;" title="Hạn chót công đoạn">
            <button id="sp-add-step-btn" style="padding:4px 10px;background:var(--color-accent);color:#fff;border:none;border-radius:5px;cursor:pointer;font-size:0.72rem;white-space:nowrap;flex-shrink:0;">+ Thêm</button>
          </div>
        </div>

        <!-- Tabs: Comments / History -->
        <div style="flex:1;display:flex;flex-direction:column;min-height:0;">
          <div style="display:flex;border-bottom:1px solid var(--color-border);padding:0 20px;gap:0;">
            <button class="sp-tab-btn active" data-tab="sp-comments" style="padding:8px 12px;background:none;border:none;border-bottom:2px solid var(--color-accent);font-size:0.78rem;font-weight:600;color:var(--color-accent);cursor:pointer;margin-bottom:-1px;display:flex;align-items:center;gap:5px;">
              <i data-lucide="message-circle" style="width:13px;height:13px;"></i> Thảo luận
              <span style="background:var(--color-accent);color:#fff;border-radius:8px;padding:0 5px;font-size:0.68rem;">${(task.comments||[]).length}</span>
            </button>
            <button class="sp-tab-btn" data-tab="sp-history" style="padding:8px 12px;background:none;border:none;border-bottom:2px solid transparent;font-size:0.78rem;font-weight:500;color:var(--color-text-secondary);cursor:pointer;margin-bottom:-1px;display:flex;align-items:center;gap:5px;">
              <i data-lucide="clock" style="width:13px;height:13px;"></i> Lịch sử
              <span style="background:var(--color-border);color:var(--color-text-secondary);border-radius:8px;padding:0 5px;font-size:0.68rem;" id="sp-history-count">${(task.history||[]).length}</span>
            </button>
          </div>

          <div id="sp-comments" style="flex:1;overflow-y:auto;padding:12px 20px;display:flex;flex-direction:column;gap:8px;">
            ${(task.comments||[]).map(c => this._renderCommentBubble(c, user?.id)).join('') || '<div style="text-align:center;padding:20px;color:var(--color-text-tertiary);font-size:0.8rem;">Chưa có bình luận nào</div>'}
          </div>

          <div id="sp-history" style="flex:1;overflow-y:auto;padding:12px 20px;display:none;">
            ${(task.history && task.history.length > 0)
              ? [...task.history].reverse().map(h => this._renderHistoryItem(h)).join('')
              : '<div style="text-align:center;padding:30px 20px;color:var(--color-text-tertiary);"><i data-lucide="clock" style="width:28px;height:28px;display:block;margin:0 auto 8px;opacity:0.3;"></i><div style="font-size:0.82rem;">Chưa có lịch sử thay đổi nào</div></div>'}
          </div>
        </div>

        <!-- Comment input + Save bar -->
        <div style="padding:10px 20px;border-top:1px solid var(--color-border);background:var(--color-bg-tertiary);flex-shrink:0;">
          <!-- Hidden file inputs -->
          <input type="file" id="sp-comment-file-input" multiple accept="*/*" style="display:none">
          <input type="file" id="sp-comment-image-input" multiple accept="image/*" style="display:none">

          <div style="border:1px solid var(--color-border);border-radius:8px;background:var(--color-bg);margin-bottom:8px;overflow:hidden;">
            <!-- Pending attachments preview -->
            <div id="sp-pending-atts" style="display:none;flex-wrap:wrap;gap:5px;padding:6px 8px 0;border-bottom:1px solid var(--color-border-light);"></div>
            <!-- Link input -->
            <div id="sp-link-form" style="display:none;align-items:center;gap:5px;padding:5px 8px;border-bottom:1px solid var(--color-border-light);background:var(--color-bg-tertiary);">
              <i data-lucide="link-2" style="width:13px;height:13px;color:var(--color-accent);flex-shrink:0;"></i>
              <input id="sp-link-url" type="url" placeholder="https://..." style="flex:1;border:none;background:transparent;font-size:0.75rem;color:var(--color-text);outline:none;">
              <input id="sp-link-name" type="text" placeholder="Tên hiển thị" style="width:100px;border:none;border-left:1px solid var(--color-border);padding-left:6px;background:transparent;font-size:0.75rem;color:var(--color-text);outline:none;">
              <button id="sp-link-confirm" style="padding:2px 8px;background:var(--color-accent);color:#fff;border:none;border-radius:5px;cursor:pointer;font-size:0.72rem;">OK</button>
              <button id="sp-link-cancel" style="padding:2px 6px;background:none;border:1px solid var(--color-border);border-radius:5px;cursor:pointer;font-size:0.72rem;">✕</button>
            </div>
            <textarea id="sp-comment-input" placeholder="Bình luận..." rows="1" style="width:100%;padding:7px 10px;border:none;resize:none;font-size:0.78rem;background:transparent;color:var(--color-text);outline:none;box-sizing:border-box;"></textarea>
            <div style="display:flex;align-items:center;justify-content:space-between;padding:4px 8px;border-top:1px solid var(--color-border-light);">
              <div style="display:flex;gap:3px;">
                <button id="sp-btn-attach-file" class="btn btn--icon btn--sm" style="color:var(--color-text-secondary);width:25px;height:25px;" title="Đính kèm tệp"><i data-lucide="paperclip" style="width:13px;height:13px;"></i></button>
                <button id="sp-btn-attach-image" class="btn btn--icon btn--sm" style="color:var(--color-text-secondary);width:25px;height:25px;" title="Chèn ảnh"><i data-lucide="image" style="width:13px;height:13px;"></i></button>
                <button id="sp-btn-insert-link" class="btn btn--icon btn--sm" style="color:var(--color-text-secondary);width:25px;height:25px;" title="Chèn liên kết"><i data-lucide="link-2" style="width:13px;height:13px;"></i></button>
              </div>
              <button id="sp-send-comment" style="padding:3px 10px;background:var(--color-accent);color:#fff;border:none;border-radius:12px;cursor:pointer;font-size:0.72rem;display:flex;align-items:center;gap:4px;">
                <i data-lucide="send" style="width:11px;height:11px;"></i> Gửi
              </button>
            </div>
          </div>

          <div style="display:flex;gap:6px;justify-content:flex-end;">
            <button id="sp-save-btn" style="padding:6px 14px;background:var(--color-accent);color:#fff;border:none;border-radius:6px;cursor:pointer;font-size:0.78rem;font-weight:600;display:flex;align-items:center;gap:5px;">
              <i data-lucide="save" style="width:13px;height:13px;"></i> Lưu thay đổi
            </button>
          </div>
        </div>
      </div>`;
  },

  _spProp(label, value, icon) {
    return `<div style="display:flex;flex-direction:column;gap:3px;">
      <div style="font-size:0.68rem;color:var(--color-text-tertiary);font-weight:700;text-transform:uppercase;display:flex;align-items:center;gap:4px;">
        <i data-lucide="${icon}" style="width:11px;height:11px;"></i> ${label}
      </div>
      <div style="font-size:0.78rem;font-weight:600;color:var(--color-text);display:flex;align-items:center;gap:5px;">${value}</div>
    </div>`;
  },

  _spEditField(label, icon, inputHtml) {
    return `<div style="display:flex;flex-direction:column;gap:4px;">
      <div style="font-size:0.68rem;color:var(--color-text-tertiary);font-weight:700;text-transform:uppercase;display:flex;align-items:center;gap:4px;">
        <i data-lucide="${icon}" style="width:11px;height:11px;"></i> ${label}
      </div>
      ${inputHtml}
    </div>`;
  },

  _loadTaskJournal(taskId, search) {
    const list = document.getElementById('sp-tasklog-list');
    if (!list) return;

    const allLogs = ASMS.ActivityLog.getByTask(taskId);
    const filtered = search
      ? allLogs.filter(l => {
          const s = search.toLowerCase();
          return (l.action||'').toLowerCase().includes(s) ||
                 (l.details||'').toLowerCase().includes(s) ||
                 (l.userName||'').toLowerCase().includes(s);
        })
      : allLogs;

    // Also include task history entries for richer journal
    const task = ASMS.Store.getById('tasks', taskId);
    const history = (task && task.history) ? task.history : [];
    const histFiltered = search
      ? history.filter(h => {
          const s = search.toLowerCase();
          return (h.action||'').toLowerCase().includes(s) ||
                 (h.detail||'').toLowerCase().includes(s) ||
                 (h.userName||'').toLowerCase().includes(s);
        })
      : history;

    // Merge and sort
    const combined = [
      ...filtered.map(l => ({ ...l, _source: 'log' })),
      ...histFiltered.map(h => ({ ...h, details: h.detail || '', _source: 'history', action: h.action }))
    ].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    if (combined.length === 0) {
      list.innerHTML = `<div style="text-align:center;padding:30px 20px;color:var(--color-text-tertiary);">
        <div style="font-size:1.5rem;margin-bottom:8px;">📋</div>
        <div style="font-size:0.82rem;">${search ? `Không tìm thấy kết quả cho "${ASMS.Utils.escapeHtml(search)}"` : 'Chưa có nhật ký cho task này'}</div>
      </div>`;
      if (window.lucide) lucide.createIcons({ nodes: [list] });
      return;
    }

    const typeIcons = {
      create:  { icon: '✨', color: '#22c55e' },
      edit:    { icon: '✏️', color: '#3b82f6' },
      status:  { icon: '🔄', color: '#f59e0b' },
      subtask: { icon: '☑️', color: '#8b5cf6' },
      approve: { icon: '✅', color: '#22c55e' },
      reject:  { icon: '❌', color: '#ef4444' },
      comment: { icon: '💬', color: '#64748b' },
      log:     { icon: '📌', color: '#58a6ff' },
    };

    list.innerHTML = combined.map(entry => {
      const ic = typeIcons[entry.type] || typeIcons.log;
      const time = new Date(entry.timestamp).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) +
                   ' ' + ASMS.Utils.formatDate(entry.timestamp);
      return `<div style="display:flex;gap:10px;padding:8px 0;border-bottom:1px solid var(--color-border-light);">
        <div style="width:28px;height:28px;border-radius:50%;background:${ic.color}22;display:flex;align-items:center;justify-content:center;font-size:0.85rem;flex-shrink:0;">${ic.icon}</div>
        <div style="flex:1;min-width:0;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:2px;">
            <span style="font-weight:600;font-size:0.8rem;color:var(--color-text);">${ASMS.Utils.escapeHtml(entry.userName || 'Hệ thống')}</span>
            <span style="font-size:0.68rem;color:var(--color-text-tertiary);white-space:nowrap;flex-shrink:0;">${time}</span>
          </div>
          <div style="font-size:0.78rem;color:var(--color-text-secondary);">${ASMS.Utils.escapeHtml(entry.action || '')}</div>
          ${entry.details ? `<div style="font-size:0.72rem;color:var(--color-text-tertiary);margin-top:2px;font-style:italic;">${ASMS.Utils.escapeHtml(entry.details)}</div>` : ''}
        </div>
      </div>`;
    }).join('');

    if (window.lucide) lucide.createIcons({ nodes: [list] });
  },


  _wireSlideEvents(taskId) {
    const panel = document.getElementById('task-slide-panel');
    if (!panel) return;
    const user = ASMS.Auth.getCurrentUser();
    const employees = ASMS.Store.getAll('employees');

    // Tab switching
    panel.querySelectorAll('.sp-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        panel.querySelectorAll('.sp-tab-btn').forEach(b => {
          b.style.color = 'var(--color-text-secondary)';
          b.style.borderBottomColor = 'transparent'; b.style.fontWeight = '500';
        });
        btn.style.color = 'var(--color-accent)'; btn.style.borderBottomColor = 'var(--color-accent)'; btn.style.fontWeight = '600';
        panel.querySelectorAll('#sp-comments,#sp-history').forEach(p => p.style.display='none');
        const tp = panel.querySelector('#' + btn.dataset.tab);
        if (tp) tp.style.display = 'flex';
      });
    });

    // Recurring select - show/hide sub-options
    const spRecurSelect  = panel.querySelector('#sp-edit-recurring');
    const spRecurWeekly  = panel.querySelector('#sp-recur-weekly');
    const spRecurCustom  = panel.querySelector('#sp-recur-custom');
    const _updateRecurUI = (val) => {
      if (spRecurWeekly) spRecurWeekly.style.display = val === 'weekly' ? 'flex' : 'none';
      if (spRecurCustom) spRecurCustom.style.display = val === 'custom' ? 'flex' : 'none';
    };
    spRecurSelect?.addEventListener('change', () => _updateRecurUI(spRecurSelect.value));

    // Day label toggle (show active state)
    panel.querySelectorAll('.sp-day-label').forEach(lbl => {
      const cb = lbl.querySelector('.sp-recur-day-cb');
      const _sync = () => lbl.classList.toggle('active', cb.checked);
      _sync();
      lbl.addEventListener('click', () => { cb.checked = !cb.checked; _sync(); });
    });

    // Helper: tính lại progress + rollup giờ từ công đoạn lên task cha
    const refreshSpProgress = () => {
      const allSubs     = ASMS.Store.query('tasks', s => s.parentId === taskId);
      const doneCount   = allSubs.filter(s => s.status === 'completed').length;
      const pct         = allSubs.length > 0 ? Math.round(doneCount / allSubs.length * 100) : 0;
      const totalActH   = allSubs.reduce((s, t) => s + (t.actualHours    || 0), 0);
      const totalEstH   = allSubs.reduce((s, t) => s + (t.estimatedHours || 0), 0);

      ASMS.Store.update('tasks', taskId, { progress: pct, actualHours: totalActH, estimatedHours: totalEstH });

      const fill = panel.querySelector('#sp-progress-bar-fill');
      if (fill) fill.style.width = pct + '%';
      const pctLabel = panel.querySelector('.sp-progress-pct');
      if (pctLabel) pctLabel.textContent = pct + '%';
      const countLabel = panel.querySelector('.sp-subtask-count');
      if (countLabel) countLabel.textContent = `${doneCount}/${allSubs.length}`;
      const hoursLabel = panel.querySelector('.sp-step-hours-total');
      if (hoursLabel) hoursLabel.innerHTML = `${totalEstH > 0 ? `DK: ${totalEstH}h · ` : ''}TT: <b style="color:var(--color-accent);">${totalActH}h</b>`;

      // Đồng bộ vào các input lưu của task cha để nút "Lưu thay đổi" nhận đúng giá trị
      if (allSubs.length > 0) {
        const estInput = panel.querySelector('#sp-edit-estimated');
        const actInput = panel.querySelector('#sp-edit-actual');
        if (estInput) estInput.value = totalEstH;
        if (actInput) actInput.value = totalActH;
      }
    };

    // Event delegation cho toàn bộ danh sách công đoạn
    const stepsList = panel.querySelector('#sp-subtasks-list');
    if (stepsList) {
      stepsList.addEventListener('change', e => {
        const subId = e.target.dataset.subId;
        if (!subId) return;

        if (e.target.classList.contains('sp-sub-cb')) {
          const subTask = ASMS.Store.getById('tasks', subId);
          ASMS.Store.update('tasks', subId, {
            status: e.target.checked ? 'completed' : 'in_progress',
            progress: e.target.checked ? 100 : 40,
            completedDate: e.target.checked ? new Date().toISOString().split('T')[0] : null
          });
          const row   = e.target.closest('.sp-step-row');
          const label = row?.querySelector('.sp-step-label');
          if (label) {
            label.style.textDecoration = e.target.checked ? 'line-through' : 'none';
            label.style.color = e.target.checked ? 'var(--color-text-tertiary)' : 'var(--color-text)';
          }
          if (subTask) this._addTaskHistory(taskId, e.target.checked ? `Hoàn thành: "${subTask.title}"` : `Bỏ hoàn thành: "${subTask.title}"`, '', 'subtask');
          refreshSpProgress();
        }

        if (e.target.classList.contains('sp-step-assignee')) {
          const subTask      = ASMS.Store.getById('tasks', subId);
          const newAssigneeId = e.target.value || null;
          ASMS.Store.update('tasks', subId, { assigneeId: newAssigneeId });
          if (newAssigneeId && newAssigneeId !== subTask?.assigneeId) {
            ASMS.Notify?.notifyAssignment({ ...subTask, assigneeId: newAssigneeId, id: subId }, user?.employeeId);
          }
        }

        if (e.target.classList.contains('sp-step-hours')) {
          const hours = parseFloat(e.target.value) || 0;
          ASMS.Store.update('tasks', subId, { actualHours: hours });
          refreshSpProgress();
        }
      });

      // Xóa công đoạn
      stepsList.addEventListener('click', e => {
        const delBtn = e.target.closest('.sp-step-delete');
        if (!delBtn) return;
        const subId   = delBtn.dataset.subId;
        const subTask = ASMS.Store.getById('tasks', subId);
        if (!subTask) return;
        if (!confirm(`Xóa công đoạn "${subTask.title}"?`)) return;
        ASMS.Store.remove('tasks', subId);
        this._addTaskHistory(taskId, `Xóa công đoạn: "${subTask.title}"`, '', 'subtask');
        this._openSlidePanel(taskId);
      });
    }

    // Thêm công đoạn mới
    const addStepBtn = panel.querySelector('#sp-add-step-btn');
    if (addStepBtn) {
      const _doAddStep = () => {
        const title = panel.querySelector('#sp-new-step-title')?.value.trim();
        if (!title) { panel.querySelector('#sp-new-step-title')?.focus(); return; }
        const parentTask    = ASMS.Store.getById('tasks', taskId);
        const assigneeId    = panel.querySelector('#sp-new-step-assignee')?.value || null;
        const estimatedHours = parseFloat(panel.querySelector('#sp-new-step-hours')?.value) || 0;
        const dueDate       = panel.querySelector('#sp-new-step-due')?.value || null;

        const newSub = ASMS.Store.add('tasks', {
          title,
          parentId:        taskId,
          projectId:       parentTask?.projectId  || null,
          customerId:      parentTask?.customerId || null,
          assigneeId:      assigneeId || user?.employeeId,
          status:          'pending',
          progress:        0,
          priority:        parentTask?.priority || 'medium',
          estimatedHours,
          actualHours:     0,
          dueDate,
          creatorId:       user?.employeeId,
        });
        if (assigneeId && assigneeId !== user?.employeeId) {
          ASMS.Notify?.notifyAssignment(newSub, user?.employeeId);
        }
        this._addTaskHistory(taskId, `Thêm công đoạn: "${title}"`, '', 'subtask');
        this._openSlidePanel(taskId);
      };
      addStepBtn.addEventListener('click', _doAddStep);
      panel.querySelector('#sp-new-step-title')?.addEventListener('keypress', e => {
        if (e.key === 'Enter') _doAddStep();
      });
    }

    // Slide panel: attachment state
    let _spPendingAtts = [];

    const _spRefreshPreview = () => {
      const box = panel.querySelector('#sp-pending-atts');
      if (!box) return;
      if (_spPendingAtts.length === 0) { box.style.display = 'none'; box.innerHTML = ''; return; }
      box.style.display = 'flex';
      box.innerHTML = _spPendingAtts.map((a, i) => {
        const icon = a.type === 'image' ? 'image' : a.type === 'link' ? 'link-2' : 'file-text';
        const label = a.type === 'link' ? (a.name || a.url) : a.name;
        return `<div style="display:inline-flex;align-items:center;gap:4px;padding:2px 7px;background:var(--color-accent-bg);border:1px solid var(--color-accent);border-radius:8px;font-size:0.7rem;color:var(--color-accent);max-width:130px;">
          ${a.type === 'image' ? `<img src="${a.data}" style="width:13px;height:13px;object-fit:cover;border-radius:2px;">` : `<i data-lucide="${icon}" style="width:10px;height:10px;flex-shrink:0;"></i>`}
          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${ASMS.Utils.escapeHtml(label)}</span>
          <button data-sp-att-idx="${i}" style="background:none;border:none;cursor:pointer;padding:0;color:var(--color-text-tertiary);font-size:0.85rem;margin-left:1px;">✕</button>
        </div>`;
      }).join('');
      box.querySelectorAll('[data-sp-att-idx]').forEach(btn => {
        btn.addEventListener('click', () => { _spPendingAtts.splice(+btn.dataset.spAttIdx, 1); _spRefreshPreview(); });
      });
      if (window.lucide) lucide.createIcons({ nodes: [box] });
    };

    const _spReadFile = (file, maxMB) => new Promise((resolve, reject) => {
      if (file.size > maxMB * 1024 * 1024) { reject(new Error(`Tệp quá lớn (tối đa ${maxMB}MB)`)); return; }
      const reader = new FileReader();
      reader.onload = e => resolve(e.target.result);
      reader.onerror = () => reject(new Error('Không thể đọc tệp'));
      reader.readAsDataURL(file);
    });

    const spFileInput = panel.querySelector('#sp-comment-file-input');
    panel.querySelector('#sp-btn-attach-file')?.addEventListener('click', () => spFileInput?.click());
    spFileInput?.addEventListener('change', async () => {
      for (const f of Array.from(spFileInput.files)) {
        try { const d = await _spReadFile(f, 10); _spPendingAtts.push({ type:'file', name:f.name, data:d }); _spRefreshPreview(); }
        catch(e) { ASMS.Utils.showNotification(e.message, 'error'); }
      }
      spFileInput.value = '';
    });

    const spImageInput = panel.querySelector('#sp-comment-image-input');
    panel.querySelector('#sp-btn-attach-image')?.addEventListener('click', () => spImageInput?.click());
    spImageInput?.addEventListener('change', async () => {
      for (const f of Array.from(spImageInput.files)) {
        try { const d = await _spReadFile(f, 5); _spPendingAtts.push({ type:'image', name:f.name, data:d }); _spRefreshPreview(); }
        catch(e) { ASMS.Utils.showNotification(e.message, 'error'); }
      }
      spImageInput.value = '';
    });

    const spLinkForm = panel.querySelector('#sp-link-form');
    panel.querySelector('#sp-btn-insert-link')?.addEventListener('click', () => {
      spLinkForm.style.display = spLinkForm.style.display === 'flex' ? 'none' : 'flex';
      if (spLinkForm.style.display === 'flex') panel.querySelector('#sp-link-url')?.focus();
    });
    panel.querySelector('#sp-link-cancel')?.addEventListener('click', () => {
      spLinkForm.style.display = 'none';
      panel.querySelector('#sp-link-url').value = '';
      panel.querySelector('#sp-link-name').value = '';
    });
    panel.querySelector('#sp-link-confirm')?.addEventListener('click', () => {
      const url = panel.querySelector('#sp-link-url').value.trim();
      const name = panel.querySelector('#sp-link-name').value.trim();
      if (!url) { ASMS.Utils.showNotification('Nhập URL trước', 'warning'); return; }
      _spPendingAtts.push({ type:'link', name: name || url, url });
      _spRefreshPreview();
      spLinkForm.style.display = 'none';
      panel.querySelector('#sp-link-url').value = '';
      panel.querySelector('#sp-link-name').value = '';
    });

    // Send comment
    const _spDoSend = () => {
      const input = panel.querySelector('#sp-comment-input');
      const content = input?.value.trim() || '';
      if (!content && _spPendingAtts.length === 0) return;
      const t = ASMS.Store.getById('tasks', taskId);
      const comments = t.comments || [];
      comments.push({ id: ASMS.Utils.generateId('COM'), userId: user?.id, userName: user?.fullName||'?', content, attachments: [..._spPendingAtts], createdAt: new Date().toISOString() });
      ASMS.Store.update('tasks', taskId, { comments });
      this._addTaskHistory(taskId, 'Đã bình luận', content.length>60?content.substring(0,60)+'…':content, 'comment');
      ASMS.Notify?.notifyComment(t, user?.employeeId, content.length > 80 ? content.slice(0, 80) + '…' : (content || '[Tệp đính kèm]'));
      if (input) input.value = '';
      _spPendingAtts = [];
      this._openSlidePanel(taskId); // refresh
    };
    panel.querySelector('#sp-send-comment')?.addEventListener('click', _spDoSend);

    // Save button
    panel.querySelector('#sp-save-btn')?.addEventListener('click', () => {
      const g = id => panel.querySelector(id)?.value ?? '';
      const title = g('#sp-edit-title').trim();
      if (!title) { ASMS.Utils.showNotification('Tên task không được để trống', 'warning'); return; }

      const old = ASMS.Store.getById('tasks', taskId);
      const empName = id => { const e = ASMS.Store.getAll('employees').find(x=>x.id===id); return e?e.fullName:'—'; };
      const custName = id => { const c = ASMS.Store.getAll('customers').find(x=>x.id===id); return c?(c.companyName||c.name):'—'; };
      const stLabel = { pending:'Chờ làm', in_progress:'Đang làm', review:'Chờ duyệt', completed:'Hoàn thành' };
      const prLabel = { low:'Thấp', medium:'Trung bình', high:'Cao' };

      const recurringVal  = g('#sp-edit-recurring') || 'none';
      const recurringDays = [...(panel.querySelectorAll('.sp-recur-day-cb:checked')||[])].map(cb => +cb.value);
      const recurringCustomInterval = parseInt(panel.querySelector('#sp-recur-interval')?.value) || 1;
      const recurringCustomUnit     = g('#sp-recur-unit') || 'day';

      const updates = {
        title,
        description:            g('#sp-edit-desc').trim(),
        assigneeId:             g('#sp-edit-assignee') || null,
        approverId:             g('#sp-edit-approver') || null,
        status:                 g('#sp-edit-status'),
        priority:               g('#sp-edit-priority'),
        startDate:              g('#sp-edit-startdate') || null,
        dueDate:                g('#sp-edit-duedate') || null,
        dueTime:                g('#sp-edit-duetime') || null,
        reminderOffset:         parseInt(g('#sp-edit-reminder')) || 30,
        estimatedHours:         parseFloat(g('#sp-edit-estimated')) || 0,
        actualHours:            parseFloat(g('#sp-edit-actual')) || 0,
        customerId:             g('#sp-edit-customer') || null,
        progress:               Math.min(100, Math.max(0, parseInt(g('#sp-edit-progress')) || 0)),
        recurring:              recurringVal,
        recurringDays:          recurringDays,
        recurringCustomInterval,
        recurringCustomUnit,
      };
      if (updates.status === 'completed' && old.status !== 'completed') {
        updates.completedDate = new Date().toISOString().split('T')[0];
        if (!updates.progress) updates.progress = 100;
      }

      const recurLabel = { none:'Không', daily:'Hàng ngày', weekly:'Hàng tuần', monthly:'Hàng tháng', custom:'Tùy chỉnh' };
      const changes = [];
      if (old.title !== updates.title) changes.push(`Tên: "${old.title}" → "${updates.title}"`);
      if ((old.description||'') !== updates.description) changes.push('Cập nhật mô tả');
      if ((old.assigneeId||'') !== (updates.assigneeId||'')) changes.push(`Người làm: ${empName(old.assigneeId)} → ${empName(updates.assigneeId)}`);
      if ((old.approverId||'') !== (updates.approverId||'')) changes.push(`Người duyệt: ${empName(old.approverId)} → ${empName(updates.approverId)}`);
      if ((old.status||'') !== updates.status) changes.push(`Trạng thái: ${stLabel[old.status]||old.status} → ${stLabel[updates.status]}`);
      if ((old.priority||'') !== updates.priority) changes.push(`Ưu tiên: ${prLabel[old.priority]||old.priority} → ${prLabel[updates.priority]}`);
      if ((old.startDate||'') !== (updates.startDate||'')) changes.push(`Ngày bắt đầu: ${old.startDate||'—'} → ${updates.startDate||'—'}`);
      if ((old.dueDate||'') !== (updates.dueDate||'')) changes.push(`Hạn chót: ${old.dueDate||'—'} → ${updates.dueDate||'—'}`);
      if ((old.estimatedHours||0) !== updates.estimatedHours) changes.push(`Dự kiến: ${old.estimatedHours||0}h → ${updates.estimatedHours}h`);
      if ((old.actualHours||0) !== updates.actualHours) changes.push(`Thực tế: ${old.actualHours||0}h → ${updates.actualHours}h`);
      if ((old.customerId||'') !== (updates.customerId||'')) changes.push(`Khách hàng: ${custName(old.customerId)} → ${custName(updates.customerId)}`);
      if ((old.progress||0) !== updates.progress) changes.push(`Tiến độ: ${old.progress||0}% → ${updates.progress}%`);
      if ((old.recurring||'none') !== updates.recurring) changes.push(`Lặp lại: ${recurLabel[old.recurring||'none']} → ${recurLabel[updates.recurring]}`);

      // Đặt lại cờ nhắc hạn nếu hạn/giờ/độ trễ nhắc thay đổi → cho phép nhắc lại theo mốc mới
      if ((old.dueDate||'') !== (updates.dueDate||'') ||
          (old.dueTime||'') !== (updates.dueTime||'') ||
          (old.reminderOffset ?? 30) !== updates.reminderOffset) {
        updates.reminderSent = false;
      }

      ASMS.Store.update('tasks', taskId, updates);

      // Thông báo khi đổi người phụ trách (giao việc)
      if ((old.assigneeId||'') !== (updates.assigneeId||'') && updates.assigneeId) {
        ASMS.Notify?.notifyAssignment({ ...old, ...updates, id: taskId }, ASMS.Auth.getCurrentUser()?.employeeId);
      }

      // Auto-create next recurrence if task was just completed
      if (updates.status === 'completed' && old.status !== 'completed' && updates.recurring && updates.recurring !== 'none') {
        this._createNextRecurrence({ ...old, ...updates });
      }

      if (changes.length > 0) {
        this._addTaskHistory(taskId, 'Chỉnh sửa task', changes.join('\n'), 'edit');
        // Update history count badge
        const updatedTask = ASMS.Store.getById('tasks', taskId);
        const badge = panel.querySelector('#sp-history-count');
        if (badge) badge.textContent = (updatedTask.history||[]).length;
      }

      ASMS.Utils.showNotification(changes.length > 0 ? `Đã lưu ${changes.length} thay đổi` : 'Không có gì thay đổi', changes.length > 0 ? 'success' : 'info');
      this._refreshDataContainer();
    });

    // Open full modal
    panel.querySelector('#sp-open-full-btn')?.addEventListener('click', () => {
      this._closeSlidePanel();
      this._showLarkTaskDetailModal(taskId);
    });
  },

  // ─── RECURRING TASK: create next occurrence ──────────────────────

  _createNextRecurrence(task) {
    const calcNextDate = (dateStr) => {
      if (!dateStr) return null;
      const d = new Date(dateStr);
      const r = task.recurring;
      if (r === 'daily') {
        d.setDate(d.getDate() + 1);
      } else if (r === 'weekly') {
        const days = task.recurringDays && task.recurringDays.length > 0 ? task.recurringDays : null;
        if (days) {
          // find next selected day-of-week after d
          for (let i = 1; i <= 7; i++) {
            const next = new Date(d); next.setDate(d.getDate() + i);
            if (days.includes(next.getDay())) { d.setDate(d.getDate() + i); break; }
          }
        } else {
          d.setDate(d.getDate() + 7);
        }
      } else if (r === 'monthly') {
        d.setMonth(d.getMonth() + 1);
      } else if (r === 'custom') {
        const n = task.recurringCustomInterval || 1;
        const u = task.recurringCustomUnit || 'day';
        if (u === 'day')   d.setDate(d.getDate() + n);
        else if (u === 'week')  d.setDate(d.getDate() + n * 7);
        else if (u === 'month') d.setMonth(d.getMonth() + n);
      }
      return d.toISOString().split('T')[0];
    };

    const refDate   = task.dueDate || task.startDate;
    const newDue    = calcNextDate(task.dueDate);
    const dur       = (task.startDate && task.dueDate)
                        ? new Date(task.dueDate) - new Date(task.startDate)
                        : 0;
    const newStart  = task.startDate && newDue
                        ? new Date(new Date(newDue) - dur).toISOString().split('T')[0]
                        : calcNextDate(task.startDate);

    const user = ASMS.Auth.getCurrentUser();
    const unitLabel = { day:'ngày', week:'tuần', month:'tháng' };
    const recurDesc = task.recurring === 'custom'
      ? `Mỗi ${task.recurringCustomInterval||1} ${unitLabel[task.recurringCustomUnit||'day']}`
      : { daily:'Hàng ngày', weekly:'Hàng tuần', monthly:'Hàng tháng' }[task.recurring] || '';

    const newTask = ASMS.Store.add('tasks', {
      title:                  task.title,
      description:            task.description,
      serviceType:            task.serviceType,
      customerId:             task.customerId,
      projectId:              task.projectId,
      sectionId:              task.sectionId,
      assigneeId:             task.assigneeId,
      approverId:             task.approverId,
      priority:               task.priority,
      status:                 'pending',
      recurring:              task.recurring,
      recurringDays:          task.recurringDays || [],
      recurringCustomInterval: task.recurringCustomInterval || 1,
      recurringCustomUnit:    task.recurringCustomUnit || 'day',
      startDate:              newStart,
      dueDate:                newDue,
      estimatedHours:         task.estimatedHours,
      actualHours:            0,
      followers:              task.followers,
      progress:               0,
      creatorId:              task.creatorId,
      history: [{
        id: ASMS.Utils.generateId('HIS'), type: 'create',
        action: '🔁 Tạo tự động (lặp lại định kỳ)',
        detail: `${recurDesc} — từ task "${task.title}" | Hạn mới: ${newDue || '—'}`,
        userId: user?.id || '', userName: user?.fullName || 'Hệ thống',
        timestamp: new Date().toISOString()
      }]
    });
    ASMS.Utils.showNotification(`🔁 Đã tạo lần lặp tiếp theo${newDue ? ': ' + newDue : ''}`, 'info');
    return newTask;
  },

  // ─── LARK TASK PRECISE DETAILS MODAL ──────────────────────────────

  _showLarkTaskDetailModal(taskId) {
    const task = ASMS.Store.getById('tasks', taskId);
    if (!task) return;

    const user = ASMS.Auth.getCurrentUser();
    const employees = ASMS.Store.getAll('employees');
    const customers = ASMS.Store.getAll('customers');
    // Pha 4: chỉ cho chọn dự án trong phạm vi được giao
    const projects = (ASMS.Scope && ASMS.Scope.isScoped()) ? ASMS.Scope.visibleProjects() : ASMS.Store.getAll('projects');
    const categories = ASMS.Store.getAll('categories');

    // Sibling subtasks query
    const subtasks = ASMS.Store.query('tasks', s => s.parentId === taskId);

    // Is Approver flow check
    const isApprover = (task.approverId === user.employeeId || user.role === 'admin' || user.role === 'manager');
    const showApprovalBar = task.status === 'review' && isApprover;

    const modalContent = `
      <div class="lark-modal-layout" style="display: flex; gap: 24px; min-height: 520px; color: var(--color-text); font-size: 0.85rem;">
        
        <!-- LEFT PANEL (COLLABORATIVE CONTENT) -->
        <div style="flex: 3; display: flex; flex-direction: column; gap: 20px; border-right: 1px solid var(--color-border-light); padding-right: 24px;">
          
          <!-- Task title editable -->
          <div>
            <div style="font-size: 0.75rem; font-weight: 700; color: var(--color-text-secondary); margin-bottom: 4px;">TIÊU ĐỀ CÔNG VIỆC</div>
            <input type="text" id="lark-edit-title" class="form-input" style="font-size: 1.15rem; font-weight: 700; width: 100%; border: 1px solid transparent; background: transparent; padding: 4px; border-radius: 4px;" value="${ASMS.Utils.escapeHtml(task.title)}" placeholder="Nhập tiêu đề công việc...">
          </div>

          <!-- Description editable -->
          <div>
            <div style="font-size: 0.75rem; font-weight: 700; color: var(--color-text-secondary); margin-bottom: 4px;">MÔ TẢ CHI TIẾT</div>
            <textarea id="lark-edit-desc" class="form-textarea" rows="3" style="width: 100%; border: 1px solid transparent; background: transparent; padding: 4px; border-radius: 4px; resize: none;" placeholder="Thêm mô tả chi tiết công việc tại đây...">${ASMS.Utils.escapeHtml(task.description || '')}</textarea>
          </div>

          <!-- Attachments Section (Mock) -->
          <div style="background: var(--color-bg-tertiary); border-radius: 8px; border: 1px dashed var(--color-border); padding: 15px;">
            <div style="font-weight: 700; font-size: 0.85rem; margin-bottom: 10px; display:flex; justify-content:space-between; align-items:center;">
              <span style="display:flex;align-items:center;gap:6px;"><i data-lucide="paperclip" style="width:16px;height:16px;color:var(--color-text-secondary)"></i> TỆP ĐÍNH KÈM</span>
            </div>
            <div style="display:flex; flex-wrap:wrap; gap:10px; margin-bottom: 10px;">
              ${(task.attachments || []).map(att => `
                <div style="display:flex; align-items:center; gap:8px; padding:6px 10px; border:1px solid var(--color-border); border-radius:6px; background:var(--color-card-bg); font-size:0.75rem;">
                  <i data-lucide="file" style="width:14px;height:14px;color:var(--color-accent)"></i>
                  <span style="max-width:120px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${ASMS.Utils.escapeHtml(att.name)}</span>
                  <button class="btn btn--icon btn--sm btn--danger" style="padding:0; width:16px; height:16px;" title="Xóa"><i data-lucide="x" style="width:10px;height:10px;"></i></button>
                </div>
              `).join('')}
            </div>
            <button class="btn btn--secondary btn--sm" style="border-style: dashed; width:100%; color:var(--color-text-secondary);" id="btn-upload-attachment">
              <i data-lucide="upload-cloud" style="width:14px;height:14px;margin-right:5px;"></i> Tải lên tệp đính kèm
            </button>
          </div>

          <!-- Công đoạn Section -->
          ${(() => {
            const mDone = subtasks.filter(s => s.status === 'completed').length;
            const mPct  = subtasks.length > 0 ? Math.round(mDone / subtasks.length * 100) : 0;
            const mEstH = subtasks.reduce((s, t) => s + (t.estimatedHours || 0), 0);
            const mActH = subtasks.reduce((s, t) => s + (t.actualHours    || 0), 0);
            return `
          <div style="background: var(--color-bg-tertiary); border-radius: 8px; border: 1px solid var(--color-border); padding: 15px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
              <span style="display:flex;align-items:center;gap:6px;font-weight:700;font-size:0.85rem;">
                <i data-lucide="list-checks" style="width:16px;height:16px;color:var(--color-success)"></i> CÔNG ĐOẠN
                <span class="modal-subtask-count" style="background:var(--color-border);color:var(--color-text-secondary);border-radius:8px;padding:0 6px;font-size:0.75rem;font-weight:600;">${mDone}/${subtasks.length}</span>
              </span>
              <div style="display:flex;align-items:center;gap:10px;">
                <span class="modal-step-hours-total" style="font-size:0.78rem;color:var(--color-text-secondary);">${mEstH > 0 ? `DK: ${mEstH}h · ` : ''}TT: <b style="color:var(--color-accent);">${mActH}h</b></span>
                <span class="modal-subtask-pct" style="font-size:0.8rem;font-weight:700;color:var(--color-success);">${mPct}%</span>
              </div>
            </div>
            <div style="height:6px;background:var(--color-border);border-radius:3px;margin-bottom:12px;overflow:hidden;">
              <div id="modal-progress-bar-fill" style="height:100%;width:${mPct}%;background:var(--color-success);border-radius:3px;transition:width 0.4s ease;"></div>
            </div>
            <div id="modal-subtasks-list" style="display:flex; flex-direction:column; gap:2px; max-height: 220px; overflow-y: auto; margin-bottom: 12px;">
              ${subtasks.map((sub, i) => `
                <div class="subtasks-list-item" style="display:flex; align-items:center; gap:8px; padding:5px 4px; border-radius:6px; transition:background 0.15s;" onmouseover="this.style.background='var(--color-bg)'" onmouseout="this.style.background='transparent'">
                  <span style="font-size:0.65rem;color:var(--color-text-tertiary);width:14px;text-align:right;flex-shrink:0;">${i+1}</span>
                  <input type="checkbox" class="subtask-checkbox" data-sub-id="${sub.id}" ${sub.status === 'completed' ? 'checked' : ''} style="width:15px;height:15px;cursor:pointer;flex-shrink:0;accent-color:var(--color-success);">
                  <span class="subtask-label" style="flex:1; font-size:0.82rem; line-height:1.4; overflow:hidden;text-overflow:ellipsis;white-space:nowrap; text-decoration:${sub.status === 'completed' ? 'line-through' : 'none'}; color:${sub.status === 'completed' ? 'var(--color-text-tertiary)' : 'var(--color-text)'};" title="${ASMS.Utils.escapeHtml(sub.title)}">${ASMS.Utils.escapeHtml(sub.title)}</span>
                  <select class="modal-step-assignee form-input" data-sub-id="${sub.id}" style="width:100px;font-size:0.75rem;padding:3px 4px;flex-shrink:0;" title="Người làm">
                    <option value="">— NV</option>
                    ${employees.map(e => `<option value="${e.id}"${sub.assigneeId===e.id?' selected':''}>${ASMS.Utils.escapeHtml(e.fullName.split(' ').slice(-1)[0])}</option>`).join('')}
                  </select>
                  <input type="number" class="modal-step-hours form-input" data-sub-id="${sub.id}" value="${sub.actualHours||0}" min="0" step="0.5" placeholder="0h" style="width:54px;font-size:0.75rem;padding:3px 6px;flex-shrink:0;" title="Giờ thực tế">
                  <button class="btn btn--sm btn--icon btn-subtask-delete" data-sub-id="${sub.id}" style="width:20px;height:20px;padding:0;opacity:0.4;color:var(--color-text-tertiary);flex-shrink:0;" title="Xóa" onmouseover="this.style.opacity='1';this.style.color='var(--color-danger)'" onmouseout="this.style.opacity='0.4';this.style.color='var(--color-text-tertiary)'">
                    <i data-lucide="x" style="width:12px;height:12px;pointer-events:none;"></i>
                  </button>
                </div>
              `).join('')}
              ${subtasks.length === 0 ? `<div style="text-align:center; padding:14px; color:var(--color-text-tertiary); font-size:0.8rem;"><i data-lucide="list-checks" style="width:20px;height:20px;display:block;margin:0 auto 6px;opacity:0.3;"></i>Chưa có công đoạn nào</div>` : ''}
            </div>
            <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
              <input type="text" class="form-input" placeholder="+ Thêm công đoạn... (Enter)" id="quick-subtask-title" style="flex:1;min-width:120px; padding: 6px 10px; font-size:0.82rem; border-style:dashed;">
              <select id="modal-new-step-assignee" class="form-input" style="width:110px;font-size:0.8rem;" title="Người làm">
                <option value="">— Người làm</option>
                ${employees.map(e => `<option value="${e.id}">${ASMS.Utils.escapeHtml(e.fullName.split(' ').slice(-1)[0])}</option>`).join('')}
              </select>
              <input type="number" id="modal-new-step-hours" class="form-input" value="" min="0" step="0.5" placeholder="DK (h)" style="width:64px;font-size:0.8rem;" title="Giờ dự kiến">
              <button class="btn btn--primary btn--sm" id="btn-quick-add-subtask" style="padding: 6px 14px; font-size:0.82rem;">+ Thêm</button>
            </div>
          </div>`;
          })()}

          <!-- Discussion + History Tabs -->
          <div>
            <!-- Tab header -->
            <div style="display:flex; gap:0; border-bottom:2px solid var(--color-border); margin-bottom:10px;">
              <button class="modal-tab-btn active" data-tab="comments" style="padding:6px 14px;background:none;border:none;border-bottom:2px solid var(--color-accent);margin-bottom:-2px;font-size:0.8rem;font-weight:600;color:var(--color-accent);cursor:pointer;display:flex;align-items:center;gap:5px;">
                <i data-lucide="message-square" style="width:13px;height:13px;"></i> Thảo luận
                ${(task.comments||[]).length > 0 ? `<span style="background:var(--color-accent);color:#fff;border-radius:10px;padding:0 6px;font-size:0.7rem;">${(task.comments||[]).length}</span>` : ''}
              </button>
              <button class="modal-tab-btn" data-tab="history" style="padding:6px 14px;background:none;border:none;border-bottom:2px solid transparent;margin-bottom:-2px;font-size:0.8rem;font-weight:500;color:var(--color-text-secondary);cursor:pointer;display:flex;align-items:center;gap:5px;">
                <i data-lucide="clock" style="width:13px;height:13px;"></i> Lịch sử
                ${(task.history||[]).length > 0 ? `<span style="background:var(--color-border);color:var(--color-text);border-radius:10px;padding:0 6px;font-size:0.7rem;">${(task.history||[]).length}</span>` : ''}
              </button>
            </div>

            <!-- Tab: Comments -->
            <div id="tab-panel-comments">
              <div id="modal-comments-list" style="display:flex; flex-direction:column; gap:12px; max-height: 250px; overflow-y: auto; margin-bottom: 12px; padding: 4px 10px;">
                ${(task.comments || []).map(c => this._renderCommentBubble(c, user.id)).join('')}
                ${(!task.comments || task.comments.length === 0) ? `<div style="text-align:center; padding:20px; color:var(--color-text-tertiary); font-size:0.8rem;">👋 Hãy là người đầu tiên bình luận...</div>` : ''}
              </div>

              <!-- Hidden file inputs -->
              <input type="file" id="modal-comment-file-input" multiple accept="*/*" style="display:none">
              <input type="file" id="modal-comment-image-input" multiple accept="image/*" style="display:none">

              <!-- Comment input box -->
              <div style="border:1px solid var(--color-border); border-radius:10px; background:var(--color-bg); overflow:hidden;">
                <!-- Pending attachments preview -->
                <div id="modal-pending-atts" style="display:none; flex-wrap:wrap; gap:6px; padding:8px 10px 0; border-bottom:1px solid var(--color-border-light);"></div>

                <!-- Link input (hidden by default) -->
                <div id="modal-link-form" style="display:none; align-items:center; gap:6px; padding:6px 10px; border-bottom:1px solid var(--color-border-light); background:var(--color-bg-tertiary);">
                  <i data-lucide="link-2" style="width:14px;height:14px;color:var(--color-accent);flex-shrink:0;"></i>
                  <input id="modal-link-url" type="url" placeholder="https://..." style="flex:1;border:none;background:transparent;font-size:0.78rem;color:var(--color-text);outline:none;">
                  <input id="modal-link-name" type="text" placeholder="Tên hiển thị (tuỳ chọn)" style="width:140px;border:none;border-left:1px solid var(--color-border);padding-left:8px;background:transparent;font-size:0.78rem;color:var(--color-text);outline:none;">
                  <button id="modal-link-confirm" class="btn btn--primary btn--sm" style="padding:3px 10px;font-size:0.75rem;">OK</button>
                  <button id="modal-link-cancel" class="btn btn--sm" style="padding:3px 8px;font-size:0.75rem;">✕</button>
                </div>

                <textarea id="comment-input" placeholder="Viết bình luận..." rows="2" style="width:100%; border:none; resize:none; font-size:0.8rem; background:transparent; color:var(--color-text); outline:none; padding:10px 12px; box-sizing:border-box;"></textarea>

                <div style="display:flex; justify-content:space-between; align-items:center; padding:6px 10px; border-top:1px solid var(--color-border-light);">
                  <div style="display:flex; gap:4px;">
                    <button id="btn-comment-attach-file" class="btn btn--icon btn--sm" style="color:var(--color-text-secondary);width:28px;height:28px;" title="Đính kèm tệp"><i data-lucide="paperclip" style="width:15px;height:15px;"></i></button>
                    <button id="btn-comment-attach-image" class="btn btn--icon btn--sm" style="color:var(--color-text-secondary);width:28px;height:28px;" title="Chèn ảnh"><i data-lucide="image" style="width:15px;height:15px;"></i></button>
                    <button id="btn-comment-insert-link" class="btn btn--icon btn--sm" style="color:var(--color-text-secondary);width:28px;height:28px;" title="Chèn liên kết"><i data-lucide="link-2" style="width:15px;height:15px;"></i></button>
                  </div>
                  <button class="btn btn--primary btn--sm" id="btn-send-comment" style="padding:4px 16px; border-radius:14px;"><i data-lucide="send" style="width:13px;height:13px; margin-right:4px;"></i> Gửi</button>
                </div>
              </div>
            </div>

            <!-- Tab: History -->
            <div id="tab-panel-history" style="display:none;">
              <div style="max-height:260px;overflow-y:auto;padding:4px;">
                ${(task.history && task.history.length > 0)
                  ? [...task.history].reverse().map(h => this._renderHistoryItem(h)).join('')
                  : `<div style="text-align:center;padding:20px;color:var(--color-text-tertiary);font-size:0.8rem;">
                      <div style="font-size:1.5rem;margin-bottom:6px;">📋</div>
                      Chưa có lịch sử chỉnh sửa nào.
                    </div>`
                }
              </div>
            </div>
          </div>

        </div>

        <!-- RIGHT PANEL (METADATA PROPERTIES PANEL) -->
        <div style="flex: 1.5; display: flex; flex-direction: column; gap: 15px; background: var(--color-bg-tertiary); border-radius: 8px; padding: 15px; border: 1px solid var(--color-border); max-height: 520px; overflow-y: auto;">
          <div style="font-weight: 700; font-size: 0.85rem; border-bottom: 1px solid var(--color-border); padding-bottom: 8px; margin-bottom: 5px;">
            <i data-lucide="sliders" style="width:15px;height:15px;vertical-align:middle;margin-right:4px;"></i> THUỘC TÍNH
          </div>

          <!-- Project Link dropdown -->
          <div>
            <label class="form-label" style="font-size:0.75rem; margin-bottom:4px;">Dự án</label>
            <select class="form-select" id="lark-edit-project" style="padding:6px; font-size:0.8rem; height:auto;">
              <option value="">Không có</option>
              ${projects.map(p => `<option value="${p.id}" ${task.projectId === p.id ? 'selected' : ''}>${ASMS.Utils.escapeHtml(p.name)}</option>`).join('')}
            </select>
          </div>

          <!-- Customer Link dropdown -->
          <div>
            <label class="form-label" style="font-size:0.75rem; margin-bottom:4px;">Khách hàng</label>
            <select class="form-select" id="lark-edit-customer" style="padding:6px; font-size:0.8rem; height:auto;">
              <option value="">Chọn khách hàng</option>
              ${customers.map(c => `<option value="${c.id}" ${task.customerId === c.id ? 'selected' : ''}>${ASMS.Utils.escapeHtml(c.companyName||c.name)}</option>`).join('')}
            </select>
          </div>

          <!-- Roles: Assignee, Approver, Followers -->
          <div>
            <label class="form-label" style="font-size:0.75rem; margin-bottom:4px;">Người phụ trách (Assignee)</label>
            <select class="form-select" id="lark-edit-assignee" style="padding:6px; font-size:0.8rem; height:auto;">
              ${employees.map(e => `<option value="${e.id}" ${task.assigneeId === e.id ? 'selected' : ''}>${ASMS.Utils.escapeHtml(e.fullName)}</option>`).join('')}
            </select>
          </div>

          <div>
            <label class="form-label" style="font-size:0.75rem; margin-bottom:4px;">Người phê duyệt (Approver)</label>
            <select class="form-select" id="lark-edit-approver" style="padding:6px; font-size:0.8rem; height:auto;">
              ${employees.map(e => `<option value="${e.id}" ${task.approverId === e.id ? 'selected' : ''}>${ASMS.Utils.escapeHtml(e.fullName)}</option>`).join('')}
            </select>
          </div>

          <!-- Followers -->
          <div>
            <label class="form-label" style="font-size:0.75rem; margin-bottom:6px; display:flex; align-items:center; gap:5px;">
              <i data-lucide="eye" style="width:12px;height:12px;"></i> Người theo dõi
              <span style="font-weight:400; color:var(--color-text-tertiary); font-size:0.7rem;">(mặc định: người làm + người duyệt)</span>
            </label>
            <div id="followers-list" style="display:flex; flex-wrap:wrap; gap:5px; min-height:28px; padding:5px; border:1px solid var(--color-border); border-radius:6px; background:var(--color-bg); cursor:pointer;" id="followers-trigger">
              ${(() => {
                const followerIds = task.followers && task.followers.length > 0
                  ? task.followers
                  : [task.assigneeId, task.approverId].filter(Boolean);
                return followerIds.map(fid => {
                  const emp = employees.find(e => e.id === fid);
                  return emp ? `<span class="follower-tag" data-id="${emp.id}" style="display:inline-flex;align-items:center;gap:3px;padding:2px 7px;background:var(--color-accent-bg);color:var(--color-accent);border-radius:12px;font-size:0.72rem;font-weight:600;">
                    ${ASMS.Utils.escapeHtml(emp.fullName.split(' ').pop())}
                    <span class="remove-follower" data-id="${emp.id}" style="cursor:pointer;margin-left:2px;font-size:0.9rem;line-height:1;" title="Bỏ theo dõi">×</span>
                  </span>` : '';
                }).join('');
              })()}
              ${(() => {
                const followerIds = task.followers && task.followers.length > 0
                  ? task.followers : [task.assigneeId, task.approverId].filter(Boolean);
                const remaining = employees.filter(e => !followerIds.includes(e.id));
                return remaining.length > 0 ? `<button id="btn-add-follower" style="padding:2px 8px;background:none;border:1px dashed var(--color-border);border-radius:12px;font-size:0.72rem;cursor:pointer;color:var(--color-text-secondary);">+ Thêm</button>` : '';
              })()}
            </div>
            <!-- Hidden input to track follower IDs -->
            <input type="hidden" id="lark-edit-followers" value="${(() => {
              const ids = task.followers && task.followers.length > 0
                ? task.followers : [task.assigneeId, task.approverId].filter(Boolean);
              return ids.join(',');
            })()}">
          </div>

          <!-- Properties: Priority, Status, Due date -->
          <div style="display:flex; gap:10px;">
            <div style="flex:1;">
              <label class="form-label" style="font-size:0.75rem; margin-bottom:4px;">Ưu tiên</label>
              <select class="form-select" id="lark-edit-priority" style="padding:6px; font-size:0.8rem; height:auto;">
                <option value="low" ${task.priority === 'low' ? 'selected' : ''}>Thấp</option>
                <option value="medium" ${task.priority === 'medium' ? 'selected' : ''}>Trung bình</option>
                <option value="high" ${task.priority === 'high' ? 'selected' : ''}>Cao</option>
              </select>
            </div>
            <div style="flex:1;">
              <label class="form-label" style="font-size:0.75rem; margin-bottom:4px;">Trạng thái</label>
              <select class="form-select" id="lark-edit-status" style="padding:6px; font-size:0.8rem; height:auto;">
                <option value="pending" ${task.status === 'pending' ? 'selected' : ''}>Chờ làm</option>
                <option value="in_progress" ${task.status === 'in_progress' ? 'selected' : ''}>Đang làm</option>
                <option value="review" ${task.status === 'review' ? 'selected' : ''}>Chờ duyệt</option>
                <option value="completed" ${task.status === 'completed' ? 'selected' : ''}>Hoàn thành</option>
              </select>
            </div>
          </div>

          <div style="display:flex; gap:10px;">
            <div style="flex:1;">
              <label class="form-label" style="font-size:0.75rem; margin-bottom:4px;">Ngày bắt đầu</label>
              <input type="date" class="form-input" id="lark-edit-start-date" value="${task.startDate ? task.startDate.substring(0, 10) : ''}" style="padding:6px; font-size:0.8rem;">
            </div>
            <div style="flex:1;">
              <label class="form-label" style="font-size:0.75rem; margin-bottom:4px;">Hạn chót (Deadline)</label>
              <input type="date" class="form-input" id="lark-edit-due-date" value="${task.dueDate ? task.dueDate.substring(0, 10) : ''}" style="padding:6px; font-size:0.8rem;">
            </div>
          </div>

          <!-- Est vs Actual hours -->
          <div style="display:flex; gap:10px;">
            <div style="flex:1;">
              <label class="form-label" style="font-size:0.75rem; margin-bottom:4px;">Giờ dự kiến</label>
              <input type="number" class="form-input" id="lark-edit-est-hours" value="${task.estimatedHours || 0}" style="padding:6px; font-size:0.8rem;" min="0">
            </div>
            <div style="flex:1;">
              <label class="form-label" style="font-size:0.75rem; margin-bottom:4px;">Giờ thực tế</label>
              <input type="number" class="form-input" id="lark-edit-act-hours" value="${task.actualHours || 0}" style="padding:6px; font-size:0.8rem;" min="0">
            </div>
          </div>

          <!-- Progress rollup visual info -->
          <div style="background:var(--color-bg); padding:10px; border-radius:6px; border:1px solid var(--color-border-light);">
            <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.75rem; margin-bottom:4px;">
              <span style="font-weight:600; color:var(--color-text-secondary);">Tiến độ tự động:</span>
              <strong style="color:var(--color-success);">${task.progress || 0}%</strong>
            </div>
            <input type="range" id="lark-edit-progress" min="0" max="100" step="5" value="${task.progress || 0}" style="width:100%;" ${subtasks.length > 0 ? 'disabled' : ''}>
            ${subtasks.length > 0 ? `<small style="font-size:0.65rem; color:var(--color-text-tertiary);">* Tự động tính từ ${subtasks.length} task con</small>` : ''}
          </div>

          <!-- APPROVAL ACTION BAR FOR REVIEW TASKS -->
          ${showApprovalBar ? `
            <div style="background: var(--color-warning-bg); border: 1px solid var(--color-warning); border-radius: 6px; padding: 12px; display: flex; flex-direction: column; gap: 8px; text-align: center; margin-top: 10px;">
              <span style="font-weight: 700; color: var(--color-warning); font-size:0.75rem;"><i data-lucide="shield-alert" style="width:14px;height:14px;vertical-align:middle;"></i> CHỜ DUYỆT HOÀN THÀNH</span>
              <div style="display:flex; gap:6px;">
                <button class="btn btn--success btn--sm" id="btn-lark-approve" style="flex:1; padding: 6px; font-size: 0.75rem; font-weight:700;">Duyệt ✔️</button>
                <button class="btn btn--danger btn--sm" id="btn-lark-reject" style="flex:1; padding: 6px; font-size: 0.75rem; font-weight:700;">Từ chối ❌</button>
              </div>
            </div>
          ` : ''}

        </div>

      </div>
    `;

    const modal = ASMS.Utils.createModal({
      title: `Chi tiết Công việc: ${task.id}`,
      content: modalContent,
      size: 'xl',
      saveText: 'Lưu thay đổi',
      onSave: (overlay, hide) => {
        // Save metadata changes
        const title = overlay.querySelector('#lark-edit-title').value.trim();
        const description = overlay.querySelector('#lark-edit-desc').value.trim();
        const projectId = overlay.querySelector('#lark-edit-project').value || null;
        const customerId = overlay.querySelector('#lark-edit-customer').value || null;
        const assigneeId = overlay.querySelector('#lark-edit-assignee').value || null;
        const approverId = overlay.querySelector('#lark-edit-approver').value || null;
        const priority = overlay.querySelector('#lark-edit-priority').value;
        const status = overlay.querySelector('#lark-edit-status').value;
        const startDate = overlay.querySelector('#lark-edit-start-date').value || null;
        const dueDate = overlay.querySelector('#lark-edit-due-date').value || null;
        const estimatedHours = parseFloat(overlay.querySelector('#lark-edit-est-hours').value) || 0;
        const actualHours = parseFloat(overlay.querySelector('#lark-edit-act-hours').value) || 0;

        // Followers
        const followersRaw = overlay.querySelector('#lark-edit-followers').value;
        const followers = followersRaw ? followersRaw.split(',').filter(Boolean) : [assigneeId, approverId].filter(Boolean);

        // Save progress if range input is enabled
        const progressEl = overlay.querySelector('#lark-edit-progress');
        const progress = progressEl ? parseInt(progressEl.value, 10) : (task.progress || 0);

        if (!title) {
          ASMS.Utils.showNotification('Vui lòng nhập tên công việc', 'warning');
          return;
        }

        const oldTask = ASMS.Store.getById('tasks', taskId);
        const statusLabels = {pending:'Chờ làm',in_progress:'Đang làm',review:'Chờ duyệt',completed:'Hoàn thành'};
        const changes = [];
        if (oldTask.title !== title) changes.push(`Tên: "${oldTask.title}" → "${title}"`);
        if (oldTask.status !== status) changes.push(`Trạng thái: ${statusLabels[oldTask.status]||oldTask.status} → ${statusLabels[status]||status}`);
        if (oldTask.priority !== priority) changes.push(`Ưu tiên: ${oldTask.priority} → ${priority}`);
        if (oldTask.assigneeId !== assigneeId) {
          const oldEmp = employees.find(e=>e.id===oldTask.assigneeId);
          const newEmp = employees.find(e=>e.id===assigneeId);
          changes.push(`Người làm: ${oldEmp?.fullName||'—'} → ${newEmp?.fullName||'—'}`);
        }
        if (oldTask.dueDate !== dueDate) changes.push(`Hạn chót: ${oldTask.dueDate||'—'} → ${dueDate||'—'}`);

        ASMS.Store.update('tasks', taskId, {
          title, description, projectId, customerId, assigneeId, approverId, priority, status, startDate, dueDate, estimatedHours, actualHours, progress, followers
        });

        if (changes.length > 0) {
          this._addTaskHistory(taskId, 'Đã cập nhật thông tin công việc', changes.join(' | '), oldTask.status !== status ? 'status' : 'edit');
        }

        ASMS.ActivityLog.log('Lưu thay đổi công việc', 'task', `Cập nhật thông tin chi tiết task "${title}"`, taskId);
        ASMS.Utils.showNotification('Đã lưu các thay đổi thành công!', 'success');
        hide();
        this._reRenderPage();
      },
      onCancel: () => {
        if (this._modalIsChanged) {
          this._reRenderPage();
          this._modalIsChanged = false;
        }
      }
    });

    const overlay = modal.show();
    if (window.lucide) lucide.createIcons();

    // Wire up events INSIDE the modal:

    // 0. Tab switching (Comments / History)
    overlay.querySelectorAll('.modal-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        overlay.querySelectorAll('.modal-tab-btn').forEach(b => {
          b.style.color = 'var(--color-text-secondary)';
          b.style.borderBottomColor = 'transparent';
          b.style.fontWeight = '500';
          b.classList.remove('active');
        });
        btn.style.color = 'var(--color-accent)';
        btn.style.borderBottomColor = 'var(--color-accent)';
        btn.style.fontWeight = '600';
        btn.classList.add('active');
        overlay.querySelectorAll('[id^="tab-panel-"]').forEach(p => p.style.display = 'none');
        const panel = overlay.querySelector(`#tab-panel-${btn.dataset.tab}`);
        if (panel) panel.style.display = '';
      });
    });

    // 1.5. Upload Attachment Mock
    const btnUploadAttach = overlay.querySelector('#btn-upload-attachment');
    if (btnUploadAttach) {
      btnUploadAttach.addEventListener('click', () => {
        const fileName = prompt('Tên tệp đính kèm (Mô phỏng tải lên):', 'tai-lieu-du-an.pdf');
        if (fileName) {
          const currentAtt = task.attachments || [];
          currentAtt.push({ name: fileName, url: '#' });
          ASMS.Store.update('tasks', taskId, { attachments: currentAtt });
          this._addTaskHistory(taskId, `Đã tải lên tệp: ${fileName}`, '', 'edit');
          this._modalIsChanged = true;
          ASMS.Utils.showNotification('Tải lên thành công!', 'success');
          // Simply re-render modal for simplicity
          modal.hide();
          this._showLarkTaskDetailModal(taskId);
        }
      });
    }

    // 1. Comments: attachment state + send
    let _pendingAtts = []; // pending attachments for current comment

    const _refreshPendingPreview = () => {
      const box = overlay.querySelector('#modal-pending-atts');
      if (!box) return;
      if (_pendingAtts.length === 0) { box.style.display = 'none'; box.innerHTML = ''; return; }
      box.style.display = 'flex';
      box.innerHTML = _pendingAtts.map((a, i) => {
        const icon = a.type === 'image' ? 'image' : a.type === 'link' ? 'link-2' : 'file-text';
        const label = a.type === 'image' ? a.name : a.type === 'link' ? (a.name || a.url) : a.name;
        return `<div style="display:inline-flex;align-items:center;gap:5px;padding:3px 8px;background:var(--color-accent-bg);border:1px solid var(--color-accent);border-radius:10px;font-size:0.72rem;color:var(--color-accent);max-width:160px;">
          ${a.type === 'image' ? `<img src="${a.data}" style="width:16px;height:16px;object-fit:cover;border-radius:2px;">` : `<i data-lucide="${icon}" style="width:11px;height:11px;flex-shrink:0;"></i>`}
          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${ASMS.Utils.escapeHtml(label)}</span>
          <button data-att-idx="${i}" style="background:none;border:none;cursor:pointer;padding:0;color:var(--color-text-tertiary);line-height:1;font-size:0.9rem;margin-left:2px;" title="Xóa">✕</button>
        </div>`;
      }).join('');
      // Remove pending attachment on click ✕
      box.querySelectorAll('[data-att-idx]').forEach(btn => {
        btn.addEventListener('click', () => {
          _pendingAtts.splice(+btn.dataset.attIdx, 1);
          _refreshPendingPreview();
        });
      });
      if (window.lucide) lucide.createIcons({ nodes: [box] });
    };

    const _readFileAsDataURL = (file, maxMB) => new Promise((resolve, reject) => {
      if (file.size > maxMB * 1024 * 1024) { reject(new Error(`File quá lớn (tối đa ${maxMB}MB)`)); return; }
      const reader = new FileReader();
      reader.onload = e => resolve(e.target.result);
      reader.onerror = () => reject(new Error('Không thể đọc file'));
      reader.readAsDataURL(file);
    });

    // Attach file button
    const fileInput = overlay.querySelector('#modal-comment-file-input');
    overlay.querySelector('#btn-comment-attach-file')?.addEventListener('click', () => fileInput?.click());
    fileInput?.addEventListener('change', async () => {
      for (const file of Array.from(fileInput.files)) {
        try {
          const data = await _readFileAsDataURL(file, 10);
          _pendingAtts.push({ type: 'file', name: file.name, data });
          _refreshPendingPreview();
        } catch(e) { ASMS.Utils.showNotification(e.message, 'error'); }
      }
      fileInput.value = '';
    });

    // Attach image button
    const imageInput = overlay.querySelector('#modal-comment-image-input');
    overlay.querySelector('#btn-comment-attach-image')?.addEventListener('click', () => imageInput?.click());
    imageInput?.addEventListener('change', async () => {
      for (const file of Array.from(imageInput.files)) {
        try {
          const data = await _readFileAsDataURL(file, 5);
          _pendingAtts.push({ type: 'image', name: file.name, data });
          _refreshPendingPreview();
        } catch(e) { ASMS.Utils.showNotification(e.message, 'error'); }
      }
      imageInput.value = '';
    });

    // Link insert
    const linkForm = overlay.querySelector('#modal-link-form');
    overlay.querySelector('#btn-comment-insert-link')?.addEventListener('click', () => {
      linkForm.style.display = linkForm.style.display === 'flex' ? 'none' : 'flex';
      if (linkForm.style.display === 'flex') overlay.querySelector('#modal-link-url')?.focus();
    });
    overlay.querySelector('#modal-link-cancel')?.addEventListener('click', () => {
      linkForm.style.display = 'none';
      overlay.querySelector('#modal-link-url').value = '';
      overlay.querySelector('#modal-link-name').value = '';
    });
    overlay.querySelector('#modal-link-confirm')?.addEventListener('click', () => {
      const url = overlay.querySelector('#modal-link-url').value.trim();
      const name = overlay.querySelector('#modal-link-name').value.trim();
      if (!url) { ASMS.Utils.showNotification('Nhập URL trước', 'warning'); return; }
      _pendingAtts.push({ type: 'link', name: name || url, url });
      _refreshPendingPreview();
      linkForm.style.display = 'none';
      overlay.querySelector('#modal-link-url').value = '';
      overlay.querySelector('#modal-link-name').value = '';
    });

    // Send comment
    const btnSendComment = overlay.querySelector('#btn-send-comment');
    const commentInput = overlay.querySelector('#comment-input');
    if (btnSendComment && commentInput) {
      const _doSendComment = () => {
        const content = commentInput.value.trim();
        if (!content && _pendingAtts.length === 0) return;

        const currentComments = task.comments || [];
        const newComment = {
          id: ASMS.Utils.generateId('COM'),
          userId: user.id,
          userName: user.fullName,
          content,
          attachments: [..._pendingAtts],
          createdAt: new Date().toISOString()
        };
        currentComments.push(newComment);

        ASMS.Store.update('tasks', taskId, { comments: currentComments });
        this._addTaskHistory(taskId, 'Đã gửi bình luận', content.length > 60 ? content.substring(0,60)+'…' : content, 'comment');
        this._modalIsChanged = true;
        commentInput.value = '';
        _pendingAtts = [];
        _refreshPendingPreview();

        // Refresh comments DOM
        const commentsList = overlay.querySelector('#modal-comments-list');
        if (commentsList) {
          commentsList.innerHTML = currentComments.map(c => this._renderCommentBubble(c, user.id)).join('');
          commentsList.scrollTop = commentsList.scrollHeight;
          if (window.lucide) lucide.createIcons({ nodes: [commentsList] });
        }
      };
      btnSendComment.addEventListener('click', _doSendComment);
      commentInput.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) _doSendComment(); });
    }

    // 2. Subtasks: Toggle subtask checkbox
    overlay.querySelectorAll('.subtask-checkbox').forEach(cb => {
      cb.addEventListener('change', (e) => {
        const subId = cb.dataset.subId;
        const isChecked = cb.checked;

        const subTaskInfo = ASMS.Store.getById('tasks', subId);
        ASMS.Store.update('tasks', subId, {
          status: isChecked ? 'completed' : 'in_progress',
          progress: isChecked ? 100 : 40,
          completedDate: isChecked ? new Date().toISOString().split('T')[0] : null
        });

        // Update item text style inline (no re-render)
        const label = cb.nextElementSibling;
        if (label) {
          label.style.textDecoration = isChecked ? 'line-through' : 'none';
          label.style.color = isChecked ? 'var(--color-text-tertiary)' : 'var(--color-text)';
          label.style.fontWeight = isChecked ? '400' : '500';
        }

        // Tính lại progress + rollup giờ từ công đoạn
        const allSubs   = ASMS.Store.query('tasks', s => s.parentId === taskId);
        const doneCount = allSubs.filter(s => s.status === 'completed').length;
        const pct       = allSubs.length > 0 ? Math.round(doneCount / allSubs.length * 100) : 0;
        const totalActH = allSubs.reduce((s, t) => s + (t.actualHours    || 0), 0);
        const totalEstH = allSubs.reduce((s, t) => s + (t.estimatedHours || 0), 0);
        ASMS.Store.update('tasks', taskId, { progress: pct, actualHours: totalActH, estimatedHours: totalEstH });

        const fill = overlay.querySelector('#modal-progress-bar-fill');
        if (fill) fill.style.width = pct + '%';
        const pctLabel = overlay.querySelector('.modal-subtask-pct');
        if (pctLabel) pctLabel.textContent = pct + '%';
        const countLabel = overlay.querySelector('.modal-subtask-count');
        if (countLabel) countLabel.textContent = `${doneCount}/${allSubs.length}`;
        const hoursLabel = overlay.querySelector('.modal-step-hours-total');
        if (hoursLabel) hoursLabel.innerHTML = `${totalEstH > 0 ? `DK: ${totalEstH}h · ` : ''}TT: <b style="color:var(--color-accent);">${totalActH}h</b>`;

        // Update TIẾN ĐỘ field
        const progressRange = overlay.querySelector('#lark-edit-progress');
        if (progressRange) {
          progressRange.value = pct;
          const textPct = progressRange.parentElement.querySelector('strong');
          if (textPct) textPct.textContent = `${pct}%`;
        }

        if (subTaskInfo) {
          this._addTaskHistory(taskId,
            isChecked ? `Hoàn thành công việc con: "${subTaskInfo.title}"` : `Bỏ hoàn thành: "${subTaskInfo.title}"`,
            '', 'subtask');
        }
        this._modalIsChanged = true;
        ASMS.Utils.showNotification('Đã cập nhật tiến độ', 'success');
      });
    });

    // 3. Subtasks: Quick add subtask
    const btnAddSub = overlay.querySelector('#btn-quick-add-subtask');
    const inputSubTitle = overlay.querySelector('#quick-subtask-title');

    const handleAddSub = () => {
      const title = inputSubTitle.value.trim();
      if (!title) return;
      const assigneeId     = overlay.querySelector('#modal-new-step-assignee')?.value || user.employeeId;
      const estimatedHours = parseFloat(overlay.querySelector('#modal-new-step-hours')?.value) || 0;

      const newSub = ASMS.Store.add('tasks', {
        title,
        parentId: taskId,
        assigneeId,
        customerId:      task.customerId,
        projectId:       task.projectId,
        priority:        task.priority || 'medium',
        status:          'pending',
        progress:        0,
        estimatedHours,
        actualHours:     0,
        creatorId:       user.employeeId
      });
      if (assigneeId && assigneeId !== user.employeeId) {
        ASMS.Notify?.notifyAssignment(newSub, user.employeeId);
      }

      this._addTaskHistory(taskId, `Thêm công đoạn: "${title}"`, '', 'subtask');
      this._modalIsChanged = true;
      inputSubTitle.value = '';

      modal.hide();
      this._showLarkTaskDetailModal(taskId);
    };

    if (btnAddSub) {
      btnAddSub.addEventListener('click', handleAddSub);
    }
    if (inputSubTitle) {
      inputSubTitle.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          handleAddSub();
        }
      });
    }

    // 4. Subtasks: Delete subtask
    overlay.querySelectorAll('.btn-subtask-delete').forEach(btn => {
      btn.addEventListener('click', () => {
        const subId = btn.dataset.subId;
        const subTask = ASMS.Store.getById('tasks', subId);
        ASMS.Store.remove('tasks', subId);
        if (subTask) this._addTaskHistory(taskId, `Xóa công việc con: "${subTask.title}"`, '', 'subtask');
        this._modalIsChanged = true;
        
        // Quick reload modal
        modal.hide();
        this._showLarkTaskDetailModal(taskId);
      });
    });

    // 4b. Công đoạn: thay đổi người làm hoặc giờ thực tế inline
    const modalStepsList = overlay.querySelector('#modal-subtasks-list');
    if (modalStepsList) {
      modalStepsList.addEventListener('change', e => {
        const subId = e.target.dataset.subId;
        if (!subId) return;
        if (e.target.classList.contains('modal-step-assignee')) {
          const sub = ASMS.Store.getById('tasks', subId);
          const newId = e.target.value || null;
          ASMS.Store.update('tasks', subId, { assigneeId: newId });
          if (newId && newId !== sub?.assigneeId) {
            ASMS.Notify?.notifyAssignment({ ...sub, assigneeId: newId, id: subId }, user?.employeeId);
          }
          this._modalIsChanged = true;
        }
        if (e.target.classList.contains('modal-step-hours')) {
          const hours = parseFloat(e.target.value) || 0;
          ASMS.Store.update('tasks', subId, { actualHours: hours });
          // Rollup to parent
          const allSubs   = ASMS.Store.query('tasks', s => s.parentId === taskId);
          const totalActH = allSubs.reduce((s, t) => s + (t.actualHours    || 0), 0);
          const totalEstH = allSubs.reduce((s, t) => s + (t.estimatedHours || 0), 0);
          ASMS.Store.update('tasks', taskId, { actualHours: totalActH, estimatedHours: totalEstH });
          const hoursLabel = overlay.querySelector('.modal-step-hours-total');
          if (hoursLabel) hoursLabel.innerHTML = `${totalEstH > 0 ? `DK: ${totalEstH}h · ` : ''}TT: <b style="color:var(--color-accent);">${totalActH}h</b>`;
          this._modalIsChanged = true;
        }
      });
    }

    // 5. Followers: remove tag & add follower
    overlay.addEventListener('click', (e) => {
      const removeBtn = e.target.closest('.remove-follower');
      if (removeBtn) {
        const removeId = removeBtn.dataset.id;
        const hiddenInput = overlay.querySelector('#lark-edit-followers');
        const current = hiddenInput.value.split(',').filter(Boolean);
        const updated = current.filter(id => id !== removeId);
        hiddenInput.value = updated.join(',');
        removeBtn.closest('.follower-tag')?.remove();
        return;
      }
      const addBtn = e.target.closest('#btn-add-follower');
      if (addBtn) {
        // Show popup to pick follower
        const hiddenInput = overlay.querySelector('#lark-edit-followers');
        const current = new Set(hiddenInput.value.split(',').filter(Boolean));
        const rect = addBtn.getBoundingClientRect();
        let picker = document.getElementById('follower-picker');
        if (picker) { picker.remove(); return; }
        picker = document.createElement('div');
        picker.id = 'follower-picker';
        picker.style.cssText = `position:fixed;z-index:9999;background:var(--color-card-bg);border:1px solid var(--color-border);border-radius:8px;box-shadow:0 4px 16px rgba(0,0,0,0.2);padding:8px;min-width:180px;top:${rect.bottom+4}px;left:${rect.left}px;`;
        picker.innerHTML = employees.map(e => `
          <label style="display:flex;align-items:center;gap:6px;padding:5px 8px;cursor:pointer;border-radius:5px;font-size:0.82rem;">
            <input type="checkbox" value="${e.id}" ${current.has(e.id)?'checked':''} style="width:13px;height:13px;">
            ${ASMS.Utils.escapeHtml(e.fullName)}
          </label>`).join('') + `
          <div style="margin-top:8px;display:flex;justify-content:flex-end;gap:6px;border-top:1px solid var(--color-border-light);padding-top:8px;">
            <button id="follower-picker-apply" style="padding:3px 10px;background:var(--color-accent);color:#fff;border:none;border-radius:4px;cursor:pointer;font-size:0.78rem;">Xong</button>
          </div>`;
        document.body.appendChild(picker);
        picker.querySelector('#follower-picker-apply').addEventListener('click', () => {
          const selected = [...picker.querySelectorAll('input:checked')].map(cb => cb.value);
          hiddenInput.value = selected.join(',');
          // Re-render tags
          const followersList = overlay.querySelector('#followers-list');
          followersList.innerHTML = selected.map(fid => {
            const emp = employees.find(e => e.id === fid);
            return emp ? `<span class="follower-tag" data-id="${emp.id}" style="display:inline-flex;align-items:center;gap:3px;padding:2px 7px;background:var(--color-accent-bg);color:var(--color-accent);border-radius:12px;font-size:0.72rem;font-weight:600;">
              ${ASMS.Utils.escapeHtml(emp.fullName.split(' ').pop())}
              <span class="remove-follower" data-id="${emp.id}" style="cursor:pointer;margin-left:2px;font-size:0.9rem;line-height:1;" title="Bỏ theo dõi">×</span>
            </span>` : '';
          }).join('') + `<button id="btn-add-follower" style="padding:2px 8px;background:none;border:1px dashed var(--color-border);border-radius:12px;font-size:0.72rem;cursor:pointer;color:var(--color-text-secondary);">+ Thêm</button>`;
          picker.remove();
        });
        setTimeout(() => {
          const close = (ev) => { if (!picker.contains(ev.target) && ev.target !== addBtn) { picker.remove(); document.removeEventListener('mousedown', close); } };
          document.addEventListener('mousedown', close);
        }, 50);
      }
    });

    // 6. Approval: Approve & Reject button events
    const btnApprove = overlay.querySelector('#btn-lark-approve');
    const btnReject = overlay.querySelector('#btn-lark-reject');

    if (btnApprove) {
      btnApprove.addEventListener('click', () => {
        // Đóng panel rồi mở luồng duyệt trung tâm (bắt nhập giờ nếu thiếu + chấm điểm chất lượng)
        modal.hide();
        this._changeTaskStatus(taskId, 'completed');
      });
    }

    if (btnReject) {
      btnReject.addEventListener('click', async () => {
        const comment = await ASMS.Utils.showConfirm('Bạn có muốn từ chối phê duyệt công việc này và yêu cầu sửa đổi không?');
        if (!comment) return;

        const cur = ASMS.Store.getById('tasks', taskId);
        ASMS.Store.update('tasks', taskId, {
          status: 'in_progress',
          progress: 80,
          reworkCount: (cur?.reworkCount || 0) + 1   // đếm số lần trả lại cho tỷ lệ rework
        });

        // Add automatic comment of rejection
        const currentComments = task.comments || [];
        currentComments.push({
          id: ASMS.Utils.generateId('COM'),
          userId: user.id,
          userName: user.fullName,
          content: '⚠️ YÊU CẦU SỬA ĐỔI: Trưởng nhóm từ chối duyệt công việc và yêu cầu rà soát bổ sung chứng từ số liệu.',
          createdAt: new Date().toISOString()
        });
        ASMS.Store.update('tasks', taskId, { comments: currentComments });

        this._addTaskHistory(taskId, '❌ Từ chối duyệt — yêu cầu sửa đổi', 'Trả lại cho nhân viên rà soát và bổ sung', 'reject');
        ASMS.ActivityLog.log('Từ chối công việc', 'task', `Từ chối duyệt và yêu cầu nhân viên sửa đổi task "${task.title}"`, taskId);
        ASMS.Utils.showNotification('Đã trả lại công việc và gửi yêu cầu sửa đổi cho nhân viên.', 'warning');
        modal.hide();
        this._reRenderPage();
      });
    }
  },

  // ─── ADD PROJECT MODAL ──────────────────────────────────────────

  // HTML nút vòng tròn trạng thái — đổi màu/icon theo trạng thái (khớp Kanban)
  _completeBtnHtml(task, extraStyle = '') {
    const check = '<svg width="9" height="9" viewBox="0 0 10 10"><path d="M1.5 5l2.5 2.5L8.5 2" stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const clock = '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><path d="M12 8.5V12l2.5 1.5"/></svg>';
    let cls = 'task-complete-btn', inner = '', title = 'Đẩy duyệt hoặc Hoàn thành';
    if (task.status === 'completed') { cls += ' is-done'; inner = check; title = 'Đã hoàn thành — bấm để mở lại'; }
    else if (task.status === 'review') { cls += ' is-review'; inner = clock; title = 'Chờ duyệt — bấm để duyệt / trả lại'; }
    const style = extraStyle ? ` style="${extraStyle}"` : '';
    return `<button class="${cls}" data-task-id="${task.id}" title="${title}"${style}>${inner}</button>`;
  },

  // Menu chọn hành động khi bấm vòng tròn (Đẩy duyệt / Hoàn thành ...)
  _showCompletionMenu(taskId, anchorBtn) {
    document.getElementById('task-completion-menu')?.remove();
    const task = ASMS.Store.getById('tasks', taskId);
    if (!task) return;

    // Quyền tinh: chỉ người có 'approve_task' mới được duyệt/trả lại việc đang chờ duyệt
    if (task.status === 'review' && !ASMS.Auth.canDo('approve_task')) {
      ASMS.Utils.showNotification('Bạn không có quyền duyệt công việc này.', 'info');
      return;
    }

    const opts = task.status === 'review'
      ? [
          { status: 'completed',   label: 'Duyệt & Hoàn thành', icon: 'check-circle', color: '#22c55e', desc: 'Phê duyệt, kết thúc công việc' },
          { status: 'in_progress', label: 'Trả lại chỉnh sửa',  icon: 'rotate-ccw',   color: '#3b82f6', desc: 'Chưa đạt, trả về làm lại' },
        ]
      : [
          { status: 'review',    label: 'Đẩy duyệt',  icon: 'help-circle',  color: '#f59e0b', desc: 'Gửi người duyệt kiểm tra' },
          { status: 'completed', label: 'Hoàn thành', icon: 'check-circle', color: '#22c55e', desc: 'Kết thúc luôn (không cần duyệt)' },
        ];

    const rect = anchorBtn.getBoundingClientRect();
    const menu = document.createElement('div');
    menu.id = 'task-completion-menu';
    menu.style.cssText = `
      position:fixed;z-index:9999;
      top:${rect.bottom + 6}px;left:${rect.left}px;
      background:var(--color-card-bg);border:1px solid var(--color-border);
      border-radius:10px;box-shadow:0 10px 30px rgba(0,0,0,0.22);
      min-width:230px;padding:5px;animation:notifPop 0.15s ease;`;
    menu.innerHTML = opts.map(o => `
      <button data-status="${o.status}" style="
        width:100%;display:flex;align-items:center;gap:10px;
        padding:9px 11px;background:none;border:none;border-radius:7px;cursor:pointer;text-align:left;
        transition:background 0.1s;"
        onmouseenter="this.style.background='var(--color-bg-hover)'" onmouseleave="this.style.background=''">
        <span style="width:26px;height:26px;border-radius:50%;background:${o.color};display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">
          <i data-lucide="${o.icon}" style="width:15px;height:15px;color:#fff;"></i>
        </span>
        <span style="flex:1;min-width:0;">
          <span style="display:block;font-size:0.83rem;font-weight:600;color:var(--color-text);">${o.label}</span>
          <span style="display:block;font-size:0.72rem;color:var(--color-text-tertiary);">${o.desc}</span>
        </span>
      </button>`).join('');
    document.body.appendChild(menu);
    if (window.lucide) lucide.createIcons({ nodes: [menu] });

    menu.querySelectorAll('button[data-status]').forEach(btn => {
      btn.addEventListener('click', () => {
        const status = btn.dataset.status;
        menu.remove();
        this._changeTaskStatus(taskId, status);
      });
    });

    setTimeout(() => {
      const close = (ev) => {
        if (!menu.contains(ev.target) && !anchorBtn.contains(ev.target)) {
          menu.remove(); document.removeEventListener('mousedown', close);
        }
      };
      document.addEventListener('mousedown', close);
    }, 50);
  },

  // Đổi trạng thái task; nếu chuyển sang review/completed mà chưa có giờ thực tế → bắt nhập trước;
  // nếu là DUYỆT (review → hoàn thành) → mở modal chấm điểm chất lượng (1-5 sao)
  _changeTaskStatus(taskId, targetStatus) {
    const task = ASMS.Store.getById('tasks', taskId);
    if (!task) return;
    const isApproval = task.status === 'review' && targetStatus === 'completed';
    const needHours = (targetStatus === 'review' || targetStatus === 'completed')
      && !(parseFloat(task.actualHours) > 0);
    if (needHours) {
      this._promptActualHoursThenSetStatus(taskId, targetStatus, isApproval);
    } else if (isApproval) {
      this._promptApprovalScoreThenComplete(taskId, null);
    } else {
      this._applyStatusUpdate(taskId, targetStatus, null);
    }
  },

  _applyStatusUpdate(taskId, targetStatus, actualHours, approvalScore = null) {
    const task = ASMS.Store.getById('tasks', taskId);
    if (!task) return;
    const today = new Date().toISOString().split('T')[0];

    const updates = { status: targetStatus };
    if (targetStatus === 'completed')        { updates.progress = 100; updates.completedDate = today; }
    else if (targetStatus === 'review')      { updates.completedDate = null; }
    else if (targetStatus === 'in_progress') { updates.completedDate = null; if ((task.progress||0) >= 100) updates.progress = 90; }
    else if (targetStatus === 'pending')     { updates.progress = 0; updates.completedDate = null; }
    if (actualHours != null) updates.actualHours = actualHours;

    // Chỉ số chất lượng: đếm số lần bị trả lại (review → đang làm) cho tỷ lệ rework
    if (task.status === 'review' && targetStatus === 'in_progress') {
      updates.reworkCount = (task.reworkCount || 0) + 1;
    }
    // Điểm duyệt (1-5 sao) khi người duyệt phê duyệt hoàn thành
    if (targetStatus === 'completed' && approvalScore != null) {
      updates.approvalScore = approvalScore;
      updates.approvalScoredBy = ASMS.Auth.getCurrentUser()?.employeeId || null;
      updates.approvalScoredAt = new Date().toISOString();
    }

    ASMS.Store.update('tasks', taskId, updates);

    const meta = {
      completed:   { act: 'Hoàn thành công việc', msg: 'đã hoàn thành',        type: 'success' },
      review:      { act: 'Đẩy duyệt công việc',  msg: 'đã chuyển sang chờ duyệt', type: 'info' },
      in_progress: { act: 'Trả lại công việc',    msg: 'được trả lại để chỉnh sửa', type: 'info' },
      pending:     { act: 'Mở lại công việc',      msg: 'đã mở lại',             type: 'info' },
    }[targetStatus] || { act: 'Cập nhật công việc', msg: 'đã cập nhật', type: 'info' };

    ASMS.ActivityLog.log(meta.act, 'task', `${task.title}${actualHours != null ? ` — thực tế ${actualHours}h` : ''}`, taskId);
    // Ghi timeline trên task (mọi luồng đổi trạng thái đều có lịch sử)
    const histType = { completed: 'approve', review: 'status', in_progress: 'reject', pending: 'status' }[targetStatus] || 'status';
    const histDetail = approvalScore != null ? `Điểm chất lượng: ${approvalScore}/5 sao`
      : (updates.reworkCount ? `Lần trả lại thứ ${updates.reworkCount}` : (actualHours != null ? `Thực tế ${actualHours}h` : ''));
    this._addTaskHistory(taskId, meta.act, histDetail, histType);
    ASMS.Utils.showNotification(`"${task.title.slice(0, 30)}" ${meta.msg}`, meta.type);

    // Thông báo cho người liên quan (đẩy duyệt → người duyệt; duyệt/trả lại → người làm)
    ASMS.Notify?.notifyStatus(task, targetStatus, ASMS.Auth.getCurrentUser()?.employeeId);

    if (targetStatus === 'completed' && task.recurring && task.recurring !== 'none') {
      this._createNextRecurrence({ ...task, ...updates });
    }

    this._refreshDataContainer();
  },

  // Bắt buộc nhập giờ thực tế rồi mới chuyển trạng thái (review / completed)
  _promptActualHoursThenSetStatus(taskId, targetStatus, isApproval = false) {
    const task = ASMS.Store.getById('tasks', taskId);
    if (!task) return;
    const isReview = targetStatus === 'review';
    const actionLabel = isReview ? 'Đẩy duyệt' : 'Hoàn thành';

    const content = `
      <form id="actual-hours-form">
        <p style="font-size:0.85rem;color:var(--color-text-secondary);margin:0 0 14px;line-height:1.5;">
          Nhập <strong>thời gian thực tế</strong> bạn đã xử lý công việc này trước khi ${isReview ? 'gửi duyệt' : 'hoàn thành'}.
        </p>
        <div style="background:var(--color-bg-tertiary);border-radius:8px;padding:10px 14px;margin-bottom:14px;font-size:0.82rem;">
          <i data-lucide="clipboard-check" style="width:14px;height:14px;vertical-align:-2px;color:var(--color-accent);"></i>
          ${ASMS.Utils.escapeHtml(task.title)}
        </div>
        <div class="form-group">
          <label class="form-label">Thời gian thực tế (giờ) <span style="color:red">*</span></label>
          <input type="number" class="form-input" id="actual-hours-input" min="0.25" step="0.25" value="${task.estimatedHours || ''}" placeholder="VD: 2.5" autofocus>
          ${task.estimatedHours ? `<small style="color:var(--color-text-tertiary);">Thời gian ước tính ban đầu: ${task.estimatedHours}h</small>` : ''}
        </div>
      </form>
    `;

    const modal = ASMS.Utils.createModal({
      title: `<i data-lucide="timer" style="width:16px;height:16px;vertical-align:middle;margin-right:6px;"></i>Nhập thời gian & ${actionLabel}`,
      content,
      saveText: `Lưu & ${actionLabel}`,
      onSave: (overlay, hide) => {
        const inp = overlay.querySelector('#actual-hours-input');
        const v   = parseFloat(inp.value);
        if (isNaN(v) || v <= 0) {
          ASMS.Utils.showNotification('Vui lòng nhập số giờ thực tế đã xử lý (lớn hơn 0)', 'warning');
          inp.focus();
          return;
        }
        hide();
        if (isApproval) this._promptApprovalScoreThenComplete(taskId, v);
        else this._applyStatusUpdate(taskId, targetStatus, v);
      }
    });

    modal.show();
    setTimeout(() => {
      if (window.lucide) lucide.createIcons();
      const el = document.getElementById('actual-hours-input');
      el?.focus(); el?.select();
    }, 60);
  },

  // Modal chấm điểm chất lượng (1-5 sao) khi DUYỆT công việc — có thể bỏ qua
  _promptApprovalScoreThenComplete(taskId, pendingHours) {
    const task = ASMS.Store.getById('tasks', taskId);
    if (!task) return;
    const assignee = task.assigneeId ? ASMS.Store.getById('employees', task.assigneeId) : null;
    const labels = { 1: 'Kém', 2: 'Cần cải thiện', 3: 'Đạt', 4: 'Tốt', 5: 'Xuất sắc' };

    const content = `
      <form id="approval-score-form">
        <p style="font-size:0.85rem;color:var(--color-text-secondary);margin:0 0 14px;line-height:1.5;">
          Đánh giá <strong>chất lượng hồ sơ</strong> trước khi duyệt hoàn thành${assignee ? ` (phụ trách: <strong>${ASMS.Utils.escapeHtml(assignee.fullName)}</strong>)` : ''}.
        </p>
        <div style="background:var(--color-bg-tertiary);border-radius:8px;padding:10px 14px;margin-bottom:16px;font-size:0.82rem;">
          <i data-lucide="clipboard-check" style="width:14px;height:14px;vertical-align:-2px;color:var(--color-accent);"></i>
          ${ASMS.Utils.escapeHtml(task.title)}
        </div>
        <div style="display:flex;flex-direction:column;align-items:center;gap:8px;margin-bottom:6px;">
          <div id="score-stars" style="display:flex;gap:6px;">
            ${[1,2,3,4,5].map(n => `
              <button type="button" class="score-star" data-score="${n}" title="${labels[n]}" style="background:none;border:none;cursor:pointer;padding:2px;line-height:0;">
                <i data-lucide="star" style="width:34px;height:34px;color:var(--color-border);transition:color 0.1s;"></i>
              </button>`).join('')}
          </div>
          <div id="score-label" style="font-size:0.82rem;font-weight:600;color:var(--color-text-tertiary);min-height:20px;">Chưa chấm</div>
        </div>
      </form>`;

    let chosen = 0;
    let done = false;
    const finish = (score) => {
      if (done) return; done = true;
      this._applyStatusUpdate(taskId, 'completed', pendingHours, score);
    };
    const paint = (n) => {
      document.querySelectorAll('#approval-score-form .score-star i').forEach((ic, i) => {
        ic.style.color = i < n ? '#f59e0b' : 'var(--color-border)';
        ic.setAttribute('fill', i < n ? '#f59e0b' : 'none');
      });
      const lbl = document.getElementById('score-label');
      if (lbl) lbl.textContent = n ? `${n}/5 — ${labels[n]}` : 'Chưa chấm';
    };

    const modal = ASMS.Utils.createModal({
      title: '<i data-lucide="award" style="width:16px;height:16px;vertical-align:middle;margin-right:6px;"></i>Chấm điểm & Duyệt hoàn thành',
      content,
      footer: `<button class="btn btn--secondary" id="score-skip-btn">Bỏ qua (không chấm)</button>
               <button class="btn btn--primary" id="score-save-btn">Duyệt hoàn thành</button>`,
      onCancel: () => finish(null)   // đóng bằng nút X / click ra ngoài → vẫn duyệt, không chấm
    });

    modal.show();
    setTimeout(() => {
      if (window.lucide) lucide.createIcons();
      document.querySelectorAll('#approval-score-form .score-star').forEach(btn => {
        btn.addEventListener('mouseenter', () => paint(parseInt(btn.dataset.score)));
        btn.addEventListener('click', () => { chosen = parseInt(btn.dataset.score); paint(chosen); });
      });
      document.getElementById('score-stars')?.addEventListener('mouseleave', () => paint(chosen));
      document.getElementById('score-save-btn')?.addEventListener('click', () => { finish(chosen > 0 ? chosen : null); modal.hide(); });
      document.getElementById('score-skip-btn')?.addEventListener('click', () => { finish(null); modal.hide(); });
    }, 60);
  },

  _showAddProjectModal(parentId = null) {
    const employees  = ASMS.Store.getAll('employees');
    const customers  = ASMS.Store.getAll('customers');
    const parentProj = parentId ? ASMS.Store.getById('projects', parentId) : null;
    const isChild    = !!parentProj;

    const content = `
      <form id="project-form">
        ${isChild ? `
        <div style="display:flex;align-items:center;gap:8px;padding:8px 12px;background:var(--color-accent-bg);border-radius:6px;margin-bottom:14px;font-size:0.8rem;color:var(--color-accent);">
          <i data-lucide="folder-open" style="width:14px;height:14px;flex-shrink:0;"></i>
          Dự án con của: <strong>${ASMS.Utils.escapeHtml(parentProj.name)}</strong>
        </div>` : ''}
        <div class="form-group">
          <label class="form-label">Tên ${isChild ? 'dự án con' : 'dự án'} <span style="color:red">*</span></label>
          <input type="text" class="form-input" id="new-proj-name" placeholder="${isChild ? 'Nhập tên dự án con...' : 'Nhập tên dự án...'}" required autofocus>
        </div>
        <div class="form-group">
          <label class="form-label">Mô tả</label>
          <textarea class="form-textarea" id="new-proj-desc" rows="2" placeholder="Mô tả ngắn gọn về dự án..."></textarea>
        </div>
        ${isChild ? '' : (() => {
          const A = ASMS.Auth;
          const canAdd = obj => !A || !A.canPerform || A.canPerform(obj, 'add');
          const opts = [
            { v: 'client',   obj: 'projects',          label: 'Khách hàng — gắn 1 khách hàng cụ thể' },
            { v: 'general',  obj: 'projects_general',  label: 'Dự án Chung — nhiều / không gắn khách hàng' },
            { v: 'internal', obj: 'projects_internal', label: 'Nội bộ — việc nội bộ, không tính doanh thu' }
          ].filter(o => canAdd(o.obj));
          if (!opts.length) return '';
          return `
        <div class="form-group">
          <label class="form-label">Loại dự án <span style="color:red">*</span></label>
          <select class="form-select" id="new-proj-type">
            ${opts.map((o, i) => `<option value="${o.v}"${i === 0 ? ' selected' : ''}>${o.label}</option>`).join('')}
          </select>
        </div>`;
        })()}
        <div class="form-row">
          <div class="form-group" id="new-proj-cust-group">
            <label class="form-label">Khách hàng / Client ${isChild ? '' : '<span style="color:red" id="new-proj-cust-req">*</span>'}</label>
            <select class="form-select" id="new-proj-cust">
              <option value="">${isChild ? '— Kế thừa từ dự án cha —' : 'Chọn khách hàng'}</option>
              ${customers.map(c => `<option value="${c.id}" ${isChild && parentProj.customerId === c.id ? 'selected' : ''}>${ASMS.Utils.escapeHtml(c.companyName||c.name)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Người quản trị (PM)</label>
            <select class="form-select" id="new-proj-manager">
              <option value="">— Không chỉ định —</option>
              ${employees.map(e => `<option value="${e.id}" ${isChild && parentProj.managerId === e.id ? 'selected' : ''}>${ASMS.Utils.escapeHtml(e.fullName)}</option>`).join('')}
            </select>
          </div>
        </div>
      </form>
    `;

    const modal = ASMS.Utils.createModal({
      title: isChild ? `Tạo dự án con` : 'Tạo dự án mới',
      content,
      saveText: 'Tạo',
      onSave: (overlay, hide) => {
        const name        = overlay.querySelector('#new-proj-name').value.trim();
        const description = overlay.querySelector('#new-proj-desc').value.trim();
        let   customerId  = overlay.querySelector('#new-proj-cust').value;
        const managerId   = overlay.querySelector('#new-proj-manager').value;
        // Loại dự án — dự án con kế thừa từ cha; select có thể vắng nếu thiếu quyền add
        const typeEl      = overlay.querySelector('#new-proj-type');
        const type        = isChild ? this._projGroupType(parentProj)
                                     : (typeEl ? (typeEl.value || 'client') : 'client');

        if (!name) {
          ASMS.Utils.showNotification('Vui lòng nhập tên dự án', 'warning');
          return;
        }
        // Dự án Chung / Nội bộ không gắn khách hàng cố định
        if (type !== 'client') customerId = '';
        // Inherit parent customerId if not selected (chỉ với dự án con loại khách hàng)
        if (!customerId && parentProj && type === 'client') customerId = parentProj.customerId || '';
        if (type === 'client' && !customerId && !isChild) {
          ASMS.Utils.showNotification('Dự án loại "Khách hàng" cần chọn khách hàng', 'warning');
          return;
        }

        const newProj = ASMS.Store.add('projects', {
          name, description, type, customerId: customerId || null, managerId: managerId || null,
          parentId: parentId || null, status: 'active'
        });

        // Auto-expand parent in sidebar
        if (parentId) this._setProjExpanded(parentId, true);

        ASMS.ActivityLog.log(
          isChild ? 'Tạo dự án con' : 'Tạo dự án mới', 'task',
          `Khởi tạo ${isChild ? `dự án con "${name}" trong "${parentProj.name}"` : `dự án mới "${name}"`}`,
          newProj.id
        );
        ASMS.Utils.showNotification(`Đã tạo ${isChild ? 'dự án con' : 'dự án'} thành công!`, 'success');
        hide();
        this._reRenderPage();
      }
    });

    modal.show();
    // Trigger lucide inside modal + toggle trường khách hàng theo loại dự án
    setTimeout(() => {
      if (window.lucide) lucide.createIcons();
      const typeSel  = document.getElementById('new-proj-type');
      const custGrp  = document.getElementById('new-proj-cust-group');
      const custReq  = document.getElementById('new-proj-cust-req');
      if (typeSel && custGrp) {
        const sync = () => {
          const isClient = typeSel.value === 'client';
          custGrp.style.display = isClient ? '' : 'none';
          if (custReq) custReq.style.display = isClient ? '' : 'none';
        };
        typeSel.addEventListener('change', sync);
        sync();
      }
    }, 50);
  },

  // ─── ADD/EDIT TASK STANDARD CRUD MODALS ──────────────────────────

  _showTaskModal(taskId) {
    const isEdit = !!taskId;
    const task = isEdit ? ASMS.Store.getById('tasks', taskId) : {};

    const employees = ASMS.Store.getAll('employees');
    const customers = ASMS.Store.getAll('customers');
    const projects = ASMS.Store.getAll('projects');
    const user = ASMS.Auth.getCurrentUser();

    // Khi tạo task TỪ TRONG một dự án → mặc định điền sẵn dự án + khách hàng của dự án đó
    let ctxProjId = null, ctxCustId = null;
    if (!isEdit && this._currentSidebarFilter && this._currentSidebarFilter.startsWith('project_')) {
      ctxProjId = this._currentSidebarFilter.replace('project_', '');
      const ctxProj = ASMS.Store.getById('projects', ctxProjId);
      if (ctxProj) ctxCustId = ctxProj.customerId || null;
      else ctxProjId = null;
    }
    const effCustId = isEdit ? task.customerId : ctxCustId;
    const effProjId = isEdit ? task.projectId : ctxProjId;

    const categories = ['Kê khai thuế', 'Sổ sách kế toán', 'BCTC', 'Tư vấn thuế', 'Hoàn thuế GTGT', 'Khác'];
    const today = new Date().toISOString().split('T')[0];

    // ── State cho component Người làm (multi-select) & Người theo dõi (subscriber list) ──
    const empById = new Map(employees.map(e => [e.id, e]));
    const _lastName = n => { const s = (n || '').trim(); return s ? s.split(/\s+/).slice(-1)[0] : '?'; };
    let selAssignees = isEdit ? (task.assigneeId ? [task.assigneeId] : []) : [];
    let selFollowers = (task.followers && task.followers.length)
      ? task.followers.slice()
      : (isEdit ? [task.assigneeId, task.approverId].filter(Boolean) : []);

    const content = `
      <form id="task-crud-form">
        <div class="form-row">
          <div class="form-group" style="flex:2;">
            <label class="form-label">Tên công việc <span style="color:red">*</span></label>
            <input type="text" class="form-input" id="crud-task-title" value="${ASMS.Utils.escapeHtml(task.title || '')}" required>
          </div>
          <div class="form-group" style="flex:1;">
            <label class="form-label">Dịch vụ</label>
            <select class="form-select" id="crud-task-service">
              ${categories.map(c => `<option value="${c}" ${task.serviceType === c ? 'selected' : ''}>${c}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Mô tả chi tiết</label>
          <textarea class="form-textarea" id="crud-task-desc" rows="3">${ASMS.Utils.escapeHtml(task.description || '')}</textarea>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Khách hàng</label>
            <select class="form-select" id="crud-task-cust">
              <option value="">Chọn khách hàng</option>
              ${customers.map(c => `<option value="${c.id}" ${effCustId === c.id ? 'selected' : ''}>${ASMS.Utils.escapeHtml(c.companyName || c.name || c.id)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Thuộc Dự án (Lark Space)</label>
            <select class="form-select" id="crud-task-proj">
              <option value="">Không có</option>
              ${projects.map(p => `<option value="${p.id}" ${effProjId === p.id ? 'selected' : ''}>${ASMS.Utils.escapeHtml(p.name)}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Người làm (Assignee) ${!isEdit ? '<span style="font-size:0.7rem;font-weight:400;color:var(--color-text-secondary)">(Chọn nhiều để tạo nhiều task)</span>' : ''}</label>
            <div class="ms-people" id="crud-assignee-box">
              <div class="ms-control" id="crud-assignee-control">
                <span class="ms-chips" id="crud-assignee-chips"></span>
                <input type="text" class="ms-search" id="crud-assignee-search" placeholder="Thêm chủ sở hữu" autocomplete="off">
              </div>
              <div class="ms-dropdown" id="crud-assignee-dd" style="display:none;">
                <div class="ms-options" id="crud-assignee-options"></div>
                <div class="ms-cond">
                  <i data-lucide="check-circle-2" style="width:13px;height:13px;flex-shrink:0;"></i>
                  <span>Nhiệm vụ hoàn thành khi</span>
                  <select id="crud-assignee-cond" class="ms-cond-sel">
                    <option value="any" ${(task.completionCondition || 'any') === 'any' ? 'selected' : ''}>bất kỳ người nào hoàn thành</option>
                    <option value="all" ${task.completionCondition === 'all' ? 'selected' : ''}>tất cả mọi người hoàn thành</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Người duyệt (Approver)</label>
            <select class="form-select" id="crud-task-approver">
              ${employees.map(e => `<option value="${e.id}" ${task.approverId === e.id ? 'selected' : ''}>${ASMS.Utils.escapeHtml(e.fullName)}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label" style="display:flex;align-items:center;gap:5px;">
            <i data-lucide="eye" style="width:13px;height:13px;"></i> Người theo dõi
            <span style="font-weight:400;color:var(--color-text-secondary);font-size:0.78rem;">(mặc định: người làm + người duyệt)</span>
          </label>
          <div class="subs-list" id="crud-followers-list"></div>
          <div class="subs-add-wrap">
            <button type="button" class="subs-add-btn" id="crud-follower-add">
              <i data-lucide="plus" style="width:14px;height:14px;"></i> Thêm người theo dõi
            </button>
            <div class="subs-popover" id="crud-follower-pop" style="display:none;">
              <input type="text" class="ms-search" id="crud-follower-search" placeholder="Tìm người..." autocomplete="off" style="border:none;border-bottom:1px solid var(--color-border);border-radius:0;">
              <div class="ms-options" id="crud-follower-options"></div>
            </div>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Độ ưu tiên</label>
            <select class="form-select" id="crud-task-priority">
              <option value="low" ${task.priority === 'low' ? 'selected' : ''}>Thấp</option>
              <option value="medium" ${(task.priority === 'medium' || !task.priority) ? 'selected' : ''}>Trung bình</option>
              <option value="high" ${task.priority === 'high' ? 'selected' : ''}>Cao</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Trạng thái</label>
            <select class="form-select" id="crud-task-status">
              <option value="pending" ${task.status === 'pending' ? 'selected' : ''}>Chờ làm</option>
              <option value="in_progress" ${task.status === 'in_progress' ? 'selected' : ''}>Đang làm</option>
              <option value="review" ${task.status === 'review' ? 'selected' : ''}>Chờ duyệt</option>
              <option value="completed" ${task.status === 'completed' ? 'selected' : ''}>Hoàn thành</option>
            </select>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Ngày bắt đầu</label>
            <input type="date" class="form-input" id="crud-task-start" value="${task.startDate ? task.startDate.substring(0, 10) : today}">
          </div>
          <div class="form-group">
            <label class="form-label">Hạn chót (Deadline)</label>
            <input type="date" class="form-input" id="crud-task-due" value="${task.dueDate ? task.dueDate.substring(0, 10) : ''}">
          </div>
        </div>

        <div class="form-row">
          <div class="form-group" style="flex: 1">
            <label class="form-label">Lặp lại định kỳ (Recurring)</label>
            <select class="form-select" id="crud-task-recurring" onchange="(function(s){
              var w=document.getElementById('crud-recur-weekly');
              var c=document.getElementById('crud-recur-custom');
              if(w) w.style.display=s.value==='weekly'?'flex':'none';
              if(c) c.style.display=s.value==='custom'?'flex':'none';
            })(this)">
              <option value="none"   ${task.recurring === 'none' || !task.recurring ? 'selected' : ''}>Không lặp lại</option>
              <option value="daily"  ${task.recurring === 'daily'   ? 'selected' : ''}>Hàng ngày</option>
              <option value="weekly" ${task.recurring === 'weekly'  ? 'selected' : ''}>Hàng tuần</option>
              <option value="monthly"${task.recurring === 'monthly' ? 'selected' : ''}>Hàng tháng</option>
              <option value="custom" ${task.recurring === 'custom'  ? 'selected' : ''}>Tùy chỉnh...</option>
            </select>
            <!-- Weekly day picker -->
            <div id="crud-recur-weekly" style="display:${task.recurring==='weekly'?'flex':'none'};gap:4px;flex-wrap:wrap;margin-top:6px;">
              ${[['CN',0],['T2',1],['T3',2],['T4',3],['T5',4],['T6',5],['T7',6]].map(([lbl,v])=>`
                <label class="crud-day-lbl${(task.recurringDays||[]).includes(v)?' active':''}" data-day="${v}"
                  style="display:inline-flex;align-items:center;gap:2px;padding:3px 8px;border:1px solid var(--color-border);border-radius:12px;cursor:pointer;font-size:0.72rem;font-weight:600;transition:all 0.15s;"
                  onclick="this.classList.toggle('active');this.querySelector('input').checked=this.classList.contains('active');this.style.background=this.classList.contains('active')?'var(--color-accent-bg)':'';this.style.borderColor=this.classList.contains('active')?'var(--color-accent)':'var(--color-border)';this.style.color=this.classList.contains('active')?'var(--color-accent)':'';">
                  <input type="checkbox" class="crud-recur-day-cb" value="${v}" ${(task.recurringDays||[]).includes(v)?'checked':''} style="display:none;">${lbl}</label>`).join('')}
            </div>
            <!-- Custom interval -->
            <div id="crud-recur-custom" style="display:${task.recurring==='custom'?'flex':'none'};align-items:center;gap:6px;margin-top:6px;">
              <span style="font-size:0.78rem;color:var(--color-text-secondary);white-space:nowrap;">Mỗi</span>
              <input type="number" id="crud-recur-interval" class="form-input" value="${task.recurringCustomInterval||1}" min="1" max="99" style="width:60px;">
              <select id="crud-recur-unit" class="form-select" style="flex:1;">
                <option value="day"  ${(task.recurringCustomUnit||'day')==='day'  ?'selected':''}>ngày</option>
                <option value="week" ${task.recurringCustomUnit==='week' ?'selected':''}>tuần</option>
                <option value="month"${task.recurringCustomUnit==='month'?'selected':''}>tháng</option>
              </select>
            </div>
          </div>
          <div class="form-group" style="flex: 2; display:flex; gap:10px;">
            <div style="flex:1">
              <label class="form-label">Số giờ ước tính</label>
              <input type="number" class="form-input" id="crud-task-est-hours" value="${task.estimatedHours || 0}" min="0">
            </div>
            <div style="flex:1">
              <label class="form-label">Số giờ thực tế</label>
              <input type="number" class="form-input" id="crud-task-act-hours" value="${task.actualHours || 0}" min="0">
            </div>
          </div>
        </div>
      </form>
    `;

    const modal = ASMS.Utils.createModal({
      title: isEdit ? 'Chỉnh sửa Công việc' : 'Tạo Công việc Mới',
      content,
      onSave: (overlay, hide) => {
        const title = overlay.querySelector('#crud-task-title').value.trim();
        const description = overlay.querySelector('#crud-task-desc').value.trim();
        const serviceType = overlay.querySelector('#crud-task-service').value;
        const customerId = overlay.querySelector('#crud-task-cust').value || null;
        const projectId = overlay.querySelector('#crud-task-proj').value || null;
        const assigneeIds = isEdit
            ? (selAssignees.length ? [selAssignees[0]] : [])
            : selAssignees.slice();
        const completionCondition = overlay.querySelector('#crud-assignee-cond')?.value || 'any';

        const approverId = overlay.querySelector('#crud-task-approver').value;
        const priority = overlay.querySelector('#crud-task-priority').value;
        const status = overlay.querySelector('#crud-task-status').value;
        const recurring = overlay.querySelector('#crud-task-recurring')?.value || 'none';
        const recurringDays = [...(overlay.querySelectorAll('.crud-recur-day-cb:checked')||[])].map(cb=>+cb.value);
        const recurringCustomInterval = parseInt(overlay.querySelector('#crud-recur-interval')?.value)||1;
        const recurringCustomUnit = overlay.querySelector('#crud-recur-unit')?.value || 'day';
        const startDate = overlay.querySelector('#crud-task-start').value || null;
        const dueDate = overlay.querySelector('#crud-task-due').value || null;
        const estimatedHours = parseFloat(overlay.querySelector('#crud-task-est-hours').value) || 0;
        const actualHours = parseFloat(overlay.querySelector('#crud-task-act-hours').value) || 0;
        const followers = selFollowers.slice();

        if (!title) {
          ASMS.Utils.showNotification('Vui lòng nhập tiêu đề công việc', 'warning');
          return;
        }

        if (!isEdit && assigneeIds.length === 0) {
          ASMS.Utils.showNotification('Vui lòng chọn ít nhất 1 Người làm (Assignee) khi tạo mới', 'warning');
          return;
        }

        if (!isEdit) {
          assigneeIds.forEach(assigneeId => {
            const finalFollowers = followers.length > 0 ? followers : [assigneeId, approverId].filter(Boolean);
            const taskData = {
              title, description, serviceType, customerId, projectId, assigneeId, approverId, priority, status,
              completionCondition,
              recurring, recurringDays, recurringCustomInterval, recurringCustomUnit,
              startDate, dueDate, estimatedHours, actualHours, followers: finalFollowers,
              progress: 0, creatorId: user.employeeId,
              history: [{
                id: ASMS.Utils.generateId('HIS'), type: 'create',
                action: '✨ Công việc được tạo',
                detail: `Giao cho: ${employees.find(e=>e.id===assigneeId)?.fullName||'—'} | Hạn: ${dueDate||'—'}`,
                userId: user.id, userName: user.fullName,
                timestamp: new Date().toISOString()
              }]
            };
            const newTask = ASMS.Store.add('tasks', taskData);
            ASMS.ActivityLog.log('Thêm mới công việc', 'task', `CEO/Quản trị tạo công việc mới "${title}"`, newTask.id);
            ASMS.Notify?.notifyAssignment(newTask, user.employeeId);
          });
          ASMS.Utils.showNotification(`Đã khởi tạo ${assigneeIds.length} công việc mới thành công!`, 'success');
        } else {
          const assigneeId = assigneeIds[0];
          const finalFollowers = followers.length > 0 ? followers : [assigneeId, approverId].filter(Boolean);
          const taskData = {
            title, description, serviceType, customerId, projectId, assigneeId, approverId, priority, status,
            completionCondition,
            recurring, recurringDays, recurringCustomInterval, recurringCustomUnit,
            startDate, dueDate, estimatedHours, actualHours, followers: finalFollowers
          };
          const prevTask = ASMS.Store.getById('tasks', taskId);
          ASMS.Store.update('tasks', taskId, taskData);
          if ((prevTask?.assigneeId||'') !== (assigneeId||'') && assigneeId) {
            ASMS.Notify?.notifyAssignment({ ...prevTask, ...taskData, id: taskId }, user.employeeId);
          }
          this._addTaskHistory(taskId, 'Cập nhật thông tin công việc', '', 'edit');
          ASMS.ActivityLog.log('Cập nhật công việc', 'task', `Cập nhật thông tin task "${title}"`, taskId);
          ASMS.Utils.showNotification('Đã cập nhật công việc thành công!', 'success');
        }

        hide();
        this._reRenderPage();
      }
    });

    modal.show();

    // Đổi Dự án trong modal → tự điền lại Khách hàng theo dự án đó (nếu dự án có gắn KH)
    const projSel = document.getElementById('crud-task-proj');
    const custSel = document.getElementById('crud-task-cust');
    if (projSel && custSel) {
      projSel.addEventListener('change', () => {
        const proj = projSel.value ? ASMS.Store.getById('projects', projSel.value) : null;
        if (proj && proj.customerId) custSel.value = proj.customerId;
      });
    }

    // ─── Wiring: Người làm (multi-select) + Người theo dõi (subscriber list) ───
    const approverSel = document.getElementById('crud-task-approver');
    const asgChips    = document.getElementById('crud-assignee-chips');
    const asgSearch   = document.getElementById('crud-assignee-search');
    const asgDD       = document.getElementById('crud-assignee-dd');
    const asgOpts     = document.getElementById('crud-assignee-options');
    const folList     = document.getElementById('crud-followers-list');
    const folAddBtn   = document.getElementById('crud-follower-add');
    const folPop      = document.getElementById('crud-follower-pop');
    const folSearch   = document.getElementById('crud-follower-search');
    const folOpts     = document.getElementById('crud-follower-options');

    // Mặc định người theo dõi gồm cả người duyệt hiện tại (khi tạo mới)
    if (!isEdit && approverSel && approverSel.value && !selFollowers.includes(approverSel.value)) {
      selFollowers.push(approverSel.value);
    }

    const optRowHtml = (e, selected) => `
      <div class="ms-opt${selected ? ' selected' : ''}" data-id="${e.id}">
        ${ASMS.Utils.getAvatarHtml(e.avatar, e.color, 'sm')}
        <span class="ms-opt-name">${ASMS.Utils.escapeHtml(e.fullName)}</span>
        ${e.position ? `<span class="ms-opt-tag">${ASMS.Utils.escapeHtml(e.position)}</span>` : ''}
        ${selected ? '<i data-lucide="check" class="ms-opt-check"></i>' : ''}
      </div>`;

    const renderAsgChips = () => {
      if (!asgChips) return;
      asgChips.innerHTML = selAssignees.map(id => {
        const e = empById.get(id); if (!e) return '';
        return `<span class="ms-chip">${ASMS.Utils.getAvatarHtml(e.avatar, e.color, 'sm')}
          <span>${ASMS.Utils.escapeHtml(_lastName(e.fullName))}</span>
          <i data-lucide="x" class="ms-chip-x" data-id="${id}"></i></span>`;
      }).join('');
      if (window.lucide) lucide.createIcons({ nodes: [asgChips] });
    };
    const renderAsgOpts = (filter = '') => {
      if (!asgOpts) return;
      const f = filter.trim().toLowerCase();
      const list = employees.filter(e => !f || (e.fullName || '').toLowerCase().includes(f));
      asgOpts.innerHTML = list.length
        ? list.map(e => optRowHtml(e, selAssignees.includes(e.id))).join('')
        : '<div class="ms-empty">Không tìm thấy nhân viên</div>';
      if (window.lucide) lucide.createIcons({ nodes: [asgOpts] });
    };
    const renderFollowers = () => {
      if (!folList) return;
      folList.innerHTML = selFollowers.length
        ? selFollowers.map(id => {
            const e = empById.get(id); if (!e) return '';
            return `<div class="subs-row">
              <span class="subs-row-main">${ASMS.Utils.getAvatarHtml(e.avatar, e.color, 'sm')}
                <span>${ASMS.Utils.escapeHtml(e.fullName)}</span></span>
              <button type="button" class="subs-x" data-id="${id}" title="Bỏ theo dõi"><i data-lucide="x" style="width:13px;height:13px;"></i></button>
            </div>`;
          }).join('')
        : '<div class="subs-empty">Chưa có người theo dõi</div>';
      if (window.lucide) lucide.createIcons({ nodes: [folList] });
    };
    const renderFolOpts = (filter = '') => {
      if (!folOpts) return;
      const f = filter.trim().toLowerCase();
      const list = employees.filter(e => !f || (e.fullName || '').toLowerCase().includes(f));
      folOpts.innerHTML = list.length
        ? list.map(e => optRowHtml(e, selFollowers.includes(e.id))).join('')
        : '<div class="ms-empty">Không tìm thấy nhân viên</div>';
      if (window.lucide) lucide.createIcons({ nodes: [folOpts] });
    };

    const toggleAssignee = (id) => {
      const i = selAssignees.indexOf(id);
      if (i >= 0) {
        if (isEdit) return; // sửa: 1 task 1 người làm, không cho bỏ trống
        selAssignees.splice(i, 1);
      } else {
        if (isEdit) selAssignees = [id]; // sửa: chọn người mới thay thế
        else selAssignees.push(id);
        if (!selFollowers.includes(id)) selFollowers.push(id); // tự thêm vào người theo dõi
      }
      renderAsgChips(); renderAsgOpts(asgSearch ? asgSearch.value : ''); renderFollowers();
    };
    const toggleFollower = (id) => {
      const i = selFollowers.indexOf(id);
      if (i >= 0) selFollowers.splice(i, 1); else selFollowers.push(id);
      renderFollowers(); renderFolOpts(folSearch ? folSearch.value : '');
    };

    // — Người làm: mở/đóng dropdown + tìm kiếm + chọn —
    const openAsgDD  = () => { if (asgDD) { renderAsgOpts(asgSearch.value); asgDD.style.display = 'block'; } };
    const closeAsgDD = () => { if (asgDD) asgDD.style.display = 'none'; };
    if (asgSearch) {
      asgSearch.addEventListener('focus', openAsgDD);
      asgSearch.addEventListener('input', () => { renderAsgOpts(asgSearch.value); if (asgDD) asgDD.style.display = 'block'; });
      asgSearch.addEventListener('blur', () => setTimeout(closeAsgDD, 150)); // chờ click option
    }
    if (asgOpts) asgOpts.addEventListener('mousedown', (e) => {
      const row = e.target.closest('.ms-opt'); if (!row) return;
      e.preventDefault(); // giữ focus input để dropdown không đóng
      toggleAssignee(row.dataset.id);
      if (asgSearch) asgSearch.value = '';
      renderAsgOpts('');
    });
    if (asgChips) asgChips.addEventListener('click', (e) => {
      const x = e.target.closest('.ms-chip-x'); if (!x) return;
      toggleAssignee(x.dataset.id);
    });

    // — Người theo dõi: popover thêm —
    const closeFolPop = () => { if (folPop) folPop.style.display = 'none'; };
    if (folAddBtn) folAddBtn.addEventListener('click', () => {
      if (!folPop) return;
      const show = folPop.style.display === 'none';
      folPop.style.display = show ? 'block' : 'none';
      if (show) { renderFolOpts(''); if (folSearch) { folSearch.value = ''; folSearch.focus(); } }
    });
    if (folSearch) {
      folSearch.addEventListener('input', () => renderFolOpts(folSearch.value));
      folSearch.addEventListener('blur', () => setTimeout(closeFolPop, 150));
    }
    if (folOpts) folOpts.addEventListener('mousedown', (e) => {
      const row = e.target.closest('.ms-opt'); if (!row) return;
      e.preventDefault();
      toggleFollower(row.dataset.id);
    });
    if (folList) folList.addEventListener('click', (e) => {
      const x = e.target.closest('.subs-x'); if (!x) return;
      toggleFollower(x.dataset.id);
    });

    // — Đổi người duyệt → đảm bảo họ nằm trong danh sách theo dõi (khi tạo mới) —
    if (approverSel) approverSel.addEventListener('change', () => {
      if (!isEdit && approverSel.value && !selFollowers.includes(approverSel.value)) {
        selFollowers.push(approverSel.value); renderFollowers();
      }
    });

    renderAsgChips(); renderFollowers();
  },

  // ─── PROJECT REPORT MODAL ────────────────────────────────────────

  _showProjectReportModal(projectId) {
    const project   = ASMS.Store.getById('projects', projectId);
    if (!project) return;
    const employees = ASMS.Store.getAll('employees');
    const customers = ASMS.Store.getAll('customers');
    const allTasks  = ASMS.Store.getAll('tasks').filter(t => t.projectId === projectId && !t.parentId);
    const customer  = customers.find(c => c.id === project.customerId);
    const manager   = employees.find(e => e.id === project.managerId);
    const now       = new Date();

    // ── Project KPIs ──────────────────────────────────────────────
    const total      = allTasks.length;
    const completed  = allTasks.filter(t => t.status === 'completed').length;
    const inProgress = allTasks.filter(t => t.status === 'in_progress').length;
    const review     = allTasks.filter(t => t.status === 'review').length;
    const pending    = allTasks.filter(t => t.status === 'pending').length;
    const overdue    = allTasks.filter(t => t.status !== 'completed' && t.dueDate && new Date(t.dueDate) < now).length;
    const progress   = total > 0 ? Math.round(allTasks.reduce((s,t) => s + (t.progress||0), 0) / total) : 0;
    const totalEstH  = allTasks.reduce((s,t) => s + (t.estimatedHours||0), 0);
    const totalActH  = allTasks.reduce((s,t) => s + (t.actualHours||0), 0);
    const onTime     = allTasks.filter(t => { // §2.5: dùng mốc hoàn thành thật, thiếu mốc -> không tính đúng hạn
      if (t.status !== 'completed') return false;
      if (!t.dueDate) return true;
      const cd = this._completionDate(t);
      return cd ? cd <= new Date(t.dueDate) : false;
    }).length;
    const onTimeRate = completed > 0 ? Math.round(onTime/completed*100) : 0;

    // ── Personnel performance ──────────────────────────────────────
    const empStats = {};
    allTasks.forEach(t => {
      const id = t.assigneeId;
      if (!id) return;
      if (!empStats[id]) empStats[id] = { assigned:0, completed:0, inProgress:0, overdue:0, estH:0, actH:0 };
      empStats[id].assigned++;
      if (t.status === 'completed') empStats[id].completed++;
      if (t.status === 'in_progress') empStats[id].inProgress++;
      if (t.status !== 'completed' && t.dueDate && new Date(t.dueDate) < now) empStats[id].overdue++;
      empStats[id].estH += (t.estimatedHours||0);
      empStats[id].actH += (t.actualHours||0);
    });

    const statusBar = (label, count, color) => count > 0 ? `
      <span style="display:inline-flex;align-items:center;gap:4px;padding:3px 8px;background:${color}22;color:${color};border-radius:10px;font-size:0.78rem;font-weight:600;">${label} ${count}</span>` : '';

    const content = `
      <div style="display:flex;flex-direction:column;gap:20px;font-size:0.85rem;">

        <!-- Project header info -->
        <div style="display:flex;gap:16px;padding:16px;background:var(--color-bg-tertiary);border-radius:8px;border:1px solid var(--color-border);flex-wrap:wrap;">
          <div style="flex:1;min-width:180px;">
            <div style="font-size:0.72rem;color:var(--color-text-tertiary);margin-bottom:3px;text-transform:uppercase;font-weight:700;">Khách hàng</div>
            <div style="font-weight:600;">${customer ? ASMS.Utils.escapeHtml(customer.companyName||customer.name) : '—'}</div>
          </div>
          <div style="flex:1;min-width:120px;">
            <div style="font-size:0.72rem;color:var(--color-text-tertiary);margin-bottom:3px;text-transform:uppercase;font-weight:700;">Quản lý</div>
            <div style="font-weight:600;">${manager ? ASMS.Utils.escapeHtml(manager.fullName) : '—'}</div>
          </div>
          <div style="flex:1;min-width:120px;">
            <div style="font-size:0.72rem;color:var(--color-text-tertiary);margin-bottom:3px;text-transform:uppercase;font-weight:700;">Ngày bắt đầu</div>
            <div style="font-weight:600;">${project.startDate ? ASMS.Utils.formatDate(project.startDate) : '—'}</div>
          </div>
          <div style="flex:1;min-width:120px;">
            <div style="font-size:0.72rem;color:var(--color-text-tertiary);margin-bottom:3px;text-transform:uppercase;font-weight:700;">Hạn chót</div>
            <div style="font-weight:600;color:${project.dueDate && new Date(project.dueDate)<now ? 'var(--color-danger)' : 'inherit'}">${project.dueDate ? ASMS.Utils.formatDate(project.dueDate) : '—'}</div>
          </div>
          <div style="flex:1;min-width:120px;">
            <div style="font-size:0.72rem;color:var(--color-text-tertiary);margin-bottom:3px;text-transform:uppercase;font-weight:700;">Trạng thái</div>
            <span class="badge ${project.status==='completed'?'badge--success':'badge--info'}">${project.status==='completed'?'Hoàn thành':'Đang triển khai'}</span>
          </div>
        </div>

        <!-- KPI Cards Row -->
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:12px;">
          ${[
            { val: total,       label: 'Tổng task',      color: '#3b82f6', icon: '📋' },
            { val: completed,   label: 'Hoàn thành',     color: '#22c55e', icon: '✅' },
            { val: inProgress,  label: 'Đang làm',       color: '#f59e0b', icon: '🔄' },
            { val: review,      label: 'Chờ duyệt',      color: '#8b5cf6', icon: '👁' },
            { val: overdue,     label: 'Trễ hạn',        color: '#ef4444', icon: '⚠️' },
            { val: onTimeRate+'%', label: 'Đúng hạn',    color: '#06b6d4', icon: '⏱' },
          ].map(k => `
            <div style="background:var(--color-card-bg);border:1px solid var(--color-border);border-radius:8px;padding:12px 14px;text-align:center;border-top:3px solid ${k.color};">
              <div style="font-size:1.3rem;margin-bottom:2px;">${k.icon}</div>
              <div style="font-size:1.2rem;font-weight:700;color:${k.color};">${k.val}</div>
              <div style="font-size:0.72rem;color:var(--color-text-secondary);">${k.label}</div>
            </div>`).join('')}
        </div>

        <!-- Progress bar overall -->
        <div style="background:var(--color-card-bg);border:1px solid var(--color-border);border-radius:8px;padding:14px 16px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <span style="font-weight:700;font-size:0.85rem;">Tiến độ tổng thể dự án</span>
            <span style="font-weight:700;color:${progress>=80?'var(--color-success)':progress>=50?'var(--color-warning)':'var(--color-danger)'};">${progress}%</span>
          </div>
          <div style="background:var(--color-border);border-radius:6px;height:12px;overflow:hidden;margin-bottom:8px;">
            <div style="height:100%;width:${progress}%;background:${progress>=80?'var(--color-success)':progress>=50?'var(--color-warning)':'var(--color-danger)'};border-radius:6px;transition:width 0.5s;"></div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            ${statusBar('Hoàn thành', completed, '#22c55e')}
            ${statusBar('Đang làm', inProgress, '#f59e0b')}
            ${statusBar('Chờ duyệt', review, '#8b5cf6')}
            ${statusBar('Chờ làm', pending, '#64748b')}
            ${statusBar('Trễ hạn', overdue, '#ef4444')}
          </div>
        </div>

        <!-- Hours -->
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
          <div style="background:var(--color-card-bg);border:1px solid var(--color-border);border-radius:8px;padding:14px 16px;">
            <div style="font-size:0.72rem;color:var(--color-text-tertiary);font-weight:700;margin-bottom:6px;">GIỜ DỰ KIẾN vs THỰC TẾ</div>
            <div style="display:flex;align-items:flex-end;gap:12px;">
              <div><span style="font-size:1.6rem;font-weight:700;color:var(--color-accent);">${totalActH}h</span><div style="font-size:0.72rem;color:var(--color-text-secondary);">Thực tế</div></div>
              <div style="color:var(--color-text-tertiary);padding-bottom:8px;">/</div>
              <div><span style="font-size:1.1rem;font-weight:600;color:var(--color-text-secondary);">${totalEstH}h</span><div style="font-size:0.72rem;color:var(--color-text-secondary);">Dự kiến</div></div>
            </div>
            ${totalEstH > 0 ? `<div style="margin-top:8px;background:var(--color-border);border-radius:4px;height:6px;overflow:hidden;"><div style="height:100%;width:${Math.min(100,Math.round(totalActH/totalEstH*100))}%;background:${totalActH>totalEstH?'var(--color-danger)':'var(--color-accent)'};border-radius:4px;"></div></div>
            <div style="font-size:0.7rem;color:var(--color-text-tertiary);margin-top:3px;">${Math.round(totalActH/totalEstH*100)}% so với kế hoạch</div>` : ''}
          </div>
          <div style="background:var(--color-card-bg);border:1px solid var(--color-border);border-radius:8px;padding:14px 16px;">
            <div style="font-size:0.72rem;color:var(--color-text-tertiary);font-weight:700;margin-bottom:6px;">TỈ LỆ HOÀN THÀNH ĐÚNG HẠN</div>
            <div style="font-size:2rem;font-weight:700;color:${onTimeRate>=80?'var(--color-success)':onTimeRate>=60?'var(--color-warning)':'var(--color-danger)'};">${onTimeRate}%</div>
            <div style="font-size:0.75rem;color:var(--color-text-secondary);">${onTime}/${completed} task hoàn thành đúng hạn</div>
            ${completed>0?`<div style="margin-top:8px;background:var(--color-border);border-radius:4px;height:6px;overflow:hidden;"><div style="height:100%;width:${onTimeRate}%;background:${onTimeRate>=80?'var(--color-success)':onTimeRate>=60?'var(--color-warning)':'var(--color-danger)'};border-radius:4px;"></div></div>`:''}
          </div>
        </div>

        <!-- Personnel Performance Table -->
        <div style="background:var(--color-card-bg);border:1px solid var(--color-border);border-radius:8px;overflow:hidden;">
          <div style="padding:12px 16px;border-bottom:1px solid var(--color-border);display:flex;align-items:center;gap:8px;">
            <i data-lucide="users" style="width:16px;height:16px;color:var(--color-accent);"></i>
            <span style="font-weight:700;">Hiệu suất nhân sự trong dự án</span>
          </div>
          <div style="overflow-x:auto;">
            <table style="width:100%;border-collapse:collapse;font-size:0.8rem;">
              <thead>
                <tr style="background:var(--color-bg-tertiary);color:var(--color-text-secondary);font-size:0.75rem;text-transform:uppercase;">
                  <th style="padding:10px 14px;text-align:left;font-weight:700;">Nhân sự</th>
                  <th style="padding:10px 14px;text-align:center;">Task giao</th>
                  <th style="padding:10px 14px;text-align:center;">Hoàn thành</th>
                  <th style="padding:10px 14px;text-align:center;">Đang làm</th>
                  <th style="padding:10px 14px;text-align:center;color:var(--color-danger);">Trễ hạn</th>
                  <th style="padding:10px 14px;text-align:center;">Giờ TT/DK</th>
                  <th style="padding:10px 14px;text-align:center;">Hoàn thành %</th>
                  <th style="padding:10px 14px;text-align:left;">Hiệu suất</th>
                </tr>
              </thead>
              <tbody>
                ${Object.entries(empStats).length === 0 ? `
                  <tr><td colspan="8" style="padding:20px;text-align:center;color:var(--color-text-tertiary);">Chưa có nhân sự được giao task trong dự án này</td></tr>
                ` : Object.entries(empStats).sort((a,b) => b[1].completed - a[1].completed).map(([empId, s]) => {
                  const emp = employees.find(e => e.id === empId);
                  if (!emp) return '';
                  const pct = s.assigned > 0 ? Math.round(s.completed/s.assigned*100) : 0;
                  const efficiency = pct >= 80 ? { label:'Tốt', color:'#22c55e', bar:pct }
                                   : pct >= 50 ? { label:'Trung bình', color:'#f59e0b', bar:pct }
                                   : { label:'Cần cải thiện', color:'#ef4444', bar:pct };
                  return `
                    <tr style="border-top:1px solid var(--color-border-light);">
                      <td style="padding:10px 14px;">
                        <div style="display:flex;align-items:center;gap:8px;">
                          ${ASMS.Utils.getAvatarHtml(emp.avatar||emp.fullName.slice(0,2), emp.color||'#3b82f6', 'sm')}
                          <div>
                            <div style="font-weight:600;">${ASMS.Utils.escapeHtml(emp.fullName)}</div>
                            <div style="font-size:0.7rem;color:var(--color-text-tertiary);">${emp.position||emp.role||''}</div>
                          </div>
                        </div>
                      </td>
                      <td style="padding:10px 14px;text-align:center;font-weight:700;">${s.assigned}</td>
                      <td style="padding:10px 14px;text-align:center;color:var(--color-success);font-weight:700;">${s.completed}</td>
                      <td style="padding:10px 14px;text-align:center;color:var(--color-warning);">${s.inProgress}</td>
                      <td style="padding:10px 14px;text-align:center;color:${s.overdue>0?'var(--color-danger)':'inherit'};font-weight:${s.overdue>0?'700':'400'};">${s.overdue||'—'}</td>
                      <td style="padding:10px 14px;text-align:center;font-size:0.78rem;">${s.actH}h / ${s.estH}h</td>
                      <td style="padding:10px 14px;text-align:center;">
                        <div style="display:flex;align-items:center;gap:6px;justify-content:center;">
                          <div style="width:50px;background:var(--color-border);border-radius:4px;height:6px;overflow:hidden;">
                            <div style="height:100%;width:${pct}%;background:${efficiency.color};border-radius:4px;"></div>
                          </div>
                          <span style="font-weight:700;color:${efficiency.color};">${pct}%</span>
                        </div>
                      </td>
                      <td style="padding:10px 14px;">
                        <span style="padding:3px 8px;border-radius:10px;background:${efficiency.color}22;color:${efficiency.color};font-size:0.72rem;font-weight:700;">${efficiency.label}</span>
                      </td>
                    </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Task list summary -->
        <div style="background:var(--color-card-bg);border:1px solid var(--color-border);border-radius:8px;overflow:hidden;">
          <div style="padding:12px 16px;border-bottom:1px solid var(--color-border);font-weight:700;display:flex;align-items:center;gap:8px;">
            <i data-lucide="list" style="width:16px;height:16px;color:var(--color-accent);"></i>
            Danh sách công việc trong dự án
          </div>
          <div style="overflow-x:auto;max-height:250px;overflow-y:auto;">
            <table style="width:100%;border-collapse:collapse;font-size:0.78rem;">
              <thead style="position:sticky;top:0;background:var(--color-bg-tertiary);z-index:1;">
                <tr style="color:var(--color-text-secondary);text-transform:uppercase;font-size:0.72rem;">
                  <th style="padding:8px 12px;text-align:left;font-weight:700;">Công việc</th>
                  <th style="padding:8px 12px;text-align:left;">Người làm</th>
                  <th style="padding:8px 12px;text-align:center;">Trạng thái</th>
                  <th style="padding:8px 12px;text-align:center;">Tiến độ</th>
                  <th style="padding:8px 12px;text-align:center;">Hạn chót</th>
                </tr>
              </thead>
              <tbody>
                ${allTasks.length === 0 ? `<tr><td colspan="5" style="padding:16px;text-align:center;color:var(--color-text-tertiary);">Chưa có công việc nào</td></tr>` :
                  allTasks.sort((a,b) => {
                    const ord = {in_progress:0,review:1,pending:2,completed:3};
                    return (ord[a.status]??9) - (ord[b.status]??9);
                  }).map(t => {
                    const emp = employees.find(e => e.id === t.assigneeId);
                    const isOverdue = t.status !== 'completed' && t.dueDate && new Date(t.dueDate) < now;
                    const stMap = {pending:{l:'Chờ làm',c:'#64748b'},in_progress:{l:'Đang làm',c:'#f59e0b'},review:{l:'Chờ duyệt',c:'#8b5cf6'},completed:{l:'Hoàn thành',c:'#22c55e'}};
                    const st = stMap[t.status] || {l:t.status,c:'#64748b'};
                    return `
                      <tr style="border-top:1px solid var(--color-border-light);">
                        <td style="padding:8px 12px;font-weight:600;max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${ASMS.Utils.escapeHtml(t.title)}</td>
                        <td style="padding:8px 12px;color:var(--color-text-secondary);">${emp ? ASMS.Utils.escapeHtml(emp.fullName.split(' ').pop()) : '—'}</td>
                        <td style="padding:8px 12px;text-align:center;"><span style="padding:2px 7px;border-radius:8px;background:${st.c}22;color:${st.c};font-size:0.7rem;font-weight:700;">${st.l}</span></td>
                        <td style="padding:8px 12px;text-align:center;">
                          <div style="display:flex;align-items:center;gap:5px;justify-content:center;">
                            <div style="width:40px;background:var(--color-border);border-radius:3px;height:5px;overflow:hidden;"><div style="height:100%;width:${t.progress||0}%;background:${st.c};border-radius:3px;"></div></div>
                            <span style="font-size:0.72rem;">${t.progress||0}%</span>
                          </div>
                        </td>
                        <td style="padding:8px 12px;text-align:center;font-size:0.75rem;color:${isOverdue?'var(--color-danger)':'inherit'};font-weight:${isOverdue?'700':'400'};">${t.dueDate ? ASMS.Utils.formatDate(t.dueDate) : '—'}</td>
                      </tr>`;
                  }).join('')}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    `;

    ASMS.Utils.createModal({
      title: `📊 Báo cáo dự án: ${project.name}`,
      content,
      size: 'xl',
      hideFooter: true,
    }).show();
  },

  async _deleteTask(taskId) {
    const task = ASMS.Store.getById('tasks', taskId);
    if (!task) return;
    if (!ASMS.Auth.canDo('delete_task')) { ASMS.Utils.showNotification('Bạn không có quyền xóa công việc.', 'error'); return; }

    const confirmed = await ASMS.Utils.showConfirm(
      `Bạn có thực sự muốn xóa công việc "${task.title}" không? Tác vụ này cũng sẽ xóa sạch các công việc con bên trong!`,
      null,
      { cancelLabel: 'Hủy', okLabel: 'Xóa', okClass: 'btn--danger' }
    );
    if (!confirmed) return;

    if (!ASMS.Store.remove('tasks', taskId)) return; // bị chặn quyền -> Store đã báo lỗi
    ASMS.ActivityLog.log('Xóa công việc', 'task', `Xóa vĩnh viễn công việc "${task.title}"`, taskId);
    ASMS.Utils.showNotification('Đã xóa công việc thành công', 'success');
    this._reRenderPage();
  },

  // ─── EXCEL EXPORT ───────────────────────────────────────────────

  _exportTasksToExcel() {
    const tasks = this._getFilteredTasks();
    const employees = ASMS.Store.getAll('employees');
    const customers = ASMS.Store.getAll('customers');
    const projects = ASMS.Store.getAll('projects');

    const getEmpName = (id) => { const e = employees.find(e => e.id === id); return e ? e.fullName : ''; };
    const getCustName = (id) => { const c = customers.find(c => c.id === id); return c ? (c.companyName||c.name) : ''; };
    const getProjName = (id) => { const p = projects.find(p => p.id === id); return p ? p.name : ''; };

    const exportData = tasks.map(t => ({
      'Mã công việc': t.id,
      'Tiêu đề': t.title,
      'Dự án': getProjName(t.projectId),
      'Khách hàng': getCustName(t.customerId),
      'Phụ trách': getEmpName(t.assigneeId),
      'Người duyệt': getEmpName(t.approverId),
      'Độ ưu tiên': t.priority === 'high' ? 'Cao' : t.priority === 'medium' ? 'Trung bình' : 'Thấp',
      'Trạng thái': t.status === 'completed' ? 'Hoàn thành' : t.status === 'review' ? 'Chờ duyệt' : t.status === 'in_progress' ? 'Đang làm' : 'Chờ làm',
      'Tiến độ (%)': t.progress || 0,
      'Ngày bắt đầu': t.startDate || '',
      'Hạn chót': t.dueDate || '',
      'Giờ dự kiến': t.estimatedHours || 0,
      'Giờ thực tế': t.actualHours || 0,
      'Ghi chú': t.notes || ''
    }));

    const columns = [
      { header: 'Mã công việc', key: 'Mã công việc', width: 15 },
      { header: 'Tiêu đề', key: 'Tiêu đề', width: 30 },
      { header: 'Dự án', key: 'Dự án', width: 25 },
      { header: 'Khách hàng', key: 'Khách hàng', width: 25 },
      { header: 'Phụ trách', key: 'Phụ trách', width: 20 },
      { header: 'Người duyệt', key: 'Người duyệt', width: 20 },
      { header: 'Độ ưu tiên', key: 'Độ ưu tiên', width: 12 },
      { header: 'Trạng thái', key: 'Trạng thái', width: 15 },
      { header: 'Tiến độ (%)', key: 'Tiến độ (%)', width: 12 },
      { header: 'Ngày bắt đầu', key: 'Ngày bắt đầu', width: 15 },
      { header: 'Hạn chót', key: 'Hạn chót', width: 15 },
      { header: 'Giờ dự kiến', key: 'Giờ dự kiến', width: 12 },
      { header: 'Giờ thực tế', key: 'Giờ thực tế', width: 12 },
      { header: 'Ghi chú', key: 'Ghi chú', width: 30 }
    ];

    ASMS.Utils.exportToExcel(exportData, columns, 'LarkTask_BaoCao_CongViec');
    ASMS.ActivityLog.log('Xuất báo cáo Excel công việc', 'task', `Xuất danh sách ${exportData.length} công việc ra file Excel.`);
    ASMS.Utils.showNotification('Đã xuất báo cáo công việc ra Excel thành công!', 'success');
  },

  // ─── GANTT CHART VIEW ───────────────────────────────────────────
  _renderGanttView() {
    const tasks = this._getFilteredTasks();
    if (tasks.length === 0) {
      return `
        <div class="empty-state" style="padding:50px 20px;text-align:center;background:var(--color-card-bg);border-radius:8px;">
          <div class="empty-state__icon" style="font-size:2.5rem;margin-bottom:12px;">📊</div>
          <div class="empty-state__title" style="font-size:1.1rem;font-weight:600;margin-bottom:8px;">Không có công việc hiển thị trên Gantt</div>
          <div class="empty-state__text" style="color:var(--color-text-secondary);font-size:0.85rem;">Không tìm thấy công việc nào thỏa mãn bộ lọc hiện tại để vẽ biểu đồ tiến độ.</div>
        </div>
      `;
    }

    const employees = ASMS.Store.getAll('employees');
    const projects = ASMS.Store.getAll('projects');

    // Calculate time bounds
    let minTime = Infinity;
    let maxTime = -Infinity;

    const processedTasks = tasks.map(t => {
      let start = t.startDate ? new Date(t.startDate) : null;
      let due = t.dueDate ? new Date(t.dueDate) : null;

      if (!start && !due) {
        start = new Date();
        due = new Date();
        due.setDate(due.getDate() + 4);
      } else if (!start) {
        start = new Date(due);
        start.setDate(start.getDate() - 4);
      } else if (!due) {
        due = new Date(start);
        due.setDate(due.getDate() + 4);
      }

      start.setHours(0, 0, 0, 0);
      due.setHours(0, 0, 0, 0);

      if (start.getTime() < minTime) minTime = start.getTime();
      if (due.getTime() > maxTime) maxTime = due.getTime();

      return {
        ...t,
        start,
        due
      };
    });

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Limit Gantt display window
    let startGantt = new Date(minTime === Infinity ? today.getTime() - 4 * 86400000 : minTime - 2 * 86400000);
    let endGantt = new Date(maxTime === -Infinity ? today.getTime() + 15 * 86400000 : maxTime + 4 * 86400000);

    // Keep minimum range of 14 days
    const diffDays = Math.ceil((endGantt - startGantt) / 86400000);
    if (diffDays < 14) {
      endGantt.setDate(endGantt.getDate() + (14 - diffDays));
    }

    // Build timeline dates array
    const dates = [];
    let curr = new Date(startGantt);
    while (curr <= endGantt) {
      dates.push(new Date(curr));
      curr.setDate(curr.getDate() + 1);
    }

    const colWidth = 50; // px per day
    const leftPaneWidth = 260; // px for tasks info
    const timelineWidth = dates.length * colWidth;

    // Build today overlay line
    let todayIndicatorHtml = '';
    const todayOffset = Math.round((today - startGantt) / 86400000);
    if (todayOffset >= 0 && todayOffset < dates.length) {
      const todayLeft = todayOffset * colWidth + colWidth / 2;
      todayIndicatorHtml = `
        <div class="gantt-today-line" style="position:absolute; left:${todayLeft}px; top:0; bottom:0; width:2px; background:var(--color-danger); z-index:8; pointer-events:none;" title="Hôm nay">
          <span style="position:sticky; top:40px; background:var(--color-danger); color:white; font-size:0.65rem; font-weight:700; padding:2px 6px; border-radius:3px; white-space:nowrap; margin-left:-25px; box-shadow:0 2px 4px rgba(0,0,0,0.2);">Hôm nay</span>
        </div>
      `;
    }

    const priorityColors = { high: '#f85149', medium: '#d29922', low: '#58a6ff' };
    const statusColors = {
      completed: '#22c55e',
      review: '#f59e0b',
      in_progress: '#3b82f6',
      pending: '#94a3b8',
      overdue: '#ef4444'
    };

    return `
      <div class="gantt-wrapper" data-start-gantt="${startGantt.getTime()}" data-col-width="${colWidth}" style="background:var(--color-card-bg); border:1px solid var(--color-border); border-radius:8px; overflow:hidden; display:flex; flex-direction:column; height:calc(100vh - 230px); font-size:0.8rem; color:var(--color-text);">

        <!-- Header Controls / Legend -->
        <div class="gantt-legend" style="padding:10px 15px; background:var(--color-bg-tertiary); border-bottom:1px solid var(--color-border); display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
          <div style="font-weight:600; display:flex; align-items:center; gap:6px;">
            <i data-lucide="milestone" style="width:16px;height:16px;color:var(--color-accent);"></i> LƯỢC ĐỒ TIẾN ĐỘ THỜI GIAN (GANTT CHART)
          </div>
          <div style="display:flex; gap:12px; align-items:center; font-size:0.75rem; color:var(--color-text-secondary);">
            <span style="display:flex; align-items:center; gap:4px;"><span style="display:inline-block; width:12px; height:12px; background:${statusColors.pending}; border-radius:3px;"></span> Chờ làm</span>
            <span style="display:flex; align-items:center; gap:4px;"><span style="display:inline-block; width:12px; height:12px; background:${statusColors.in_progress}; border-radius:3px;"></span> Đang làm</span>
            <span style="display:flex; align-items:center; gap:4px;"><span style="display:inline-block; width:12px; height:12px; background:${statusColors.review}; border-radius:3px;"></span> Chờ duyệt</span>
            <span style="display:flex; align-items:center; gap:4px;"><span style="display:inline-block; width:12px; height:12px; background:${statusColors.completed}; border-radius:3px;"></span> Hoàn thành</span>
            <span style="display:flex; align-items:center; gap:4px;"><span style="display:inline-block; width:12px; height:12px; background:var(--color-danger); border-radius:3px;"></span> Trễ hạn</span>
          </div>
        </div>

        <!-- Scrollable chart grid -->
        <div class="gantt-scrollable" style="flex:1; overflow:auto; display:flex; position:relative;">
          
          <!-- LEFT SIDEBAR (STICKY TASK LIST) -->
          <div class="gantt-tasks-pane" style="width:${leftPaneWidth}px; min-width:${leftPaneWidth}px; position:sticky; left:0; z-index:10; background:var(--color-card-bg); border-right:2px solid var(--color-border); box-shadow:5px 0 10px rgba(0,0,0,0.05); display:flex; flex-direction:column;">
            
            <!-- Sticky header corner -->
            <div style="height:50px; background:var(--color-bg-tertiary); border-bottom:1px solid var(--color-border); padding:10px 15px; display:flex; align-items:center; font-weight:700; color:var(--color-text-secondary); font-size:0.75rem;">
              TÊN CÔNG VIỆC / DỰ ÁN
            </div>
            
            <!-- Task titles rows -->
            <div style="flex:1; display:flex; flex-direction:column;">
              ${processedTasks.map(t => {
                const proj = projects.find(p => p.id === t.projectId);
                return `
                  <div class="gantt-task-row-name" style="height:55px; border-bottom:1px solid var(--color-border-light); padding:8px 15px; display:flex; flex-direction:column; justify-content:center; gap:3px; background:var(--color-card-bg);">
                    <div style="font-weight:600; text-overflow:ellipsis; overflow:hidden; white-space:nowrap;">
                      <a href="#" class="task-link-view" data-id="${t.id}" style="color:var(--color-text); text-decoration:none;" title="Xem chi tiết công việc">
                        <code>${t.id}</code> ${ASMS.Utils.escapeHtml(t.title)}
                      </a>
                    </div>
                    <div style="font-size:0.7rem; color:var(--color-text-tertiary); display:flex; justify-content:space-between; align-items:center;">
                      <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:140px;">
                        📁 ${proj ? ASMS.Utils.escapeHtml(proj.name) : 'Hợp đồng vãng lai'}
                      </span>
                      <span>${t.progress}%</span>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>

          </div>

          <!-- RIGHT SIDEBAR (SCROLLABLE TIMELINE & BARS) -->
          <div class="gantt-timeline-pane" style="flex:1; width:${timelineWidth}px; min-width:${timelineWidth}px; display:flex; flex-direction:column; position:relative;">
            
            <!-- Today line indicator layer -->
            ${todayIndicatorHtml}

            <!-- Timeline Day Headers -->
            <div style="height:50px; background:var(--color-bg-tertiary); border-bottom:1px solid var(--color-border); display:flex; position:sticky; top:0; z-index:5;">
              ${dates.map(d => {
                const isWknd = d.getDay() === 0 || d.getDay() === 6;
                const isTdy = d.getTime() === today.getTime();
                const dayNum = String(d.getDate()).padStart(2, '0');
                const monNum = String(d.getMonth() + 1).padStart(2, '0');
                return `
                  <div style="width:${colWidth}px; min-width:${colWidth}px; border-right:1px solid var(--color-border-light); display:flex; flex-direction:column; align-items:center; justify-content:center; font-size:0.65rem; background:${isTdy ? 'rgba(248,81,73,0.1)' : isWknd ? 'rgba(0,0,0,0.04)' : 'transparent'}; font-weight:${isTdy ? 'bold' : '500'}; color:${isTdy ? 'var(--color-danger)' : isWknd ? 'var(--color-text-secondary)' : 'var(--color-text)'}">
                    <div>Th${monNum}</div>
                    <div style="font-size:0.8rem; font-weight:700;">${dayNum}</div>
                  </div>
                `;
              }).join('')}
            </div>

            <!-- Task timeline bars grid -->
            <div style="flex:1; display:flex; flex-direction:column; position:relative; background-image: repeating-linear-gradient(to right, transparent, transparent ${colWidth - 1}px, var(--color-border-light) ${colWidth - 1}px, var(--color-border-light) ${colWidth}px); background-size:${colWidth}px 100%;">
              ${processedTasks.map(t => {
                const isOverdue = t.status !== 'completed' && t.due < today;
                
                // Color bar
                const barColor = isOverdue ? statusColors.overdue : (statusColors[t.status] || '#94a3b8');

                // Calculate horizontal position
                const startOffset = Math.ceil((t.start - startGantt) / 86400000);
                const duration = Math.ceil((t.due - t.start) / 86400000) + 1;

                const leftPos = startOffset * colWidth;
                const widthPos = duration * colWidth;

                const emp = employees.find(e => e.id === t.assigneeId);

                return `
                  <div style="height:55px; border-bottom:1px solid var(--color-border-light); position:relative; display:flex; align-items:center; width:100%;">
                    
                    <!-- Gantt bar (draggable) -->
                    <div class="gantt-bar" data-id="${t.id}" style="position:absolute; left:${leftPos}px; width:${widthPos}px; height:32px; background:${barColor}; border-radius:6px; cursor:grab; display:flex; align-items:center; padding:0 8px; color:white; overflow:hidden; box-shadow:0 3px 6px rgba(0,0,0,0.12); border:1px solid rgba(0,0,0,0.1); user-select:none;" title="${ASMS.Utils.escapeHtml(t.title)} (Từ ${ASMS.Utils.formatDate(t.start)} đến ${ASMS.Utils.formatDate(t.due)})">
                      <!-- Left resize handle -->
                      <div class="gantt-resize-handle gantt-resize-left" style="position:absolute;left:0;top:0;bottom:0;width:8px;cursor:ew-resize;z-index:4;border-radius:6px 0 0 6px;"></div>
                      <!-- Progress filler -->
                      <div style="position:absolute; left:0; top:0; bottom:0; width:${t.progress || 0}%; background:rgba(255,255,255,0.2); pointer-events:none;"></div>
                      <!-- Text -->
                      <div style="z-index:2; font-size:0.75rem; font-weight:700; display:flex; align-items:center; gap:6px; width:100%; white-space:nowrap; text-shadow:0 1px 2px rgba(0,0,0,0.3); overflow:hidden; pointer-events:none;">
                        ${ASMS.Utils.getAvatarHtml(emp ? emp.avatar : '?', emp ? emp.color : '#94a3b8', 'sm')}
                        <span style="overflow:hidden; text-overflow:ellipsis;">${t.progress}% - ${ASMS.Utils.escapeHtml(t.title)}</span>
                      </div>
                      <!-- Right resize handle -->
                      <div class="gantt-resize-handle gantt-resize-right" style="position:absolute;right:0;top:0;bottom:0;width:8px;cursor:ew-resize;z-index:4;border-radius:0 6px 6px 0;"></div>
                    </div>

                  </div>
                `;
              }).join('')}
            </div>

          </div>

        </div>
      </div>
    `;
  },

  // ─── GANTT DRAG & DROP ───────────────────────────────────────────

  _initGanttDrag() {
    // Cleanup previous listeners to avoid stacking
    if (this._ganttDragCleanup) { this._ganttDragCleanup(); this._ganttDragCleanup = null; }

    const wrapper = document.querySelector('.gantt-wrapper[data-start-gantt]');
    if (!wrapper) return;

    const colWidth  = parseInt(wrapper.dataset.colWidth) || 50;
    const startGantt = new Date(parseInt(wrapper.dataset.startGantt));

    const toDateStr  = d => d.toISOString().split('T')[0];
    const dateFromPx = px => new Date(startGantt.getTime() + Math.round(px / colWidth) * 86400000);

    let drag = null;

    const onBarMouseDown = (e) => {
      if (e.button !== 0) return;
      const bar = e.target.closest('.gantt-bar');
      if (!bar) return;
      e.preventDefault();
      e.stopPropagation();

      const isLeft  = e.target.classList.contains('gantt-resize-left');
      const isRight = e.target.classList.contains('gantt-resize-right');

      drag = {
        type:       isLeft ? 'resize-left' : isRight ? 'resize-right' : 'move',
        taskId:     bar.dataset.id,
        bar,
        startX:     e.clientX,
        origLeft:   parseFloat(bar.style.left)  || 0,
        origWidth:  parseFloat(bar.style.width) || colWidth,
        moved:      false,
      };

      bar.style.transition = 'none';
      bar.style.opacity    = '0.8';
      document.body.style.userSelect = 'none';
      document.body.style.cursor = isLeft || isRight ? 'ew-resize' : 'grabbing';
    };

    const onMouseMove = (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.startX;
      if (Math.abs(dx) > 4) drag.moved = true;
      const snap = Math.round(dx / colWidth) * colWidth;

      if (drag.type === 'move') {
        drag.bar.style.left = Math.max(0, drag.origLeft + snap) + 'px';
      } else if (drag.type === 'resize-right') {
        drag.bar.style.width = Math.max(colWidth, drag.origWidth + snap) + 'px';
      } else {
        const newW = drag.origWidth - snap;
        if (newW >= colWidth) {
          drag.bar.style.left  = (drag.origLeft + snap) + 'px';
          drag.bar.style.width = newW + 'px';
        }
      }
    };

    const onMouseUp = (e) => {
      if (!drag) return;
      const { type, taskId, bar, origLeft, origWidth, moved } = drag;
      drag = null;

      bar.style.opacity = '';
      document.body.style.userSelect = '';
      document.body.style.cursor     = '';

      if (!moved) {
        // Treat as click → open slide panel
        this._modalIsChanged = false;
        this._openSlidePanel(taskId);
        return;
      }

      const newLeft  = parseFloat(bar.style.left);
      const newWidth = parseFloat(bar.style.width);

      const newStart = dateFromPx(newLeft);
      const newDue   = dateFromPx(newLeft + newWidth - colWidth);

      if (newStart > newDue) return this._reRenderPage();

      ASMS.Store.update('tasks', taskId, {
        startDate: toDateStr(newStart),
        dueDate:   toDateStr(newDue),
      });
      if (ASMS.ActivityLog) {
        ASMS.ActivityLog.log('task', taskId, 'Cập nhật thời gian (Gantt)',
          `${toDateStr(newStart)} → ${toDateStr(newDue)}`, 'edit');
      }
      ASMS.Utils.showNotification('Đã cập nhật thời gian', 'success');
      this._reRenderPage();
    };

    document.querySelectorAll('.gantt-bar').forEach(bar => {
      bar.addEventListener('mousedown', onBarMouseDown);
    });
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);

    this._ganttDragCleanup = () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };
  },

  // ─── PROJECT EXCEL TEMPLATE / IMPORT / EXPORT ───────────────────

  _downloadProjectExcelTemplate(projId) {
    if (!window.XLSX) { ASMS.Utils.showNotification('Thư viện Excel chưa được tải', 'error'); return; }

    const project   = ASMS.Store.getById('projects', projId);
    const sections  = ASMS.Store.query('sections', s => s.projectId === projId).sort((a,b) => a.order - b.order);
    const allTasks  = ASMS.Store.query('tasks', t => t.projectId === projId && !t.parentId);
    const employees = ASMS.Store.getAll('employees');
    const customers = ASMS.Store.getAll('customers');

    const getEmpName = id => { const e = employees.find(e => e.id === id); return e ? e.fullName : ''; };
    const getCustName = id => { const c = customers.find(c => c.id === id); return c ? (c.companyName||c.name) : ''; };
    const getSectionName = id => { const s = sections.find(s => s.id === id); return s ? s.name : ''; };
    const prMap = { high: 'Cao', medium: 'Trung bình', low: 'Thấp' };
    const stMap = { pending: 'Chờ làm', in_progress: 'Đang làm', review: 'Chờ duyệt', completed: 'Hoàn thành' };

    // ── Sheet 1: Hướng dẫn ──
    const guide = [
      ['HƯỚNG DẪN NHẬP LIỆU CÔNG VIỆC DỰ ÁN'],
      [''],
      ['Dự án:', project ? project.name : ''],
      [''],
      ['Quy tắc nhập liệu:'],
      ['1. Cột "Nhóm" — tên nhóm/section (ví dụ: Chuẩn bị hồ sơ). Để trống = Chưa phân nhóm.'],
      ['2. Cột "Tên công việc" — BẮT BUỘC, không được để trống.'],
      ['3. Ưu tiên — nhập: Cao / Trung bình / Thấp (phân biệt hoa/thường).'],
      ['4. Trạng thái — nhập: Chờ làm / Đang làm / Chờ duyệt / Hoàn thành.'],
      ['5. Ngày — định dạng yyyy-mm-dd (ví dụ: 2026-06-15).'],
      ['6. Người phụ trách / Người duyệt — nhập tên nhân viên (tìm gần đúng).'],
      ['7. Tiến độ — số 0–100 (%).'],
      [''],
      ['Nhân viên hiện có:'],
      ...employees.map(e => ['  • ' + e.fullName]),
      [''],
      ['Nhóm hiện có trong dự án:'],
      ...sections.map(s => ['  • ' + s.name]),
    ];
    const wsGuide = XLSX.utils.aoa_to_sheet(guide);
    wsGuide['!cols'] = [{ wch: 80 }];

    // ── Sheet 2: Dữ liệu ──
    const headers = [
      'Nhóm',
      'Tên công việc (*)',
      'Mô tả',
      'Khách hàng',
      'Người phụ trách',
      'Người duyệt',
      'Ưu tiên',
      'Trạng thái',
      'Ngày bắt đầu (yyyy-mm-dd)',
      'Hạn chót (yyyy-mm-dd)',
      'Tiến độ (%)',
      'Giờ dự kiến',
    ];

    // Export existing tasks as data (or sample if empty)
    let dataRows = [];
    if (allTasks.length > 0) {
      dataRows = allTasks.map(t => [
        getSectionName(t.sectionId),
        t.title,
        t.description || '',
        getCustName(t.customerId),
        getEmpName(t.assigneeId),
        getEmpName(t.approverId),
        prMap[t.priority] || 'Trung bình',
        stMap[t.status] || 'Chờ làm',
        t.startDate || '',
        t.dueDate || '',
        t.progress || 0,
        t.estimatedHours || 0,
      ]);
    } else {
      // Sample rows
      dataRows = [
        ['Chuẩn bị hồ sơ', 'Thu thập hóa đơn đầu vào tháng 5', 'Thu thập từ email + phần mềm kế toán', project ? getCustName(project.customerId) : '', '', '', 'Trung bình', 'Chờ làm', '2026-06-01', '2026-06-05', 0, 4],
        ['Chuẩn bị hồ sơ', 'Đối chiếu số liệu ngân hàng', '', project ? getCustName(project.customerId) : '', '', '', 'Cao', 'Chờ làm', '2026-06-01', '2026-06-06', 0, 3],
        ['Kê khai & Nộp thuế', 'Lập tờ khai GTGT tháng 5', 'Kê khai trên phần mềm HTKK', project ? getCustName(project.customerId) : '', '', '', 'Cao', 'Chờ làm', '2026-06-07', '2026-06-15', 0, 5],
        ['Kê khai & Nộp thuế', 'Nộp thuế GTGT', '', project ? getCustName(project.customerId) : '', '', '', 'Cao', 'Chờ làm', '2026-06-15', '2026-06-20', 0, 1],
        ['Đối soát & Hoàn thiện', 'Kiểm tra lại hồ sơ trước khi lưu', '', project ? getCustName(project.customerId) : '', '', '', 'Trung bình', 'Chờ làm', '2026-06-20', '2026-06-22', 0, 2],
      ];
    }

    const wsData = XLSX.utils.aoa_to_sheet([headers, ...dataRows]);

    // Style header row (bold + background)
    const range = XLSX.utils.decode_range(wsData['!ref']);
    for (let c = range.s.c; c <= range.e.c; c++) {
      const cell = wsData[XLSX.utils.encode_cell({ r: 0, c })];
      if (cell) cell.s = { font: { bold: true }, fill: { fgColor: { rgb: 'D6E4F0' } } };
    }

    // Column widths
    wsData['!cols'] = [
      { wch: 22 }, { wch: 35 }, { wch: 30 }, { wch: 25 },
      { wch: 18 }, { wch: 18 }, { wch: 12 }, { wch: 14 },
      { wch: 22 }, { wch: 22 }, { wch: 12 }, { wch: 12 },
    ];

    // Freeze first row
    wsData['!freeze'] = { xSplit: 0, ySplit: 1 };

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, wsGuide, 'Hướng_dẫn');
    XLSX.utils.book_append_sheet(wb, wsData, 'Du_Lieu');

    const safeName = (project ? project.name : 'DuAn').replace(/[^a-zA-Z0-9À-ỹ\s]/g, '').replace(/\s+/g, '_').substring(0, 30);
    XLSX.writeFile(wb, `ASMS_Mau_${safeName}.xlsx`);
    ASMS.Utils.showNotification('Đã tải xuống Excel mẫu dự án!', 'success');
  },

  async _importProjectFromExcel(e, projId) {
    const file = e.target.files[0];
    if (!file) return;
    e.target.value = '';

    if (!window.XLSX) { ASMS.Utils.showNotification('Thư viện Excel chưa được tải', 'error'); return; }
    if (!projId) { ASMS.Utils.showNotification('Không xác định được dự án', 'error'); return; }

    const project = ASMS.Store.getById('projects', projId);
    if (!project) { ASMS.Utils.showNotification('Dự án không tồn tại', 'error'); return; }

    try {
      const arrayBuffer = await file.arrayBuffer();
      const wb = XLSX.read(arrayBuffer, { type: 'array' });

      // Prefer "Du_Lieu" sheet, fallback to first sheet
      const sheetName = wb.SheetNames.find(n => n.includes('Du_Lieu') || n.includes('Dữ liệu') || n.includes('Data')) || wb.SheetNames[0];
      const ws = wb.Sheets[sheetName];
      const rawData = XLSX.utils.sheet_to_json(ws, { defval: '' });

      if (!rawData || rawData.length === 0) {
        ASMS.Utils.showNotification('Sheet dữ liệu trống hoặc sai định dạng', 'warning');
        return;
      }

      const employees = ASMS.Store.getAll('employees');
      const customers = ASMS.Store.getAll('customers');
      const user = ASMS.Auth.getCurrentUser();

      const prMap = { 'cao': 'high', 'trung bình': 'medium', 'thấp': 'low' };
      const stMap = { 'chờ làm': 'pending', 'đang làm': 'in_progress', 'chờ duyệt': 'review', 'hoàn thành': 'completed' };

      const findEmp = (name) => {
        if (!name) return null;
        const n = String(name).trim().toLowerCase();
        return employees.find(e => (e.fullName || '').toLowerCase().includes(n) || (e.id || '').toLowerCase() === n) || null;
      };
      const findOrCreateCust = (name) => {
        if (!name || !String(name).trim()) return project.customerId || null;
        const n = String(name).trim();
        let c = customers.find(c => (c.companyName||c.name||'').toLowerCase().includes(n.toLowerCase()));
        if (!c) c = ASMS.Store.add('customers', { companyName: n, contractStatus: 'active', monthlyFee: 0, services: [] });
        return c.id;
      };

      // Cache section name → id (create if missing)
      const sectionCache = {};
      const existingSections = ASMS.Store.query('sections', s => s.projectId === projId);
      existingSections.forEach(s => { sectionCache[(s.name || '').trim().toLowerCase()] = s.id; });

      const getOrCreateSection = (name) => {
        if (!name || !String(name).trim()) return null;
        const key = String(name).trim().toLowerCase();
        if (sectionCache[key]) return sectionCache[key];
        const colors = ['#3b82f6','#22c55e','#f59e0b','#8b5cf6','#ef4444','#06b6d4','#ec4899'];
        const order = existingSections.length + Object.keys(sectionCache).length + 1;
        const sec = ASMS.Store.add('sections', {
          projectId: projId, name: String(name).trim(),
          order, color: colors[order % colors.length], collapsed: false
        });
        sectionCache[key] = sec.id;
        existingSections.push(sec);
        return sec.id;
      };

      const getKey = (row, ...keywords) => {
        const keys = Object.keys(row);
        const found = keys.find(k => keywords.some(kw => k.toLowerCase().includes(kw.toLowerCase())));
        return found ? String(row[found] || '').trim() : '';
      };

      let imported = 0, skipped = 0;

      rawData.forEach(row => {
        const title = getKey(row, 'Tên công việc', 'ten cong viec', 'Task');
        if (!title) { skipped++; return; }

        const sectionName   = getKey(row, 'Nhóm', 'nhom', 'Group', 'Section');
        const description   = getKey(row, 'Mô tả', 'mo ta', 'Description');
        const custName      = getKey(row, 'Khách hàng', 'khach hang', 'Customer');
        const assigneeName  = getKey(row, 'phụ trách', 'phu trach', 'Assignee');
        const approverName  = getKey(row, 'duyệt', 'duyet', 'Approver');
        const priorityTxt   = getKey(row, 'Ưu tiên', 'uu tien', 'Priority');
        const statusTxt     = getKey(row, 'Trạng thái', 'trang thai', 'Status');
        const startDate     = getKey(row, 'bắt đầu', 'bat dau', 'Start');
        const dueDate       = getKey(row, 'Hạn chót', 'han chot', 'Due', 'Deadline');
        const progress      = parseInt(getKey(row, 'Tiến độ', 'tien do', 'Progress')) || 0;
        const estimated     = parseFloat(getKey(row, 'dự kiến', 'Giờ', 'Hours')) || 0;

        const sectionId  = getOrCreateSection(sectionName);
        const customerId = findOrCreateCust(custName);
        const assignee   = findEmp(assigneeName);
        const approver   = findEmp(approverName);

        ASMS.Store.add('tasks', {
          title,
          description,
          projectId:  projId,
          sectionId,
          customerId,
          assigneeId:  assignee ? assignee.id : (user?.employeeId || null),
          approverId:  approver ? approver.id : null,
          priority:    prMap[priorityTxt.toLowerCase()] || 'medium',
          status:      stMap[statusTxt.toLowerCase()] || 'pending',
          progress:    Math.min(100, Math.max(0, progress)),
          startDate:   startDate || null,
          dueDate:     dueDate || null,
          estimatedHours: estimated,
          actualHours: 0,
          creatorId:   user?.employeeId,
          createdAt:   new Date().toISOString(),
          updatedAt:   new Date().toISOString(),
        });
        imported++;
      });

      if (ASMS.ActivityLog) {
        ASMS.ActivityLog.log('project', projId, 'Nhập Excel vào dự án',
          `Đã nhập ${imported} công việc từ file ${file.name}`, 'import');
      }

      ASMS.Utils.showNotification(`Nhập thành công ${imported} công việc${skipped ? ` (bỏ qua ${skipped} dòng trống)` : ''}!`, 'success');
      this._reRenderPage();

    } catch (err) {
      console.error(err);
      ASMS.Utils.showNotification('Lỗi khi đọc file: ' + String(err), 'error');
    }
  },

  _exportProjectToExcel(projId) {
    if (!window.XLSX) { ASMS.Utils.showNotification('Thư viện Excel chưa được tải', 'error'); return; }

    const project   = ASMS.Store.getById('projects', projId);
    const sections  = ASMS.Store.query('sections', s => s.projectId === projId).sort((a,b) => a.order - b.order);
    const allTasks  = ASMS.Store.query('tasks', t => t.projectId === projId && !t.parentId);
    const employees = ASMS.Store.getAll('employees');
    const customers = ASMS.Store.getAll('customers');

    if (allTasks.length === 0) {
      ASMS.Utils.showNotification('Dự án chưa có công việc nào', 'warning');
      return;
    }

    const getEmpName = id => { const e = employees.find(e => e.id === id); return e ? e.fullName : ''; };
    const getCustName = id => { const c = customers.find(c => c.id === id); return c ? (c.companyName||c.name) : ''; };
    const getSectionName = id => { const s = sections.find(s => s.id === id); return s ? s.name : 'Chưa phân nhóm'; };
    const prMap = { high: 'Cao', medium: 'Trung bình', low: 'Thấp' };
    const stMap = { pending: 'Chờ làm', in_progress: 'Đang làm', review: 'Chờ duyệt', completed: 'Hoàn thành' };

    const headers = [
      'Mã', 'Nhóm', 'Tên công việc', 'Mô tả', 'Khách hàng',
      'Người phụ trách', 'Người duyệt', 'Ưu tiên', 'Trạng thái',
      'Ngày bắt đầu', 'Hạn chót', 'Tiến độ (%)', 'Giờ dự kiến', 'Giờ thực tế', 'Ngày tạo'
    ];

    // Sort by section order
    const sectionOrder = sections.map(s => s.id);
    const sorted = [...allTasks].sort((a, b) => {
      const ia = sectionOrder.indexOf(a.sectionId ?? null);
      const ib = sectionOrder.indexOf(b.sectionId ?? null);
      return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
    });

    const rows = sorted.map(t => [
      t.id,
      getSectionName(t.sectionId),
      t.title,
      t.description || '',
      getCustName(t.customerId),
      getEmpName(t.assigneeId),
      getEmpName(t.approverId),
      prMap[t.priority] || '',
      stMap[t.status] || '',
      t.startDate || '',
      t.dueDate || '',
      t.progress || 0,
      t.estimatedHours || 0,
      t.actualHours || 0,
      t.createdAt ? t.createdAt.split('T')[0] : '',
    ]);

    const wsData = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    wsData['!cols'] = [
      { wch: 10 }, { wch: 22 }, { wch: 35 }, { wch: 30 }, { wch: 25 },
      { wch: 18 }, { wch: 18 }, { wch: 12 }, { wch: 14 },
      { wch: 14 }, { wch: 14 }, { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 14 }
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, wsData, 'Cong_Viec');
    const safeName = (project ? project.name : 'DuAn').replace(/[^a-zA-Z0-9À-ỹ\s]/g, '').replace(/\s+/g, '_').substring(0, 30);
    XLSX.writeFile(wb, `ASMS_${safeName}_${new Date().toISOString().slice(0,10)}.xlsx`);

    if (ASMS.ActivityLog) {
      ASMS.ActivityLog.log('project', projId, 'Xuất Excel dự án', `Xuất ${allTasks.length} công việc ra file Excel`, 'export');
    }
    ASMS.Utils.showNotification(`Đã xuất ${allTasks.length} công việc ra Excel!`, 'success');
  },

  // ─── EXCEL TEMPLATE DOWNLOAD ─────────────────────────────────────
  _downloadExcelTemplate() {
    if (!window.XLSX) {
      ASMS.Utils.showNotification('Thư viện tạo file Excel chưa được tải', 'error');
      return;
    }

    const headers = [
      'Tên công việc (*)',
      'Mô tả chi tiết',
      'Dịch vụ',
      'Dự án (Lark Space)',
      'Khách hàng (*)',
      'Người phụ trách (Tên)',
      'Người duyệt (Tên)',
      'Độ ưu tiên (Cao/Trung bình/Thấp)',
      'Ngày bắt đầu (yyyy-mm-dd)',
      'Hạn chót (Deadline) (yyyy-mm-dd)',
      'Số giờ dự kiến'
    ];

    const sampleRows = [
      [
        'Kiểm tra hóa đơn đầu ra/đầu vào T5',
        'Thu thập hóa đơn điện tử trên cổng Tổng cục Thuế, kiểm tra đối chiếu và lập tờ khai',
        'Kê khai thuế',
        'Kê khai Thuế Quý 2 - 2026',
        'Công ty TNHH ABC Logistics',
        'Phạm Minh Tuấn',
        'Lê Thị Hương',
        'Trung bình',
        '2026-06-01',
        '2026-06-15',
        '8'
      ],
      [
        'Soạn thảo BCTC năm 2025 bản nháp',
        'Thực hiện lên bảng cân đối phát sinh, báo cáo kết quả KD năm ngoái gửi CEO xem trước',
        'BCTC',
        'Quyết toán BCTC Năm 2025',
        'Công ty CP Thương Mại Hoàng Long',
        'Phạm Minh Tuấn',
        'Lê Thị Hương',
        'Cao',
        '2026-05-25',
        '2026-06-10',
        '16'
      ]
    ];

    const wsData = [headers, ...sampleRows];
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    
    // Format column widths
    const colWidths = headers.map((h, i) => {
      const maxLen = Math.max(h.length, ...sampleRows.map(r => String(r[i] || '').length));
      return { wch: Math.min(maxLen + 3, 50) };
    });
    ws['!cols'] = colWidths;

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Mau_Nhap_Cong_Viec');
    XLSX.writeFile(wb, 'ASMS_Mau_Nhap_Cong_Viec.xlsx');
    ASMS.Utils.showNotification('Đã tải xuống file Excel mẫu thành công!', 'success');
  },

  // ─── EXCEL IMPORT BULK ───────────────────────────────────────────
  async _importTasksFromExcel(e) {
    const file = e.target.files[0];
    if (!file) return;

    if (!window.XLSX) {
      ASMS.Utils.showNotification('Thư viện đọc file Excel chưa được tải', 'error');
      return;
    }

    try {
      const rawData = await ASMS.Utils.importFromExcel(file);
      if (!rawData || rawData.length === 0) {
        ASMS.Utils.showNotification('File Excel không có dữ liệu hoặc sai định dạng', 'warning');
        return;
      }

      const user = ASMS.Auth.getCurrentUser();
      const employees = ASMS.Store.getAll('employees');
      const customers = ASMS.Store.getAll('customers');
      let projects = ASMS.Store.getAll('projects');

      let importCount = 0;
      let newProjCount = 0;

      // Map priority
      const getPriorityVal = (txt) => {
        const t = String(txt || '').trim().toLowerCase();
        if (t === 'cao') return 'high';
        if (t === 'thấp') return 'low';
        return 'medium';
      };

      // Map service
      const getServiceVal = (txt) => {
        const t = String(txt || '').trim();
        if (!t) return 'Khác';
        return t;
      };

      rawData.forEach(row => {
        const keys = Object.keys(row);
        const title = row[keys.find(k => k.includes('Tên công việc'))] || '';
        const description = row[keys.find(k => k.includes('Mô tả'))] || '';
        const serviceType = getServiceVal(row[keys.find(k => k.includes('Dịch vụ'))]);
        const projName = row[keys.find(k => k.includes('Dự án'))] || '';
        const custName = row[keys.find(k => k.includes('Khách hàng'))] || '';
        const assigneeName = row[keys.find(k => k.includes('phụ trách'))] || '';
        const approverName = row[keys.find(k => k.includes('duyệt'))] || '';
        const priorityText = row[keys.find(k => k.includes('ưu tiên'))] || 'Trung bình';
        const startDate = row[keys.find(k => k.includes('bắt đầu'))] || '';
        const dueDate = row[keys.find(k => k.includes('Hạn chót') || k.includes('Deadline'))] || '';
        const estimatedHours = parseFloat(row[keys.find(k => k.includes('dự kiến'))]) || 0;

        if (!title.trim()) return;

        // 1. Find or create Customer
        let customerId = null;
        if (custName.trim()) {
          let cust = customers.find(c => (c.companyName||c.name||'').toLowerCase().includes(custName.toLowerCase()) || (c.id || '').toLowerCase() === custName.toLowerCase());
          if (!cust) {
            cust = ASMS.Store.add('customers', {
              companyName: custName,
              contractStatus: 'active',
              monthlyFee: 0,
              services: [serviceType]
            });
          }
          customerId = cust.id;
        }

        // 2. Find or create Project (with auto-generated sequential code)
        let projectId = null;
        if (projName.trim()) {
          let proj = projects.find(p => (p.name || '').toLowerCase() === projName.toLowerCase() || (p.id || '').toLowerCase() === projName.toLowerCase());
          if (!proj) {
            proj = ASMS.Store.add('projects', {
              name: projName,
              type: customerId ? 'client' : 'general',
              customerId: customerId || null,
              managerId: user.employeeId,
              status: 'active',
              description: 'Dự án tự động tạo từ file Excel nhập hàng loạt'
            });
            newProjCount++;
            projects.push(proj);
          }
          projectId = proj.id;
        }

        // 3. Find Assignee / Approver
        let assigneeId = user.employeeId;
        if (assigneeName.trim()) {
          const emp = employees.find(e => (e.fullName || '').toLowerCase().includes(assigneeName.toLowerCase()) || (e.id || '').toLowerCase() === assigneeName.toLowerCase());
          if (emp) assigneeId = emp.id;
        }

        let approverId = user.employeeId;
        if (approverName.trim()) {
          const emp = employees.find(e => (e.fullName || '').toLowerCase().includes(approverName.toLowerCase()) || (e.id || '').toLowerCase() === approverName.toLowerCase());
          if (emp) approverId = emp.id;
        }

        // 4. Create Task
        const taskData = {
          title: title.trim(),
          description: description.trim(),
          serviceType,
          customerId,
          projectId,
          assigneeId,
          approverId,
          priority: getPriorityVal(priorityText),
          status: 'pending',
          progress: 0,
          startDate: startDate ? String(startDate).trim() : null,
          dueDate: dueDate ? String(dueDate).trim() : null,
          estimatedHours,
          actualHours: 0,
          creatorId: user.employeeId
        };

        ASMS.Store.add('tasks', taskData);
        importCount++;
      });

      ASMS.ActivityLog.log('Nhập Excel công việc', 'task', `CEO/Quản trị nhập hàng loạt ${importCount} công việc và tạo mới ${newProjCount} dự án từ file Excel.`);
      ASMS.Utils.showNotification(`Nhập thành công ${importCount} công việc và ${newProjCount} dự án mới!`, 'success');
      e.target.value = '';
      this._reRenderPage();

    } catch (err) {
      console.error(err);
      ASMS.Utils.showNotification('Có lỗi xảy ra khi nhập Excel: ' + String(err), 'error');
    }
  }
};
