/* ========================================
   5S Tax / ASMS — Phạm vi dữ liệu theo dự án (row-level scope)
   ----------------------------------------
   Giới hạn nhân viên BỊ SCOPE (user.scoped=true) chỉ thấy các DỰ ÁN họ được
   giao (user.projectScope = [{projectId, mode}]) + khách hàng & công việc của
   các dự án đó. mode 'assigned' = trong dự án đó chỉ thấy việc giao cho mình.
   Pha 4.1 = lọc ở GIAO DIỆN. (Pha 4.2 sẽ enforce ở Firestore Rules.)
   ======================================== */
window.ASMS = window.ASMS || {};

ASMS.Scope = (() => {
  const _user = () => (ASMS.Auth && ASMS.Auth.getCurrentUser && ASMS.Auth.getCurrentUser()) || null;

  // User có bị giới hạn phạm vi không? (admin/super-admin KHÔNG bị giới hạn)
  function isScoped() {
    const u = _user();
    return !!(u && u.scoped === true && u.isAdmin !== true);
  }

  // map projectId -> mode ('full' | 'assigned')
  function scopeMap() {
    const u = _user();
    const m = {};
    ((u && u.projectScope) || []).forEach(s => { if (s && s.projectId) m[s.projectId] = s.mode || 'full'; });
    return m;
  }

  // Tập id dự án trong phạm vi (đã tính cả dự án con: con kế thừa cha)
  function visibleProjectIdSet() {
    const all = (ASMS.Store && ASMS.Store.getAll('projects')) || [];
    if (!isScoped()) return new Set(all.map(p => p.id));
    const m = scopeMap();
    const allowed = new Set(Object.keys(m));
    // Dự án con kế thừa quyền của cha (nếu cha trong phạm vi)
    let changed = true;
    while (changed) {
      changed = false;
      all.forEach(p => {
        if (p.parentId && allowed.has(p.parentId) && !allowed.has(p.id)) { allowed.add(p.id); changed = true; }
      });
    }
    return allowed;
  }

  function canSeeProject(projectId) {
    if (!isScoped()) return true;
    return visibleProjectIdSet().has(projectId);
  }

  // Danh sách dự án nhìn thấy (đã lọc)
  function visibleProjects() {
    const all = (ASMS.Store && ASMS.Store.getAll('projects')) || [];
    if (!isScoped()) return all;
    const ids = visibleProjectIdSet();
    return all.filter(p => ids.has(p.id));
  }

  // Khách hàng nhìn thấy = KH có ít nhất 1 dự án trong phạm vi
  function visibleCustomerIdSet() {
    const s = new Set();
    visibleProjects().forEach(p => { if (p.customerId) s.add(p.customerId); });
    return s;
  }
  function canSeeCustomer(customerId) {
    if (!isScoped()) return true;
    if (!customerId) return false;
    return visibleCustomerIdSet().has(customerId);
  }

  // Mode của user trên 1 dự án (tính cả kế thừa cha). null nếu ngoài phạm vi.
  function _modeForProject(projectId) {
    const m = scopeMap();
    if (m[projectId]) return m[projectId];
    // kế thừa từ cha gần nhất trong phạm vi
    const all = (ASMS.Store && ASMS.Store.getAll('projects')) || [];
    let p = all.find(x => x.id === projectId);
    let guard = 0;
    while (p && p.parentId && guard++ < 50) {
      if (m[p.parentId]) return m[p.parentId];
      p = all.find(x => x.id === p.parentId);
    }
    return null;
  }

  function canSeeTask(task) {
    if (!isScoped()) return true;
    if (!task) return false;
    const u = _user();
    // Luôn thấy việc được giao cho chính mình (kể cả ngoài dự án / standalone)
    if (task.assigneeId && u && u.employeeId && task.assigneeId === u.employeeId) return true;
    if (!task.projectId) return false;
    const mode = _modeForProject(task.projectId);
    if (!mode) return false;
    if (mode === 'full') return true;
    // mode 'assigned' -> chỉ việc của mình (đã xử lý ở trên) -> còn lại ẩn
    return false;
  }

  return {
    isScoped, scopeMap, visibleProjects, visibleProjectIdSet,
    canSeeProject, canSeeCustomer, visibleCustomerIdSet, canSeeTask
  };
})();
