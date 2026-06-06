/* ========================================
   ASMS - Tax Calendar Page
   Lịch nghĩa vụ thuế · Theo dõi nộp · Cấu hình & Tạo việc
   ======================================== */
window.ASMS = window.ASMS || {};
ASMS.Pages = ASMS.Pages || {};

ASMS.Pages.TaxCalendar = {
  _tab: 'calendar',
  _year: new Date().getFullYear(),
  _fCust: '',
  _fType: '',
  _fStatus: '',
  _matrixType: 'TAX-GTGT',

  render() {
    const TC = ASMS.TaxCalendar;
    const years = [this._year - 1, this._year, this._year + 1];
    return `
      <div class="page-header">
        <div>
          <h2>Lịch &amp; Nghĩa vụ thuế</h2>
          <p style="color:var(--text-secondary);margin-top:4px;">Theo dõi hạn nộp tờ khai theo khách hàng, nhắc hạn và tạo công việc định kỳ</p>
        </div>
        <div class="page-actions" style="display:flex;align-items:center;gap:8px;">
          <select class="form-select" id="tax-year" style="width:auto;">
            ${years.map(y => `<option value="${y}" ${y === this._year ? 'selected' : ''}>Năm ${y}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="page-content" id="tax-page">
        <div class="tabs">
          <button class="tab-btn ${this._tab === 'calendar' ? 'tab-btn--active' : ''}" data-tab="calendar"><i data-lucide="calendar-clock" style="width:16px;height:16px;"></i> Lịch nộp &amp; nhắc hạn</button>
          <button class="tab-btn ${this._tab === 'matrix' ? 'tab-btn--active' : ''}" data-tab="matrix"><i data-lucide="grid-3x3" style="width:16px;height:16px;"></i> Theo dõi nộp (ma trận)</button>
          <button class="tab-btn ${this._tab === 'config' ? 'tab-btn--active' : ''}" data-tab="config"><i data-lucide="settings-2" style="width:16px;height:16px;"></i> Cấu hình &amp; Tạo việc</button>
        </div>
        <div id="tax-content" style="margin-top:16px;">${this._renderTab()}</div>
      </div>
    `;
  },

  init() {
    const root = document.getElementById('tax-page');
    document.getElementById('tax-year')?.addEventListener('change', (e) => {
      this._year = parseInt(e.target.value);
      this._refresh();
    });
    root?.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this._tab = btn.dataset.tab;
        root.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('tab-btn--active', b === btn));
        this._refresh();
      });
    });
    // Delegated events inside content (survive re-renders)
    document.getElementById('tax-content')?.addEventListener('click', (e) => this._onContentClick(e));
    document.getElementById('tax-content')?.addEventListener('change', (e) => this._onContentChange(e));
    if (window.lucide) lucide.createIcons();
  },

  destroy() {},

  _refresh() {
    const c = document.getElementById('tax-content');
    if (c) c.innerHTML = this._renderTab();
    if (window.lucide) lucide.createIcons();
  },

  _renderTab() {
    if (this._tab === 'matrix') return this._renderMatrix();
    if (this._tab === 'config') return this._renderConfig();
    return this._renderCalendar();
  },

  // ─── Trạng thái → badge ─────────────────────────────────────
  _statusBadge(st, dueDate) {
    if (st === 'submitted')    return '<span class="badge badge--success">Đã nộp</span>';
    if (st === 'late')         return '<span class="badge badge--danger">Quá hạn</span>';
    if (st === 'not_required') return '<span class="badge badge--neutral">Không áp dụng</span>';
    // pending
    const days = Math.ceil((new Date(dueDate) - new Date(new Date().toDateString())) / 86400000);
    if (days <= 7) return `<span class="badge badge--warning">Sắp đến hạn (${days}d)</span>`;
    return '<span class="badge badge--secondary">Chưa nộp</span>';
  },

  _dlAttrs(d) {
    return `data-cust="${d.customerId}" data-type="${d.typeId}" data-pkey="${d.periodKey}" data-due="${d.dueDate}" data-plabel="${ASMS.Utils.escapeHtml(d.periodLabel)}" data-cname="${ASMS.Utils.escapeHtml(d.customerName)}" data-tname="${ASMS.Utils.escapeHtml(d.typeName)}"`;
  },
  _dlFromDataset(ds) {
    return { customerId: ds.cust, typeId: ds.type, periodKey: ds.pkey, dueDate: ds.due, periodLabel: ds.plabel, customerName: ds.cname, typeName: ds.tname };
  },

  // ─── TAB 1: Lịch nộp ────────────────────────────────────────
  _renderCalendar() {
    const TC = ASMS.TaxCalendar;
    const customers = ASMS.Store.getAll('customers');
    const types = TC.getTypes();
    const summary = TC.getSummary(this._year);

    let deadlines = TC.generateDeadlines(this._year).map(d => ({ ...d, _status: TC.getStatus(d), _filing: TC.getFiling(d) }));
    if (this._fCust)   deadlines = deadlines.filter(d => d.customerId === this._fCust);
    if (this._fType)   deadlines = deadlines.filter(d => d.typeId === this._fType);
    if (this._fStatus) deadlines = deadlines.filter(d => d._status === this._fStatus);

    // group by deadline month
    const groups = {};
    deadlines.forEach(d => {
      const dt = new Date(d.dueDate);
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      (groups[key] = groups[key] || []).push(d);
    });
    const monthKeys = Object.keys(groups).sort();

    const cards = `
      <div class="stats-grid" style="margin-bottom:16px;">
        <div class="stat-card stat-card--danger"><div class="stat-card__icon"><i data-lucide="alert-octagon"></i></div><div class="stat-card__value">${summary.late}</div><div class="stat-card__label">Quá hạn chưa nộp</div></div>
        <div class="stat-card stat-card--warning"><div class="stat-card__icon"><i data-lucide="alarm-clock"></i></div><div class="stat-card__value">${summary.dueSoon}</div><div class="stat-card__label">Sắp đến hạn (7 ngày)</div></div>
        <div class="stat-card stat-card--success"><div class="stat-card__icon"><i data-lucide="check-circle"></i></div><div class="stat-card__value">${summary.submitted}</div><div class="stat-card__label">Đã nộp</div></div>
        <div class="stat-card stat-card--info"><div class="stat-card__icon"><i data-lucide="list-checks"></i></div><div class="stat-card__value">${summary.total}</div><div class="stat-card__label">Tổng nghĩa vụ ${this._year}</div></div>
      </div>`;

    const filters = `
      <div class="filter-bar" style="flex-wrap:wrap;gap:10px;align-items:center;">
        <select class="form-select" id="tax-f-cust" style="width:auto;">
          <option value="">Tất cả khách hàng</option>
          ${customers.map(c => `<option value="${c.id}" ${this._fCust === c.id ? 'selected' : ''}>${ASMS.Utils.escapeHtml(c.name || c.companyName || c.id)}</option>`).join('')}
        </select>
        <select class="form-select" id="tax-f-type" style="width:auto;">
          <option value="">Tất cả loại tờ khai</option>
          ${types.map(t => `<option value="${t.id}" ${this._fType === t.id ? 'selected' : ''}>${t.name}</option>`).join('')}
        </select>
        <select class="form-select" id="tax-f-status" style="width:auto;">
          <option value="">Tất cả trạng thái</option>
          <option value="late"      ${this._fStatus === 'late' ? 'selected' : ''}>Quá hạn</option>
          <option value="pending"   ${this._fStatus === 'pending' ? 'selected' : ''}>Chưa nộp</option>
          <option value="submitted" ${this._fStatus === 'submitted' ? 'selected' : ''}>Đã nộp</option>
        </select>
        ${ASMS.Auth.canEdit('tax') ? `<button class="btn btn--primary btn--sm" id="tax-bulk-create" style="margin-left:auto;"><i data-lucide="zap" style="width:14px;height:14px;"></i> Tạo việc cho kỳ sắp đến hạn</button>` : ''}
      </div>`;

    if (deadlines.length === 0) {
      return cards + filters + `<p style="text-align:center;color:var(--text-muted);padding:40px;">Không có nghĩa vụ nào khớp bộ lọc. Kiểm tra tab "Cấu hình" để gán nghĩa vụ cho khách hàng.</p>`;
    }

    const monthName = (key) => { const [y, m] = key.split('-'); return `Tháng ${parseInt(m)}/${y}`; };

    const body = monthKeys.map(mk => {
      const rows = groups[mk].map(d => {
        const submitted = d._status === 'submitted';
        const hasTask = d._filing && d._filing.taskId && ASMS.Store.getById('tasks', d._filing.taskId);
        return `
          <tr>
            <td style="white-space:nowrap;font-weight:600;${d._status === 'late' ? 'color:var(--color-danger);' : ''}">${ASMS.Utils.formatDate(d.dueDate)}</td>
            <td>${ASMS.Utils.escapeHtml(d.customerName)}</td>
            <td><span style="display:inline-flex;align-items:center;gap:6px;"><span style="width:9px;height:9px;border-radius:2px;background:${d.color};"></span>${ASMS.Utils.escapeHtml(d.typeName)}</span></td>
            <td style="color:var(--text-secondary);font-size:0.85rem;">${ASMS.Utils.escapeHtml(d.periodLabel)}</td>
            <td>${this._statusBadge(d._status, d.dueDate)}</td>
            <td style="white-space:nowrap;text-align:right;">
              ${ASMS.Auth.canEdit('tax') ? `
              <button class="btn btn--xs ${submitted ? 'btn--secondary' : 'btn--success'} tax-toggle-submit" ${this._dlAttrs(d)} style="padding:3px 8px;font-size:0.72rem;">
                ${submitted ? '↺ Hủy nộp' : '✓ Đã nộp'}
              </button>
              ${hasTask
                ? '<span style="font-size:0.72rem;color:var(--color-success);margin-left:6px;">● Đã có việc</span>'
                : `<button class="btn btn--xs btn--ghost tax-create-task" ${this._dlAttrs(d)} style="padding:3px 8px;font-size:0.72rem;border:1px solid var(--color-border);margin-left:6px;">+ Tạo việc</button>`}`
              : `<span style="font-size:0.72rem;color:${submitted ? 'var(--color-success)' : 'var(--color-text-tertiary)'};">${submitted ? '✓ Đã nộp' : 'Chưa nộp'}</span>`}
            </td>
          </tr>`;
      }).join('');
      return `
        <div style="margin-top:14px;">
          <div style="font-weight:700;font-size:0.9rem;padding:6px 0;color:var(--color-accent);">${monthName(mk)} <span style="color:var(--text-muted);font-weight:400;">· ${groups[mk].length} nghĩa vụ</span></div>
          <div class="table-container">
            <table class="data-table">
              <thead><tr><th>Hạn nộp</th><th>Khách hàng</th><th>Loại tờ khai</th><th>Kỳ</th><th>Trạng thái</th><th style="text-align:right;">Hành động</th></tr></thead>
              <tbody>${rows}</tbody>
            </table>
          </div>
        </div>`;
    }).join('');

    return cards + filters + body;
  },

  // ─── TAB 2: Ma trận theo dõi ────────────────────────────────
  _renderMatrix() {
    const TC = ASMS.TaxCalendar;
    const types = TC.getTypes();
    const typeId = this._matrixType || (types[0] && types[0].id);
    const type = TC.getType(typeId);

    const deadlines = TC.generateDeadlines(this._year).filter(d => d.typeId === typeId);
    const custIds = [...new Set(deadlines.map(d => d.customerId))];

    // cell lookup theo (customerId | tháng-hạn) trong năm đang xem
    const cell = {};
    deadlines.forEach(d => {
      const dt = new Date(d.dueDate);
      if (dt.getFullYear() === this._year) cell[`${d.customerId}|${dt.getMonth() + 1}`] = d;
    });

    const selector = `
      <div class="filter-bar" style="gap:10px;align-items:center;">
        <label style="font-size:0.85rem;color:var(--text-secondary);">Loại tờ khai:</label>
        <select class="form-select" id="tax-matrix-type" style="width:auto;">
          ${types.map(t => `<option value="${t.id}" ${t.id === typeId ? 'selected' : ''}>${t.name}</option>`).join('')}
        </select>
        <span style="font-size:0.78rem;color:var(--text-muted);">Ô màu = trạng thái theo <strong>hạn nộp</strong>. Bấm ô để đánh dấu Đã nộp / Hủy.</span>
      </div>`;

    if (custIds.length === 0) {
      return selector + `<p style="text-align:center;color:var(--text-muted);padding:40px;">Chưa có khách hàng nào đăng ký "${type ? type.name : ''}". Vào tab Cấu hình để gán.</p>`;
    }

    const monthsHead = Array.from({ length: 12 }, (_, i) => `<th style="text-align:center;min-width:34px;">T${i + 1}</th>`).join('');

    const rows = custIds.map(cid => {
      const cust = ASMS.Store.getById('customers', cid);
      const cells = Array.from({ length: 12 }, (_, i) => {
        const d = cell[`${cid}|${i + 1}`];
        if (!d) return '<td style="text-align:center;color:var(--color-border);">·</td>';
        const st = TC.getStatus(d);
        const bg = st === 'submitted' ? '#22c55e' : st === 'late' ? '#ef4444' : (Math.ceil((new Date(d.dueDate) - new Date(new Date().toDateString())) / 86400000) <= 7 ? '#f59e0b' : '#94a3b8');
        const mark = st === 'submitted' ? '✓' : st === 'late' ? '!' : '•';
        return `<td style="text-align:center;padding:4px;">
          <span class="tax-cell" ${this._dlAttrs(d)} title="${ASMS.Utils.escapeHtml(d.periodLabel)} · hạn ${ASMS.Utils.formatDate(d.dueDate)}"
            style="display:inline-flex;width:24px;height:24px;border-radius:6px;align-items:center;justify-content:center;background:${bg};color:#fff;font-weight:700;font-size:0.78rem;cursor:pointer;">${mark}</span>
        </td>`;
      }).join('');
      return `<tr><td style="white-space:nowrap;font-weight:600;position:sticky;left:0;background:var(--color-card-bg);">${ASMS.Utils.escapeHtml(cust ? (cust.name || cust.companyName || cid) : cid)}</td>${cells}</tr>`;
    }).join('');

    const legend = `
      <div style="display:flex;gap:16px;margin-top:12px;font-size:0.78rem;color:var(--text-secondary);flex-wrap:wrap;">
        <span><span style="display:inline-block;width:12px;height:12px;border-radius:3px;background:#22c55e;vertical-align:-2px;"></span> Đã nộp</span>
        <span><span style="display:inline-block;width:12px;height:12px;border-radius:3px;background:#f59e0b;vertical-align:-2px;"></span> Sắp đến hạn</span>
        <span><span style="display:inline-block;width:12px;height:12px;border-radius:3px;background:#ef4444;vertical-align:-2px;"></span> Quá hạn</span>
        <span><span style="display:inline-block;width:12px;height:12px;border-radius:3px;background:#94a3b8;vertical-align:-2px;"></span> Chưa đến hạn</span>
        <span style="color:var(--color-border);">·  Không có nghĩa vụ tháng đó</span>
      </div>`;

    return selector + `
      <div class="table-container" style="margin-top:12px;overflow-x:auto;">
        <table class="data-table">
          <thead><tr><th style="position:sticky;left:0;background:var(--color-bg-tertiary);">Khách hàng \\ Hạn nộp</th>${monthsHead}</tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>` + legend;
  },

  // ─── TAB 3: Cấu hình & Tạo việc ─────────────────────────────
  _renderConfig() {
    const TC = ASMS.TaxCalendar;
    const types = TC.getTypes();
    const cname = c => c.name || c.companyName || c.id;
    const customers = ASMS.Store.getAll('customers').filter(c => c.contractStatus !== 'ended');

    const head = types.map(t => `<th style="text-align:center;font-size:0.74rem;">${ASMS.Utils.escapeHtml(t.name.replace('Tờ khai thuế ', '').replace(' năm', ''))}</th>`).join('');

    const freqLabel = { monthly: 'Tháng', quarterly: 'Quý', yearly: 'Năm' };
    const rows = customers.map(c => {
      const obs = TC.getCustomerObligations(c.id);
      const obMap = {};
      obs.forEach(o => obMap[o.typeId] = o.frequency);
      const cells = types.map(t => {
        const f = obMap[t.id];
        return `<td style="text-align:center;">${f ? `<span class="badge badge--info" style="font-size:0.68rem;">${freqLabel[f] || f}</span>` : '<span style="color:var(--color-border);">—</span>'}</td>`;
      }).join('');
      return `<tr>
        <td style="white-space:nowrap;font-weight:600;">${ASMS.Utils.escapeHtml(cname(c))}</td>
        ${cells}
        <td style="text-align:right;">${ASMS.Auth.canEdit('tax') ? `<button class="btn btn--xs btn--secondary tax-cfg-edit" data-cust="${c.id}" style="padding:3px 8px;font-size:0.72rem;">Sửa</button>` : '—'}</td>
      </tr>`;
    }).join('');

    return `
      <div class="filter-bar" style="gap:10px;align-items:center;">
        <span style="font-size:0.85rem;color:var(--text-secondary);">Gán loại tờ khai &amp; tần suất cho từng khách hàng. Hệ thống dùng đó để sinh lịch &amp; nhắc hạn.</span>
        <button class="btn btn--primary btn--sm" id="tax-bulk-create2" style="margin-left:auto;"><i data-lucide="zap" style="width:14px;height:14px;"></i> Tạo việc cho kỳ sắp đến hạn</button>
      </div>
      <div class="table-container" style="margin-top:12px;overflow-x:auto;">
        <table class="data-table">
          <thead><tr><th>Khách hàng</th>${head}<th></th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>`;
  },

  // ─── Event delegation ───────────────────────────────────────
  _onContentChange(e) {
    if (e.target.id === 'tax-f-cust')   { this._fCust = e.target.value; this._refresh(); }
    if (e.target.id === 'tax-f-type')   { this._fType = e.target.value; this._refresh(); }
    if (e.target.id === 'tax-f-status') { this._fStatus = e.target.value; this._refresh(); }
    if (e.target.id === 'tax-matrix-type') { this._matrixType = e.target.value; this._refresh(); }
  },

  _onContentClick(e) {
    const TC = ASMS.TaxCalendar;

    const submitBtn = e.target.closest('.tax-toggle-submit');
    if (submitBtn) {
      const d = this._dlFromDataset(submitBtn.dataset);
      const st = TC.getStatus(d);
      TC.setStatus(d, st === 'submitted' ? 'pending' : 'submitted');
      this._refresh();
      return;
    }

    const cell = e.target.closest('.tax-cell');
    if (cell) {
      const d = this._dlFromDataset(cell.dataset);
      const st = TC.getStatus(d);
      TC.setStatus(d, st === 'submitted' ? 'pending' : 'submitted');
      this._refresh();
      return;
    }

    const createBtn = e.target.closest('.tax-create-task');
    if (createBtn) {
      const d = this._dlFromDataset(createBtn.dataset);
      const user = ASMS.Auth.getCurrentUser();
      TC.createTaskForDeadline(d, null, user?.employeeId || null);
      ASMS.ActivityLog?.log('Tạo công việc từ lịch thuế', 'task', `${d.typeName} · ${d.periodLabel} · ${d.customerName}`);
      ASMS.Utils.showNotification('Đã tạo công việc cho nghĩa vụ này', 'success');
      this._refresh();
      return;
    }

    if (e.target.closest('#tax-bulk-create') || e.target.closest('#tax-bulk-create2')) {
      this._showBulkCreateModal();
      return;
    }

    const cfgBtn = e.target.closest('.tax-cfg-edit');
    if (cfgBtn) {
      this._showConfigModal(cfgBtn.dataset.cust);
      return;
    }
  },

  // ─── Bulk tạo việc cho kỳ sắp đến hạn ───────────────────────
  _showBulkCreateModal() {
    const TC = ASMS.TaxCalendar;
    const employees = ASMS.Store.getAll('employees').filter(e => e.status !== 'resigned');

    const content = `
      <form id="tax-bulk-form">
        <p style="font-size:0.85rem;color:var(--color-text-secondary);margin:0 0 14px;line-height:1.5;">
          Tạo công việc cho các nghĩa vụ <strong>chưa nộp &amp; chưa có việc</strong>, có hạn nộp trong khoảng tới.
        </p>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Trong vòng</label>
            <select class="form-select" id="tax-bulk-range">
              <option value="15">15 ngày tới</option>
              <option value="30" selected>30 ngày tới</option>
              <option value="60">60 ngày tới</option>
              <option value="9999">Cả năm ${this._year}</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Giao cho</label>
            <select class="form-select" id="tax-bulk-assignee">
              <option value="">— Chưa giao —</option>
              ${employees.map(e => `<option value="${e.id}">${ASMS.Utils.escapeHtml(e.fullName)}</option>`).join('')}
            </select>
          </div>
        </div>
        <div id="tax-bulk-preview" style="margin-top:6px;font-size:0.82rem;color:var(--text-muted);"></div>
      </form>`;

    const countPending = (rangeDays) => {
      const today = new Date(new Date().toDateString());
      const limit = new Date(today); limit.setDate(limit.getDate() + rangeDays);
      return TC.generateDeadlines(this._year).filter(d => {
        const st = TC.getStatus(d);
        if (st === 'submitted' || st === 'not_required') return false;
        const f = TC.getFiling(d);
        if (f && f.taskId && ASMS.Store.getById('tasks', f.taskId)) return false;
        const dd = new Date(d.dueDate);
        return dd <= limit; // gồm cả quá hạn
      });
    };

    const modal = ASMS.Utils.createModal({
      title: '<i data-lucide="zap" style="width:16px;height:16px;vertical-align:middle;margin-right:6px;"></i>Tạo công việc định kỳ',
      content,
      saveText: 'Tạo công việc',
      onSave: (overlay, hide) => {
        const range = parseInt(overlay.querySelector('#tax-bulk-range').value);
        const assignee = overlay.querySelector('#tax-bulk-assignee').value || null;
        const list = countPending(range);
        if (list.length === 0) { ASMS.Utils.showNotification('Không có nghĩa vụ nào cần tạo việc trong khoảng này', 'info'); return; }
        const user = ASMS.Auth.getCurrentUser();
        list.forEach(d => TC.createTaskForDeadline(d, assignee, user?.employeeId || null));
        ASMS.ActivityLog?.log('Tạo công việc định kỳ từ lịch thuế', 'task', `Tạo ${list.length} công việc nghĩa vụ thuế`);
        hide();
        ASMS.Utils.showNotification(`Đã tạo ${list.length} công việc thuế`, 'success');
        this._refresh();
      }
    });
    modal.show();
    setTimeout(() => {
      if (window.lucide) lucide.createIcons();
      const rangeSel = document.getElementById('tax-bulk-range');
      const prev = document.getElementById('tax-bulk-preview');
      const upd = () => { if (prev) prev.textContent = `Sẽ tạo khoảng ${countPending(parseInt(rangeSel.value)).length} công việc.`; };
      rangeSel?.addEventListener('change', upd); upd();
    }, 60);
  },

  // ─── Cấu hình nghĩa vụ cho 1 khách hàng ─────────────────────
  _showConfigModal(custId) {
    const TC = ASMS.TaxCalendar;
    const cust = ASMS.Store.getById('customers', custId);
    const types = TC.getTypes();
    const current = {};
    TC.getCustomerObligations(custId).forEach(o => current[o.typeId] = o.frequency);
    const freqLabel = { monthly: 'Hàng tháng', quarterly: 'Hàng quý', yearly: 'Hàng năm' };

    const rows = types.map(t => {
      const enabled = current[t.id] !== undefined;
      const freq = current[t.id] || t.defaultFrequency;
      return `
        <label style="display:flex;align-items:center;gap:10px;padding:9px 10px;background:var(--color-bg-tertiary);border-radius:7px;">
          <input type="checkbox" class="tax-ob-check" data-type="${t.id}" ${enabled ? 'checked' : ''} style="width:16px;height:16px;">
          <span style="flex:1;font-size:0.85rem;font-weight:600;display:inline-flex;align-items:center;gap:6px;"><span style="width:9px;height:9px;border-radius:2px;background:${t.color};"></span>${ASMS.Utils.escapeHtml(t.name)}</span>
          <select class="form-select tax-ob-freq" data-type="${t.id}" style="width:auto;${t.freqOptions.length < 2 ? 'opacity:0.6;' : ''}" ${t.freqOptions.length < 2 ? 'disabled' : ''}>
            ${t.freqOptions.map(f => `<option value="${f}" ${f === freq ? 'selected' : ''}>${freqLabel[f]}</option>`).join('')}
          </select>
        </label>`;
    }).join('');

    const modal = ASMS.Utils.createModal({
      title: `<i data-lucide="settings-2" style="width:16px;height:16px;vertical-align:middle;margin-right:6px;"></i>Nghĩa vụ thuế — ${ASMS.Utils.escapeHtml(cust ? cust.name : custId)}`,
      content: `<form id="tax-cfg-form"><div style="display:flex;flex-direction:column;gap:8px;">${rows}</div></form>`,
      saveText: 'Lưu cấu hình',
      onSave: (overlay, hide) => {
        const obligations = [];
        overlay.querySelectorAll('.tax-ob-check:checked').forEach(cb => {
          const typeId = cb.dataset.type;
          const freqSel = overlay.querySelector(`.tax-ob-freq[data-type="${typeId}"]`);
          obligations.push({ typeId, frequency: freqSel ? freqSel.value : 'monthly', active: true });
        });
        TC.setCustomerObligations(custId, obligations);
        ASMS.ActivityLog?.log('Cập nhật nghĩa vụ thuế KH', 'customer', `${cust ? cust.name : custId}: ${obligations.length} loại`, custId);
        hide();
        ASMS.Utils.showNotification('Đã lưu cấu hình nghĩa vụ thuế', 'success');
        this._refresh();
      }
    });
    modal.show();
    if (window.lucide) lucide.createIcons();
  }
};
