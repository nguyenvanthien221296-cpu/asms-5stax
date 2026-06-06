/* ========================================
   5S Tax / ASMS — Trang Phân quyền (RBAC admin)
   Tạo/sửa/xóa vai trò + ma trận quyền theo phân hệ + quyền tinh.
   ======================================== */
window.ASMS = window.ASMS || {};
ASMS.Pages = ASMS.Pages || {};

ASMS.Pages.Roles = (() => {
  const P = () => ASMS.Permissions;

  // slug id từ tên vai trò (bỏ dấu tiếng Việt)
  function _slugify(s) {
    return (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/đ/g, 'd').replace(/Đ/g, 'D')
      .toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 24) || 'role';
  }
  function _uniqueId(base) {
    const ids = new Set(ASMS.Store.getAll('roleDefinitions').map(r => r.id));
    if (!ids.has(base)) return base;
    let i = 2; while (ids.has(base + i)) i++; return base + i;
  }
  function _usageCount(roleId) {
    return ASMS.Store.getAll('users').filter(u => P().rolesOf(u).includes(roleId)).length;
  }
  function _esc(s) { return ASMS.Utils.escapeHtml(s == null ? '' : String(s)); }

  // ─── RENDER ──────────────────────────────────────────────────────
  function render() {
    const roles = ASMS.Store.getAll('roleDefinitions');
    const modules = P().MODULES;

    const rows = roles.map(r => {
      const granted = modules.filter(m => r.permissions && r.permissions[m.id] && r.permissions[m.id].view)
        .map(m => m.name);
      const users = _usageCount(r.id);
      const badge = r.isSystem
        ? `<span class="badge" style="background:var(--color-accent-bg);color:var(--color-accent);">Hệ thống</span>`
        : `<span class="badge" style="background:var(--color-bg-tertiary);color:var(--color-text-secondary);">Tùy chỉnh</span>`;
      const canDelete = !r.isSystem;
      return `
        <tr>
          <td>
            <div style="font-weight:600;">${_esc(r.name)} ${r.id === 'admin' ? '<i data-lucide="crown" style="width:13px;height:13px;color:var(--color-warning);vertical-align:middle;"></i>' : ''}</div>
            <div style="font-size:0.78rem;color:var(--color-text-tertiary);">${_esc(r.description || '')}</div>
            <div style="font-size:0.7rem;color:var(--color-text-tertiary);margin-top:2px;">id: ${_esc(r.id)}</div>
          </td>
          <td>${badge}</td>
          <td style="text-align:center;">${users}</td>
          <td style="font-size:0.78rem;color:var(--color-text-secondary);">${granted.length ? granted.join(', ') : '<span style="color:var(--color-text-tertiary)">— không có —</span>'}</td>
          <td style="text-align:right;white-space:nowrap;">
            <button class="btn btn--sm btn--secondary btn-edit-role" data-id="${r.id}" title="Sửa quyền"><i data-lucide="edit-2" style="width:14px;height:14px;"></i></button>
            ${canDelete ? `<button class="btn btn--sm btn--danger btn-delete-role" data-id="${r.id}" title="Xóa vai trò" style="margin-left:4px;"><i data-lucide="trash-2" style="width:14px;height:14px;"></i></button>` : ''}
          </td>
        </tr>`;
    }).join('');

    return `
      <div class="page-header" style="display:flex;justify-content:space-between;align-items:flex-start;gap:16px;flex-wrap:wrap;">
        <div>
          <h1 class="page-title"><i data-lucide="shield-check" style="width:22px;height:22px;vertical-align:middle;margin-right:6px;"></i>Phân quyền</h1>
          <p class="page-subtitle">Tạo vai trò và phân quyền truy cập theo từng phân hệ. Quyền có hiệu lực cho cả giao diện và cơ sở dữ liệu.</p>
        </div>
        <button class="btn btn--primary" id="btn-create-role"><i data-lucide="plus" style="width:16px;height:16px;margin-right:5px;"></i>Tạo vai trò mới</button>
      </div>

      <div class="card" style="padding:0;overflow:hidden;">
        <div class="table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>Vai trò</th>
                <th>Loại</th>
                <th style="text-align:center;">Người dùng</th>
                <th>Xem được phân hệ</th>
                <th style="text-align:right;">Thao tác</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>

      <div style="margin-top:14px;font-size:0.8rem;color:var(--color-text-tertiary);line-height:1.7;">
        <i data-lucide="info" style="width:14px;height:14px;vertical-align:middle;"></i>
        Vai trò <b>Quản trị viên (admin)</b> luôn toàn quyền, không thể chỉnh hay xóa. Vai trò <b>Hệ thống</b> không xóa được nhưng chỉnh được quyền.
        Đổi quyền có hiệu lực với người dùng sau khi họ <b>đăng nhập lại</b>.
      </div>
    `;
  }

  function init() {
    document.getElementById('btn-create-role')?.addEventListener('click', () => _showRoleModal(null));
    document.querySelectorAll('.btn-edit-role').forEach(b =>
      b.addEventListener('click', () => _showRoleModal(b.dataset.id)));
    document.querySelectorAll('.btn-delete-role').forEach(b =>
      b.addEventListener('click', () => _deleteRole(b.dataset.id)));
    if (window.lucide) lucide.createIcons();
  }

  function _refresh() {
    const el = document.getElementById('app-content');
    if (el) { el.innerHTML = render(); init(); }
  }

  // ─── MODAL TẠO/SỬA ───────────────────────────────────────────────
  function _showRoleModal(roleId) {
    const isNew = !roleId;
    const role = isNew
      ? { name: '', description: '', permissions: {}, actions: [], isSystem: false }
      : ASMS.Store.getById('roleDefinitions', roleId);
    if (!role) return;

    const isAdminRole = role.id === 'admin';
    const lock = isAdminRole ? 'disabled' : '';
    const modules = P().MODULES;
    const actions = P().ACTIONS;

    const matrixRows = modules.map(m => {
      const pv = role.permissions && role.permissions[m.id] ? role.permissions[m.id].view : false;
      const pe = role.permissions && role.permissions[m.id] ? role.permissions[m.id].edit : false;
      const v = isAdminRole ? true : pv;
      const e = isAdminRole ? true : pe;
      return `
        <tr>
          <td style="padding:8px 6px;">${_esc(m.name)}</td>
          <td style="text-align:center;"><input type="checkbox" class="perm-view" data-module="${m.id}" ${v ? 'checked' : ''} ${lock}></td>
          <td style="text-align:center;"><input type="checkbox" class="perm-edit" data-module="${m.id}" ${e ? 'checked' : ''} ${lock}></td>
        </tr>`;
    }).join('');

    const actionRows = actions.map(a => {
      const checked = isAdminRole || (role.actions && role.actions.includes(a.id));
      return `<label style="display:flex;align-items:center;gap:8px;padding:6px 0;font-size:0.85rem;">
        <input type="checkbox" class="perm-action" data-action="${a.id}" ${checked ? 'checked' : ''} ${lock}> ${_esc(a.name)}
      </label>`;
    }).join('');

    const modal = ASMS.Utils.createModal({
      title: `<i data-lucide="shield-check" style="width:18px;height:18px;vertical-align:middle;margin-right:6px;"></i>${isNew ? 'Tạo vai trò mới' : 'Sửa vai trò: ' + _esc(role.name)}`,
      width: '640px',
      body: `
        ${isAdminRole ? `<div style="margin-bottom:14px;padding:10px 14px;background:var(--color-warning-bg);border:1px solid var(--color-warning);border-radius:8px;font-size:0.8rem;color:var(--color-warning);">Vai trò Quản trị viên luôn toàn quyền — chỉ xem, không chỉnh.</div>` : ''}
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;">
          <div>
            <label class="form-label">Tên vai trò <span style="color:var(--color-danger)">*</span></label>
            <input type="text" id="role-name" class="form-input" value="${_esc(role.name)}" placeholder="VD: Kế toán trưởng" ${isAdminRole ? 'disabled' : ''}>
          </div>
          <div>
            <label class="form-label">Mô tả</label>
            <input type="text" id="role-desc" class="form-input" value="${_esc(role.description)}" placeholder="Mô tả ngắn" ${isAdminRole ? 'disabled' : ''}>
          </div>
        </div>

        <div style="margin-top:18px;">
          <div style="font-weight:600;font-size:0.85rem;margin-bottom:6px;">Quyền theo phân hệ <span style="font-weight:400;color:var(--color-text-tertiary);font-size:0.78rem;">(Xem / Sửa — áp dụng cả ở cơ sở dữ liệu)</span></div>
          <div class="table-container" style="border:1px solid var(--color-border);border-radius:8px;">
            <table class="data-table" style="margin:0;">
              <thead><tr><th style="padding:8px 6px;">Phân hệ</th><th style="text-align:center;width:90px;">Xem</th><th style="text-align:center;width:90px;">Sửa</th></tr></thead>
              <tbody>${matrixRows}</tbody>
            </table>
          </div>
        </div>

        <div style="margin-top:18px;">
          <div style="font-weight:600;font-size:0.85rem;margin-bottom:6px;">Quyền chi tiết <span style="font-weight:400;color:var(--color-text-tertiary);font-size:0.78rem;">(áp dụng ở giao diện)</span></div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:0 16px;padding:8px 12px;border:1px solid var(--color-border);border-radius:8px;">
            ${actionRows}
          </div>
        </div>

        <div id="role-modal-error" style="display:none;margin-top:14px;padding:10px 14px;background:var(--color-danger-bg);border:1px solid var(--color-danger);border-radius:8px;font-size:0.8rem;color:var(--color-danger);"></div>
      `,
      footer: isAdminRole
        ? `<button class="btn btn--secondary" data-modal-close>Đóng</button>`
        : `<button class="btn btn--secondary" data-modal-close>Hủy</button>
           <button class="btn btn--primary" id="btn-role-save"><i data-lucide="save" style="width:14px;height:14px;margin-right:5px;"></i>Lưu</button>`
    });

    modal.show();
    if (window.lucide) lucide.createIcons();

    if (!isAdminRole) {
      document.getElementById('btn-role-save').addEventListener('click', () => _saveRole(isNew, roleId, modal));
    }
  }

  function _saveRole(isNew, roleId, modal) {
    const errEl = document.getElementById('role-modal-error');
    const showErr = (m) => { if (errEl) { errEl.textContent = m; errEl.style.display = ''; } };

    const name = document.getElementById('role-name').value.trim();
    const description = document.getElementById('role-desc').value.trim();
    if (!name) { showErr('Vui lòng nhập tên vai trò.'); return; }

    const permissions = {};
    P().MODULE_IDS.forEach(id => {
      const v = document.querySelector(`.perm-view[data-module="${id}"]`);
      const e = document.querySelector(`.perm-edit[data-module="${id}"]`);
      permissions[id] = { view: !!(v && v.checked), edit: !!(e && e.checked) };
      // Sửa được thì mặc nhiên xem được
      if (permissions[id].edit) permissions[id].view = true;
    });
    const actions = [...document.querySelectorAll('.perm-action:checked')].map(c => c.dataset.action);

    if (isNew) {
      const id = _uniqueId(_slugify(name));
      ASMS.Store.add('roleDefinitions', { id, name, description, isSystem: false, permissions, actions });
      ASMS.ActivityLog && ASMS.ActivityLog.log('Tạo vai trò', 'system', `Tạo vai trò "${name}" (${id})`);
      ASMS.Utils.showNotification(`Đã tạo vai trò "${name}".`, 'success');
    } else {
      ASMS.Store.update('roleDefinitions', roleId, { name, description, permissions, actions });
      ASMS.ActivityLog && ASMS.ActivityLog.log('Sửa vai trò', 'system', `Cập nhật quyền vai trò "${name}" (${roleId})`);
      ASMS.Utils.showNotification(`Đã cập nhật vai trò "${name}".`, 'success');
    }

    // Tính lại quyền tổng hợp roles/{uid} cho mọi user (để Security Rules cập nhật ngay)
    if (ASMS.Auth.syncAllRolesDocs) ASMS.Auth.syncAllRolesDocs();

    if (modal.hide) modal.hide(); else document.querySelector('.modal-overlay [data-modal-close]')?.click();
    _refresh();
  }

  async function _deleteRole(roleId) {
    const role = ASMS.Store.getById('roleDefinitions', roleId);
    if (!role) return;
    if (role.isSystem) { ASMS.Utils.showNotification('Không thể xóa vai trò hệ thống.', 'error'); return; }
    const count = _usageCount(roleId);
    if (count > 0) {
      ASMS.Utils.showNotification(`Còn ${count} người dùng đang ở vai trò này. Hãy đổi vai trò họ trước khi xóa.`, 'error');
      return;
    }
    const ok = await ASMS.Utils.showConfirm('Xóa vai trò này?', `Vai trò "${role.name}" sẽ bị xóa. Hành động không thể hoàn tác.`);
    if (!ok) return;
    ASMS.Store.remove('roleDefinitions', roleId);
    ASMS.ActivityLog && ASMS.ActivityLog.log('Xóa vai trò', 'system', `Xóa vai trò "${role.name}" (${roleId})`);
    ASMS.Utils.showNotification('Đã xóa vai trò.', 'success');
    _refresh();
  }

  return { render, init };
})();
