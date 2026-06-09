/* ========================================
   5S Tax / ASMS — Ma trận phân quyền (UI dùng chung)
   ----------------------------------------
   Render bảng ĐỐI TƯỢNG × THAO TÁC kiểu MISA + khối "Dữ liệu khách hàng".
   Dùng CHUNG cho: trang Vai trò (/permissions) và Phân quyền riêng từng
   nhân viên (Cài đặt → Quản lý người dùng). Nhờ vậy 2 nơi luôn đồng bộ.
   ======================================== */
window.ASMS = window.ASMS || {};

ASMS.PermMatrix = (() => {
  const P = () => ASMS.Permissions;
  const _esc = (s) => ASMS.Utils.escapeHtml(s == null ? '' : String(s));

  // Bảng 1 nhóm: cột đối tượng + các cột thao tác; ô '·' = không hỗ trợ.
  function _groupHtml(group, grants, lock) {
    const ops  = P().OPERATIONS;
    const objs = P().objectsOfGroup(group.id);
    if (!objs.length) return '';
    const head = `<th style="padding:8px 6px;text-align:left;">${_esc(group.name)}</th>` +
      ops.map(o => `<th style="text-align:center;width:60px;font-size:0.72rem;font-weight:600;">${_esc(o.name)}</th>`).join('');
    const body = objs.map(o => {
      const og = grants[o.id] || {};
      const cells = ops.map(op => {
        if (!o.ops.includes(op.id))
          return `<td style="text-align:center;color:var(--color-border);">·</td>`;
        return `<td style="text-align:center;"><input type="checkbox" class="perm-op" data-object="${o.id}" data-op="${op.id}" ${og[op.id] ? 'checked' : ''} ${lock}></td>`;
      }).join('');
      return `<tr><td style="padding:6px;font-size:0.84rem;">${_esc(o.name)}</td>${cells}</tr>`;
    }).join('');
    return `
      <div class="perm-group" data-group="${group.id}" style="margin-top:14px;border:1px solid var(--color-border);border-radius:8px;overflow:hidden;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 12px;background:var(--color-bg-tertiary);">
          <div style="font-weight:700;font-size:0.86rem;"><i data-lucide="${group.icon}" style="width:14px;height:14px;vertical-align:middle;margin-right:5px;"></i>${_esc(group.name)}</div>
          <label style="display:flex;align-items:center;gap:6px;font-size:0.78rem;color:var(--color-text-secondary);cursor:pointer;">
            <input type="checkbox" class="perm-group-all" data-group="${group.id}" ${lock}> Toàn quyền nhóm
          </label>
        </div>
        <div class="table-container">
          <table class="data-table" style="margin:0;">
            <thead><tr>${head}</tr></thead>
            <tbody>${body}</tbody>
          </table>
        </div>
      </div>`;
  }

  // Khối "Dữ liệu khách hàng" — section × (Xem / Sửa)
  function _dataHtml(group, sections, lock) {
    const rows = P().SECTIONS.map(s => {
      const sv = sections[s.id] ? sections[s.id].view : false;
      const se = sections[s.id] ? sections[s.id].edit : false;
      return `
        <tr>
          <td style="padding:6px;font-size:0.84rem;">${_esc(s.name)}${s.sensitive ? ' <i data-lucide="lock" style="width:11px;height:11px;vertical-align:middle;color:var(--color-warning);"></i>' : ''}</td>
          <td style="text-align:center;width:80px;"><input type="checkbox" class="perm-section-view" data-section="${s.id}" ${sv ? 'checked' : ''} ${lock}></td>
          <td style="text-align:center;width:80px;"><input type="checkbox" class="perm-section-edit" data-section="${s.id}" ${se ? 'checked' : ''} ${lock}></td>
        </tr>`;
    }).join('');
    return `
      <div class="perm-group" data-group="${group.id}" style="margin-top:14px;border:1px solid var(--color-border);border-radius:8px;overflow:hidden;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 12px;background:var(--color-bg-tertiary);">
          <div style="font-weight:700;font-size:0.86rem;"><i data-lucide="${group.icon}" style="width:14px;height:14px;vertical-align:middle;margin-right:5px;"></i>${_esc(group.name)}</div>
          <label style="display:flex;align-items:center;gap:6px;font-size:0.78rem;color:var(--color-text-secondary);cursor:pointer;">
            <input type="checkbox" class="perm-group-all" data-group="${group.id}" ${lock}> Cho xem tất cả
          </label>
        </div>
        <div style="padding:6px 10px;font-size:0.76rem;color:var(--color-text-tertiary);">Phân quyền xem/sửa từng mảng dữ liệu nhạy cảm của khách hàng. Bỏ tick = ẩn.</div>
        <div class="table-container">
          <table class="data-table" style="margin:0;">
            <thead><tr><th style="padding:8px 6px;">Mảng dữ liệu</th><th style="text-align:center;">Xem</th><th style="text-align:center;">Sửa</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>`;
  }

  // HTML đầy đủ ma trận (banner + master toggle + các nhóm + dữ liệu KH).
  // opts: { lock:bool, title:string, subtitle:string }
  function bodyHtml(grants, sections, opts = {}) {
    grants = grants || {};
    sections = sections || {};
    const lock = opts.lock ? 'disabled' : '';
    const title = opts.title || 'Quyền hạn';
    const subtitle = opts.subtitle || 'tick từng thao tác trên từng đối tượng';
    const groupsHtml = P().GROUPS.map(g =>
      g.id === 'customerdata' ? _dataHtml(g, sections, lock) : _groupHtml(g, grants, lock)
    ).join('');
    return `
      <div class="perm-matrix-root">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px;border:1px solid var(--color-accent);border-radius:8px;background:var(--color-accent-bg);">
          <div style="font-weight:700;font-size:0.86rem;">${_esc(title)} <span style="font-weight:400;color:var(--color-text-secondary);font-size:0.78rem;">— ${_esc(subtitle)}</span></div>
          <label style="display:flex;align-items:center;gap:6px;font-size:0.82rem;font-weight:600;cursor:pointer;">
            <input type="checkbox" class="perm-master-all" ${lock}> Có toàn quyền trên tất cả
          </label>
        </div>
        ${groupsHtml}
      </div>`;
  }

  // Gắn sự kiện toggle: master + từng nhóm. root = phần tử chứa ma trận.
  function wireToggles(root) {
    root = root || document;
    const allBoxes = () => [...root.querySelectorAll('.perm-op, .perm-section-view, .perm-section-edit')];
    const groupBoxes = (gid) => [...root.querySelectorAll(`.perm-group[data-group="${gid}"] input[type=checkbox]:not(.perm-group-all)`)];
    const master = root.querySelector('.perm-master-all');
    if (master) master.addEventListener('change', () => {
      allBoxes().forEach(b => { b.checked = master.checked; });
      root.querySelectorAll('.perm-group-all').forEach(g => { g.checked = master.checked; });
    });
    root.querySelectorAll('.perm-group-all').forEach(g => {
      g.addEventListener('change', () => groupBoxes(g.dataset.group).forEach(b => { b.checked = g.checked; }));
    });
  }

  // Điền (áp) một bộ grants/sections vào các checkbox — dùng cho "Áp dụng mẫu vị trí".
  function fill(grants, sections, root) {
    root = root || document;
    grants = grants || {}; sections = sections || {};
    root.querySelectorAll('.perm-op').forEach(c => {
      const og = grants[c.dataset.object] || {};
      c.checked = !!og[c.dataset.op];
    });
    root.querySelectorAll('.perm-section-view').forEach(c => {
      const s = sections[c.dataset.section] || {}; c.checked = !!s.view;
    });
    root.querySelectorAll('.perm-section-edit').forEach(c => {
      const s = sections[c.dataset.section] || {}; c.checked = !!s.edit;
    });
  }

  // Đọc trạng thái checkbox -> { grants, sections }. root = phần tử chứa ma trận.
  function collect(root) {
    root = root || document;
    const grants = {};
    root.querySelectorAll('.perm-op').forEach(c => {
      const oid = c.dataset.object, op = c.dataset.op;
      grants[oid] = grants[oid] || {};
      grants[oid][op] = c.checked;
    });
    // Có thao tác khác -> mặc nhiên có quyền Xem
    Object.keys(grants).forEach(oid => {
      const g = grants[oid];
      if (g.add || g.edit || g.delete || g.config || g.export || g.approve) g.use = true;
    });
    const sections = {};
    P().SECTION_IDS.forEach(id => {
      const v = root.querySelector(`.perm-section-view[data-section="${id}"]`);
      const e = root.querySelector(`.perm-section-edit[data-section="${id}"]`);
      sections[id] = { view: !!(v && v.checked), edit: !!(e && e.checked) };
      if (sections[id].edit) sections[id].view = true;
    });
    return { grants, sections };
  }

  return { bodyHtml, wireToggles, collect, fill };
})();
