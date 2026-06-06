/* ========================================
   5S Tax / ASMS — Permission model (RBAC)
   Định nghĩa PHÂN HỆ (modules), danh mục quyền tinh (actions),
   và bộ vai trò mặc định. Dùng chung cho UI gating + seed + (Phase 4) rules.
   ======================================== */
window.ASMS = window.ASMS || {};

ASMS.Permissions = (() => {

  // ─── PHÂN HỆ: gom collection theo nghiệp vụ ──────────────────────
  // `collections` dùng để (Phase 4) Security Rules biết collection thuộc phân hệ nào.
  // Lưu ý: activityLogs & notifications KHÔNG gắn phân hệ (mọi user đăng nhập đều
  // ghi được — hệ thống tự ghi log chéo); chỉ giới hạn quyền XEM trang ở UI.
  const MODULES = [
    { id: 'operations', name: 'Công việc & Dự án', icon: 'check-square',
      collections: ['tasks', 'sections', 'projects', 'projectTemplates'] },
    { id: 'customers',  name: 'Khách hàng',         icon: 'users',
      collections: ['customers', 'risks'] },
    { id: 'finance',    name: 'Tài chính',          icon: 'dollar-sign',
      collections: ['invoices', 'expenses', 'payments', 'categories', 'revenuePlans', 'projectCostAllocations'] },
    { id: 'payroll',    name: 'Lương & Nhân sự',    icon: 'wallet',
      collections: ['employees', 'salaryComponents', 'employeeSalaryDetails', 'benefits', 'employeeBenefits', 'payrollRecords', 'timesheets'] },
    { id: 'tax',        name: 'Thuế',               icon: 'receipt',
      collections: ['taxObligationTypes', 'taxObligationConfigs', 'taxFilings'] },
    { id: 'system',     name: 'Hệ thống',           icon: 'settings',
      collections: ['users', 'roles', 'roleDefinitions'] }
  ];

  const MODULE_IDS = MODULES.map(m => m.id);

  // ─── QUYỀN TINH (chỉ enforce ở UI, không ở DB) ───────────────────
  const ACTIONS = [
    { id: 'approve_task',      name: 'Duyệt công việc',            module: 'operations' },
    { id: 'delete_task',       name: 'Xóa công việc',              module: 'operations' },
    { id: 'delete_project',    name: 'Xóa dự án',                  module: 'operations' },
    { id: 'export_data',       name: 'Xuất Excel / báo cáo',       module: null },
    { id: 'edit_salary_config',name: 'Cấu hình lương & phúc lợi',  module: 'payroll' },
    { id: 'manage_users',      name: 'Quản lý người dùng',         module: 'system' },
    { id: 'manage_roles',      name: 'Quản lý vai trò & phân quyền',module: 'system' }
  ];

  // Tạo map phân hệ {view, edit} cho mọi module
  function _allModules(view, edit) {
    const p = {};
    MODULE_IDS.forEach(id => { p[id] = { view: !!view, edit: !!edit }; });
    return p;
  }
  // Tạo map từ danh sách view/edit riêng
  function _perm(map) {
    const p = _allModules(false, false);
    Object.keys(map).forEach(id => { if (p[id]) p[id] = { view: !!map[id].view, edit: !!map[id].edit }; });
    return p;
  }

  // ─── VAI TRÒ MẶC ĐỊNH ────────────────────────────────────────────
  // isSystem:true = vai trò lõi, KHÔNG xóa được. 'admin' luôn là super-admin.
  function buildDefaultRoleDefinitions() {
    return [
      {
        id: 'admin', name: 'Quản trị viên', description: 'Toàn quyền hệ thống (super-admin)',
        isSystem: true,
        permissions: _allModules(true, true),
        actions: ACTIONS.map(a => a.id)
      },
      {
        id: 'manager', name: 'Quản lý', description: 'Quản lý vận hành, tài chính, nhân sự',
        isSystem: true,
        permissions: _perm({
          operations: { view: true, edit: true }, customers: { view: true, edit: true },
          finance: { view: true, edit: true }, payroll: { view: true, edit: true },
          tax: { view: true, edit: true }, system: { view: false, edit: false }
        }),
        actions: ['approve_task', 'delete_task', 'delete_project', 'export_data']
      },
      {
        id: 'staff', name: 'Nhân viên', description: 'Nhân viên nghiệp vụ',
        isSystem: true,
        permissions: _perm({
          operations: { view: true, edit: true }, customers: { view: true, edit: true },
          tax: { view: true, edit: true }
        }),
        actions: ['delete_task', 'export_data']
      },
      {
        id: 'audit', name: 'Kiểm toán (Audit)', description: 'Xem toàn bộ phân hệ, không chỉnh sửa',
        isSystem: false,
        permissions: _allModules(true, false),
        actions: ['export_data']
      },
      {
        id: 'hanhchinh', name: 'Hành chính', description: 'Công việc, khách hàng, thuế',
        isSystem: false,
        permissions: _perm({
          operations: { view: true, edit: true }, customers: { view: true, edit: true },
          tax: { view: true, edit: true }
        }),
        actions: ['delete_task', 'delete_project', 'export_data']
      }
    ];
  }

  // Bộ quyền tinh mặc định của 1 vai trò chuẩn (null nếu là vai trò admin tự tạo)
  function defaultActionsFor(roleId) {
    const def = buildDefaultRoleDefinitions().find(r => r.id === roleId);
    return def ? def.actions : null;
  }

  // Phân hệ chứa 1 collection (cho rules/UI tra ngược)
  function moduleOfCollection(collection) {
    const m = MODULES.find(mod => mod.collections.includes(collection));
    return m ? m.id : null;
  }

  // Danh sách vai trò của 1 user (hỗ trợ đa vai trò; fallback role đơn cũ)
  function rolesOf(user) {
    if (!user) return [];
    if (Array.isArray(user.roles) && user.roles.length) return user.roles;
    return user.role ? [user.role] : [];
  }

  // Tính QUYỀN TỔNG HỢP (union) từ nhiều vai trò.
  // Trả về { permissions:{module:{view,edit}}, actions:[...], isAdmin }.
  function computeEffective(roleIds) {
    const defs = ASMS.Store.getAll('roleDefinitions');
    const perms = {};
    MODULE_IDS.forEach(id => { perms[id] = { view: false, edit: false }; });
    const actionSet = new Set();
    let isAdmin = false;

    (roleIds || []).forEach(rid => {
      if (rid === 'admin') isAdmin = true;
      const def = defs.find(d => d.id === rid);
      if (!def) return;
      MODULE_IDS.forEach(id => {
        const p = def.permissions && def.permissions[id];
        if (p) {
          if (p.view) perms[id].view = true;
          if (p.edit) { perms[id].edit = true; perms[id].view = true; }
        }
      });
      (def.actions || []).forEach(a => actionSet.add(a));
    });

    if (isAdmin) {
      MODULE_IDS.forEach(id => { perms[id] = { view: true, edit: true }; });
      ACTIONS.forEach(a => actionSet.add(a.id));
    }
    return { permissions: perms, actions: [...actionSet], isAdmin };
  }

  return {
    MODULES, MODULE_IDS, ACTIONS,
    buildDefaultRoleDefinitions, defaultActionsFor,
    moduleOfCollection, rolesOf, computeEffective
  };
})();
