/* ========================================
   ASMS - Quy trình công ty (Company Processes)
   Phân hệ chứa các quy trình vận hành chuẩn hoá.
   Quy trình đầu tiên: Bàn giao công việc (gán lại hàng loạt).
   ======================================== */
window.ASMS = window.ASMS || {};
ASMS.Pages = ASMS.Pages || {};

ASMS.Pages.Processes = {
  _fromId: '',
  _toId: '',
  _opts: { assignee: true, approver: true, manager: true },

  // ─── Helpers dữ liệu ──────────────────────────────────────────────
  _activeEmployees() {
    return ASMS.Store.getAll('employees')
      .filter(e => e.status === 'active')
      .sort((a, b) => (a.fullName || '').localeCompare(b.fullName || '', 'vi'));
  },

  // Những gì 1 nhân viên đang nắm (việc chưa hoàn thành + dự án quản lý)
  _heldByEmployee(empId) {
    const tasks = ASMS.Store.getAll('tasks');
    const asAssignee = tasks.filter(t => t.assigneeId === empId && t.status !== 'completed');
    const asApprover = tasks.filter(t => t.approverId === empId && t.status !== 'completed' && t.assigneeId !== empId);
    const projects   = ASMS.Store.getAll('projects').filter(p => p.managerId === empId);
    return { asAssignee, asApprover, projects };
  },

  _custName(id) {
    if (!id) return 'Không gắn khách hàng';
    const c = ASMS.Store.getById('customers', id);
    return c ? (c.companyName || c.name || id) : id;
  },

  _empName(id) {
    const e = id ? ASMS.Store.getById('employees', id) : null;
    return e ? e.fullName : '—';
  },

  // ─── Render ───────────────────────────────────────────────────────
  render() {
    const canEdit = ASMS.Auth.canEdit('operations');
    return `
      <div class="page-header">
        <div>
          <h2><i data-lucide="workflow" style="width:20px;height:20px;vertical-align:-3px;margin-right:6px;color:var(--color-accent);"></i>Quy trình công ty</h2>
          <p style="color:var(--color-text-secondary);margin-top:4px;font-size:0.85rem;">Các quy trình vận hành chuẩn hoá của công ty. Bắt đầu với quy trình bàn giao công việc khi nhân sự thay đổi.</p>
        </div>
      </div>

      <div class="page-content" style="display:flex;flex-direction:column;gap:20px;">

        <!-- Quy trình: Bàn giao công việc -->
        <div style="background:var(--color-card-bg);border:1px solid var(--color-border);border-radius:12px;overflow:hidden;">
          <div style="padding:16px 20px;border-bottom:1px solid var(--color-border);display:flex;align-items:center;gap:12px;">
            <div style="width:40px;height:40px;border-radius:10px;background:rgba(59,130,246,0.14);display:flex;align-items:center;justify-content:center;flex-shrink:0;">
              <i data-lucide="users-round" style="width:20px;height:20px;color:var(--color-accent);"></i>
            </div>
            <div style="flex:1;">
              <div style="font-weight:700;font-size:1rem;">Bàn giao công việc</div>
              <div style="font-size:0.82rem;color:var(--color-text-secondary);">Chuyển toàn bộ việc đang phụ trách / chờ duyệt và dự án quản lý từ một nhân viên sang người khác — dùng khi nghỉ việc, nghỉ thai sản, luân chuyển.</div>
            </div>
          </div>

          <div style="padding:20px;display:flex;flex-direction:column;gap:18px;">

            <!-- Chọn người -->
            <div style="display:flex;gap:16px;flex-wrap:wrap;align-items:flex-end;">
              <div style="flex:1;min-width:220px;">
                <label class="form-label">Bàn giao TỪ nhân viên <span style="color:red">*</span></label>
                <select class="form-select" id="ho-from">
                  <option value="">— Chọn người bàn giao —</option>
                  ${this._activeEmployees().map(e => `<option value="${e.id}" ${e.id === this._fromId ? 'selected' : ''}>${ASMS.Utils.escapeHtml(e.fullName)}</option>`).join('')}
                </select>
              </div>
              <div style="font-size:1.4rem;color:var(--color-text-tertiary);padding-bottom:6px;">→</div>
              <div style="flex:1;min-width:220px;">
                <label class="form-label">Bàn giao ĐẾN nhân viên <span style="color:red">*</span></label>
                <select class="form-select" id="ho-to">
                  <option value="">— Chọn người nhận —</option>
                  ${this._activeEmployees().map(e => `<option value="${e.id}" ${e.id === this._toId ? 'selected' : ''}>${ASMS.Utils.escapeHtml(e.fullName)}</option>`).join('')}
                </select>
              </div>
            </div>

            <!-- Tuỳ chọn -->
            <div style="display:flex;gap:18px;flex-wrap:wrap;font-size:0.85rem;">
              <label style="display:flex;align-items:center;gap:7px;cursor:pointer;"><input type="checkbox" id="ho-opt-assignee" ${this._opts.assignee ? 'checked' : ''}> Việc đang phụ trách</label>
              <label style="display:flex;align-items:center;gap:7px;cursor:pointer;"><input type="checkbox" id="ho-opt-approver" ${this._opts.approver ? 'checked' : ''}> Việc đang chờ mình duyệt</label>
              <label style="display:flex;align-items:center;gap:7px;cursor:pointer;"><input type="checkbox" id="ho-opt-manager" ${this._opts.manager ? 'checked' : ''}> Quyền quản lý dự án</label>
            </div>

            <!-- Preview -->
            <div id="ho-preview"></div>

            <!-- Execute -->
            <div style="display:flex;justify-content:flex-end;gap:10px;border-top:1px solid var(--color-border);padding-top:16px;">
              ${canEdit
                ? `<button class="btn btn--primary" id="ho-execute" disabled><i data-lucide="arrow-right-left"></i> Thực hiện bàn giao</button>`
                : `<span style="font-size:0.82rem;color:var(--color-text-tertiary);">Bạn không có quyền chỉnh sửa công việc để thực hiện bàn giao.</span>`}
            </div>
          </div>
        </div>
      </div>`;
  },

  // ─── Preview ──────────────────────────────────────────────────────
  _renderPreview() {
    const box = document.getElementById('ho-preview');
    if (!box) return;
    if (!this._fromId) {
      box.innerHTML = `<div style="padding:18px;text-align:center;color:var(--color-text-tertiary);font-size:0.85rem;background:var(--color-bg-tertiary);border-radius:10px;">Chọn người bàn giao để xem khối lượng công việc đang nắm giữ.</div>`;
      this._syncExecuteBtn();
      return;
    }
    const held = this._heldByEmployee(this._fromId);
    const TasksP = ASMS.Pages.Tasks;
    const CustP  = ASMS.Pages.Customers;

    // Nhóm việc phụ trách theo khách hàng
    const byCust = {};
    held.asAssignee.forEach(t => {
      const k = t.customerId || '';
      if (!byCust[k]) byCust[k] = { count: 0, hours: 0 };
      byCust[k].count++;
      byCust[k].hours += (TasksP && TasksP._taskWorkloadHours) ? TasksP._taskWorkloadHours(t) : (parseFloat(t.estimatedHours) || 0);
    });
    const custRows = Object.keys(byCust).sort((a, b) => byCust[b].hours - byCust[a].hours).map(cid => {
      const cust = cid ? ASMS.Store.getById('customers', cid) : null;
      const badge = (cust && CustP && CustP._complexityBadge) ? CustP._complexityBadge(cust.complexityLevel, true) : '';
      return `
        <tr style="border-bottom:1px solid var(--color-border-light);">
          <td style="padding:7px 12px;">${ASMS.Utils.escapeHtml(this._custName(cid))}</td>
          <td style="padding:7px 12px;text-align:center;">${badge}</td>
          <td style="padding:7px 12px;text-align:center;">${byCust[cid].count}</td>
          <td style="padding:7px 12px;text-align:center;color:var(--color-text-secondary);">${Math.round(byCust[cid].hours)}h</td>
        </tr>`;
    }).join('');

    box.innerHTML = `
      <div style="background:var(--color-bg-tertiary);border:1px solid var(--color-border);border-radius:10px;padding:14px 16px;">
        <div style="display:flex;gap:18px;flex-wrap:wrap;margin-bottom:${held.asAssignee.length ? '12' : '0'}px;">
          <div><span style="font-size:1.3rem;font-weight:700;color:var(--color-accent);">${held.asAssignee.length}</span> <span style="font-size:0.82rem;color:var(--color-text-secondary);">việc đang phụ trách</span></div>
          <div><span style="font-size:1.3rem;font-weight:700;color:var(--color-warning);">${held.asApprover.length}</span> <span style="font-size:0.82rem;color:var(--color-text-secondary);">việc chờ mình duyệt</span></div>
          <div><span style="font-size:1.3rem;font-weight:700;color:var(--color-success);">${held.projects.length}</span> <span style="font-size:0.82rem;color:var(--color-text-secondary);">dự án quản lý</span></div>
        </div>
        ${held.asAssignee.length ? `
        <div style="font-size:0.74rem;font-weight:700;text-transform:uppercase;color:var(--color-text-tertiary);margin-bottom:6px;">Việc phụ trách theo khách hàng (tài liệu bàn giao)</div>
        <div style="border:1px solid var(--color-border);border-radius:8px;overflow:hidden;background:var(--color-card-bg);">
          <table style="width:100%;border-collapse:collapse;font-size:0.82rem;">
            <thead><tr style="background:var(--color-bg-tertiary);color:var(--color-text-secondary);font-size:0.72rem;text-transform:uppercase;">
              <th style="padding:7px 12px;text-align:left;">Khách hàng</th><th style="padding:7px 12px;text-align:center;">Độ PT</th><th style="padding:7px 12px;text-align:center;">Số việc</th><th style="padding:7px 12px;text-align:center;">Ước tải</th>
            </tr></thead>
            <tbody>${custRows}</tbody>
          </table>
        </div>` : `<div style="font-size:0.84rem;color:var(--color-text-tertiary);">Nhân viên này không có việc nào đang phụ trách.</div>`}
      </div>`;
    this._syncExecuteBtn();
    if (window.lucide) lucide.createIcons({ nodes: [box] });
  },

  _syncExecuteBtn() {
    const btn = document.getElementById('ho-execute');
    if (!btn) return;
    const ok = this._fromId && this._toId && this._fromId !== this._toId
      && (this._opts.assignee || this._opts.approver || this._opts.manager);
    btn.disabled = !ok;
  },

  // ─── Thực hiện bàn giao ───────────────────────────────────────────
  async _executeHandover() {
    if (!ASMS.Auth.canEdit('operations')) { ASMS.Utils.showNotification('Bạn không có quyền thực hiện bàn giao.', 'error'); return; }
    if (!this._fromId || !this._toId || this._fromId === this._toId) return;

    const held = this._heldByEmployee(this._fromId);
    const nAssignee = this._opts.assignee ? held.asAssignee.length : 0;
    const nApprover = this._opts.approver ? held.asApprover.length : 0;
    const nManager  = this._opts.manager  ? held.projects.length  : 0;
    if (nAssignee + nApprover + nManager === 0) {
      ASMS.Utils.showNotification('Không có mục nào để bàn giao theo lựa chọn hiện tại.', 'info');
      return;
    }

    const fromName = this._empName(this._fromId);
    const toName   = this._empName(this._toId);
    const ok = await ASMS.Utils.showConfirm(
      `Bàn giao từ "${fromName}" sang "${toName}"?`,
      `Sẽ chuyển: ${nAssignee} việc phụ trách · ${nApprover} việc chờ duyệt · ${nManager} dự án quản lý. Hành động này cập nhật hàng loạt và được ghi nhật ký.`,
      { okLabel: 'Bàn giao', cancelLabel: 'Huỷ' }
    );
    if (!ok) return;

    const TasksP = ASMS.Pages.Tasks;
    const note = `Bàn giao: ${fromName} → ${toName}`;
    let changed = 0;

    if (this._opts.assignee) {
      held.asAssignee.forEach(t => {
        ASMS.Store.update('tasks', t.id, { assigneeId: this._toId, updatedAt: new Date().toISOString() });
        if (TasksP && TasksP._addTaskHistory) TasksP._addTaskHistory(t.id, '🔁 Bàn giao người phụ trách', `${fromName} → ${toName}`, 'edit');
        changed++;
      });
    }
    if (this._opts.approver) {
      held.asApprover.forEach(t => {
        ASMS.Store.update('tasks', t.id, { approverId: this._toId, updatedAt: new Date().toISOString() });
        if (TasksP && TasksP._addTaskHistory) TasksP._addTaskHistory(t.id, '🔁 Bàn giao người duyệt', `${fromName} → ${toName}`, 'edit');
        changed++;
      });
    }
    if (this._opts.manager) {
      held.projects.forEach(p => {
        ASMS.Store.update('projects', p.id, { managerId: this._toId });
        changed++;
      });
    }

    // Nhật ký + thông báo cho người nhận
    if (ASMS.ActivityLog) {
      ASMS.ActivityLog.log('Bàn giao công việc', 'employee',
        `${note} — ${nAssignee} việc phụ trách, ${nApprover} việc chờ duyệt, ${nManager} dự án`, this._toId);
    }
    const toEmp = ASMS.Store.getById('employees', this._toId);
    if (ASMS.Notify && toEmp) {
      ASMS.Notify.push({
        recipientId: this._toId, type: 'assigned',
        actorId: ASMS.Auth.getCurrentUser()?.employeeId,
        title: `Bạn được bàn giao công việc từ ${fromName}`,
        message: `${nAssignee} việc phụ trách, ${nApprover} việc chờ duyệt, ${nManager} dự án quản lý`
      });
    }

    ASMS.Utils.showNotification(`Đã bàn giao ${changed} mục từ ${fromName} sang ${toName}.`, 'success');
    this._fromId = ''; this._toId = '';
    this._rerender();
  },

  _rerender() {
    const el = document.getElementById('app-content');
    if (!el) return;
    el.innerHTML = this.render();
    this.init();
    if (window.lucide) lucide.createIcons();
  },

  // ─── Init / wiring ────────────────────────────────────────────────
  init() {
    const from = document.getElementById('ho-from');
    const to   = document.getElementById('ho-to');
    from?.addEventListener('change', () => { this._fromId = from.value; this._renderPreview(); });
    to?.addEventListener('change',   () => { this._toId = to.value; this._syncExecuteBtn(); });

    document.getElementById('ho-opt-assignee')?.addEventListener('change', e => { this._opts.assignee = e.target.checked; this._syncExecuteBtn(); });
    document.getElementById('ho-opt-approver')?.addEventListener('change', e => { this._opts.approver = e.target.checked; this._syncExecuteBtn(); });
    document.getElementById('ho-opt-manager')?.addEventListener('change',  e => { this._opts.manager  = e.target.checked; this._syncExecuteBtn(); });

    document.getElementById('ho-execute')?.addEventListener('click', () => this._executeHandover());

    this._renderPreview();
  }
};
