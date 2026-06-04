/* ========================================
   ASMS - Salary Components Configuration
   Quản lý các thành phần lương
   ======================================== */
window.ASMS = window.ASMS || {};
ASMS.Pages = ASMS.Pages || {};

ASMS.Pages.SalaryConfig = {
  render() {
    return `
      <div class="page-header">
        <div>
          <h2>Cấu hình Thành phần Lương</h2>
          <p style="color: var(--text-secondary); margin-top: 4px;">Quản lý các loại phụ cấp, thưởng, giữ, phạt</p>
        </div>
        <div class="page-actions">
          <button class="btn btn--primary" id="comp-add-btn">
            <i data-lucide="plus"></i> Thêm thành phần
          </button>
        </div>
      </div>

      <div class="page-content">
        <div class="table-container" id="comp-table-container">
          <p style="text-align:center;color:var(--text-muted);padding:40px;">Đang tải...</p>
        </div>
      </div>
    `;
  },

  init() {
    this._renderComponentsTable();
    document.getElementById('comp-add-btn')?.addEventListener('click', () => this._showComponentModal());
  },

  _renderComponentsTable() {
    const components = ASMS.Store.getAll('salaryComponents');
    const container = document.getElementById('comp-table-container');

    if (!components || components.length === 0) {
      container.innerHTML = '<p style="text-align:center;padding:40px;color:var(--text-muted);">Chưa có thành phần lương nào</p>';
      return;
    }

    const rows = components.map(comp => `
      <tr>
        <td>${ASMS.Utils.escapeHtml(comp.id)}</td>
        <td>${ASMS.Utils.escapeHtml(comp.name)}</td>
        <td><span style="padding:2px 8px;border-radius:4px;font-size:0.75rem;${comp.type === 'allowance' ? 'background:#e8f5e9;color:#2e7d32;' : comp.type === 'overtime' ? 'background:#fff3e0;color:#e65100;' : comp.type === 'bonus' ? 'background:#e3f2fd;color:#1565c0;' : comp.type === 'deduction' ? 'background:#fce4ec;color:#c2185b;' : 'background:#fff9c4;color:#f57f17;'}">${comp.type}</span></td>
        <td>${ASMS.Utils.formatCurrency(comp.defaultValue)}</td>
        <td style="font-size:0.8rem;color:var(--text-secondary);">${comp.applicableTo?.join(', ') || 'all'}</td>
        <td style="text-align:right;white-space:nowrap;">
          <button class="btn btn--sm btn--secondary comp-edit-btn" data-id="${comp.id}">Sửa</button>
          <button class="btn btn--sm btn--danger comp-delete-btn" data-id="${comp.id}">Xóa</button>
        </td>
      </tr>
    `).join('');

    container.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Tên</th>
            <th>Loại</th>
            <th>Giá trị mặc định</th>
            <th>Áp dụng cho</th>
            <th style="text-align:right;">Thao tác</th>
          </tr>
        </thead>
        <tbody>
          ${rows}
        </tbody>
      </table>
    `;

    container.querySelectorAll('.comp-edit-btn').forEach(btn => {
      btn.addEventListener('click', () => this._showComponentModal(btn.dataset.id));
    });

    container.querySelectorAll('.comp-delete-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        if (confirm('Xác nhận xóa thành phần lương này?')) {
          ASMS.Store.remove('salaryComponents', btn.dataset.id);
          this._renderComponentsTable();
        }
      });
    });
  },

  _showComponentModal(compId) {
    const isEdit = !!compId;
    const comp = isEdit ? ASMS.Store.getById('salaryComponents', compId) : {};

    const content = `
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Tên<span style="color:var(--color-danger)">*</span></label>
          <input type="text" class="form-input" id="comp-modal-name" value="${ASMS.Utils.escapeHtml(comp.name || '')}" placeholder="VD: Phụ cấp nhà ở">
        </div>
        <div class="form-group">
          <label class="form-label">Loại<span style="color:var(--color-danger)">*</span></label>
          <select class="form-select" id="comp-modal-type">
            <option value="allowance" ${(comp.type || 'allowance') === 'allowance' ? 'selected' : ''}>Phụ cấp</option>
            <option value="overtime" ${comp.type === 'overtime' ? 'selected' : ''}>Tăng ca</option>
            <option value="bonus" ${comp.type === 'bonus' ? 'selected' : ''}>Thưởng</option>
            <option value="deduction" ${comp.type === 'deduction' ? 'selected' : ''}>Khấu trừ</option>
            <option value="penalty" ${comp.type === 'penalty' ? 'selected' : ''}>Phạt/Giữ</option>
          </select>
        </div>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Giá trị mặc định (VND)</label>
          <input type="number" class="form-input" id="comp-modal-value" value="${comp.defaultValue || ''}" step="100000" min="0">
        </div>
        <div class="form-group">
          <label class="form-label">Áp dụng cho</label>
          <select class="form-select" id="comp-modal-applicable">
            <option value="all" ${(comp.applicableTo?.[0] || 'all') === 'all' ? 'selected' : ''}>Tất cả</option>
            <option value="manager" ${comp.applicableTo?.includes('manager') ? 'selected' : ''}>Quản lý</option>
            <option value="staff" ${comp.applicableTo?.includes('staff') ? 'selected' : ''}>Nhân viên</option>
          </select>
        </div>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Mô tả</label>
          <input type="text" class="form-input" id="comp-modal-desc" value="${ASMS.Utils.escapeHtml(comp.description || '')}">
        </div>
      </div>
    `;

    const modal = ASMS.Utils.createModal({
      title: isEdit ? '✏️ Sửa Thành phần Lương' : '➕ Thêm Thành phần Lương',
      content,
      saveText: isEdit ? 'Cập nhật' : 'Thêm mới',
      onSave: (overlay, hide) => {
        const name = document.getElementById('comp-modal-name').value.trim();
        if (!name) {
          ASMS.Utils.showNotification('Vui lòng điền tên thành phần', 'error');
          return;
        }

        const data = {
          name,
          type: document.getElementById('comp-modal-type').value,
          defaultValue: parseFloat(document.getElementById('comp-modal-value').value) || 0,
          applicableTo: [document.getElementById('comp-modal-applicable').value],
          description: document.getElementById('comp-modal-desc').value.trim()
        };

        if (isEdit) {
          ASMS.Store.update('salaryComponents', compId, data);
          ASMS.Utils.showNotification('Đã cập nhật thành phần lương!', 'success');
        } else {
          ASMS.Store.add('salaryComponents', data);
          ASMS.Utils.showNotification('Đã thêm thành phần lương!', 'success');
        }
        hide();
        this._renderComponentsTable();
      }
    });
    modal.show();
    if (window.lucide) lucide.createIcons();
  }
};
