/* ========================================
   ASMS - Danh mục Dịch vụ (Master Catalog)
   Quản lý danh sách dịch vụ chuẩn để gán phí cho khách hàng.
   Đây là DỮ LIỆU THAM CHIẾU — không phải dữ liệu nghiệp vụ KH.
   ======================================== */
window.ASMS = window.ASMS || {};
ASMS.Pages = ASMS.Pages || {};

ASMS.Pages.Services = {

  // Nhóm dịch vụ + màu hiển thị
  CATEGORIES: {
    accounting: { label: 'Kế toán',  color: '#3b82f6' },
    tax:        { label: 'Thuế',     color: '#ef4444' },
    insurance:  { label: 'Bảo hiểm', color: '#10b981' },
    payroll:    { label: 'Lương',    color: '#f59e0b' },
    consulting: { label: 'Tư vấn',   color: '#8b5cf6' },
    other:      { label: 'Khác',     color: '#6b7280' }
  },

  UNITS: ['tháng', 'quý', 'năm', 'lần', 'gói', 'giờ', 'bộ'],

  _canEdit() { return ASMS.Auth.canEdit('customers'); },

  render() {
    return `
      <div class="page-header">
        <div>
          <h2>Danh mục Dịch vụ</h2>
          <p style="color: var(--text-secondary); margin-top: 4px;">
            Danh sách dịch vụ chuẩn của công ty — dùng để cấu hình phí cho từng khách hàng.
            Đây là dữ liệu tham chiếu; <strong>đơn giá ở đây chỉ là gợi ý điền nhanh</strong>,
            không ảnh hưởng báo cáo tài chính.
          </p>
        </div>
        <div class="page-actions">
          ${this._canEdit() ? `<button class="btn btn--primary" id="svc-add-btn">
            <i data-lucide="plus"></i> Thêm dịch vụ
          </button>` : ''}
        </div>
      </div>
      <div class="page-content">
        <div id="svc-stats" style="margin-bottom:16px;"></div>
        <div id="svc-table-wrap"></div>
      </div>
    `;
  },

  init() {
    this._renderStats();
    this._renderTable();
    document.getElementById('svc-add-btn')?.addEventListener('click', () => this._openForm(null));
    if (window.lucide) lucide.createIcons();
  },

  destroy() {},

  // ─── Stats ──────────────────────────────────────────────────
  _renderStats() {
    const el = document.getElementById('svc-stats');
    if (!el) return;
    const list = ASMS.Store.getAll('services');
    const active = list.filter(s => s.isActive !== false);
    const byCat = {};
    active.forEach(s => { byCat[s.category] = (byCat[s.category] || 0) + 1; });

    const chips = Object.entries(this.CATEGORIES).map(([key, meta]) => {
      const n = byCat[key] || 0;
      if (!n) return '';
      return `<span style="display:inline-flex;align-items:center;gap:5px;padding:3px 10px;border-radius:20px;
        background:${meta.color}1a;color:${meta.color};font-size:0.78rem;font-weight:600;">
        ${meta.label}: ${n}</span>`;
    }).filter(Boolean).join('');

    el.innerHTML = `
      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
        <span style="font-size:0.82rem;color:var(--text-muted);">
          <strong style="color:var(--color-text-primary);font-size:1rem;">${active.length}</strong> dịch vụ đang áp dụng
        </span>
        ${chips}
      </div>`;
  },

  // ─── Table ──────────────────────────────────────────────────
  _renderTable() {
    const wrap = document.getElementById('svc-table-wrap');
    if (!wrap) return;
    const list = [...ASMS.Store.getAll('services')].sort((a, b) =>
      (a.category || '').localeCompare(b.category || '') ||
      (a.name || '').localeCompare(b.name || ''));
    const canEdit = this._canEdit();

    if (!list.length) {
      wrap.innerHTML = `<p style="text-align:center;color:var(--text-muted);padding:60px;">
        Chưa có dịch vụ nào.${canEdit ? ' Nhấn "Thêm dịch vụ" để bắt đầu.' : ''}</p>`;
      return;
    }

    const billingBadge = (b) => b === 'monthly'
      ? `<span style="color:#06b6d4;font-weight:600;">📅 Hàng tháng</span>`
      : `<span style="color:#8b5cf6;font-weight:600;">⚡ 1 lần</span>`;

    wrap.innerHTML = `
      <table class="data-table" style="width:100%;border-collapse:collapse;">
        <thead>
          <tr>
            <th>Tên dịch vụ</th>
            <th>Nhóm</th>
            <th style="text-align:right;">Đơn giá gợi ý</th>
            <th>Đơn vị</th>
            <th>Loại phí mặc định</th>
            <th style="text-align:center;">Trạng thái</th>
            ${canEdit ? '<th style="width:90px;"></th>' : ''}
          </tr>
        </thead>
        <tbody>
          ${list.map(s => {
            const meta = this.CATEGORIES[s.category] || this.CATEGORIES.other;
            const inactive = s.isActive === false;
            return `
            <tr style="${inactive ? 'opacity:0.5;' : ''}">
              <td><strong>${ASMS.Utils.escapeHtml(s.name)}</strong></td>
              <td><span style="display:inline-block;padding:2px 9px;border-radius:5px;
                  background:${meta.color}1a;color:${meta.color};font-size:0.76rem;font-weight:600;">
                  ${meta.label}</span></td>
              <td style="text-align:right;font-weight:600;">
                ${s.defaultPrice ? ASMS.Utils.formatCurrency(s.defaultPrice) : '—'}</td>
              <td style="color:var(--text-muted);">/${ASMS.Utils.escapeHtml(s.unit || '')}</td>
              <td>${billingBadge(s.defaultBilling)}</td>
              <td style="text-align:center;">
                ${inactive
                  ? '<span style="color:var(--text-muted);font-size:0.78rem;">Ngừng</span>'
                  : '<span style="color:var(--color-success);font-size:0.78rem;">● Áp dụng</span>'}</td>
              ${canEdit ? `<td style="text-align:center;white-space:nowrap;">
                <button class="icon-btn svc-edit" data-id="${s.id}" title="Sửa"
                  style="background:none;border:none;cursor:pointer;padding:4px;color:var(--color-accent);">
                  <i data-lucide="pencil" style="width:16px;height:16px;"></i></button>
                <button class="icon-btn svc-del" data-id="${s.id}" title="Xóa"
                  style="background:none;border:none;cursor:pointer;padding:4px;color:var(--color-danger);">
                  <i data-lucide="trash-2" style="width:16px;height:16px;"></i></button>
              </td>` : ''}
            </tr>`;
          }).join('')}
        </tbody>
      </table>`;

    if (canEdit) {
      wrap.querySelectorAll('.svc-edit').forEach(b =>
        b.addEventListener('click', () => this._openForm(b.dataset.id)));
      wrap.querySelectorAll('.svc-del').forEach(b =>
        b.addEventListener('click', () => this._delete(b.dataset.id)));
    }
    if (window.lucide) lucide.createIcons();
  },

  // ─── Add / Edit Modal ───────────────────────────────────────
  _openForm(serviceId) {
    if (!this._canEdit()) {
      ASMS.Utils.showNotification('Bạn không có quyền chỉnh sửa danh mục dịch vụ', 'error');
      return;
    }
    const s = serviceId ? (ASMS.Store.getById('services', serviceId) || {}) : {};

    const content = `
      <form id="svc-form">
        <div class="form-group">
          <label class="form-label">Tên dịch vụ <span style="color:red">*</span></label>
          <input type="text" class="form-input" id="svc-name" value="${ASMS.Utils.escapeHtml(s.name || '')}"
            placeholder="VD: Kế toán trọn gói" required autofocus>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Nhóm dịch vụ</label>
            <select class="form-select" id="svc-category">
              ${Object.entries(this.CATEGORIES).map(([k, m]) =>
                `<option value="${k}" ${s.category === k ? 'selected' : ''}>${m.label}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Đơn vị</label>
            <select class="form-select" id="svc-unit">
              ${this.UNITS.map(u => `<option value="${u}" ${s.unit === u ? 'selected' : ''}>${u}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Đơn giá gợi ý (VNĐ)</label>
            <input type="number" class="form-input" id="svc-price" value="${s.defaultPrice || ''}" min="0" step="100000">
            <span style="font-size:0.72rem;color:var(--text-muted);">Chỉ để điền nhanh — giá thật đặt theo từng KH.</span>
          </div>
          <div class="form-group">
            <label class="form-label">Loại phí mặc định</label>
            <select class="form-select" id="svc-billing">
              <option value="monthly"  ${s.defaultBilling !== 'one-time' ? 'selected' : ''}>📅 Thu hàng tháng</option>
              <option value="one-time" ${s.defaultBilling === 'one-time' ? 'selected' : ''}>⚡ Thu 1 lần</option>
            </select>
          </div>
        </div>
        <div class="form-group">
          <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-size:0.88rem;">
            <input type="checkbox" id="svc-active" ${s.isActive !== false ? 'checked' : ''}>
            Đang áp dụng (hiện trong danh sách chọn khi cấu hình phí KH)
          </label>
        </div>
      </form>`;

    const modal = ASMS.Utils.createModal({
      title: serviceId ? 'Sửa dịch vụ' : 'Thêm dịch vụ',
      content,
      saveText: serviceId ? 'Lưu thay đổi' : 'Thêm dịch vụ',
      onSave: (overlay, hide) => {
        const name = overlay.querySelector('#svc-name').value.trim();
        if (!name) { ASMS.Utils.showNotification('Vui lòng nhập tên dịch vụ', 'warning'); return; }
        const data = {
          name,
          category:       overlay.querySelector('#svc-category').value,
          unit:           overlay.querySelector('#svc-unit').value,
          defaultPrice:   parseFloat(overlay.querySelector('#svc-price').value) || 0,
          defaultBilling: overlay.querySelector('#svc-billing').value,
          isActive:       overlay.querySelector('#svc-active').checked
        };
        if (serviceId) {
          ASMS.Store.update('services', serviceId, data);
          ASMS.ActivityLog.log(`Cập nhật dịch vụ "${name}"`, 'service', { serviceId, ...data });
          ASMS.Utils.showNotification('Đã cập nhật dịch vụ', 'success');
        } else {
          const n = ASMS.Store.add('services', data);
          ASMS.ActivityLog.log(`Thêm dịch vụ "${name}"`, 'service', { serviceId: n.id, ...data });
          ASMS.Utils.showNotification('Đã thêm dịch vụ mới', 'success');
        }
        hide();
        this._renderStats();
        this._renderTable();
      }
    });
    modal.show();
    if (window.lucide) lucide.createIcons();
  },

  // ─── Delete ─────────────────────────────────────────────────
  async _delete(serviceId) {
    const s = ASMS.Store.getById('services', serviceId);
    if (!s) return;

    // Cảnh báo nếu đang có KH dùng dịch vụ này (toàn vẹn dữ liệu)
    const usedBy = ASMS.Store.getAll('customers').filter(c =>
      (c.serviceItems || []).some(it => it.serviceId === serviceId));
    const warn = usedBy.length
      ? `Có ${usedBy.length} khách hàng đang dùng dịch vụ này. Lịch sử phí của họ KHÔNG bị xóa (đã lưu tên + giá riêng), nhưng dịch vụ sẽ biến mất khỏi danh sách chọn.`
      : 'Dịch vụ sẽ bị xóa khỏi danh mục.';

    const ok = await ASMS.Utils.showConfirm(
      `Xóa dịch vụ "${s.name}"?`, warn,
      { cancelLabel: 'Hủy', okLabel: 'Xóa dịch vụ', okClass: 'btn--danger' });
    if (!ok) return;

    ASMS.Store.remove('services', serviceId);
    ASMS.ActivityLog.log(`Xóa dịch vụ "${s.name}"`, 'service', { serviceId });
    ASMS.Utils.showNotification('Đã xóa dịch vụ', 'success');
    this._renderStats();
    this._renderTable();
  }
};
