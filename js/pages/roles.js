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

  // ─── HƯỚNG DẪN (gập/mở) ─────────────────────────────────────────
  function _guideHtml() {
    const chip = (t) => `<span style="display:inline-block;padding:1px 7px;border-radius:6px;background:var(--color-bg-tertiary);border:1px solid var(--color-border);font-size:0.72rem;font-weight:600;">${t}</span>`;
    return `
      <details style="margin-bottom:14px;border:1px solid var(--color-border);border-radius:10px;overflow:hidden;background:var(--color-card-bg);">
        <summary style="cursor:pointer;list-style:none;padding:12px 16px;display:flex;align-items:center;gap:8px;font-weight:700;font-size:0.9rem;background:var(--color-accent-bg);">
          <i data-lucide="help-circle" style="width:17px;height:17px;color:var(--color-accent);"></i>
          Hướng dẫn phân quyền — cách hoạt động & cách dùng
          <span style="margin-left:auto;font-weight:400;font-size:0.78rem;color:var(--color-text-tertiary);">(bấm để mở/đóng)</span>
        </summary>
        <div style="padding:16px;font-size:0.85rem;line-height:1.75;color:var(--color-text-secondary);">

          <div style="font-weight:700;color:var(--color-text);margin-bottom:4px;">🧩 Cơ chế 2 tầng</div>
          <ul style="margin:0 0 14px;padding-left:20px;">
            <li><b>Tầng 1 — Vị trí (bộ quyền mẫu):</b> định nghĩa sẵn quyền cho từng vị trí (Quản lý, Nhân viên, Kế toán…) ngay tại bảng bên dưới. Gán vị trí cho nhân viên là họ có ngay bộ quyền đó.</li>
            <li><b>Tầng 2 — Quyền riêng từng người:</b> mở hồ sơ một nhân viên rồi tinh chỉnh thêm/bớt → <b>ghi đè</b> vị trí cho riêng người đó. Hai người cùng vị trí vẫn có thể khác quyền.</li>
          </ul>

          <div style="font-weight:700;color:var(--color-text);margin-bottom:4px;">📋 Quy trình 3 bước</div>
          <ol style="margin:0 0 14px;padding-left:20px;">
            <li><b>Tạo/sửa vị trí</b> ở bảng dưới (bấm ✏️) — tick từng <i>thao tác</i> trên từng <i>đối tượng</i>.</li>
            <li>Vào <b>Cài đặt → Quản lý người dùng → Sửa</b> nhân viên → chọn <b>Vị trí</b>.</li>
            <li>Nếu cần khác biệt: bấm <b>"Xem & tinh chỉnh quyền…"</b> để chỉnh riêng cho người đó.</li>
          </ol>

          <div style="font-weight:700;color:var(--color-text);margin-bottom:4px;">⚙️ 7 cột thao tác nghĩa là gì</div>
          <div style="margin-bottom:14px;">
            ${chip('Xem')} chỉ đọc · ${chip('Thêm')} tạo mới · ${chip('Sửa')} chỉnh sửa · ${chip('Xóa')} xóa bản ghi ·
            ${chip('Xuất Excel')} tải dữ liệu ra file · ${chip('Duyệt')} phê duyệt (chỉ Công việc) · ${chip('Cấu hình')} thiết lập (vd lương, danh mục).
            <div style="margin-top:6px;color:var(--color-text-tertiary);font-size:0.8rem;">Ô <b>·</b> = đối tượng đó không có thao tác này.</div>
          </div>

          <div style="font-weight:700;color:var(--color-text);margin-bottom:4px;">🔒 Dữ liệu khách hàng nhạy cảm</div>
          <p style="margin:0 0 14px;">Khối <b>"Dữ liệu khách hàng"</b> trong ma trận cho phép ẩn/hiện riêng 3 mảng: <b>Mức phí & hợp đồng</b>, <b>Số liệu tài chính</b> (doanh thu/chi phí/lợi nhuận), <b>Thông tin liên hệ</b>. Bỏ tick = vị trí/nhân viên đó không thấy mảng dữ liệu đó.</p>

          <div style="font-weight:700;color:var(--color-text);margin-bottom:4px;">📁 Phạm vi dự án (giới hạn theo dữ liệu)</div>
          <p style="margin:0 0 14px;">Trong hồ sơ nhân viên, bật <b>"Giới hạn theo dự án được giao"</b> rồi chọn dự án → nhân viên chỉ thấy <b>khách hàng & công việc của các dự án đó</b>. Mỗi dự án chọn <b>"Toàn bộ việc"</b> hoặc <b>"Chỉ việc của mình"</b>. Cũng gán được từ màn dự án (menu → "Thành viên dự án").</p>

          <div style="padding:10px 14px;background:var(--color-warning-bg);border:1px solid var(--color-warning);border-radius:8px;color:var(--color-warning);font-size:0.82rem;">
            <b>Lưu ý:</b> Vị trí <b>Quản trị viên</b> luôn toàn quyền (không chỉnh được). Mọi thay đổi quyền chỉ có hiệu lực <b>sau khi nhân viên đăng nhập lại</b>.
          </div>
        </div>
      </details>`;
  }

  // ─── RENDER ──────────────────────────────────────────────────────
  // Phần thân (toolbar + bảng + ghi chú) — dùng cho cả trang riêng lẫn nhúng vào Cài đặt.
  function _bodyHtml() {
    const roles = ASMS.Store.getAll('roleDefinitions');
    const modules = P().MODULES;

    const rows = roles.map(r => {
      const eff = P().deriveLegacyFromGrants(P().grantsOfRole(r));
      const granted = modules.filter(m => eff.permissions[m.id] && eff.permissions[m.id].view)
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
            ${canDelete ? `<button class="btn btn--sm btn--danger btn-delete-role" data-id="${r.id}" title="Xóa vị trí" style="margin-left:4px;"><i data-lucide="trash-2" style="width:14px;height:14px;"></i></button>` : ''}
          </td>
        </tr>`;
    }).join('');

    return `
      ${_guideHtml()}
      <div style="display:flex;justify-content:flex-end;margin-bottom:12px;">
        <button class="btn btn--primary btn--sm" id="btn-create-role"><i data-lucide="plus" style="width:15px;height:15px;margin-right:5px;"></i>Tạo vị trí mới</button>
      </div>
      <div class="card" style="padding:0;overflow:hidden;">
        <div class="table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>Vị trí</th>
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
        Vị trí <b>Quản trị viên (admin)</b> luôn toàn quyền, không thể chỉnh hay xóa. Vị trí <b>Hệ thống</b> không xóa được nhưng chỉnh được quyền.
        Đổi quyền có hiệu lực với người dùng sau khi họ <b>đăng nhập lại</b>.
      </div>`;
  }

  // Trang đứng riêng (route /permissions — giữ để URL trực tiếp vẫn chạy)
  function render() {
    return `
      <div class="page-header">
        <div>
          <h1 class="page-title"><i data-lucide="shield-check" style="width:22px;height:22px;vertical-align:middle;margin-right:6px;"></i>Vị trí & quyền mẫu</h1>
          <p class="page-subtitle">Định nghĩa các <b>vị trí</b> (bộ quyền mẫu dùng lại). Gán vị trí cho nhân viên ở <b>Cài đặt → Quản lý người dùng</b>, rồi tinh chỉnh quyền cho từng người ngay tại đó.</p>
        </div>
      </div>
      ${_bodyHtml()}`;
  }

  // Bản NHÚNG vào trang Cài đặt (không có page-header riêng)
  function renderEmbed() { return _bodyHtml(); }

  function init() {
    document.getElementById('btn-create-role')?.addEventListener('click', () => _showRoleModal(null));
    document.querySelectorAll('.btn-edit-role').forEach(b =>
      b.addEventListener('click', () => _showRoleModal(b.dataset.id)));
    document.querySelectorAll('.btn-delete-role').forEach(b =>
      b.addEventListener('click', () => _deleteRole(b.dataset.id)));
    if (window.lucide) lucide.createIcons();
  }

  // Vẽ lại: ưu tiên container nhúng trong Cài đặt, nếu không thì trang riêng.
  function _refresh() {
    const embed = document.getElementById('roles-embed-wrap');
    if (embed) { embed.innerHTML = renderEmbed(); init(); return; }
    const el = document.getElementById('app-content');
    if (el) { el.innerHTML = render(); init(); }
  }

  // Ma trận quyền (object × thao tác) render bằng module dùng chung ASMS.PermMatrix.

  // ─── MODAL TẠO/SỬA ───────────────────────────────────────────────
  function _showRoleModal(roleId) {
    const isNew = !roleId;
    const role = isNew
      ? { name: '', description: '', grants: {}, sections: {}, isSystem: false }
      : ASMS.Store.getById('roleDefinitions', roleId);
    if (!role) return;

    const isAdminRole = role.id === 'admin';
    const lock = isAdminRole ? 'disabled' : '';
    // grants/sections hiệu lực hiện tại (suy ra nếu vai trò cũ chưa migrate)
    const grants   = isNew ? {} : P().grantsOfRole(role);
    const sections = isNew ? {} : P().sectionsOfRole(role);

    const matrixHtml = ASMS.PermMatrix.bodyHtml(grants, sections, {
      lock: isAdminRole, title: 'Quyền hạn của vai trò'
    });

    const modal = ASMS.Utils.createModal({
      title: `<i data-lucide="shield-check" style="width:18px;height:18px;vertical-align:middle;margin-right:6px;"></i>${isNew ? 'Tạo vai trò mới' : 'Sửa vai trò: ' + _esc(role.name)}`,
      width: '920px',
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

        <div style="margin-top:16px;">${matrixHtml}</div>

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
      ASMS.PermMatrix.wireToggles(document);
      document.getElementById('btn-role-save').addEventListener('click', () => _saveRole(isNew, roleId, modal));
    }
  }

  function _saveRole(isNew, roleId, modal) {
    const errEl = document.getElementById('role-modal-error');
    const showErr = (m) => { if (errEl) { errEl.textContent = m; errEl.style.display = ''; } };

    const name = document.getElementById('role-name').value.trim();
    const description = document.getElementById('role-desc').value.trim();
    if (!name) { showErr('Vui lòng nhập tên vai trò.'); return; }

    // Đọc ma trận quyền (object × thao tác) + hạng mục dữ liệu KH
    const { grants, sections } = ASMS.PermMatrix.collect(document);

    if (isNew) {
      const id = _uniqueId(_slugify(name));
      ASMS.Store.add('roleDefinitions', { id, name, description, isSystem: false, grants, sections, _grantsMigrated: true });
      ASMS.ActivityLog && ASMS.ActivityLog.log('Tạo vai trò', 'system', `Tạo vai trò "${name}" (${id})`);
      ASMS.Utils.showNotification(`Đã tạo vai trò "${name}".`, 'success');
    } else {
      ASMS.Store.update('roleDefinitions', roleId, { name, description, grants, sections, _grantsMigrated: true });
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

  return { render, renderEmbed, init };
})();
