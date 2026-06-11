/* ========================================
   5S Tax / ASMS — Permission model (RBAC, MISA-style)
   ----------------------------------------
   Mô hình MỚI: ma trận ĐỐI TƯỢNG (object/bảng dữ liệu) × THAO TÁC
   (use/add/edit/delete/export/approve/config). Đây là NGUỒN SỰ THẬT.
   Mô hình CŨ {permissions:{module:{view,edit}}, actions[]} được SUY RA
   (derive) từ ma trận để TƯƠNG THÍCH NGƯỢC — toàn bộ canView/canEdit/canDo
   và Firestore Rules tiếp tục chạy không cần sửa.
   ======================================== */
window.ASMS = window.ASMS || {};

ASMS.Permissions = (() => {

  // ─── PHÂN HỆ (giữ nguyên — dùng cho rules + derive view/edit) ─────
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

  // ─── THAO TÁC (cột của ma trận, kiểu MISA) ───────────────────────
  const OPERATIONS = [
    { id: 'use',     name: 'Xem' },
    { id: 'add',     name: 'Thêm' },
    { id: 'edit',    name: 'Sửa' },
    { id: 'delete',  name: 'Xóa' },
    { id: 'export',  name: 'Xuất Excel' },
    { id: 'approve', name: 'Duyệt' },
    { id: 'config',  name: 'Cấu hình' }
  ];
  const OPERATION_IDS = OPERATIONS.map(o => o.id);

  // ─── NHÓM (khối gập trong trang phân quyền) ──────────────────────
  const GROUPS = [
    { id: 'management',   name: 'Quản lý nghiệp vụ',          icon: 'briefcase' },
    { id: 'tax',          name: 'Thuế',                        icon: 'receipt' },
    { id: 'hr',           name: 'Nhân sự & Lương',             icon: 'wallet' },
    { id: 'finance',      name: 'Tài chính',                   icon: 'dollar-sign' },
    { id: 'system',       name: 'Hệ thống',                    icon: 'settings' },
    { id: 'customerdata', name: 'Dữ liệu khách hàng (chi tiết)', icon: 'lock' }
  ];

  // ─── ĐỐI TƯỢNG (hàng của ma trận = từng bảng dữ liệu) ────────────
  // module: phân hệ chứa đối tượng (để derive view/edit + rules).
  // ops: các thao tác đối tượng hỗ trợ (cột nào hiện checkbox).
  const OBJECTS = [
    // Quản lý nghiệp vụ
    { id: 'customers',        name: 'Khách hàng',            group: 'management', module: 'customers',  ops: ['use','add','edit','delete','export'] },
    { id: 'risks',            name: 'Rủi ro khách hàng',     group: 'management', module: 'customers',  ops: ['use','add','edit','delete','export'] },
    { id: 'tasks',            name: 'Công việc',             group: 'management', module: 'operations', ops: ['use','add','edit','delete','export','approve'] },
    { id: 'sections',         name: 'Nhóm / phân đoạn việc', group: 'management', module: 'operations', ops: ['use','add','edit','delete'] },
    { id: 'projects',          name: 'Dự án Khách hàng',     group: 'management', module: 'operations', ops: ['use','add','edit','delete','export'] },
    { id: 'projects_general',  name: 'Dự án Chung',          group: 'management', module: 'operations', ops: ['use','add','edit','delete','export'] },
    { id: 'projects_internal', name: 'Dự án Nội bộ',         group: 'management', module: 'operations', ops: ['use','add','edit','delete','export'] },
    { id: 'projectTemplates',  name: 'Dự án mẫu',            group: 'management', module: 'operations', ops: ['use','add','edit','delete'] },
    // Thuế
    { id: 'taxObligationTypes',   name: 'Loại nghĩa vụ thuế',     group: 'tax', module: 'tax', ops: ['use','add','edit','delete','config'] },
    { id: 'taxObligationConfigs', name: 'Cấu hình nghĩa vụ thuế', group: 'tax', module: 'tax', ops: ['use','add','edit','delete','config'] },
    { id: 'taxFilings',           name: 'Hồ sơ nộp thuế',         group: 'tax', module: 'tax', ops: ['use','add','edit','delete','export'] },
    // Nhân sự & Lương
    { id: 'employees',             name: 'Nhân viên',          group: 'hr', module: 'payroll', ops: ['use','add','edit','delete','export'] },
    { id: 'salaryComponents',      name: 'Thành phần lương',   group: 'hr', module: 'payroll', ops: ['use','add','edit','delete','config'] },
    { id: 'benefits',              name: 'Phúc lợi',           group: 'hr', module: 'payroll', ops: ['use','add','edit','delete','config'] },
    { id: 'employeeSalaryDetails', name: 'Lương nhân viên',    group: 'hr', module: 'payroll', ops: ['use','add','edit','delete','export'] },
    { id: 'employeeBenefits',      name: 'Phúc lợi nhân viên', group: 'hr', module: 'payroll', ops: ['use','add','edit','delete'] },
    { id: 'payrollRecords',        name: 'Bảng lương',         group: 'hr', module: 'payroll', ops: ['use','add','edit','delete','export'] },
    { id: 'timesheets',            name: 'Chấm công',          group: 'hr', module: 'payroll', ops: ['use','add','edit','delete','export'] },
    // Tài chính
    { id: 'invoices',               name: 'Hóa đơn',              group: 'finance', module: 'finance', ops: ['use','add','edit','delete','export'] },
    { id: 'expenses',               name: 'Chi phí',              group: 'finance', module: 'finance', ops: ['use','add','edit','delete','export'] },
    { id: 'payments',               name: 'Thanh toán / Công nợ', group: 'finance', module: 'finance', ops: ['use','add','edit','delete','export'] },
    { id: 'categories',             name: 'Danh mục tài chính',   group: 'finance', module: 'finance', ops: ['use','add','edit','delete','config'] },
    { id: 'revenuePlans',           name: 'Ngân sách doanh thu',  group: 'finance', module: 'finance', ops: ['use','add','edit','delete','export'] },
    { id: 'projectCostAllocations', name: 'Phân bổ chi phí dự án',group: 'finance', module: 'finance', ops: ['use','add','edit','delete','config'] },
    // Hệ thống
    { id: 'users',           name: 'Người dùng',          group: 'system', module: 'system', ops: ['use','add','edit','delete'] },
    { id: 'roleDefinitions', name: 'Vai trò & phân quyền',group: 'system', module: 'system', ops: ['use','add','edit','delete'] },
    { id: 'activityLogs',    name: 'Nhật ký hệ thống',    group: 'system', module: 'system', ops: ['use','export'] },
    { id: 'settings',        name: 'Cài đặt hệ thống',    group: 'system', module: 'system', ops: ['use','edit','config'] }
  ];
  const OBJECT_IDS = OBJECTS.map(o => o.id);
  const OBJECT_BY_ID = OBJECTS.reduce((m, o) => { m[o.id] = o; return m; }, {});
  function objectsOfGroup(groupId) { return OBJECTS.filter(o => o.group === groupId); }
  function objectDef(id) { return OBJECT_BY_ID[id] || null; }
  function opSupported(objectId, op) {
    const o = OBJECT_BY_ID[objectId];
    return !!(o && o.ops.includes(op));
  }

  // ─── HẠNG MỤC DỮ LIỆU KHÁCH HÀNG (field-level, sensitive) ────────
  // sensitive:true -> ẩn mặc định, phải cấp tường minh mới hiện.
  // id KHÔNG chứa dấu chấm (an toàn làm khóa map trong Firestore roles/{uid}).
  const SECTIONS = [
    { id: 'customers_fees',       module: 'customers', sensitive: true, name: 'Mức phí & hợp đồng' },
    { id: 'customers_financials', module: 'customers', sensitive: true, name: 'Số liệu tài chính KH (DT/CP/lợi nhuận)' },
    { id: 'customers_contacts',   module: 'customers', sensitive: true, name: 'Thông tin liên hệ' }
  ];
  const SECTION_IDS = SECTIONS.map(s => s.id);
  function sectionsOfModule(moduleId) { return SECTIONS.filter(s => s.module === moduleId); }
  function sectionDef(id) { return SECTIONS.find(s => s.id === id) || null; }

  // ─── HELPER tạo grants nhanh ─────────────────────────────────────
  // Cấp full mọi thao tác cho mọi đối tượng (dùng cho admin).
  function _grantAll() {
    const g = {};
    OBJECTS.forEach(o => { g[o.id] = {}; o.ops.forEach(op => { g[o.id][op] = true; }); });
    return g;
  }
  // Cấp full thao tác cho các đối tượng thuộc 1 tập module (view/edit đồng loạt).
  function _grantModules(moduleIds, { readonly = false } = {}) {
    const set = new Set(moduleIds);
    const g = {};
    OBJECTS.forEach(o => {
      if (!set.has(o.module)) return;
      g[o.id] = {};
      o.ops.forEach(op => {
        if (readonly) g[o.id][op] = (op === 'use' || op === 'export');
        else g[o.id][op] = true;
      });
    });
    return g;
  }

  // ─── VAI TRÒ MẶC ĐỊNH (định nghĩa bằng grants — nguồn sự thật) ────
  function buildDefaultRoleDefinitions() {
    return [
      {
        id: 'admin', name: 'Quản trị viên', description: 'Toàn quyền hệ thống (super-admin)',
        isSystem: true, grants: _grantAll(),
        sections: { customers_fees: { view: true, edit: true }, customers_financials: { view: true, edit: true }, customers_contacts: { view: true, edit: true } }
      },
      {
        id: 'manager', name: 'Quản lý', description: 'Quản lý vận hành, tài chính, nhân sự',
        isSystem: true,
        grants: _grantModules(['operations', 'customers', 'finance', 'payroll', 'tax']),
        sections: { customers_fees: { view: true, edit: true }, customers_financials: { view: true, edit: true }, customers_contacts: { view: true, edit: true } }
      },
      {
        id: 'staff', name: 'Nhân viên', description: 'Nhân viên nghiệp vụ',
        isSystem: true,
        grants: _grantModules(['operations', 'customers', 'tax']),
        sections: { customers_fees: { view: false, edit: false }, customers_financials: { view: false, edit: false }, customers_contacts: { view: true, edit: false } }
      },
      {
        id: 'audit', name: 'Kiểm toán (Audit)', description: 'Xem toàn bộ phân hệ, không chỉnh sửa',
        isSystem: false,
        grants: _grantModules(MODULE_IDS, { readonly: true }),
        sections: { customers_fees: { view: true, edit: false }, customers_financials: { view: true, edit: false }, customers_contacts: { view: true, edit: false } }
      },
      {
        id: 'hanhchinh', name: 'Hành chính', description: 'Công việc, khách hàng, thuế',
        isSystem: false,
        grants: _grantModules(['operations', 'customers', 'tax']),
        sections: { customers_fees: { view: false, edit: false }, customers_financials: { view: false, edit: false }, customers_contacts: { view: true, edit: false } }
      }
    ];
  }

  function defaultSectionsFor(roleId) {
    const def = buildDefaultRoleDefinitions().find(r => r.id === roleId);
    return def ? (def.sections || {}) : null;
  }
  function defaultGrantsFor(roleId) {
    const def = buildDefaultRoleDefinitions().find(r => r.id === roleId);
    return def ? (def.grants || {}) : null;
  }

  function moduleOfCollection(collection) {
    const m = MODULES.find(mod => mod.collections.includes(collection));
    return m ? m.id : null;
  }

  function rolesOf(user) {
    if (!user) return [];
    if (Array.isArray(user.roles) && user.roles.length) return user.roles;
    return user.role ? [user.role] : [];
  }

  // ─── TƯƠNG THÍCH NGƯỢC: vai trò CŨ (chỉ có permissions/actions) ───
  // Suy ra grants từ định nghĩa vai trò cũ để không khóa quyền trước khi
  // migration kịp ghi `grants` vào Firestore.
  function grantsFromLegacy(def) {
    const perm = def.permissions || {};
    const acts = def.actions || [];
    const has = a => acts.includes(a);
    const g = {};
    OBJECTS.forEach(o => {
      const p = perm[o.module] || { view: false, edit: false };
      const og = {};
      o.ops.forEach(op => {
        switch (op) {
          case 'use':    og.use = !!p.view; break;
          case 'add':    og.add = !!p.edit; break;
          case 'edit':   og.edit = !!p.edit; break;
          case 'delete':
            if (o.id === 'tasks')    og.delete = has('delete_task');
            else if (o.id === 'projects') og.delete = has('delete_project');
            else og.delete = !!p.edit;
            break;
          case 'export': og.export = has('export_data'); break;
          case 'approve': og.approve = (o.id === 'tasks') ? has('approve_task') : !!p.edit; break;
          case 'config':
            if (o.id === 'salaryComponents' || o.id === 'benefits') og.config = has('edit_salary_config');
            else og.config = !!p.edit;
            break;
        }
      });
      // Hệ thống: quyền tinh quản lý user / vai trò
      if (o.id === 'users')           { ['add','edit','delete'].forEach(k => { og[k] = og[k] || has('manage_users'); }); }
      if (o.id === 'roleDefinitions') { ['add','edit','delete'].forEach(k => { og[k] = og[k] || has('manage_roles'); }); }
      g[o.id] = og;
    });
    return g;
  }

  // grants hiệu lực của 1 định nghĩa vai trò (ưu tiên grants mới, fallback cũ)
  function grantsOfRole(def) {
    if (def && def.grants && Object.keys(def.grants).length) {
      const g = { ...def.grants };
      // Tương thích ngược: vai trò lưu TRƯỚC khi tách 'projects' thành 3 nhóm
      // (chưa có khóa mới) thì 2 nhóm mới kế thừa nguyên quyền của 'projects'.
      // Dùng kiểm tra 'in' để KHÔNG ghi đè khi admin đã khai báo riêng (kể cả tắt hết).
      if (g.projects) {
        if (!('projects_general'  in g)) g.projects_general  = { ...g.projects };
        if (!('projects_internal' in g)) g.projects_internal = { ...g.projects };
      }
      return g;
    }
    return grantsFromLegacy(def || {});
  }

  // sections hiệu lực của 1 vai trò: nền legacy (giữ hành vi cũ) + đè bằng giá trị
  // ĐÃ LƯU theo từng khóa. Luôn trả đủ 3 nhóm để không bị thiếu khi vai trò mới
  // chỉ lưu một phần (vd vai trò đã qua Pha 1 chỉ có customers_fees).
  function sectionsOfRole(def) {
    // Legacy: KH-liên hệ & tài chính kế thừa quyền xem KH (giữ hành vi cũ);
    // mức phí theo mặc định vai trò chuẩn (nếu có), else ẩn.
    const custView = !!(def && def.permissions && def.permissions.customers && def.permissions.customers.view);
    const custEdit = !!(def && def.permissions && def.permissions.customers && def.permissions.customers.edit);
    const base = (def && defaultSectionsFor(def.id)) || {};
    const legacy = {
      customers_contacts:   { view: custView, edit: custEdit },
      customers_financials: { view: custView, edit: custEdit },
      customers_fees:       base.customers_fees || { view: false, edit: false }
    };
    return Object.assign(legacy, (def && def.sections) || {});
  }

  // ─── SUY RA mô hình cũ (permissions{module}, actions[]) từ grants ─
  function deriveLegacyFromGrants(grants) {
    const perms = {};
    MODULE_IDS.forEach(id => { perms[id] = { view: false, edit: false }; });
    OBJECTS.forEach(o => {
      const g = grants[o.id]; if (!g) return;
      if (g.use) perms[o.module].view = true;
      if (g.add || g.edit || g.delete || g.config) { perms[o.module].edit = true; perms[o.module].view = perms[o.module].view || true; }
    });
    const G = id => grants[id] || {};
    const actions = [];
    if (G('tasks').approve)    actions.push('approve_task');
    if (G('tasks').delete)     actions.push('delete_task');
    if (G('projects').delete)  actions.push('delete_project');
    if (OBJECTS.some(o => o.ops.includes('export') && G(o.id).export)) actions.push('export_data');
    if (G('salaryComponents').config || G('benefits').config)          actions.push('edit_salary_config');
    if (G('users').add || G('users').edit || G('users').delete)        actions.push('manage_users');
    if (G('roleDefinitions').add || G('roleDefinitions').edit || G('roleDefinitions').delete) actions.push('manage_roles');
    return { permissions: perms, actions };
  }

  // ─── QUYỀN TỔNG HỢP (union nhiều vai trò) ────────────────────────
  // Trả về { grants, permissions, sections, actions, isAdmin }.
  function computeEffective(roleIds) {
    const defs = ASMS.Store.getAll('roleDefinitions');
    const grants = {};
    const sections = {};
    SECTION_IDS.forEach(id => { sections[id] = { view: false, edit: false }; });
    let isAdmin = false;

    (roleIds || []).forEach(rid => {
      if (rid === 'admin') isAdmin = true;
      const def = defs.find(d => d.id === rid);
      if (!def) return;
      const g = grantsOfRole(def);
      OBJECTS.forEach(o => {
        const og = g[o.id]; if (!og) return;
        grants[o.id] = grants[o.id] || {};
        o.ops.forEach(op => { if (og[op]) grants[o.id][op] = true; });
      });
      const sec = sectionsOfRole(def);
      SECTION_IDS.forEach(id => {
        const sp = sec[id];
        if (sp) {
          if (sp.view) sections[id].view = true;
          if (sp.edit) { sections[id].edit = true; sections[id].view = true; }
        }
      });
    });

    if (isAdmin) {
      Object.assign(grants, _grantAll());
      SECTION_IDS.forEach(id => { sections[id] = { view: true, edit: true }; });
    }

    const legacy = deriveLegacyFromGrants(grants);
    return { grants, permissions: legacy.permissions, sections, actions: legacy.actions, isAdmin };
  }

  // QUYỀN HIỆU LỰC CỦA 1 NGƯỜI DÙNG (Tầng 2 — quyền riêng GHI ĐÈ vị trí).
  //  - Có vai trò 'admin'        -> super-admin (full), bỏ qua quyền riêng.
  //  - user.customPermissions    -> dùng grants/sections RIÊNG của user (ghi đè hẳn vị trí).
  //  - else                      -> theo hợp các vai trò (vị trí).
  function computeEffectiveForUser(user) {
    const roleIds = rolesOf(user);
    if (roleIds.includes('admin')) return computeEffective(roleIds);
    if (user && user.customPermissions && user.grants) {
      const grants = {};
      OBJECTS.forEach(o => {
        const og = user.grants[o.id]; if (!og) return;
        grants[o.id] = {};
        o.ops.forEach(op => { if (og[op]) grants[o.id][op] = true; });
      });
      const sections = {};
      SECTION_IDS.forEach(id => {
        const sp = user.sections && user.sections[id];
        sections[id] = { view: !!(sp && sp.view), edit: !!(sp && sp.edit) };
        if (sections[id].edit) sections[id].view = true;
      });
      const legacy = deriveLegacyFromGrants(grants);
      return { grants, permissions: legacy.permissions, sections, actions: legacy.actions, isAdmin: false };
    }
    return computeEffective(roleIds);
  }

  // grants nền (baseline) của 1 user theo vị trí — để điền sẵn khi mở ma trận riêng.
  function baselineGrantsForUser(user) { return computeEffective(rolesOf(user)).grants; }
  function baselineSectionsForUser(user) { return computeEffective(rolesOf(user)).sections; }

  return {
    MODULES, MODULE_IDS,
    OPERATIONS, OPERATION_IDS, GROUPS,
    OBJECTS, OBJECT_IDS, objectsOfGroup, objectDef, opSupported,
    SECTIONS, SECTION_IDS, sectionsOfModule, sectionDef,
    buildDefaultRoleDefinitions, defaultSectionsFor, defaultGrantsFor,
    grantsFromLegacy, grantsOfRole, sectionsOfRole, deriveLegacyFromGrants,
    moduleOfCollection, rolesOf, computeEffective,
    computeEffectiveForUser, baselineGrantsForUser, baselineSectionsForUser
  };
})();
