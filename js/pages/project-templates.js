/* ========================================
   ASMS - Project Templates Library
   Thư viện dự án mẫu — tạo dự án nhanh từ mẫu có sẵn
   ======================================== */
window.ASMS = window.ASMS || {};
ASMS.Pages = ASMS.Pages || {};

ASMS.Pages.ProjectTemplates = {

  render() {
    return `
      <div class="page-header">
        <div>
          <h2>Thư viện Dự án mẫu</h2>
          <p style="color: var(--text-secondary); margin-top: 4px;">Tạo nhanh một dự án đầy đủ nhóm việc & checklist từ quy trình chuẩn — rồi tùy chỉnh theo khách hàng</p>
        </div>
        <div class="page-actions">
          ${ASMS.Auth.canEdit('operations') ? `<button class="btn btn--secondary" id="tpl-save-from-project-btn">
            <i data-lucide="bookmark-plus"></i> Lưu dự án thành mẫu
          </button>` : ''}
        </div>
      </div>
      <div class="page-content">
        <div id="tpl-grid"></div>
      </div>
    `;
  },

  init() {
    this._renderGrid();
    document.getElementById('tpl-save-from-project-btn')?.addEventListener('click', () => this._showSaveFromProjectModal());
    if (window.lucide) lucide.createIcons();
  },

  destroy() {},

  // ─── Helpers ────────────────────────────────────────────────
  _stats(tpl) {
    const sections = tpl.sections || [];
    let tasks = 0, subs = 0;
    sections.forEach(s => {
      (s.tasks || []).forEach(t => { tasks++; subs += (t.subtasks || []).length; });
    });
    return { sections: sections.length, tasks, subs };
  },

  _renderGrid() {
    const grid = document.getElementById('tpl-grid');
    if (!grid) return;
    const templates = ASMS.Store.getAll('projectTemplates');

    if (templates.length === 0) {
      grid.innerHTML = `<p style="text-align:center;color:var(--text-muted);padding:60px;">Chưa có mẫu nào. Nhấn "Lưu dự án thành mẫu" để tạo mẫu đầu tiên.</p>`;
      return;
    }

    grid.innerHTML = `
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:16px;margin-top:8px;">
        ${templates.map(tpl => {
          const s = this._stats(tpl);
          const color = tpl.color || 'var(--color-accent)';
          return `
          <div class="tpl-card" style="background:var(--color-card-bg);border:1px solid var(--color-border);border-radius:12px;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 1px 3px rgba(0,0,0,0.06);">
            <div style="height:5px;background:${color};"></div>
            <div style="padding:16px 16px 12px;flex:1;display:flex;flex-direction:column;">
              <div style="display:flex;align-items:flex-start;gap:10px;margin-bottom:8px;">
                <div style="width:38px;height:38px;border-radius:9px;background:${color}1f;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
                  <i data-lucide="${tpl.icon || 'folder'}" style="width:20px;height:20px;color:${color};"></i>
                </div>
                <div style="flex:1;min-width:0;">
                  <div style="font-weight:700;font-size:0.95rem;line-height:1.3;">${ASMS.Utils.escapeHtml(tpl.name)}</div>
                  <div style="margin-top:3px;display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                    ${tpl.category ? `<span class="badge badge--neutral" style="font-size:0.68rem;">${ASMS.Utils.escapeHtml(tpl.category)}</span>` : ''}
                    ${tpl.builtIn ? `<span style="font-size:0.68rem;color:var(--text-muted);">🔒 Mẫu hệ thống</span>` : `<span style="font-size:0.68rem;color:var(--color-success);">★ Mẫu của bạn</span>`}
                  </div>
                </div>
              </div>
              <p style="font-size:0.8rem;color:var(--text-secondary);line-height:1.5;margin:0 0 12px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;">${ASMS.Utils.escapeHtml(tpl.description || '')}</p>
              <div style="display:flex;gap:14px;font-size:0.75rem;color:var(--text-muted);margin-top:auto;padding-top:8px;border-top:1px dashed var(--color-border);">
                <span><i data-lucide="layers" style="width:13px;height:13px;vertical-align:-2px;"></i> ${s.sections} nhóm</span>
                <span><i data-lucide="check-square" style="width:13px;height:13px;vertical-align:-2px;"></i> ${s.tasks} việc</span>
                <span><i data-lucide="list" style="width:13px;height:13px;vertical-align:-2px;"></i> ${s.subs} mục con</span>
              </div>
            </div>
            <div style="display:flex;gap:8px;padding:12px 16px;background:var(--color-bg-tertiary);">
              <button class="btn btn--secondary btn--sm tpl-preview-btn" data-id="${tpl.id}" style="flex:1;">
                <i data-lucide="eye" style="width:14px;height:14px;"></i> Xem trước
              </button>
              ${ASMS.Auth.canEdit('operations') ? `<button class="btn btn--primary btn--sm tpl-create-btn" data-id="${tpl.id}" style="flex:1;">
                <i data-lucide="plus" style="width:14px;height:14px;"></i> Tạo dự án
              </button>
              ${tpl.builtIn ? '' : `<button class="btn btn--sm tpl-delete-btn" data-id="${tpl.id}" title="Xóa mẫu" style="color:var(--color-danger);border:1px solid var(--color-border);background:transparent;"><i data-lucide="trash-2" style="width:14px;height:14px;"></i></button>`}` : ''}
            </div>
          </div>`;
        }).join('')}
      </div>`;

    grid.querySelectorAll('.tpl-preview-btn').forEach(b => b.addEventListener('click', () => this._showPreview(b.dataset.id)));
    grid.querySelectorAll('.tpl-create-btn').forEach(b => b.addEventListener('click', () => this._showCreateModal(b.dataset.id)));
    grid.querySelectorAll('.tpl-delete-btn').forEach(b => b.addEventListener('click', () => this._deleteTemplate(b.dataset.id)));

    if (window.lucide) lucide.createIcons();
  },

  // ─── Preview ────────────────────────────────────────────────
  _showPreview(tplId) {
    const tpl = ASMS.Store.getById('projectTemplates', tplId);
    if (!tpl) return;
    const prioMap = { high: '🔴 Cao', medium: '🟡 TB', low: '🟢 Thấp' };

    const body = `
      <p style="font-size:0.83rem;color:var(--color-text-secondary);line-height:1.55;margin:0 0 16px;">${ASMS.Utils.escapeHtml(tpl.description || '')}</p>
      <div style="display:flex;flex-direction:column;gap:14px;">
        ${(tpl.sections || []).map((sec, i) => `
          <div style="border:1px solid var(--color-border);border-radius:8px;overflow:hidden;">
            <div style="display:flex;align-items:center;gap:8px;padding:9px 12px;background:${(sec.color||'#3b82f6')}1a;border-left:4px solid ${sec.color||'#3b82f6'};">
              <span style="font-weight:700;font-size:0.85rem;">${i+1}. ${ASMS.Utils.escapeHtml(sec.name)}</span>
              <span style="font-size:0.72rem;color:var(--text-muted);">${(sec.tasks||[]).length} công việc</span>
            </div>
            <div style="padding:6px 12px 10px;">
              ${(sec.tasks||[]).map(t => `
                <div style="padding:8px 0;border-bottom:1px dashed var(--color-border);">
                  <div style="font-weight:600;font-size:0.82rem;display:flex;gap:6px;align-items:center;">
                    <i data-lucide="check-square" style="width:14px;height:14px;color:var(--color-accent);flex-shrink:0;"></i>
                    ${ASMS.Utils.escapeHtml(t.title)}
                    <span style="font-size:0.68rem;color:var(--text-muted);font-weight:400;">${prioMap[t.priority]||''}${t.estimatedHours?` · ${t.estimatedHours}h`:''}</span>
                  </div>
                  ${t.description ? `<div style="font-size:0.74rem;color:var(--text-muted);margin:3px 0 0 20px;line-height:1.4;">${ASMS.Utils.escapeHtml(t.description)}</div>` : ''}
                  ${(t.subtasks||[]).length ? `<ul style="margin:5px 0 0 24px;padding:0;font-size:0.76rem;color:var(--color-text-secondary);line-height:1.6;">${t.subtasks.map(s => `<li>${ASMS.Utils.escapeHtml(typeof s === 'string' ? s : s.title)}</li>`).join('')}</ul>` : ''}
                </div>`).join('')}
            </div>
          </div>`).join('')}
      </div>
    `;

    const modal = ASMS.Utils.createModal({
      title: `<i data-lucide="${tpl.icon||'folder'}" style="width:16px;height:16px;vertical-align:middle;margin-right:6px;"></i>${ASMS.Utils.escapeHtml(tpl.name)}`,
      body,
      size: 'lg',
      footer: `<button class="btn btn--secondary" data-modal-close>Đóng</button><button class="btn btn--primary" id="tpl-preview-create">Tạo dự án từ mẫu này</button>`
    });
    modal.show();
    if (window.lucide) lucide.createIcons();
    document.getElementById('tpl-preview-create')?.addEventListener('click', () => {
      document.querySelector('.modal-overlay [data-modal-close]')?.click();
      document.querySelector('.modal-overlay')?.remove();
      this._showCreateModal(tplId);
    });
  },

  // ─── Create project from template ───────────────────────────
  _showCreateModal(tplId) {
    const tpl = ASMS.Store.getById('projectTemplates', tplId);
    if (!tpl) return;
    const customers = ASMS.Store.getAll('customers');
    const employees = ASMS.Store.getAll('employees').filter(e => e.status !== 'resigned');

    const content = `
      <form id="tpl-create-form">
        <div style="display:flex;align-items:center;gap:8px;padding:8px 12px;background:${(tpl.color||'#3b82f6')}1a;border-radius:6px;margin-bottom:14px;font-size:0.8rem;">
          <i data-lucide="${tpl.icon||'folder'}" style="width:15px;height:15px;flex-shrink:0;color:${tpl.color||'var(--color-accent)'};"></i>
          Tạo từ mẫu: <strong>${ASMS.Utils.escapeHtml(tpl.name)}</strong>
        </div>
        <div class="form-group">
          <label class="form-label">Tên dự án <span style="color:red">*</span></label>
          <input type="text" class="form-input" id="tpl-proj-name" value="${ASMS.Utils.escapeHtml(tpl.name)}" required autofocus>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Khách hàng / Client <span style="color:red">*</span></label>
            <select class="form-select" id="tpl-proj-cust">
              <option value="">Chọn khách hàng</option>
              ${customers.map(c => `<option value="${c.id}">${ASMS.Utils.escapeHtml(c.companyName||c.name)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Người quản trị (PM)</label>
            <select class="form-select" id="tpl-proj-manager">
              <option value="">— Không chỉ định —</option>
              ${employees.map(e => `<option value="${e.id}">${ASMS.Utils.escapeHtml(e.fullName)}</option>`).join('')}
            </select>
          </div>
        </div>
        <p style="font-size:0.76rem;color:var(--text-muted);margin:4px 0 0;">Mẫu sẽ tạo ${this._stats(tpl).sections} nhóm việc, ${this._stats(tpl).tasks} công việc kèm checklist. Bạn có thể chỉnh sửa toàn bộ sau khi tạo.</p>
      </form>
    `;

    const modal = ASMS.Utils.createModal({
      title: 'Tạo dự án từ mẫu',
      content,
      saveText: 'Tạo dự án',
      onSave: (overlay, hide) => {
        const name       = overlay.querySelector('#tpl-proj-name').value.trim();
        const customerId = overlay.querySelector('#tpl-proj-cust').value;
        const managerId  = overlay.querySelector('#tpl-proj-manager').value;
        if (!name) { ASMS.Utils.showNotification('Vui lòng nhập tên dự án', 'warning'); return; }
        if (!customerId) { ASMS.Utils.showNotification('Vui lòng chọn khách hàng', 'warning'); return; }

        const proj = this._instantiate(tpl, { name, customerId, managerId });
        hide();
        ASMS.Utils.showNotification(`Đã tạo dự án "${name}" từ mẫu!`, 'success');
        // Mở thẳng vào dự án vừa tạo
        ASMS.Pages.Tasks._currentSidebarFilter = 'project_' + proj.id;
        ASMS.Router.navigate('/tasks');
      }
    });
    modal.show();
    if (window.lucide) lucide.createIcons();
  },

  _instantiate(tpl, { name, customerId, managerId }) {
    const user = ASMS.Auth.getCurrentUser();
    const creatorId = user?.employeeId || null;

    const proj = ASMS.Store.add('projects', {
      name,
      description: tpl.description || '',
      customerId: customerId || null,
      managerId: managerId || null,
      parentId: null,
      status: 'active',
      fromTemplateId: tpl.id
    });

    (tpl.sections || []).forEach((sec, i) => {
      const section = ASMS.Store.add('sections', {
        projectId: proj.id,
        name: sec.name,
        order: i + 1,
        color: sec.color || '#3b82f6',
        collapsed: false
      });
      (sec.tasks || []).forEach(t => {
        const task = ASMS.Store.add('tasks', {
          sectionId: section.id,
          projectId: proj.id,
          title: t.title,
          description: t.description || '',
          customerId: customerId || null,
          assigneeId: null,
          creatorId,
          approverId: managerId || null,
          followers: [],
          parentId: null,
          serviceType: t.serviceType || 'Khác',
          priority: t.priority || 'medium',
          status: 'pending',
          progress: 0,
          startDate: null,
          dueDate: null,
          completedDate: null,
          estimatedHours: t.estimatedHours || 0,
          actualHours: 0,
          notes: '',
          comments: []
        });
        (t.subtasks || []).forEach(sub => {
          ASMS.Store.add('tasks', {
            parentId: task.id,
            title: typeof sub === 'string' ? sub : (sub.title || ''),
            assigneeId: null,
            creatorId,
            priority: 'medium',
            status: 'pending',
            progress: 0,
            dueDate: null
          });
        });
      });
    });

    ASMS.ActivityLog?.log('Tạo dự án từ mẫu', 'task', `Tạo dự án "${name}" từ mẫu "${tpl.name}"`, proj.id);
    return proj;
  },

  // ─── Save existing project as a new template ────────────────
  _showSaveFromProjectModal() {
    const projects = ASMS.Store.getAll('projects').filter(p => !p.parentId);
    if (projects.length === 0) {
      ASMS.Utils.showNotification('Chưa có dự án nào để lưu thành mẫu', 'warning');
      return;
    }

    const content = `
      <form id="tpl-save-form">
        <div class="form-group">
          <label class="form-label">Chọn dự án nguồn <span style="color:red">*</span></label>
          <select class="form-select" id="tpl-src-proj">
            <option value="">Chọn dự án...</option>
            ${projects.map(p => `<option value="${p.id}">${ASMS.Utils.escapeHtml(p.name)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Tên mẫu <span style="color:red">*</span></label>
          <input type="text" class="form-input" id="tpl-new-name" placeholder="VD: Quy trình quyết toán BCTC năm">
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Phân loại</label>
            <input type="text" class="form-input" id="tpl-new-cat" placeholder="VD: Thuế, BCTC, Hoàn thuế...">
          </div>
          <div class="form-group">
            <label class="form-label">Màu</label>
            <input type="color" class="form-input" id="tpl-new-color" value="#3b82f6" style="height:38px;padding:4px;">
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Mô tả</label>
          <textarea class="form-textarea" id="tpl-new-desc" rows="2" placeholder="Mô tả ngắn gọn về mẫu..."></textarea>
        </div>
        <p style="font-size:0.76rem;color:var(--text-muted);margin:0;">Hệ thống sẽ sao chép toàn bộ nhóm việc, công việc và checklist (không gồm người phụ trách, ngày, tiến độ) thành mẫu tái sử dụng.</p>
      </form>
    `;

    const modal = ASMS.Utils.createModal({
      title: '<i data-lucide="bookmark-plus" style="width:16px;height:16px;vertical-align:middle;margin-right:6px;"></i>Lưu dự án thành mẫu',
      content,
      saveText: 'Lưu mẫu',
      onSave: (overlay, hide) => {
        const projId = overlay.querySelector('#tpl-src-proj').value;
        const name   = overlay.querySelector('#tpl-new-name').value.trim();
        if (!projId) { ASMS.Utils.showNotification('Vui lòng chọn dự án nguồn', 'warning'); return; }
        if (!name)   { ASMS.Utils.showNotification('Vui lòng nhập tên mẫu', 'warning'); return; }

        const tpl = this._extractTemplate(projId, {
          name,
          category: overlay.querySelector('#tpl-new-cat').value.trim(),
          color: overlay.querySelector('#tpl-new-color').value,
          description: overlay.querySelector('#tpl-new-desc').value.trim()
        });
        if (tpl.sections.length === 0) {
          ASMS.Utils.showNotification('Dự án nguồn chưa có nhóm việc nào', 'warning');
          return;
        }
        ASMS.Store.add('projectTemplates', tpl);
        ASMS.ActivityLog?.log('Tạo mẫu dự án', 'task', `Lưu dự án thành mẫu "${name}"`);
        hide();
        ASMS.Utils.showNotification(`Đã lưu mẫu "${name}"!`, 'success');
        this._renderGrid();
      }
    });
    modal.show();
    if (window.lucide) lucide.createIcons();
  },

  _extractTemplate(projId, meta) {
    const proj     = ASMS.Store.getById('projects', projId);
    const sections = ASMS.Store.query('sections', s => s.projectId === projId).sort((a, b) => a.order - b.order);
    const topTasks = ASMS.Store.query('tasks', t => t.projectId === projId && !t.parentId);

    const tplSections = sections.map(sec => ({
      name: sec.name,
      color: sec.color || '#3b82f6',
      tasks: topTasks.filter(t => t.sectionId === sec.id).map(t => ({
        title: t.title,
        description: t.description || '',
        serviceType: t.serviceType || 'Khác',
        priority: t.priority || 'medium',
        estimatedHours: t.estimatedHours || 0,
        subtasks: ASMS.Store.query('tasks', s => s.parentId === t.id).map(s => s.title)
      }))
    })).filter(s => s.tasks.length > 0);

    return {
      id: 'TPL-' + Date.now(),
      name: meta.name,
      description: meta.description || (proj?.description || ''),
      category: meta.category || 'Khác',
      icon: 'folder',
      color: meta.color || '#3b82f6',
      builtIn: false,
      sections: tplSections
    };
  },

  async _deleteTemplate(tplId) {
    const tpl = ASMS.Store.getById('projectTemplates', tplId);
    if (!tpl || tpl.builtIn) return;
    const ok = await ASMS.Utils.showConfirm(
      `Xóa mẫu "${tpl.name}"?`,
      'Hành động này không xóa các dự án đã tạo từ mẫu, chỉ xóa mẫu khỏi thư viện.',
      { okLabel: 'Xóa', cancelLabel: 'Hủy', okClass: 'btn--danger' }
    );
    if (!ok) return;
    ASMS.Store.remove('projectTemplates', tplId);
    ASMS.Utils.showNotification('Đã xóa mẫu', 'success');
    this._renderGrid();
  }
};
