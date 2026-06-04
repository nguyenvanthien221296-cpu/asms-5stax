/* ========================================
   ASMS - Benefits Configuration
   Quản lý danh sách phúc lợi công ty
   ======================================== */
window.ASMS = window.ASMS || {};
ASMS.Pages = ASMS.Pages || {};

ASMS.Pages.BenefitsConfig = {
  render() {
    return `
      <div class="page-header">
        <div>
          <h2>Cấu hình Phúc Lợi</h2>
          <p style="color: var(--text-secondary); margin-top: 4px;">Quản lý các loại phúc lợi công ty cung cấp</p>
        </div>
        <div class="page-actions">
          <button class="btn btn--primary" id="ben-add-btn">
            <i data-lucide="plus"></i> Thêm phúc lợi
          </button>
        </div>
      </div>

      <div class="page-content">
        <div class="table-container" id="ben-table-container">
          <p style="text-align:center;color:var(--text-muted);padding:40px;">Đang tải...</p>
        </div>
      </div>
    `;
  },

  init() {
    this._renderBenefitsTable();
    document.getElementById('ben-add-btn')?.addEventListener('click', () => this._showBenefitModal());
  },

  _renderBenefitsTable() {
    const benefits = ASMS.Store.getAll('benefits');
    const container = document.getElementById('ben-table-container');

    if (!benefits || benefits.length === 0) {
      container.innerHTML = '<p style="text-align:center;padding:40px;color:var(--text-muted);">Chưa có phúc lợi nào</p>';
      return;
    }

    const rows = benefits.map(ben => `
      <tr style="${ben.isActive ? '' : 'opacity:0.5;'}">
        <td>${ASMS.Utils.escapeHtml(ben.id)}</td>
        <td>${ASMS.Utils.escapeHtml(ben.name)}</td>
        <td><span style="font-size:0.8rem;color:var(--text-secondary);">${ben.category}</span></td>
        <td>${ASMS.Utils.formatCurrency(ben.costPerMonth)}</td>
        <td>${ben.employerCost}${ben.costType === 'percentage' ? '%' : 'đ'}</td>
        <td>${ben.employeeCost}${ben.costType === 'percentage' ? '%' : 'đ'}</td>
        <td><span style="padding:3px 8px;border-radius:3px;font-size:0.75rem;${ben.isActive ? 'background:#e8f5e9;color:#2e7d32;' : 'background:#ffebee;color:#c62828;'}">${ben.isActive ? '✅ Đang dùng' : '❌ Không dùng'}</span></td>
        <td style="text-align:right;white-space:nowrap;">
          <button class="btn btn--sm btn--secondary ben-edit-btn" data-id="${ben.id}">Sửa</button>
          <button class="btn btn--sm btn--danger ben-delete-btn" data-id="${ben.id}">Xóa</button>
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
            <th>Chi phí/tháng</th>
            <th>CT %</th>
            <th>NV %</th>
            <th>Trạng thái</th>
            <th style="text-align:right;">Thao tác</th>
          </tr>
        </thead>
        <tbody>
          ${rows}
        </tbody>
      </table>
    `;

    container.querySelectorAll('.ben-edit-btn').forEach(btn => {
      btn.addEventListener('click', () => this._showBenefitModal(btn.dataset.id));
    });

    container.querySelectorAll('.ben-delete-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        if (confirm('Xác nhận xóa phúc lợi này?')) {
          ASMS.Store.remove('benefits', btn.dataset.id);
          this._renderBenefitsTable();
        }
      });
    });
  },

  _showBenefitModal(benId) {
    const isEdit = !!benId;
    const ben = isEdit ? ASMS.Store.getById('benefits', benId) : {};

    const content = `
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Tên<span style="color:var(--color-danger)">*</span></label>
          <input type="text" class="form-input" id="ben-modal-name" value="${ASMS.Utils.escapeHtml(ben.name || '')}" placeholder="VD: Bảo hiểm y tế">
        </div>
        <div class="form-group">
          <label class="form-label">Loại<span style="color:var(--color-danger)">*</span></label>
          <select class="form-select" id="ben-modal-category">
            <option value="insurance" ${(ben.category || 'insurance') === 'insurance' ? 'selected' : ''}>Bảo hiểm</option>
            <option value="wellness" ${ben.category === 'wellness' ? 'selected' : ''}>Sức khỏe & Phúc lợi</option>
            <option value="leave" ${ben.category === 'leave' ? 'selected' : ''}>Phép & Ngày lễ</option>
            <option value="other" ${ben.category === 'other' ? 'selected' : ''}>Khác</option>
          </select>
        </div>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Kiểu chi phí</label>
          <select class="form-select" id="ben-modal-costtype">
            <option value="fixed" ${(ben.costType || 'fixed') === 'fixed' ? 'selected' : ''}>Cố định</option>
            <option value="percentage" ${ben.costType === 'percentage' ? 'selected' : ''}>Theo %</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Chi phí/tháng</label>
          <input type="number" class="form-input" id="ben-modal-cost" value="${ben.costPerMonth || ''}" step="100000" min="0">
        </div>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Công ty trả (%)</label>
          <input type="number" class="form-input" id="ben-modal-employer" value="${ben.employerCost || ''}" step="10" min="0" max="100">
        </div>
        <div class="form-group">
          <label class="form-label">Nhân viên trả (%)</label>
          <input type="number" class="form-input" id="ben-modal-employee" value="${ben.employeeCost || ''}" step="10" min="0" max="100">
        </div>
      </div>
      <div class="form-row">
        <div class="form-group" style="flex:1;">
          <label class="form-label">Trạng thái</label>
          <label style="display:flex;align-items:center;gap:8px;margin-top:6px;cursor:pointer;">
            <input type="checkbox" id="ben-modal-active" ${ben.isActive ? 'checked' : ''} style="width:16px;height:16px;">
            <span style="font-size:0.9rem;">Đang dùng</span>
          </label>
        </div>
        <div class="form-group">
          <label class="form-label">Mô tả</label>
          <input type="text" class="form-input" id="ben-modal-desc" value="${ASMS.Utils.escapeHtml(ben.description || '')}">
        </div>
      </div>
    `;

    const modal = ASMS.Utils.createModal({
      title: isEdit ? '✏️ Sửa Phúc Lợi' : '➕ Thêm Phúc Lợi',
      content,
      saveText: isEdit ? 'Cập nhật' : 'Thêm mới',
      onSave: (overlay, hide) => {
        const name = document.getElementById('ben-modal-name').value.trim();
        if (!name) {
          ASMS.Utils.showNotification('Vui lòng điền tên phúc lợi', 'error');
          return;
        }

        const data = {
          name,
          category: document.getElementById('ben-modal-category').value,
          costPerMonth: parseFloat(document.getElementById('ben-modal-cost').value) || 0,
          costType: document.getElementById('ben-modal-costtype').value,
          employerCost: parseFloat(document.getElementById('ben-modal-employer').value) || 0,
          employeeCost: parseFloat(document.getElementById('ben-modal-employee').value) || 0,
          description: document.getElementById('ben-modal-desc').value.trim(),
          isActive: document.getElementById('ben-modal-active').checked
        };

        if (isEdit) {
          ASMS.Store.update('benefits', benId, data);
          ASMS.Utils.showNotification('Đã cập nhật phúc lợi!', 'success');
        } else {
          ASMS.Store.add('benefits', data);
          ASMS.Utils.showNotification('Đã thêm phúc lợi!', 'success');
        }
        hide();
        this._renderBenefitsTable();
      }
    });
    modal.show();
    if (window.lucide) lucide.createIcons();
  }
};
