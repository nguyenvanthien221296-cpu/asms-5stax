/* ========================================
   ASMS - Data Store
   LocalStorage-based data management
   ======================================== */
window.ASMS = window.ASMS || {};

ASMS.Store = (() => {
  const STORAGE_KEY = 'asms_data';
  let data = {};

  // ========================================
  // FIRESTORE INTEGRATION
  // Danh sách collection tường minh (Firestore client không tự liệt kê được)
  // ========================================
  const COLLECTIONS = [
    'activityLogs', 'benefits', 'categories', 'customers',
    'employeeBenefits', 'employeeSalaryDetails', 'employees', 'expenses',
    'invoices', 'notifications', 'payments', 'payrollRecords',
    'projectCostAllocations', 'projectTemplates', 'projects', 'revenuePlans',
    'risks', 'salaryComponents', 'sections', 'tasks',
    'taxFilings', 'taxObligationConfigs', 'taxObligationTypes', 'timesheets',
    'users', 'roleDefinitions'
  ];

  const _db = () => (window.ASMS.fb && window.ASMS.fb.db) || null;

  // Firestore không lưu được `undefined` và object phức tạp -> làm sạch bằng JSON round-trip
  function _clean(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  // Ghi 1 document (fire-and-forget; Firestore SDK tự hàng đợi khi offline)
  function _fsSet(collection, item) {
    const d = _db();
    if (!d || !item || item.id == null) return;
    d.collection(collection).doc(String(item.id)).set(_clean(item))
      .catch(e => console.error('[FS] set lỗi', collection, item.id, e));
  }

  function _fsDelete(collection, id) {
    const d = _db();
    if (!d || id == null) return;
    d.collection(collection).doc(String(id)).delete()
      .catch(e => console.error('[FS] delete lỗi', collection, id, e));
  }

  // Tải dữ liệu ban đầu + gắn realtime listener trong 1 lần.
  // Trả về Promise resolve khi TẤT CẢ collection đã có snapshot đầu tiên.
  let _syncStarted = false;
  function _startSync(userCtx) {
    const d = _db();
    if (!d) return Promise.reject(new Error('Firestore chưa sẵn sàng'));
    if (_syncStarted) return Promise.resolve();
    _syncStarted = true;

    // Xây query phù hợp với phân quyền row-level của user.
    // userCtx = null → chạy ở chế độ seed (chưa có user) → tải tất cả.
    const empId            = userCtx && userCtx.employeeId;
    const isAdmin          = !userCtx || userCtx.isAdmin;
    const canEditCustomers = isAdmin  || (userCtx && userCtx.canEditCustomers);
    const isScoped         = !!(userCtx && userCtx.scoped && !isAdmin);

    function _buildQuery(name) {
      const base = d.collection(name);
      // Customers: staff (không có quyền edit) chỉ thấy KH mình phụ trách.
      if (name === 'customers' && empId && !canEditCustomers) {
        return base.where('assignedStaffIds', 'array-contains', empId);
      }
      // Tasks (scoped user): chỉ tải task mà empId nằm trong assignedIds.
      // (Non-scoped / admin: tải tất cả — behaviour hiện tại giữ nguyên.)
      if (name === 'tasks' && isScoped && empId) {
        return base.where('assignedIds', 'array-contains', empId);
      }
      return base;
    }

    return Promise.all(COLLECTIONS.map(name => new Promise((resolve) => {
      let first = true;
      _buildQuery(name).onSnapshot(snap => {
        data[name] = snap.docs.map(doc => doc.data());
        if (first) {
          first = false;
          resolve();
        } else {
          // Cập nhật từ user khác / thiết bị khác
          saveToStorage();
          window.dispatchEvent(new CustomEvent('asms:dataChanged', { detail: { collection: name } }));
        }
      }, err => {
        // Bị Security Rules từ chối (vai trò không đủ) -> coi collection rỗng, KHÔNG vỡ app.
        if (err && err.code === 'permission-denied') {
          console.warn('[FS] không có quyền đọc:', name, '(coi như rỗng)');
        } else {
          console.error('[FS] listen lỗi', name, err);
        }
        ensureCollection(name);
        if (first) { first = false; resolve(); }
      });
    })));
  }

  // Đẩy toàn bộ dữ liệu seed hiện có trong RAM lên Firestore (chỉ chạy lần đầu khi DB trống)
  async function _seedToFirestore() {
    const d = _db();
    if (!d) return;
    for (const name of COLLECTIONS) {
      const items = data[name] || [];
      for (let i = 0; i < items.length; i += 400) {
        const batch = d.batch();
        items.slice(i, i + 400).forEach(item => {
          if (item && item.id != null) {
            batch.set(d.collection(name).doc(String(item.id)), _clean(item));
          }
        });
        await batch.commit();
      }
    }
  }

  function loadFromStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        data = JSON.parse(raw);
      }
    } catch (e) {
      console.error('Error loading data:', e);
      data = {};
    }
  }

  function saveToStorage() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      console.error('Error saving data:', e);
    }
  }

  function ensureCollection(name) {
    if (!data[name]) data[name] = [];
  }

  // Auto-recalculate parent task's progress based on subtasks
  function rollupProgress(parentId) {
    if (!parentId) return;
    ensureCollection('tasks');
    const subtasks = data.tasks.filter(t => t.parentId === parentId);
    if (subtasks.length === 0) return;

    const totalProgress = subtasks.reduce((sum, t) => sum + (parseInt(t.progress, 10) || 0), 0);
    const avgProgress = Math.round(totalProgress / subtasks.length);

    const parentIndex = data.tasks.findIndex(t => t.id === parentId);
    if (parentIndex !== -1) {
      const parent = data.tasks[parentIndex];
      parent.progress = avgProgress;
      parent.updatedAt = new Date().toISOString();

      // Transition parent status based on subtasks progress
      if (avgProgress === 100) {
        if (parent.status !== 'completed' && parent.status !== 'review') {
          parent.status = 'review'; // Transition to Review when 100% complete
        }
      } else if (avgProgress > 0) {
        if (parent.status === 'pending') {
          parent.status = 'in_progress';
        }
      }

      saveToStorage();
      _fsSet('tasks', parent);

      // Recursive rollup if parent itself has a parent
      if (parent.parentId) {
        rollupProgress(parent.parentId);
      }
    }
  }

  // PUBLIC API
  function getAll(collection) {
    ensureCollection(collection);
    return [...data[collection]];
  }

  function getById(collection, id) {
    ensureCollection(collection);
    return data[collection].find(item => item.id === id) || null;
  }

  // ─── Chặn ghi theo phân quyền (defense-in-depth, khớp Security Rules) ──
  // Trả false nếu user hiện tại KHÔNG có quyền sửa phân hệ chứa collection.
  let _denyNotifyAt = 0;
  function _canWrite(collection, id) {
    const A = window.ASMS.Auth, P = window.ASMS.Permissions;
    if (!A || !A.getCurrentUser) return true; // Auth chưa sẵn sàng (boot/seed) -> Rules lo
    const u = A.getCurrentUser();
    if (!u) return true; // chưa đăng nhập / thao tác hệ thống -> để Security Rules quyết
    // Đã đăng nhập nhưng Permissions không nạp được -> fail-safe DENY (đừng đoán "cho phép").
    if (!P) return false;
    const mod = P.moduleOfCollection(collection);
    if (!mod) return true; // collection xuyên suốt (logs, notifications, roles...) -> rules lo
    if (collection === 'users' && id != null && id === u.id) return true; // tự sửa hồ sơ mình
    return A.canEdit(mod);
  }
  function _denyWrite() {
    const now = Date.now();
    if (now - _denyNotifyAt > 1500 && window.ASMS.Utils && ASMS.Utils.showNotification) {
      ASMS.Utils.showNotification('Bạn không có quyền thực hiện thao tác này.', 'error');
      _denyNotifyAt = now;
    }
  }

  // Tính assignedIds của 1 task từ các field liên quan (dùng để filter query & Rules).
  function _computeAssignedIds(task) {
    const ids = new Set();
    if (task.assigneeId) ids.add(task.assigneeId);
    (task.followers || []).filter(Boolean).forEach(f => ids.add(f));
    return [...ids];
  }

  // Cập nhật assignedIds của task cha khi subtask thay đổi assignee.
  function _updateParentAssignedIds(parentId) {
    if (!parentId) return;
    const idx = (data.tasks || []).findIndex(t => t.id === parentId);
    if (idx === -1) return;
    const parent = data.tasks[idx];
    const subtaskAssignees = data.tasks
      .filter(t => t.parentId === parentId && t.assigneeId)
      .map(t => t.assigneeId);
    const merged = [...new Set([..._computeAssignedIds(parent), ...subtaskAssignees])];
    if (JSON.stringify(merged.sort()) !== JSON.stringify((parent.assignedIds || []).slice().sort())) {
      data.tasks[idx] = { ...parent, assignedIds: merged, updatedAt: new Date().toISOString() };
      _fsSet('tasks', data.tasks[idx]);
    }
  }

  function add(collection, item) {
    if (!_canWrite(collection, item && item.id)) { _denyWrite(); return null; }
    ensureCollection(collection);

    let id = item.id;
    if (!id) {
      const prefixMap = { customers: 'KH', revenuePlans: 'RPL' };
      const prefix = prefixMap[collection] || collection.toUpperCase().slice(0, 3);
      const existing = data[collection] || [];
      let maxNum = 0;
      existing.forEach(x => {
        if (x.id && x.id.startsWith(prefix + '-')) {
          const numPart = x.id.slice(prefix.length + 1);
          const num = parseInt(numPart, 10);
          if (!isNaN(num) && num > maxNum) {
            maxNum = num;
          }
        }
      });
      id = `${prefix}-${String(maxNum + 1).padStart(3, '0')}`;
    }

    const newItem = {
      ...item,
      id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    // Tasks: đảm bảo assignedIds và customerName luôn có mặt
    if (collection === 'tasks') {
      if (!newItem.assignedIds || !newItem.assignedIds.length) {
        newItem.assignedIds = _computeAssignedIds(newItem);
      }
      if (!newItem.customerName) {
        if (newItem.customerId) {
          const _cust = (data.customers || []).find(c => c.id === newItem.customerId);
          if (_cust) newItem.customerName = _cust.name || _cust.companyName || '';
        } else if (newItem.parentId) {
          const _par = (data.tasks || []).find(t => t.id === newItem.parentId);
          if (_par) newItem.customerName = _par.customerName || '';
        }
      }
    }

    data[collection].push(newItem);
    saveToStorage();
    _fsSet(collection, newItem);

    // Trigger rollup if task is a subtask
    if (collection === 'tasks' && newItem.parentId) {
      rollupProgress(newItem.parentId);
      _updateParentAssignedIds(newItem.parentId);
    }

    return newItem;
  }

  function update(collection, id, updates) {
    if (!_canWrite(collection, id)) { _denyWrite(); return null; }
    ensureCollection(collection);
    const index = data[collection].findIndex(item => item.id === id);
    if (index === -1) return null;
    
    const originalItem = data[collection][index];
    data[collection][index] = {
      ...originalItem,
      ...updates,
      updatedAt: new Date().toISOString()
    };

    // Tasks: tái tính assignedIds khi assignee / followers thay đổi (phải trước _fsSet)
    if (collection === 'tasks') {
      const _needsRecompute = ['assigneeId', 'followers'].some(k => k in updates);
      if (_needsRecompute) {
        const _subAssignees = (data.tasks || [])
          .filter(t => t.parentId === id && t.assigneeId)
          .map(t => t.assigneeId);
        data[collection][index].assignedIds = [
          ...new Set([..._computeAssignedIds(data[collection][index]), ..._subAssignees])
        ];
      }
    }

    saveToStorage();
    _fsSet(collection, data[collection][index]);

    // Trigger rollup if task is a subtask
    if (collection === 'tasks') {
      const _upd = data[collection][index];
      if (_upd.parentId) {
        rollupProgress(_upd.parentId);
        if (['assigneeId', 'followers'].some(k => k in updates)) {
          _updateParentAssignedIds(_upd.parentId);
        }
      }
      // If parentId was changed/cleared
      if (originalItem.parentId && originalItem.parentId !== _upd.parentId) {
        rollupProgress(originalItem.parentId);
      }
    }

    return data[collection][index];
  }

  function remove(collection, id) {
    if (!_canWrite(collection, id)) { _denyWrite(); return false; }
    ensureCollection(collection);
    const index = data[collection].findIndex(item => item.id === id);
    if (index === -1) return false;
    
    const originalItem = data[collection][index];
    
    // Remove related subtasks if parent task is deleted
    if (collection === 'tasks') {
      const subtasks = data.tasks.filter(t => t.parentId === id);
      subtasks.forEach(sub => remove('tasks', sub.id));
    }

    data[collection].splice(index, 1);
    saveToStorage();
    _fsDelete(collection, id);

    // Trigger rollup for old parent if subtask is deleted
    if (collection === 'tasks' && originalItem.parentId) {
      rollupProgress(originalItem.parentId);
    }

    return true;
  }

  function query(collection, filterFn) {
    ensureCollection(collection);
    return data[collection].filter(filterFn);
  }

  function count(collection, filterFn) {
    ensureCollection(collection);
    if (filterFn) return data[collection].filter(filterFn).length;
    return data[collection].length;
  }

  function clearAll() {
    data = {};
    localStorage.removeItem(STORAGE_KEY);
  }

  function isInitialized() {
    return localStorage.getItem(STORAGE_KEY) !== null && data.customers && data.customers.length > 0 && data.projects;
  }

  // ========================================
  // SEED DATA - Vietnamese accounting services
  // ========================================
  function seedData() {
    const now = new Date();
    const daysAgo = (d) => new Date(now.getTime() - d * 86400000).toISOString().split('T')[0];
    const daysLater = (d) => new Date(now.getTime() + d * 86400000).toISOString().split('T')[0];

    // Customers
    data.customers = [
      { id: 'KH-001', name: 'Công ty TNHH ABC Logistics', taxCode: '0312345678', address: '123 Nguyễn Huệ, Q.1, TP.HCM', phone: '028-1234-5678', email: 'ketoan@abclogistics.vn', contactPerson: 'Nguyễn Văn An', contractStatus: 'active', contractStart: '2025-01-01', contractEnd: '2025-12-31', monthlyFee: 8000000, services: ['Kê khai thuế', 'Sổ sách kế toán', 'BCTC năm'], notes: 'Khách hàng VIP', assignedStaffIds: ['NV-001', 'NV-002', 'NV-003'], createdAt: '2025-01-01T00:00:00', updatedAt: '2026-05-01T00:00:00' },
      { id: 'KH-002', name: 'Công ty CP Thương Mại Hoàng Long', taxCode: '0312345679', address: '456 Lê Lợi, Q.3, TP.HCM', phone: '028-2345-6789', email: 'info@hoanglong.com', contactPerson: 'Trần Thị Bình', contractStatus: 'active', contractStart: '2025-03-01', contractEnd: '2026-02-28', monthlyFee: 12000000, services: ['Kê khai thuế', 'Sổ sách kế toán', 'BCTC năm', 'Tư vấn thuế'], notes: '', assignedStaffIds: ['NV-001', 'NV-002', 'NV-003'], createdAt: '2025-03-01T00:00:00', updatedAt: '2026-04-15T00:00:00' },
      { id: 'KH-003', name: 'Cửa hàng Thời trang Minh Anh', taxCode: '0312345680', address: '789 Hai Bà Trưng, Q.1, TP.HCM', phone: '028-3456-7890', email: 'minhanh@gmail.com', contactPerson: 'Lê Minh Anh', contractStatus: 'active', contractStart: '2025-06-01', contractEnd: '2026-05-31', monthlyFee: 5000000, services: ['Kê khai thuế', 'Sổ sách kế toán'], notes: 'Hộ kinh doanh nhỏ', assignedStaffIds: ['NV-001', 'NV-003'], createdAt: '2025-06-01T00:00:00', updatedAt: '2026-03-10T00:00:00' },
      { id: 'KH-004', name: 'Công ty TNHH Xây dựng Phú Thịnh', taxCode: '0312345681', address: '321 Cách Mạng Tháng 8, Q.10, TP.HCM', phone: '028-4567-8901', email: 'phuthinh@email.vn', contactPerson: 'Phạm Đức Phú', contractStatus: 'active', contractStart: '2025-02-01', contractEnd: '2026-01-31', monthlyFee: 15000000, services: ['Kê khai thuế', 'Sổ sách kế toán', 'BCTC năm', 'Tư vấn thuế', 'Hoàn thuế GTGT'], notes: 'Công ty xây dựng lớn, nhiều hóa đơn', assignedStaffIds: ['NV-001', 'NV-002', 'NV-003'], createdAt: '2025-02-01T00:00:00', updatedAt: '2026-05-20T00:00:00' },
      { id: 'KH-005', name: 'Nhà hàng Sài Gòn Xanh', taxCode: '0312345682', address: '654 Điện Biên Phủ, Q.Bình Thạnh, TP.HCM', phone: '028-5678-9012', email: 'saigonxanh@gmail.com', contactPerson: 'Hoàng Thị Lan', contractStatus: 'active', contractStart: '2025-04-01', contractEnd: '2026-03-31', monthlyFee: 6000000, services: ['Kê khai thuế', 'Sổ sách kế toán'], notes: '', assignedStaffIds: ['NV-001', 'NV-005'], createdAt: '2025-04-01T00:00:00', updatedAt: '2026-02-28T00:00:00' },
      { id: 'KH-006', name: 'Công ty TNHH Phần mềm TechViet', taxCode: '0312345683', address: '99 Nguyễn Thị Minh Khai, Q.1, TP.HCM', phone: '028-6789-0123', email: 'hr@techviet.io', contactPerson: 'Đỗ Quang Huy', contractStatus: 'active', contractStart: '2025-05-01', contractEnd: '2026-04-30', monthlyFee: 10000000, services: ['Kê khai thuế', 'Sổ sách kế toán', 'BCTC năm', 'Tư vấn thuế'], notes: 'Công ty IT, nhiều nhân viên', assignedStaffIds: ['NV-001', 'NV-004'], createdAt: '2025-05-01T00:00:00', updatedAt: '2026-05-15T00:00:00' },
      { id: 'KH-007', name: 'Công ty CP Du lịch Sao Việt', taxCode: '0312345684', address: '222 Trần Hưng Đạo, Q.5, TP.HCM', phone: '028-7890-1234', email: 'booking@saoviet.vn', contactPerson: 'Vũ Thị Hồng', contractStatus: 'paused', contractStart: '2025-01-15', contractEnd: '2025-12-31', monthlyFee: 7000000, services: ['Kê khai thuế', 'Sổ sách kế toán'], notes: 'Tạm ngưng do dịch bệnh', assignedStaffIds: ['NV-001'], createdAt: '2025-01-15T00:00:00', updatedAt: '2026-01-01T00:00:00' },
      { id: 'KH-008', name: 'Công ty TNHH Nội thất Đẹp', taxCode: '0312345685', address: '555 Phan Xích Long, Q.Phú Nhuận, TP.HCM', phone: '028-8901-2345', email: 'info@noithatdep.vn', contactPerson: 'Ngô Văn Tùng', contractStatus: 'ended', contractStart: '2024-06-01', contractEnd: '2025-05-31', monthlyFee: 4000000, services: ['Kê khai thuế'], notes: 'Đã kết thúc hợp đồng', assignedStaffIds: ['NV-001'], createdAt: '2024-06-01T00:00:00', updatedAt: '2025-06-01T00:00:00' },
    ];

    // Sections (P2 — Nhóm mục tiêu trong từng dự án)
    data.sections = [
      { id: 'SEC-001', projectId: 'PRO-001', name: 'Chuẩn bị hồ sơ',        order: 1, color: '#3b82f6', collapsed: false, createdAt: daysAgo(30) },
      { id: 'SEC-002', projectId: 'PRO-001', name: 'Kê khai & Nộp thuế',     order: 2, color: '#22c55e', collapsed: false, createdAt: daysAgo(30) },
      { id: 'SEC-003', projectId: 'PRO-001', name: 'Đối soát & Hoàn thiện',  order: 3, color: '#f59e0b', collapsed: false, createdAt: daysAgo(30) },
      { id: 'SEC-004', projectId: 'PRO-002', name: 'Đối chiếu sổ sách',      order: 1, color: '#8b5cf6', collapsed: false, createdAt: daysAgo(45) },
      { id: 'SEC-005', projectId: 'PRO-002', name: 'Lập BCTC',               order: 2, color: '#06b6d4', collapsed: false, createdAt: daysAgo(45) },
      { id: 'SEC-006', projectId: 'PRO-003', name: 'Thu thập chứng từ',       order: 1, color: '#ef4444', collapsed: false, createdAt: daysAgo(20) },
      { id: 'SEC-007', projectId: 'PRO-003', name: 'Nộp hồ sơ hoàn thuế',   order: 2, color: '#f97316', collapsed: false, createdAt: daysAgo(20) },
      { id: 'SEC-008', projectId: 'PRO-004', name: 'Nghiệp vụ hàng ngày',    order: 1, color: '#10b981', collapsed: false, createdAt: daysAgo(10) },
      { id: 'SEC-009', projectId: 'PRO-004', name: 'Rà soát định kỳ',        order: 2, color: '#a855f7', collapsed: false, createdAt: daysAgo(10) },
    ];

    // Projects (Lark Space logical grouping)
    // type: 'client' (gắn 1 khách hàng) · 'general' (Dự án Chung, nhiều/không KH) · 'internal' (Nội bộ, không gắn KH)
    data.projects = [
      { id: 'PRO-001', name: 'Kê khai Thuế Quý 2 - 2026', description: 'Chiến dịch kê khai quyết toán thuế các loại cho quý 2/2026', type: 'client', managerId: 'NV-001', customerId: 'KH-001', status: 'active', createdAt: daysAgo(30) },
      { id: 'PRO-002', name: 'Quyết toán BCTC Năm 2025', description: 'Thực hiện đối chiếu sổ sách và kết chuyển BCTC năm trước', type: 'client', managerId: 'NV-001', customerId: 'KH-002', status: 'active', createdAt: daysAgo(45) },
      { id: 'PRO-003', name: 'Hồ sơ Hoàn Thuế GTGT Xây Dựng', description: 'Lập và theo dõi phê duyệt hồ sơ hoàn thuế giá trị gia tăng các công trình', type: 'client', managerId: 'NV-001', customerId: 'KH-004', status: 'active', createdAt: daysAgo(20) },
      { id: 'PRO-004', name: 'Dịch vụ Kế toán Nội bộ', description: 'Hỗ trợ nghiệp vụ và rà soát sổ sách hàng ngày cho khách hàng lớn', type: 'client', managerId: 'NV-002', customerId: 'KH-006', status: 'active', createdAt: daysAgo(10) },
      { id: 'PRO-005', name: 'Kê khai VAT Tháng 6/2026', description: 'Đợt kê khai VAT định kỳ tháng 6 cho nhiều khách hàng — khách hàng đọc theo từng công việc', type: 'general', managerId: 'NV-001', customerId: null, status: 'active', createdAt: daysAgo(8) },
      { id: 'PRO-006', name: 'Phát triển phần mềm nội bộ', description: 'Công việc nội bộ: cải tiến quy trình & phần mềm quản trị — không tính vào doanh thu khách hàng', type: 'internal', managerId: 'NV-002', customerId: null, status: 'active', createdAt: daysAgo(5) }
    ];

    // Employees (with currentSalaryDetailId reference)
    data.employees = [
      { id: 'NV-001', fullName: 'Lê Thị Hương', email: 'huong.le@asms.vn', phone: '0901234567', role: 'manager', position: 'Trưởng nhóm kế toán', department: 'Kế toán', startDate: '2023-01-15', salary: 18000000, avatar: 'LH', color: '#58a6ff', status: 'active', currentSalaryDetailId: 'EMPSAL-001', createdAt: '2023-01-15T00:00:00', updatedAt: '2026-05-01T00:00:00' },
      { id: 'NV-002', fullName: 'Phạm Minh Tuấn', email: 'tuan.pham@asms.vn', phone: '0902345678', role: 'staff', position: 'Kế toán viên', department: 'Kế toán', startDate: '2023-06-01', salary: 12000000, avatar: 'PT', color: '#3fb950', status: 'active', currentSalaryDetailId: 'EMPSAL-002', createdAt: '2023-06-01T00:00:00', updatedAt: '2026-05-01T00:00:00' },
      { id: 'NV-003', fullName: 'Nguyễn Thanh Hà', email: 'ha.nguyen@asms.vn', phone: '0903456789', role: 'staff', position: 'Kế toán viên', department: 'Kế toán', startDate: '2024-02-01', salary: 11000000, avatar: 'NH', color: '#a371f7', status: 'active', currentSalaryDetailId: 'EMPSAL-003', createdAt: '2024-02-01T00:00:00', updatedAt: '2026-05-01T00:00:00' },
      { id: 'NV-004', fullName: 'Trần Quốc Bảo', email: 'bao.tran@asms.vn', phone: '0904567890', role: 'staff', position: 'Kế toán viên', department: 'Kế toán', startDate: '2024-08-01', salary: 10000000, avatar: 'TB', color: '#d29922', status: 'active', currentSalaryDetailId: 'EMPSAL-004', createdAt: '2024-08-01T00:00:00', updatedAt: '2026-05-01T00:00:00' },
      { id: 'NV-005', fullName: 'Võ Thị Mai', email: 'mai.vo@asms.vn', phone: '0905678901', role: 'staff', position: 'Kế toán viên', department: 'Kế toán', startDate: '2025-01-10', salary: 9500000, avatar: 'VM', color: '#f85149', status: 'active', currentSalaryDetailId: 'EMPSAL-005', createdAt: '2025-01-10T00:00:00', updatedAt: '2026-05-01T00:00:00' },
    ];

    // Users for auth — schema đầy đủ (v2)
    data.users = [
      {
        id: 'USR-001', username: 'admin', email: 'admin@asms.vn', phone: '0900000001',
        employeeCode: '',
        fullName: 'Giám đốc', role: 'admin', avatar: 'GĐ', color: '#58a6ff', employeeId: null,
        dateOfBirth: '1975-05-20', gender: 'male', nationalId: '079075012345',
        address: 'TP. Hồ Chí Minh', bankAccount: '1234567890', bankName: 'Vietcombank',
        status: 'active', emailVerified: true, lastLoginAt: null,
        createdAt: '2023-01-01T00:00:00', updatedAt: '2026-01-01T00:00:00'
      },
      {
        id: 'USR-002', username: 'huong', email: 'huong.le@asms.vn', phone: '0901234567',
        employeeCode: 'NV-001',
        fullName: 'Lê Thị Hương', role: 'manager', avatar: 'LH', color: '#58a6ff', employeeId: 'NV-001',
        dateOfBirth: '1990-03-15', gender: 'female', nationalId: '079090034567',
        address: '123 Nguyễn Huệ, Q.1, TP.HCM', bankAccount: '9876543210', bankName: 'Techcombank',
        status: 'active', emailVerified: true, lastLoginAt: null,
        createdAt: '2023-01-15T00:00:00', updatedAt: '2026-05-01T00:00:00'
      },
      {
        id: 'USR-003', username: 'tuan', email: 'tuan.pham@asms.vn', phone: '0902345678',
        employeeCode: 'NV-002',
        fullName: 'Phạm Minh Tuấn', role: 'staff', avatar: 'PT', color: '#3fb950', employeeId: 'NV-002',
        dateOfBirth: '1995-08-22', gender: 'male', nationalId: '079095056789',
        address: '456 Lê Văn Sỹ, Q.3, TP.HCM', bankAccount: '1111222233', bankName: 'BIDV',
        status: 'active', emailVerified: true, lastLoginAt: null,
        createdAt: '2023-06-01T00:00:00', updatedAt: '2026-05-01T00:00:00'
      },
      {
        id: 'USR-004', username: 'ha', email: 'ha.nguyen@asms.vn', phone: '0903456789',
        employeeCode: 'NV-003',
        fullName: 'Nguyễn Thanh Hà', role: 'staff', avatar: 'NH', color: '#a371f7', employeeId: 'NV-003',
        dateOfBirth: '1997-11-08', gender: 'female', nationalId: '079097078901',
        address: '789 Đinh Tiên Hoàng, Bình Thạnh, TP.HCM', bankAccount: '4444555566', bankName: 'Agribank',
        status: 'active', emailVerified: true, lastLoginAt: null,
        createdAt: '2024-02-01T00:00:00', updatedAt: '2026-05-01T00:00:00'
      },
    ];

    // Tasks (including Subtasks, Projects, and Lark Task properties)
    data.tasks = [
      // --- Task 1 ---
      { 
        id: 'TASK-001', sectionId: 'SEC-002',
        assignedIds: ['NV-002', 'NV-001', 'NV-003'], customerName: 'Công ty TNHH ABC Logistics',
        title: 'Kê khai thuế GTGT Tháng 5/2026 - ABC Logistics',
        description: 'Thực hiện thu thập hóa đơn, lập tờ khai thuế GTGT mẫu 01/GTGT gửi cơ quan thuế cho Công ty ABC Logistics', 
        customerId: 'KH-001', 
        assigneeId: 'NV-002', // Tuấn
        projectId: 'PRO-001', 
        creatorId: 'NV-001', // Hương
        approverId: 'NV-001', // Hương
        followers: ['NV-003'], 
        parentId: null,
        serviceType: 'Kê khai thuế', 
        priority: 'high', 
        status: 'in_progress', 
        progress: 60, 
        startDate: daysAgo(5), 
        dueDate: daysLater(3), 
        completedDate: null, 
        estimatedHours: 4, 
        actualHours: 2.5, 
        notes: 'Cần đối chiếu hóa đơn đầu vào kỹ càng với Tổng cục Thuế', 
        comments: [
          { id: 'C1', userId: 'USR-002', userName: 'Lê Thị Hương', content: 'Tuấn nhớ rà soát kỹ bảng kê hàng hóa bán ra nhé.', createdAt: daysAgo(4) + 'T09:00:00' },
          { id: 'C2', userId: 'USR-003', userName: 'Phạm Minh Tuấn', content: 'Dạ, em đang tải bảng kê từ trang hóa đơn điện tử về đối chiếu ạ.', createdAt: daysAgo(4) + 'T10:15:00' }
        ],
        createdAt: daysAgo(5) + 'T08:00:00', 
        updatedAt: now.toISOString() 
      },
      // Sibling subtasks of Task 1
      { id: 'SUB-001', title: 'Thu thập và phân loại hóa đơn đầu vào/đầu ra', parentId: 'TASK-001', assigneeId: 'NV-002', assignedIds: ['NV-002', 'NV-001'], customerName: 'Công ty TNHH ABC Logistics', dueDate: daysAgo(2), status: 'completed', progress: 100, creatorId: 'NV-001', priority: 'medium', createdAt: daysAgo(5) },
      { id: 'SUB-002', title: 'Nhập liệu chứng từ vào hệ thống MISA', parentId: 'TASK-001', assigneeId: 'NV-002', assignedIds: ['NV-002', 'NV-001'], customerName: 'Công ty TNHH ABC Logistics', dueDate: daysLater(1), status: 'in_progress', progress: 60, creatorId: 'NV-001', priority: 'medium', createdAt: daysAgo(5) },
      { id: 'SUB-003', title: 'Lập tờ khai nháp và gửi khách hàng ký duyệt', parentId: 'TASK-001', assigneeId: 'NV-002', assignedIds: ['NV-002', 'NV-001'], customerName: 'Công ty TNHH ABC Logistics', dueDate: daysLater(3), status: 'in_progress', progress: 20, creatorId: 'NV-001', priority: 'high', createdAt: daysAgo(5) },

      // --- Task 2 ---
      { 
        id: 'TASK-002', sectionId: 'SEC-004',
        assignedIds: ['NV-003', 'NV-001', 'NV-002'], customerName: 'Công ty CP Thương Mại Hoàng Long',
        title: 'Quyết toán sổ sách T4/2026 - Hoàng Long', 
        description: 'Kiểm tra khớp số liệu, lập tờ khai nháp cho Công ty Hoàng Long', 
        customerId: 'KH-002', 
        assigneeId: 'NV-003', // Hà
        projectId: 'PRO-002', 
        creatorId: 'NV-001', 
        approverId: 'NV-001', 
        followers: ['NV-002'], 
        parentId: null,
        serviceType: 'Sổ sách kế toán', 
        priority: 'high', 
        status: 'review', 
        progress: 90, 
        startDate: daysAgo(15), 
        dueDate: daysLater(1), 
        completedDate: null, 
        estimatedHours: 16, 
        actualHours: 14, 
        notes: 'Chờ chị Hương kiểm tra lại báo cáo tài chính nháp', 
        comments: [
          { id: 'C3', userId: 'USR-004', userName: 'Nguyễn Thanh Hà', content: 'Em đã đối chiếu và kết chuyển lãi lỗ xong. Chờ duyệt ạ.', createdAt: daysAgo(1) + 'T15:00:00' }
        ],
        createdAt: daysAgo(15) + 'T08:00:00', 
        updatedAt: now.toISOString() 
      },
      // Subtasks of Task 2
      { id: 'SUB-004', title: 'Đối chiếu số dư tài khoản ngân hàng và tiền mặt', parentId: 'TASK-002', assigneeId: 'NV-003', assignedIds: ['NV-003', 'NV-001'], customerName: 'Công ty CP Thương Mại Hoàng Long', dueDate: daysAgo(10), status: 'completed', progress: 100, creatorId: 'NV-001', priority: 'high', createdAt: daysAgo(15) },
      { id: 'SUB-005', title: 'Khấu hao tài sản cố định và phân bổ công cụ dụng cụ', parentId: 'TASK-002', assigneeId: 'NV-003', assignedIds: ['NV-003', 'NV-001'], customerName: 'Công ty CP Thương Mại Hoàng Long', dueDate: daysAgo(8), status: 'completed', progress: 100, creatorId: 'NV-001', priority: 'medium', createdAt: daysAgo(15) },
      { id: 'SUB-006', title: 'Thực hiện bút toán kết chuyển doanh thu và xác định kết quả', parentId: 'TASK-002', assigneeId: 'NV-001', assignedIds: ['NV-001'], customerName: 'Công ty CP Thương Mại Hoàng Long', dueDate: daysAgo(1), status: 'in_progress', progress: 70, creatorId: 'NV-001', priority: 'high', createdAt: daysAgo(15) },

      // --- Task 3 ---
      { 
        id: 'TASK-003', sectionId: 'SEC-008',
        assignedIds: ['NV-003', 'NV-001'], customerName: 'Cửa hàng Thời trang Minh Anh',
        title: 'Nhập liệu sổ sách T5/2026 - Minh Anh', 
        description: 'Nhập hóa đơn bán lẻ của Cửa hàng Thời trang Minh Anh', 
        customerId: 'KH-003', 
        assigneeId: 'NV-003', // Hà
        projectId: 'PRO-004', 
        creatorId: 'NV-003', 
        approverId: 'NV-001', 
        followers: [], 
        parentId: null,
        serviceType: 'Sổ sách kế toán', 
        priority: 'medium', 
        status: 'in_progress', 
        progress: 50, 
        startDate: daysAgo(3), 
        dueDate: daysLater(7), 
        completedDate: null, 
        estimatedHours: 6, 
        actualHours: 2, 
        notes: '', 
        comments: [],
        createdAt: daysAgo(3) + 'T08:00:00', 
        updatedAt: now.toISOString() 
      },
      { id: 'SUB-007', title: 'Phân loại hóa đơn bán lẻ theo ngày', parentId: 'TASK-003', assigneeId: 'NV-003', assignedIds: ['NV-003'], customerName: 'Cửa hàng Thời trang Minh Anh', dueDate: daysAgo(1), status: 'completed', progress: 100, creatorId: 'NV-003', priority: 'low', createdAt: daysAgo(3) },
      { id: 'SUB-008', title: 'Nhập liệu lên file excel kế toán nội bộ', parentId: 'TASK-003', assigneeId: 'NV-003', assignedIds: ['NV-003'], customerName: 'Cửa hàng Thời trang Minh Anh', dueDate: daysLater(5), status: 'pending', progress: 0, creatorId: 'NV-003', priority: 'medium', createdAt: daysAgo(3) },

      // --- Task 4 ---
      { 
        id: 'TASK-004', sectionId: 'SEC-006',
        assignedIds: ['NV-001', 'NV-002', 'NV-003'], customerName: 'Công ty TNHH Xây dựng Phú Thịnh',
        title: 'Hồ sơ Hoàn Thuế GTGT - Phú Thịnh', 
        description: 'Rà soát chứng từ hoàn thuế giá trị gia tăng cho dự án xây dựng Công trình Phú Thịnh', 
        customerId: 'KH-004', 
        assigneeId: 'NV-001', // Hương
        projectId: 'PRO-003', 
        creatorId: 'USR-001', // CEO
        approverId: 'USR-001', // CEO
        followers: ['NV-002', 'NV-003'], 
        parentId: null,
        serviceType: 'Hoàn thuế GTGT', 
        priority: 'high', 
        status: 'pending', 
        progress: 0, 
        startDate: daysLater(1), 
        dueDate: daysLater(14), 
        completedDate: null, 
        estimatedHours: 20, 
        actualHours: 0, 
        notes: 'Dự án trọng điểm, hoàn thuế số tiền lớn, cần chuẩn bị hồ sơ pháp lý cực kỳ cẩn thận', 
        comments: [],
        createdAt: now.toISOString(), 
        updatedAt: now.toISOString() 
      },

      // --- Task 5 (Completed) ---
      { 
        id: 'TASK-005', sectionId: 'SEC-009',
        assignedIds: ['NV-004', 'NV-001'], customerName: 'Công ty TNHH Phần mềm TechViet',
        title: 'Quyết toán thuế TNCN Q1/2026 - TechViet', 
        description: 'Kê khai tờ khai quyết toán thuế thu nhập cá nhân quý 1 cho cán bộ nhân viên Công ty TechViet', 
        customerId: 'KH-006', 
        assigneeId: 'NV-004', // Bảo
        projectId: 'PRO-004', 
        creatorId: 'NV-001', 
        approverId: 'NV-001', 
        followers: [], 
        parentId: null,
        serviceType: 'Kê khai thuế', 
        priority: 'medium', 
        status: 'completed', 
        progress: 100, 
        startDate: daysAgo(20), 
        dueDate: daysAgo(5), 
        completedDate: daysAgo(6), 
        estimatedHours: 10, 
        actualHours: 9, 
        notes: 'Hồ sơ đã được gửi thành công, đã nhận thông báo chấp nhận của tổng cục thuế', 
        comments: [
          { id: 'C4', userId: 'USR-002', userName: 'Lê Thị Hương', content: 'Làm rất tốt, duyệt hoàn thành!', createdAt: daysAgo(6) + 'T16:00:00' }
        ],
        createdAt: daysAgo(20) + 'T08:00:00', 
        updatedAt: daysAgo(6) + 'T16:00:00' 
      },

      // --- Task 6 ---
      { 
        id: 'TASK-006', sectionId: 'SEC-008',
        assignedIds: ['NV-005', 'NV-001'], customerName: 'Nhà hàng Sài Gòn Xanh',
        title: 'Nhập liệu sổ sách T5/2026 - Sài Gòn Xanh', 
        description: 'Nhập liệu hóa đơn mua vào hàng ngày của Nhà hàng Sài Gòn Xanh', 
        customerId: 'KH-005', 
        assigneeId: 'NV-005', // Mai
        projectId: 'PRO-004', 
        creatorId: 'NV-001', 
        approverId: 'NV-001', 
        followers: [], 
        parentId: null,
        serviceType: 'Sổ sách kế toán', 
        priority: 'low', 
        status: 'in_progress', 
        progress: 0, 
        startDate: daysAgo(2), 
        dueDate: daysLater(10), 
        completedDate: null, 
        estimatedHours: 5, 
        actualHours: 1, 
        notes: '', 
        comments: [],
        createdAt: daysAgo(2) + 'T08:00:00', 
        updatedAt: now.toISOString() 
      }
    ];

    // Invoices (Hóa đơn / Doanh thu)
    data.invoices = [
      { id: 'INV-001', customerId: 'KH-001', description: 'Phí dịch vụ kế toán T1/2026', amount: 8000000, issueDate: '2026-01-31', dueDate: '2026-02-15', paidDate: '2026-02-10', status: 'paid', category: 'Dịch vụ kế toán', createdAt: '2026-01-31T00:00:00', updatedAt: '2026-02-10T00:00:00' },
      { id: 'INV-002', customerId: 'KH-001', description: 'Phí dịch vụ kế toán T2/2026', amount: 8000000, issueDate: '2026-02-28', dueDate: '2026-03-15', paidDate: '2026-03-12', status: 'paid', category: 'Dịch vụ kế toán', createdAt: '2026-02-28T00:00:00', updatedAt: '2026-03-12T00:00:00' },
      { id: 'INV-003', customerId: 'KH-001', description: 'Phí dịch vụ kế toán T3/2026', amount: 8000000, issueDate: '2026-03-31', dueDate: '2026-04-15', paidDate: '2026-04-14', status: 'paid', category: 'Dịch vụ kế toán', createdAt: '2026-03-31T00:00:00', updatedAt: '2026-04-14T00:00:00' },
      { id: 'INV-004', customerId: 'KH-001', description: 'Phí dịch vụ kế toán T4/2026', amount: 8000000, issueDate: '2026-04-30', dueDate: '2026-05-15', paidDate: '2026-05-14', status: 'paid', category: 'Dịch vụ kế toán', createdAt: '2026-04-30T00:00:00', updatedAt: '2026-05-14T00:00:00' },
      { id: 'INV-005', customerId: 'KH-001', description: 'Phí dịch vụ kế toán T5/2026', amount: 8000000, issueDate: '2026-05-31', dueDate: '2026-06-15', paidDate: null, status: 'pending', category: 'Dịch vụ kế toán', createdAt: '2026-05-31T00:00:00', updatedAt: '2026-05-31T00:00:00' },
      { id: 'INV-006', customerId: 'KH-002', description: 'Phí dịch vụ kế toán T3/2026', amount: 12000000, issueDate: '2026-03-31', dueDate: '2026-04-15', paidDate: '2026-04-20', status: 'paid', category: 'Dịch vụ kế toán', createdAt: '2026-03-31T00:00:00', updatedAt: '2026-04-20T00:00:00' },
      { id: 'INV-007', customerId: 'KH-002', description: 'Phí dịch vụ kế toán T4/2026', amount: 12000000, issueDate: '2026-04-30', dueDate: '2026-05-15', paidDate: null, status: 'overdue', category: 'Dịch vụ kế toán', createdAt: '2026-04-30T00:00:00', updatedAt: '2026-05-31T00:00:00' },
      { id: 'INV-008', customerId: 'KH-002', description: 'Phí dịch vụ kế toán T5/2026', amount: 12000000, issueDate: '2026-05-31', dueDate: '2026-06-15', paidDate: null, status: 'pending', category: 'Dịch vụ kế toán', createdAt: '2026-05-31T00:00:00', updatedAt: '2026-05-31T00:00:00' },
      { id: 'INV-009', customerId: 'KH-003', description: 'Phí dịch vụ kế toán T5/2026', amount: 5000000, issueDate: '2026-05-31', dueDate: '2026-06-15', paidDate: null, status: 'pending', category: 'Dịch vụ kế toán', createdAt: '2026-05-31T00:00:00', updatedAt: '2026-05-31T00:00:00' },
      { id: 'INV-010', customerId: 'KH-004', description: 'Phí dịch vụ kế toán T4/2026', amount: 15000000, issueDate: '2026-04-30', dueDate: '2026-05-15', paidDate: '2026-05-10', status: 'paid', category: 'Dịch vụ kế toán', createdAt: '2026-04-30T00:00:00', updatedAt: '2026-05-10T00:00:00' },
      { id: 'INV-011', customerId: 'KH-004', description: 'Phí dịch vụ kế toán T5/2026', amount: 15000000, issueDate: '2026-05-31', dueDate: '2026-06-15', paidDate: null, status: 'pending', category: 'Dịch vụ kế toán', createdAt: '2026-05-31T00:00:00', updatedAt: '2026-05-31T00:00:00' },
      { id: 'INV-012', customerId: 'KH-004', description: 'Phí tư vấn hoàn thuế GTGT', amount: 25000000, issueDate: '2026-05-15', dueDate: '2026-06-15', paidDate: null, status: 'pending', category: 'Tư vấn thuế', createdAt: '2026-05-15T00:00:00', updatedAt: '2026-05-31T00:00:00' },
      { id: 'INV-013', customerId: 'KH-005', description: 'Phí dịch vụ kế toán T5/2026', amount: 6000000, issueDate: '2026-05-31', dueDate: '2026-06-15', paidDate: null, status: 'pending', category: 'Dịch vụ kế toán', createdAt: '2026-05-31T00:00:00', updatedAt: '2026-05-31T00:00:00' },
      { id: 'INV-014', customerId: 'KH-006', description: 'Phí dịch vụ kế toán T4/2026', amount: 10000000, issueDate: '2026-04-30', dueDate: '2026-05-15', paidDate: null, status: 'overdue', category: 'Dịch vụ kế toán', createdAt: '2026-04-30T00:00:00', updatedAt: '2026-05-31T00:00:00' },
      { id: 'INV-015', customerId: 'KH-006', description: 'Phí dịch vụ kế toán T5/2026', amount: 10000000, issueDate: '2026-05-31', dueDate: '2026-06-15', paidDate: null, status: 'pending', category: 'Dịch vụ kế toán', createdAt: '2026-05-31T00:00:00', updatedAt: '2026-05-31T00:00:00' },
    ];

    // Expenses (Chi phí)
    data.expenses = [
      { id: 'EXP-001', description: 'Lương nhân viên T4/2026', amount: 60500000, date: '2026-04-30', category: 'Lương', createdAt: '2026-04-30T00:00:00', updatedAt: '2026-04-30T00:00:00' },
      { id: 'EXP-002', description: 'Lương nhân viên T5/2026', amount: 60500000, date: '2026-05-31', category: 'Lương', createdAt: '2026-05-31T00:00:00', updatedAt: '2026-05-31T00:00:00' },
      { id: 'EXP-003', description: 'Thuê văn phòng T5/2026', amount: 15000000, date: '2026-05-01', category: 'Văn phòng', createdAt: '2026-05-01T00:00:00', updatedAt: '2026-05-01T00:00:00' },
      { id: 'EXP-004', description: 'Phí phần mềm kế toán MISA T5/2026', amount: 3000000, date: '2026-05-01', category: 'Phần mềm', createdAt: '2026-05-01T00:00:00', updatedAt: '2026-05-01T00:00:00' },
      { id: 'EXP-005', description: 'Điện, nước, internet T5/2026', amount: 2500000, date: '2026-05-15', category: 'Điện nước', createdAt: '2026-05-15T00:00:00', updatedAt: '2026-05-15T00:00:00' },
      { id: 'EXP-006', description: 'Tiếp khách hàng Phú Thịnh', amount: 1200000, date: '2026-05-10', category: 'Tiếp khách', createdAt: '2026-05-10T00:00:00', updatedAt: '2026-05-10T00:00:00' },
      { id: 'EXP-007', description: 'Văn phòng phẩm, in ấn T5/2026', amount: 800000, date: '2026-05-05', category: 'VPP', createdAt: '2026-05-05T00:00:00', updatedAt: '2026-05-05T00:00:00' },
      { id: 'EXP-008', description: 'Thuê văn phòng T4/2026', amount: 15000000, date: '2026-04-01', category: 'Văn phòng', createdAt: '2026-04-01T00:00:00', updatedAt: '2026-04-01T00:00:00' },
      { id: 'EXP-009', description: 'Phí phần mềm MISA T4/2026', amount: 3000000, date: '2026-04-01', category: 'Phần mềm', createdAt: '2026-04-01T00:00:00', updatedAt: '2026-04-01T00:00:00' },
      { id: 'EXP-010', description: 'Đào tạo nhân viên mới', amount: 5000000, date: '2026-05-20', category: 'Đào tạo', createdAt: '2026-05-20T00:00:00', updatedAt: '2026-05-20T00:00:00' },
    ];

    // Risk assessments
    data.risks = [
      { id: 'RSK-001', customerId: 'KH-001', latePaymentRate: 5, avgDaysOverdue: 3, overdueToRevenueRatio: 2, issueFrequency: 1, creditScore: 90, riskLevel: 'low', lastAssessment: '2026-05-15', notes: 'Khách hàng tốt, thanh toán đúng hạn', createdAt: '2026-05-15T00:00:00', updatedAt: '2026-05-15T00:00:00' },
      { id: 'RSK-002', customerId: 'KH-002', latePaymentRate: 30, avgDaysOverdue: 12, overdueToRevenueRatio: 15, issueFrequency: 3, creditScore: 65, riskLevel: 'medium', lastAssessment: '2026-05-15', notes: 'Hay trả chậm, cần theo dõi', createdAt: '2026-05-15T00:00:00', updatedAt: '2026-05-15T00:00:00' },
      { id: 'RSK-003', customerId: 'KH-003', latePaymentRate: 10, avgDaysOverdue: 5, overdueToRevenueRatio: 5, issueFrequency: 1, creditScore: 82, riskLevel: 'low', lastAssessment: '2026-05-15', notes: '', createdAt: '2026-05-15T00:00:00', updatedAt: '2026-05-15T00:00:00' },
      { id: 'RSK-004', customerId: 'KH-004', latePaymentRate: 8, avgDaysOverdue: 4, overdueToRevenueRatio: 3, issueFrequency: 2, creditScore: 85, riskLevel: 'low', lastAssessment: '2026-05-15', notes: 'Công ty lớn, uy tín', createdAt: '2026-05-15T00:00:00', updatedAt: '2026-05-15T00:00:00' },
      { id: 'RSK-005', customerId: 'KH-005', latePaymentRate: 20, avgDaysOverdue: 8, overdueToRevenueRatio: 10, issueFrequency: 2, creditScore: 72, riskLevel: 'medium', lastAssessment: '2026-05-15', notes: 'Nhà hàng, dòng tiền không ổn định', createdAt: '2026-05-15T00:00:00', updatedAt: '2026-05-15T00:00:00' },
      { id: 'RSK-006', customerId: 'KH-006', latePaymentRate: 40, avgDaysOverdue: 18, overdueToRevenueRatio: 25, issueFrequency: 4, creditScore: 50, riskLevel: 'high', lastAssessment: '2026-05-15', notes: 'Nợ nhiều, cần cảnh báo', createdAt: '2026-05-15T00:00:00', updatedAt: '2026-05-15T00:00:00' },
      { id: 'RSK-007', customerId: 'KH-007', latePaymentRate: 50, avgDaysOverdue: 25, overdueToRevenueRatio: 40, issueFrequency: 5, creditScore: 35, riskLevel: 'high', lastAssessment: '2026-05-15', notes: 'Tạm ngưng, rủi ro mất nợ', createdAt: '2026-05-15T00:00:00', updatedAt: '2026-05-15T00:00:00' },
    ];

    // Activity Logs
    data.activityLogs = [
      { id: 'LOG-001', userId: 'USR-001', userName: 'Giám đốc', action: 'Tạo task mới', category: 'task', details: 'Tạo task "Hồ sơ Hoàn Thuế GTGT - Phú Thịnh"', relatedId: 'TASK-004', relatedType: 'task', timestamp: now.toISOString() },
      { id: 'LOG-002', userId: 'USR-002', userName: 'Lê Thị Hương', action: 'Cập nhật tiến độ', category: 'task', details: 'Tiến độ task "Quyết toán sổ sách T4/2026 - Hoàng Long" lên 90%', relatedId: 'TASK-002', relatedType: 'task', timestamp: new Date(now.getTime() - 3600000).toISOString() },
      { id: 'LOG-003', userId: 'USR-003', userName: 'Phạm Minh Tuấn', action: 'Cập nhật tiến độ', category: 'task', details: 'Tiến độ task "Kê khai thuế GTGT T5/2026 - ABC Logistics" lên 60%', relatedId: 'TASK-001', relatedType: 'task', timestamp: new Date(now.getTime() - 7200000).toISOString() },
      { id: 'LOG-004', userId: 'USR-001', userName: 'Giám đốc', action: 'Ghi nhận thanh toán', category: 'finance', details: 'KH ABC Logistics thanh toán 8,000,000 VND phí T4/2026', relatedId: 'INV-004', relatedType: 'invoice', timestamp: new Date(now.getTime() - 86400000).toISOString() },
      { id: 'LOG-005', userId: 'USR-001', userName: 'Giám đốc', action: 'Đánh giá rủi ro', category: 'risk', details: 'Cập nhật đánh giá rủi ro cho TechViet: Cao', relatedId: 'RSK-006', relatedType: null, timestamp: new Date(now.getTime() - 172800000).toISOString() },
      { id: 'LOG-006', userId: 'USR-004', userName: 'Nguyễn Thanh Hà', action: 'Hoàn thành task', category: 'task', details: 'Hoàn thành "Đối chiếu số dư tài khoản ngân hàng và tiền mặt"', relatedId: 'TASK-002', relatedType: 'task', timestamp: new Date(now.getTime() - 3600000 * 3).toISOString() },
      { id: 'LOG-007', userId: 'USR-003', userName: 'Phạm Minh Tuấn', action: 'Thêm việc con', category: 'task', details: 'Thêm subtask "Nhập liệu chứng từ vào hệ thống MISA" vào TASK-001', relatedId: 'TASK-001', relatedType: 'task', timestamp: new Date(now.getTime() - 3600000 * 6).toISOString() },
      { id: 'LOG-008', userId: 'USR-002', userName: 'Lê Thị Hương', action: 'Duyệt hoàn thành', category: 'task', details: 'Phê duyệt hoàn thành task "Quyết toán thuế TNCN Q1/2026 - TechViet"', relatedId: 'TASK-005', relatedType: 'task', timestamp: new Date(now.getTime() - 3600000 * 8).toISOString() },
      { id: 'LOG-009', userId: 'USR-005', userName: 'Võ Thị Mai', action: 'Bắt đầu thực hiện', category: 'task', details: 'Bắt đầu task "Nhập liệu sổ sách T5/2026 - Sài Gòn Xanh"', relatedId: 'TASK-006', relatedType: 'task', timestamp: new Date(now.getTime() - 3600000 * 10).toISOString() },
      { id: 'LOG-010', userId: 'USR-001', userName: 'Giám đốc', action: 'Tạo dự án', category: 'task', details: 'Tạo dự án "Hồ sơ Hoàn Thuế GTGT Xây Dựng" cho KH Phú Thịnh', relatedId: 'PRO-003', relatedType: 'project', timestamp: new Date(now.getTime() - 86400000 * 2).toISOString() },
      { id: 'LOG-011', userId: 'USR-002', userName: 'Lê Thị Hương', action: 'Chỉnh sửa task', category: 'task', details: 'Cập nhật hạn chót task TASK-001', relatedId: 'TASK-001', relatedType: 'task', timestamp: new Date(now.getTime() - 3600000 * 26).toISOString() },
      { id: 'LOG-012', userId: 'USR-004', userName: 'Nguyễn Thanh Hà', action: 'Bình luận', category: 'task', details: 'Bình luận vào TASK-002: "Em đã đối chiếu và kết chuyển lãi lỗ xong"', relatedId: 'TASK-002', relatedType: 'task', timestamp: new Date(now.getTime() - 3600000 * 30).toISOString() },
      { id: 'LOG-013', userId: 'USR-003', userName: 'Phạm Minh Tuấn', action: 'Hoàn thành task con', category: 'task', details: 'Hoàn thành "Thu thập và phân loại hóa đơn đầu vào/đầu ra"', relatedId: 'TASK-001', relatedType: 'task', timestamp: new Date(now.getTime() - 86400000 * 3).toISOString() },
      { id: 'LOG-014', userId: 'USR-001', userName: 'Giám đốc', action: 'Ghi nhận thanh toán', category: 'finance', details: 'KH Phú Thịnh thanh toán 15,000,000 VND phí T4/2026', relatedId: 'INV-010', relatedType: 'invoice', timestamp: new Date(now.getTime() - 86400000 * 4).toISOString() },
      { id: 'LOG-015', userId: 'USR-002', userName: 'Lê Thị Hương', action: 'Tạo task mới', category: 'task', details: 'Tạo task "Nhập liệu sổ sách T5/2026 - Minh Anh"', relatedId: 'TASK-003', relatedType: 'task', timestamp: new Date(now.getTime() - 86400000 * 5).toISOString() },
    ];

    // Service categories
    data.categories = [
      { id: 'SVC-001', name: 'Kê khai thuế', description: 'Kê khai thuế GTGT, TNCN, TNDN', color: '#58a6ff' },
      { id: 'SVC-002', name: 'Sổ sách kế toán', description: 'Nhập liệu, lập sổ kế toán', color: '#3fb950' },
      { id: 'SVC-003', name: 'BCTC', description: 'Lập báo cáo tài chính', color: '#a371f7' },
      { id: 'SVC-004', name: 'Tư vấn thuế', description: 'Tư vấn tối ưu thuế', color: '#d29922' },
      { id: 'SVC-005', name: 'Hoàn thuế GTGT', description: 'Lập hồ sơ hoàn thuế', color: '#f85149' },
    ];

    // Revenue Plans (Ngân sách doanh thu theo hợp đồng — kế hoạch năm theo KH & dịch vụ)
    const evenMonths = (annual) => Array.from({ length: 12 }, () => Math.round(annual / 12));
    data.revenuePlans = [
      {
        id: 'RPL-001', customerId: 'KH-001', year: 2026, note: 'Ngân sách theo hợp đồng dịch vụ trọn gói',
        lines: [
          { service: 'Kê khai thuế',     months: evenMonths(60000000) },
          { service: 'Sổ sách kế toán',  months: evenMonths(24000000) },
          { service: 'BCTC năm',         months: evenMonths(12000000) },
        ],
        createdAt: '2026-01-01T00:00:00', updatedAt: '2026-01-01T00:00:00'
      },
      {
        id: 'RPL-002', customerId: 'KH-002', year: 2026, note: '',
        lines: [
          { service: 'Kê khai thuế',     months: evenMonths(72000000) },
          { service: 'Sổ sách kế toán',  months: evenMonths(48000000) },
          { service: 'Tư vấn thuế',      months: evenMonths(24000000) },
        ],
        createdAt: '2026-01-01T00:00:00', updatedAt: '2026-01-01T00:00:00'
      },
      {
        id: 'RPL-003', customerId: 'KH-004', year: 2026, note: 'KH lớn, có hoàn thuế GTGT',
        lines: [
          { service: 'Kê khai thuế',     months: evenMonths(90000000) },
          { service: 'Sổ sách kế toán',  months: evenMonths(60000000) },
          { service: 'Tư vấn thuế',      months: evenMonths(30000000) },
          { service: 'Hoàn thuế GTGT',   months: evenMonths(25000000) },
        ],
        createdAt: '2026-01-01T00:00:00', updatedAt: '2026-01-01T00:00:00'
      },
    ];

    // ========================================
    // Salary Management - NEW COLLECTIONS
    // ========================================

    // Salary Components (Thành phần lương)
    data.salaryComponents = [
      { id: 'COMP-001', name: 'Phụ cấp nhà ở', type: 'allowance', description: 'Phụ cấp hỗ trợ nhà ở', isFixed: false, defaultValue: 3000000, applicableTo: ['all'], createdAt: '2025-01-01T00:00:00', updatedAt: '2025-01-01T00:00:00' },
      { id: 'COMP-002', name: 'Phụ cấp xăng', type: 'allowance', description: 'Phụ cấp xăng xe', isFixed: false, defaultValue: 1000000, applicableTo: ['all'], createdAt: '2025-01-01T00:00:00', updatedAt: '2025-01-01T00:00:00' },
      { id: 'COMP-003', name: 'Phụ cấp tinh thần', type: 'allowance', description: 'Phụ cấp tinh thần & kỹ năng', isFixed: false, defaultValue: 500000, applicableTo: ['manager'], createdAt: '2025-01-01T00:00:00', updatedAt: '2025-01-01T00:00:00' },
      { id: 'COMP-004', name: 'Tăng ca', type: 'overtime', description: 'Tiền tăng ca (tính trên giờ)', isFixed: false, defaultValue: 0, applicableTo: ['all'], createdAt: '2025-01-01T00:00:00', updatedAt: '2025-01-01T00:00:00' },
      { id: 'COMP-005', name: 'Thưởng hiệu suất', type: 'bonus', description: 'Thưởng dựa trên hiệu suất làm việc', isFixed: false, defaultValue: 0, applicableTo: ['all'], createdAt: '2025-01-01T00:00:00', updatedAt: '2025-01-01T00:00:00' },
      { id: 'COMP-006', name: 'Khấu trừ BHXH', type: 'deduction', description: 'Bảo hiểm xã hội (10.5%)', isFixed: true, defaultValue: 0, applicableTo: ['all'], createdAt: '2025-01-01T00:00:00', updatedAt: '2025-01-01T00:00:00' },
      { id: 'COMP-007', name: 'Thuế TNCN', type: 'deduction', description: 'Thuế thu nhập cá nhân (5% trên > 11M)', isFixed: true, defaultValue: 0, applicableTo: ['all'], createdAt: '2025-01-01T00:00:00', updatedAt: '2025-01-01T00:00:00' },
      { id: 'COMP-008', name: 'Giữ lương kỷ luật', type: 'penalty', description: 'Giữ lương do vi phạm kỷ luật', isFixed: false, defaultValue: 0, applicableTo: ['all'], createdAt: '2025-01-01T00:00:00', updatedAt: '2025-01-01T00:00:00' },
    ];

    // Employee Salary Details (Chi tiết lương nhân viên)
    data.employeeSalaryDetails = [
      {
        id: 'EMPSAL-001', employeeId: 'NV-001', baseSalary: 18000000, effectiveDate: '2023-01-15',
        components: [
          { componentId: 'COMP-001', amount: 3000000, note: 'Tiêu chuẩn' },
          { componentId: 'COMP-002', amount: 1000000, note: 'Tiêu chuẩn' },
          { componentId: 'COMP-003', amount: 500000, note: 'Quản lý nhóm' }
        ],
        createdAt: '2023-01-15T00:00:00', updatedAt: '2026-05-01T00:00:00'
      },
      {
        id: 'EMPSAL-002', employeeId: 'NV-002', baseSalary: 12000000, effectiveDate: '2023-06-01',
        components: [
          { componentId: 'COMP-001', amount: 2500000, note: 'Tiêu chuẩn' },
          { componentId: 'COMP-002', amount: 800000, note: 'Tiêu chuẩn' }
        ],
        createdAt: '2023-06-01T00:00:00', updatedAt: '2026-05-01T00:00:00'
      },
      {
        id: 'EMPSAL-003', employeeId: 'NV-003', baseSalary: 11000000, effectiveDate: '2024-02-01',
        components: [
          { componentId: 'COMP-001', amount: 2000000, note: 'Tiêu chuẩn' },
          { componentId: 'COMP-002', amount: 800000, note: 'Tiêu chuẩn' }
        ],
        createdAt: '2024-02-01T00:00:00', updatedAt: '2026-05-01T00:00:00'
      },
      {
        id: 'EMPSAL-004', employeeId: 'NV-004', baseSalary: 10000000, effectiveDate: '2024-08-01',
        components: [
          { componentId: 'COMP-001', amount: 1500000, note: 'Tiêu chuẩn' },
          { componentId: 'COMP-002', amount: 800000, note: 'Tiêu chuẩn' }
        ],
        createdAt: '2024-08-01T00:00:00', updatedAt: '2026-05-01T00:00:00'
      },
      {
        id: 'EMPSAL-005', employeeId: 'NV-005', baseSalary: 9500000, effectiveDate: '2025-01-10',
        components: [
          { componentId: 'COMP-001', amount: 1500000, note: 'Tiêu chuẩn' },
          { componentId: 'COMP-002', amount: 500000, note: 'Tiêu chuẩn' }
        ],
        createdAt: '2025-01-10T00:00:00', updatedAt: '2026-05-01T00:00:00'
      }
    ];

    // Benefits (Phúc lợi công ty)
    data.benefits = [
      { id: 'BENEFIT-001', name: 'Bảo hiểm y tế (BHYT)', category: 'insurance', description: 'Bảo hiểm y tế toàn diện', costPerMonth: 600000, employerCost: 70, employeeCost: 30, costType: 'percentage', isActive: true, createdAt: '2025-01-01T00:00:00', updatedAt: '2025-01-01T00:00:00' },
      { id: 'BENEFIT-002', name: 'Bảo hiểm nhân thọ', category: 'insurance', description: 'Bảo hiểm nhân thọ hỗ trợ gia đình', costPerMonth: 250000, employerCost: 100, employeeCost: 0, costType: 'fixed', isActive: true, createdAt: '2025-01-01T00:00:00', updatedAt: '2025-01-01T00:00:00' },
      { id: 'BENEFIT-003', name: 'Phép năm', category: 'leave', description: '12 ngày phép năm hưởng lương đầy đủ', costPerMonth: 0, employerCost: 0, employeeCost: 0, costType: 'fixed', isActive: true, createdAt: '2025-01-01T00:00:00', updatedAt: '2025-01-01T00:00:00' },
      { id: 'BENEFIT-004', name: 'Hỗ trợ hóc-khóa', category: 'wellness', description: 'Hỗ trợ học tập & phát triển kỹ năng (3M/năm)', costPerMonth: 250000, employerCost: 100, employeeCost: 0, costType: 'fixed', isActive: true, createdAt: '2025-01-01T00:00:00', updatedAt: '2025-01-01T00:00:00' },
      { id: 'BENEFIT-005', name: 'Cơm trưa miễn phí', category: 'wellness', description: 'Cơm trưa miễn phí hàng ngày', costPerMonth: 2000000, employerCost: 100, employeeCost: 0, costType: 'fixed', isActive: true, createdAt: '2025-01-01T00:00:00', updatedAt: '2025-01-01T00:00:00' },
    ];

    // Employee Benefits (Phúc lợi của từng nhân viên)
    data.employeeBenefits = [
      { id: 'EMPBEN-001', employeeId: 'NV-001', benefitId: 'BENEFIT-001', enrollmentDate: '2023-01-15', status: 'active', notes: '', createdAt: '2023-01-15T00:00:00', updatedAt: '2026-05-01T00:00:00' },
      { id: 'EMPBEN-002', employeeId: 'NV-001', benefitId: 'BENEFIT-002', enrollmentDate: '2023-01-15', status: 'active', notes: '', createdAt: '2023-01-15T00:00:00', updatedAt: '2026-05-01T00:00:00' },
      { id: 'EMPBEN-003', employeeId: 'NV-001', benefitId: 'BENEFIT-003', enrollmentDate: '2023-01-15', status: 'active', notes: '', createdAt: '2023-01-15T00:00:00', updatedAt: '2026-05-01T00:00:00' },
      { id: 'EMPBEN-004', employeeId: 'NV-001', benefitId: 'BENEFIT-004', enrollmentDate: '2023-01-15', status: 'active', notes: '', createdAt: '2023-01-15T00:00:00', updatedAt: '2026-05-01T00:00:00' },
      { id: 'EMPBEN-005', employeeId: 'NV-001', benefitId: 'BENEFIT-005', enrollmentDate: '2023-01-15', status: 'active', notes: '', createdAt: '2023-01-15T00:00:00', updatedAt: '2026-05-01T00:00:00' },
      { id: 'EMPBEN-006', employeeId: 'NV-002', benefitId: 'BENEFIT-001', enrollmentDate: '2023-06-01', status: 'active', notes: '', createdAt: '2023-06-01T00:00:00', updatedAt: '2026-05-01T00:00:00' },
      { id: 'EMPBEN-007', employeeId: 'NV-002', benefitId: 'BENEFIT-002', enrollmentDate: '2023-06-01', status: 'active', notes: '', createdAt: '2023-06-01T00:00:00', updatedAt: '2026-05-01T00:00:00' },
      { id: 'EMPBEN-008', employeeId: 'NV-002', benefitId: 'BENEFIT-003', enrollmentDate: '2023-06-01', status: 'active', notes: '', createdAt: '2023-06-01T00:00:00', updatedAt: '2026-05-01T00:00:00' },
      { id: 'EMPBEN-009', employeeId: 'NV-002', benefitId: 'BENEFIT-005', enrollmentDate: '2023-06-01', status: 'active', notes: '', createdAt: '2023-06-01T00:00:00', updatedAt: '2026-05-01T00:00:00' },
    ];

    // Payroll Records (Lịch sử tính lương - audit trail)
    data.payrollRecords = [
      {
        id: 'PAYROLL-2026-05-NV-001', month: 5, year: 2026, employeeId: 'NV-001',
        baseSalary: 18000000, allowances: { 'COMP-001': 3000000, 'COMP-002': 1000000, 'COMP-003': 500000 },
        deductions: { 'COMP-006': 1890000, 'COMP-007': 350000 }, bonusOrPenalty: 0,
        taxes: 350000, socialInsurance: 1890000, netSalary: 20170000,
        status: 'calculated', paidDate: null, createdAt: '2026-05-15T10:00:00', updatedAt: '2026-05-15T10:00:00'
      },
      {
        id: 'PAYROLL-2026-05-NV-002', month: 5, year: 2026, employeeId: 'NV-002',
        baseSalary: 12000000, allowances: { 'COMP-001': 2500000, 'COMP-002': 800000 },
        deductions: { 'COMP-006': 1386000, 'COMP-007': 50000 }, bonusOrPenalty: 0,
        taxes: 50000, socialInsurance: 1386000, netSalary: 13464000,
        status: 'calculated', paidDate: null, createdAt: '2026-05-15T10:00:00', updatedAt: '2026-05-15T10:00:00'
      },
      {
        id: 'PAYROLL-2026-04-NV-001', month: 4, year: 2026, employeeId: 'NV-001',
        baseSalary: 18000000, allowances: { 'COMP-001': 3000000, 'COMP-002': 1000000, 'COMP-003': 500000 },
        deductions: { 'COMP-006': 1890000, 'COMP-007': 350000 }, bonusOrPenalty: 0,
        taxes: 350000, socialInsurance: 1890000, netSalary: 20170000,
        status: 'approved', paidDate: '2026-04-30', createdAt: '2026-04-15T10:00:00', updatedAt: '2026-04-30T16:00:00'
      }
    ];

    data.projectTemplates = buildDefaultProjectTemplates();
    data.taxObligationTypes = buildDefaultTaxObligationTypes();
    data.taxObligationConfigs = buildDefaultTaxConfigs();
    data.taxFilings = [];

    saveToStorage();
  }

  function buildDefaultProjectTemplates() {
    return [
      {
        id: 'TPL-TAX-AUDIT',
        name: 'Chuẩn bị trước khi đoàn thuế xuống',
        description: 'Quy trình rà soát toàn diện hồ sơ kế toán trước kỳ thanh tra thuế. Mục tiêu: hồ sơ đầy đủ, số liệu khớp, có file giải trình, hạn chế tối đa truy thu – phạt.',
        category: 'Thuế', icon: 'shield-check', color: '#ef4444', builtIn: true,
        sections: [
          { name: 'Đọc quyết định & Lập kế hoạch', color: '#3b82f6', tasks: [
            { title: 'Đọc kỹ quyết định thanh tra', serviceType: 'Tư vấn thuế', priority: 'high', estimatedHours: 2, description: 'Ghi chú ngay: năm rủi ro, kỳ lỗ, kỳ hoàn thuế, kỳ doanh thu tăng/giảm mạnh.', subtasks: ['Xác định thời kỳ thanh tra', 'Liệt kê các sắc thuế: GTGT / TNDN / TNCN / Hóa đơn', 'Xác định nội dung trọng tâm', 'Ghi nhận thời gian bắt đầu'] },
            { title: 'Lập team phụ trách', serviceType: 'Khác', priority: 'high', estimatedHours: 1, description: 'Phân công rõ người phụ trách từng mảng — không để 1 người ôm hết.', subtasks: ['Phụ trách mảng Hóa đơn', 'Phụ trách mảng Ngân hàng', 'Phụ trách mảng Lương', 'Phụ trách mảng Kho', 'Phụ trách mảng Công nợ', 'Phụ trách Hồ sơ pháp lý'] },
            { title: 'Backup dữ liệu ngay', serviceType: 'Khác', priority: 'high', estimatedHours: 2, description: 'Lưu ra ổ cứng / Cloud / USB riêng.', subtasks: ['Backup data phần mềm kế toán', 'Backup file Excel', 'Backup hóa đơn điện tử', 'Sao lưu Token', 'Sao lưu sổ phụ ngân hàng', 'Scan hồ sơ giấy'] },
          ]},
          { name: 'Rà soát tờ khai & BCTC', color: '#22c55e', tasks: [
            { title: 'Đối chiếu số liệu lớn (phải khớp)', serviceType: 'BCTC', priority: 'high', estimatedHours: 4, description: 'Các cặp số liệu bắt buộc phải khớp giữa tờ khai và BCTC.', subtasks: ['Doanh thu VAT ↔ Doanh thu BCTC', 'VAT ↔ Số cái 3331', 'TNDN ↔ Báo cáo KQKD', 'TNCN ↔ Bảng lương', 'Kho ↔ Giá vốn'] },
            { title: 'Rà các chỉ tiêu "bị soi"', serviceType: 'Tư vấn thuế', priority: 'high', estimatedHours: 3, description: 'Các khoản rủi ro cao thường bị đoàn hỏi đầu tiên.', subtasks: ['Lỗ nhiều năm', 'VAT âm kéo dài', 'Doanh thu thấp bất thường', 'Chi phí tăng mạnh', 'Tiền mặt lớn', 'Công nợ treo lâu'] },
            { title: 'In bảng tổng hợp', serviceType: 'BCTC', priority: 'medium', estimatedHours: 2, description: 'Đoàn thường hỏi các file này đầu tiên — nên chuẩn bị sẵn.', subtasks: ['Tổng hợp doanh thu theo tháng', 'Bảng VAT đầu ra – đầu vào', 'Tỷ lệ lãi gộp', 'Danh mục chi phí lớn', 'Danh mục công nợ lớn'] },
          ]},
          { name: 'Rà hóa đơn đầu ra', color: '#f59e0b', tasks: [
            { title: 'Kiểm tra doanh thu', serviceType: 'Kê khai thuế', priority: 'high', estimatedHours: 3, description: 'Đối chiếu doanh thu trên nhiều nguồn chứng từ.', subtasks: ['So hóa đơn', 'So hợp đồng', 'So biên bản nghiệm thu', 'So phiếu xuất', 'So sao kê'] },
            { title: 'Kiểm tra thời điểm xuất hóa đơn', serviceType: 'Kê khai thuế', priority: 'high', estimatedHours: 3, description: 'Đây là lỗi bị phạt rất nhiều. Áp dụng theo NĐ 123/2020/NĐ-CP và NĐ 70/2025/NĐ-CP.', subtasks: ['Soát hóa đơn thu tiền nhưng chưa xuất', 'Soát giao hàng trước – xuất sau', 'Soát nghiệm thu xong chưa xuất'] },
            { title: 'Kiểm tra thuế suất', serviceType: 'Kê khai thuế', priority: 'medium', estimatedHours: 2, description: 'Đặc biệt: hàng giảm VAT 8% phải đúng đối tượng theo NĐ 174/2025/NĐ-CP.', subtasks: ['Soát thuế suất 0%', 'Soát thuế suất 5%', 'Soát thuế suất 8%', 'Soát thuế suất 10%'] },
          ]},
          { name: 'Rà hóa đơn đầu vào', color: '#8b5cf6', tasks: [
            { title: 'Kiểm tra tính hợp lệ', serviceType: 'Kê khai thuế', priority: 'high', estimatedHours: 3, description: 'Mỗi khoản chi phải có đủ bộ chứng từ hợp lệ.', subtasks: ['Có hóa đơn', 'Có hợp đồng', 'Có biên bản', 'Có phiếu nhập', 'Có chứng từ thanh toán'] },
            { title: 'Soát thanh toán không dùng tiền mặt', serviceType: 'Kê khai thuế', priority: 'high', estimatedHours: 3, description: 'Cập nhật 2026: khoản chi từ 5 triệu đồng trở lên phải thanh toán không dùng tiền mặt mới được tính chi phí được trừ.', subtasks: ['Kiểm tra chuyển khoản đúng tên', 'Kiểm tra đúng tài khoản', 'Kiểm tra nội dung rõ ràng'] },
            { title: 'Soát hóa đơn rủi ro (kiểm tra NCC)', serviceType: 'Tư vấn thuế', priority: 'high', estimatedHours: 2, description: 'Nếu nghi ngờ → chuẩn bị giải trình sớm.', subtasks: ['NCC có hoạt động thật không', 'MST còn hoạt động không', 'Ngành nghề có phù hợp không'] },
          ]},
          { name: 'Lương – BHXH – TNCN', color: '#06b6d4', tasks: [
            { title: 'Rà hồ sơ lao động', serviceType: 'Khác', priority: 'high', estimatedHours: 3, description: 'Chuẩn bị đầy đủ hồ sơ nhân sự.', subtasks: ['HĐLĐ', 'CCCD', 'MST cá nhân', 'Hồ sơ BHXH', 'Quy chế lương', 'Bảng công', 'Bảng lương'] },
            { title: 'Kiểm tra rủi ro nhân sự', serviceType: 'Tư vấn thuế', priority: 'high', estimatedHours: 2, description: 'Các dấu hiệu thường bị loại chi phí lương.', subtasks: ['Lương cao bất thường', 'Không đóng BHXH', 'Nhân sự ảo', 'Trả lương tiền mặt'] },
            { title: 'Soát thuế TNCN', serviceType: 'Kê khai thuế', priority: 'medium', estimatedHours: 2, description: 'Thu nhập chịu thuế TNCN thực hiện theo Luật Thuế TNCN 109/2025/QH15.', subtasks: ['Đăng ký MST', 'Người phụ thuộc', 'Khấu trừ đúng', 'Quyết toán đúng'] },
          ]},
          { name: 'Kho – TSCĐ – Ngân hàng', color: '#10b981', tasks: [
            { title: 'Kiểm tra kho', serviceType: 'Sổ sách kế toán', priority: 'high', estimatedHours: 3, description: 'Cực kỳ nguy hiểm: âm kho, tồn kho ảo.', subtasks: ['So thẻ kho', 'So phiếu nhập xuất', 'So sổ kho', 'So giá vốn'] },
            { title: 'Kiểm tra TSCĐ', serviceType: 'Sổ sách kế toán', priority: 'medium', estimatedHours: 2, description: 'Thuế rất hay loại: xe cá nhân, nhà cá nhân, TSCĐ không dùng SXKD.', subtasks: ['Có hóa đơn', 'Có hợp đồng', 'Có biên bản bàn giao', 'Có quyết định sử dụng', 'Kiểm tra khấu hao'] },
            { title: 'Rà ngân hàng', serviceType: 'Sổ sách kế toán', priority: 'high', estimatedHours: 2, description: 'Soi mạnh: TK cá nhân nhận tiền, chuyển khoản lòng vòng, thu hộ – chi hộ.', subtasks: ['So sổ phụ', 'So UNC', 'So sổ kế toán'] },
          ]},
          { name: 'Diễn tập tiếp đoàn', color: '#a855f7', tasks: [
            { title: 'Chuẩn bị phòng làm việc', serviceType: 'Khác', priority: 'medium', estimatedHours: 1, description: 'Sẵn sàng cơ sở vật chất tiếp đoàn.', subtasks: ['Máy in', 'Wifi', 'Bàn riêng', 'Hồ sơ đã phân loại', 'USB scan'] },
            { title: 'Chuẩn bị checklist bàn giao', serviceType: 'Khác', priority: 'high', estimatedHours: 1, description: 'Không giao hồ sơ bằng miệng.', subtasks: ['Có ký nhận', 'Có ngày giờ', 'Có người giao nhận'] },
            { title: 'Chuẩn bị file giải trình mẫu', serviceType: 'Tư vấn thuế', priority: 'high', estimatedHours: 3, description: 'Nên viết trước 1 file Word giải trình cho các câu hỏi hay gặp.', subtasks: ['Vì sao lỗ?', 'Vì sao VAT âm?', 'Vì sao doanh thu giảm?', 'Vì sao chi phí tăng?', 'Vì sao tồn kho lớn?'] },
          ]},
        ]
      },
      {
        id: 'TPL-TAX-MONTHLY', name: 'Kê khai thuế hàng tháng / quý',
        description: 'Quy trình kê khai thuế định kỳ: thu thập chứng từ → nhập liệu → lập & nộp tờ khai → lưu hồ sơ.',
        category: 'Thuế', icon: 'file-text', color: '#3b82f6', builtIn: true,
        sections: [
          { name: 'Thu thập chứng từ', color: '#3b82f6', tasks: [
            { title: 'Thu thập hóa đơn đầu vào & đầu ra', serviceType: 'Kê khai thuế', priority: 'high', estimatedHours: 2, description: 'Tải đầy đủ hóa đơn điện tử và đối chiếu bảng kê.', subtasks: ['Tải hóa đơn điện tử đầu vào', 'Tải hóa đơn đầu ra', 'Đối chiếu với bảng kê', 'Phân loại theo thuế suất'] },
            { title: 'Thu thập chứng từ ngân hàng & tiền mặt', serviceType: 'Sổ sách kế toán', priority: 'medium', estimatedHours: 1, description: 'Lấy đủ sổ phụ và chứng từ thu chi.', subtasks: ['Sổ phụ ngân hàng', 'Phiếu thu / phiếu chi', 'Ủy nhiệm chi (UNC)'] },
          ]},
          { name: 'Nhập liệu & hạch toán', color: '#22c55e', tasks: [
            { title: 'Nhập hóa đơn vào phần mềm', serviceType: 'Sổ sách kế toán', priority: 'high', estimatedHours: 3, description: 'Nhập đầy đủ, kiểm tra trùng/sót.', subtasks: ['Nhập hóa đơn mua vào', 'Nhập hóa đơn bán ra', 'Kiểm tra trùng / sót hóa đơn'] },
            { title: 'Hạch toán nghiệp vụ khác', serviceType: 'Sổ sách kế toán', priority: 'medium', estimatedHours: 2, description: 'Các bút toán định kỳ.', subtasks: ['Hạch toán lương', 'Khấu hao TSCĐ', 'Phân bổ chi phí trả trước'] },
          ]},
          { name: 'Lập & nộp tờ khai', color: '#f59e0b', tasks: [
            { title: 'Lập tờ khai GTGT (01/GTGT)', serviceType: 'Kê khai thuế', priority: 'high', estimatedHours: 2, description: 'Kiểm tra khớp thuế đầu ra – đầu vào.', subtasks: ['Kiểm tra chỉ tiêu 22–43', 'Đối chiếu thuế đầu ra – đầu vào', 'Soát thuế suất 8% / 10%'] },
            { title: 'Lập tờ khai TNCN (nếu có)', serviceType: 'Kê khai thuế', priority: 'medium', estimatedHours: 1, description: 'Khấu trừ và kê khai TNCN.', subtasks: ['Tính khấu trừ TNCN', 'Lập tờ khai 05/KK-TNCN'] },
            { title: 'Nộp tờ khai & nộp thuế', serviceType: 'Kê khai thuế', priority: 'high', estimatedHours: 1, description: 'Ký số nộp đúng hạn, lưu xác nhận.', subtasks: ['Ký số nộp tờ khai', 'Lập giấy nộp tiền (nếu phát sinh)', 'Lưu xác nhận nộp của CQT'] },
          ]},
          { name: 'Lưu hồ sơ & báo cáo khách', color: '#8b5cf6', tasks: [
            { title: 'Sắp xếp & lưu trữ hồ sơ', serviceType: 'Khác', priority: 'medium', estimatedHours: 1, description: 'Lưu cả bản giấy và bản mềm theo kỳ.', subtasks: ['Đóng tập chứng từ theo kỳ', 'Lưu file mềm vào thư mục khách', 'Gửi báo cáo nghĩa vụ thuế cho khách'] },
          ]},
        ]
      },
      {
        id: 'TPL-FS-YEAREND', name: 'Quyết toán & Lập BCTC năm',
        description: 'Quy trình khóa sổ cuối năm, kết chuyển, quyết toán thuế TNDN/TNCN và lập – nộp BCTC năm.',
        category: 'BCTC', icon: 'book-open-check', color: '#22c55e', builtIn: true,
        sections: [
          { name: 'Khóa sổ & đối chiếu cuối năm', color: '#3b82f6', tasks: [
            { title: 'Đối chiếu công nợ', serviceType: 'Sổ sách kế toán', priority: 'high', estimatedHours: 3, description: 'Đối chiếu và xác nhận công nợ trước khi khóa sổ.', subtasks: ['Đối chiếu 131 (phải thu)', 'Đối chiếu 331 (phải trả)', 'Gửi thư xác nhận công nợ'] },
            { title: 'Kiểm kê & đối chiếu tài sản', serviceType: 'Sổ sách kế toán', priority: 'high', estimatedHours: 3, description: 'Kiểm kê thực tế đối chiếu sổ sách.', subtasks: ['Kiểm kê tiền mặt / quỹ', 'Kiểm kê kho 152/155/156', 'Đối chiếu TSCĐ'] },
          ]},
          { name: 'Bút toán kết chuyển', color: '#06b6d4', tasks: [
            { title: 'Phân bổ & khấu hao', serviceType: 'Sổ sách kế toán', priority: 'medium', estimatedHours: 2, description: 'Hoàn tất các bút toán phân bổ cuối kỳ.', subtasks: ['Khấu hao TSCĐ cả năm', 'Phân bổ CCDC / chi phí trả trước'] },
            { title: 'Kết chuyển cuối kỳ', serviceType: 'Sổ sách kế toán', priority: 'high', estimatedHours: 2, description: 'Xác định kết quả kinh doanh.', subtasks: ['Kết chuyển doanh thu – chi phí', 'Xác định kết quả kinh doanh', 'Kết chuyển lãi/lỗ về 421'] },
          ]},
          { name: 'Quyết toán thuế', color: '#f59e0b', tasks: [
            { title: 'Quyết toán thuế TNDN', serviceType: 'Kê khai thuế', priority: 'high', estimatedHours: 4, description: 'Điều chỉnh chi phí không được trừ.', subtasks: ['Lập tờ khai 03/TNDN', 'Điều chỉnh chi phí không được trừ', 'Xác định thuế TNDN phải nộp'] },
            { title: 'Quyết toán thuế TNCN', serviceType: 'Kê khai thuế', priority: 'high', estimatedHours: 3, description: 'Quyết toán cho DN và người lao động.', subtasks: ['Lập tờ khai 05/QTT-TNCN', 'Quyết toán cho người lao động', 'Đối chiếu với bảng lương cả năm'] },
          ]},
          { name: 'Lập & nộp BCTC', color: '#8b5cf6', tasks: [
            { title: 'Lập bộ Báo cáo tài chính', serviceType: 'BCTC', priority: 'high', estimatedHours: 4, description: 'Lập đầy đủ 4 báo cáo.', subtasks: ['Bảng cân đối kế toán', 'Báo cáo kết quả kinh doanh', 'Báo cáo lưu chuyển tiền tệ', 'Thuyết minh BCTC'] },
            { title: 'Nộp BCTC & lưu hồ sơ', serviceType: 'BCTC', priority: 'high', estimatedHours: 1, description: 'Nộp đúng hạn cho cơ quan liên quan.', subtasks: ['Nộp qua HTKK / eTax', 'Nộp cơ quan thuế & thống kê', 'Lưu xác nhận & hồ sơ quyết toán'] },
          ]},
        ]
      },
      {
        id: 'TPL-VAT-REFUND', name: 'Hồ sơ Hoàn thuế GTGT',
        description: 'Quy trình lập và theo dõi hồ sơ hoàn thuế GTGT: đánh giá điều kiện → tập hợp chứng từ → lập hồ sơ → nộp & theo dõi.',
        category: 'Hoàn thuế', icon: 'hand-coins', color: '#f59e0b', builtIn: true,
        sections: [
          { name: 'Đánh giá điều kiện hoàn thuế', color: '#3b82f6', tasks: [
            { title: 'Xác định trường hợp được hoàn', serviceType: 'Hoàn thuế GTGT', priority: 'high', estimatedHours: 2, description: 'Xác định đúng diện hoàn.', subtasks: ['Hoàn do xuất khẩu', 'Hoàn do dự án đầu tư', 'Số thuế âm lũy kế đạt ngưỡng'] },
            { title: 'Kiểm tra điều kiện hoàn', serviceType: 'Hoàn thuế GTGT', priority: 'high', estimatedHours: 2, description: 'Đảm bảo đủ điều kiện.', subtasks: ['Hóa đơn đầu vào hợp lệ', 'Thanh toán qua ngân hàng', 'Tờ khai đã nộp đầy đủ'] },
          ]},
          { name: 'Tập hợp chứng từ', color: '#22c55e', tasks: [
            { title: 'Tập hợp chứng từ đầu vào', serviceType: 'Hoàn thuế GTGT', priority: 'high', estimatedHours: 3, description: 'Sắp xếp đầy đủ chứng từ.', subtasks: ['Bảng kê hóa đơn đầu vào', 'Chứng từ thanh toán không tiền mặt', 'Hợp đồng liên quan'] },
            { title: 'Hồ sơ xuất khẩu (nếu có)', serviceType: 'Hoàn thuế GTGT', priority: 'medium', estimatedHours: 2, description: 'Bổ sung hồ sơ hàng xuất khẩu.', subtasks: ['Tờ khai hải quan', 'Hợp đồng ngoại thương', 'Chứng từ thanh toán quốc tế'] },
          ]},
          { name: 'Lập hồ sơ hoàn', color: '#f59e0b', tasks: [
            { title: 'Lập giấy đề nghị hoàn (01/HT)', serviceType: 'Hoàn thuế GTGT', priority: 'high', estimatedHours: 2, description: 'Điền mẫu và lập bảng kê.', subtasks: ['Điền mẫu 01/HT', 'Lập bảng kê hồ sơ kèm theo'] },
            { title: 'Rà soát rủi ro nhà cung cấp', serviceType: 'Tư vấn thuế', priority: 'high', estimatedHours: 2, description: 'Tránh hồ sơ bị loại do NCC rủi ro.', subtasks: ['Kiểm tra NCC bỏ trốn / ngừng hoạt động', 'MST còn hoạt động'] },
          ]},
          { name: 'Nộp & theo dõi', color: '#8b5cf6', tasks: [
            { title: 'Nộp hồ sơ hoàn thuế', serviceType: 'Hoàn thuế GTGT', priority: 'high', estimatedHours: 1, description: 'Nộp và lưu giấy tiếp nhận.', subtasks: ['Nộp qua eTax', 'Lưu giấy tiếp nhận hồ sơ'] },
            { title: 'Giải trình & theo dõi quyết định', serviceType: 'Hoàn thuế GTGT', priority: 'high', estimatedHours: 3, description: 'Theo dõi đến khi tiền hoàn về.', subtasks: ['Chuẩn bị giải trình khi CQT yêu cầu', 'Theo dõi quyết định hoàn', 'Đối chiếu tiền hoàn về tài khoản'] },
          ]},
        ]
      },
      {
        id: 'TPL-ONBOARD', name: 'Onboarding khách hàng mới',
        description: 'Quy trình tiếp nhận khách hàng dịch vụ mới: ký kết → khảo sát → thiết lập hệ thống → bàn giao quy trình.',
        category: 'Khách hàng', icon: 'user-plus', color: '#06b6d4', builtIn: true,
        sections: [
          { name: 'Ký kết & tiếp nhận', color: '#3b82f6', tasks: [
            { title: 'Ký hợp đồng dịch vụ', serviceType: 'Khác', priority: 'high', estimatedHours: 2, description: 'Thống nhất phạm vi và giá dịch vụ.', subtasks: ['Thống nhất phạm vi dịch vụ', 'Báo giá & thương lượng', 'Ký hợp đồng dịch vụ'] },
            { title: 'Thu thập hồ sơ pháp lý', serviceType: 'Khác', priority: 'high', estimatedHours: 1, description: 'Lấy đủ hồ sơ để bắt đầu.', subtasks: ['Giấy phép kinh doanh', 'CCCD người đại diện', 'Thông tin tài khoản ngân hàng', 'Token / chữ ký số'] },
          ]},
          { name: 'Khảo sát hiện trạng', color: '#22c55e', tasks: [
            { title: 'Đánh giá sổ sách bàn giao', serviceType: 'Sổ sách kế toán', priority: 'high', estimatedHours: 3, description: 'Nắm tình trạng số liệu kỳ trước.', subtasks: ['Nhận dữ liệu kế toán kỳ trước', 'Đánh giá tình trạng số liệu', 'Lập biên bản bàn giao'] },
            { title: 'Rà soát nghĩa vụ thuế', serviceType: 'Tư vấn thuế', priority: 'high', estimatedHours: 2, description: 'Kiểm tra tình trạng thuế của khách.', subtasks: ['Tra cứu tình trạng MST', 'Kiểm tra tờ khai đã nộp', 'Kiểm tra nợ thuế'] },
          ]},
          { name: 'Thiết lập hệ thống', color: '#f59e0b', tasks: [
            { title: 'Khởi tạo dữ liệu kế toán', serviceType: 'Sổ sách kế toán', priority: 'high', estimatedHours: 2, description: 'Tạo hồ sơ và nhập số dư đầu kỳ.', subtasks: ['Tạo hồ sơ khách trên phần mềm', 'Thiết lập danh mục tài khoản', 'Nhập số dư đầu kỳ'] },
            { title: 'Phân công & lập kế hoạch', serviceType: 'Khác', priority: 'medium', estimatedHours: 1, description: 'Giao việc và thiết lập nhắc hạn.', subtasks: ['Phân công kế toán phụ trách', 'Lập lịch kê khai định kỳ', 'Thiết lập nhắc hạn'] },
          ]},
          { name: 'Bàn giao quy trình', color: '#8b5cf6', tasks: [
            { title: 'Hướng dẫn khách hàng', serviceType: 'Khác', priority: 'medium', estimatedHours: 1, description: 'Thống nhất cách phối hợp lâu dài.', subtasks: ['Hướng dẫn cách gửi chứng từ', 'Thống nhất đầu mối liên hệ', 'Lịch cung cấp số liệu hàng kỳ'] },
          ]},
        ]
      },
      {
        id: 'TPL-BOOK-REVIEW', name: 'Soát xét sổ sách kế toán',
        description: 'Quy trình rà soát toàn diện sổ sách để phát hiện sai sót: tiền & công nợ → doanh thu – chi phí → kho & tài sản → thuế & tổng hợp.',
        category: 'Soát xét', icon: 'search-check', color: '#8b5cf6', builtIn: true,
        sections: [
          { name: 'Soát xét tiền & công nợ', color: '#3b82f6', tasks: [
            { title: 'Soát tiền mặt & ngân hàng', serviceType: 'Sổ sách kế toán', priority: 'high', estimatedHours: 2, description: 'Phát hiện chênh lệch và âm quỹ.', subtasks: ['Đối chiếu số dư quỹ tiền mặt', 'Đối chiếu sổ phụ ngân hàng', 'Phát hiện âm quỹ'] },
            { title: 'Soát công nợ', serviceType: 'Sổ sách kế toán', priority: 'high', estimatedHours: 2, description: 'Rà tuổi nợ và khoản treo lâu.', subtasks: ['Phân tích tuổi nợ 131 / 331', 'Công nợ treo lâu bất thường', 'Đối chiếu chi tiết công nợ'] },
          ]},
          { name: 'Soát doanh thu – chi phí', color: '#22c55e', tasks: [
            { title: 'Soát doanh thu', serviceType: 'Sổ sách kế toán', priority: 'high', estimatedHours: 2, description: 'Kiểm tra tính hợp lý và thời điểm ghi nhận.', subtasks: ['Tính hợp lý của doanh thu', 'Thời điểm ghi nhận doanh thu', 'Đối chiếu doanh thu với hóa đơn'] },
            { title: 'Soát chi phí', serviceType: 'Tư vấn thuế', priority: 'high', estimatedHours: 3, description: 'Phát hiện chi phí rủi ro bị loại.', subtasks: ['Chi phí không có hóa đơn', 'Chi phí không được trừ', 'Tỷ lệ chi phí / doanh thu bất thường'] },
          ]},
          { name: 'Soát kho & tài sản', color: '#f59e0b', tasks: [
            { title: 'Soát hàng tồn kho', serviceType: 'Sổ sách kế toán', priority: 'high', estimatedHours: 2, description: 'Các dấu hiệu kho bất thường.', subtasks: ['Phát hiện âm kho', 'Hàng tồn kho lâu', 'Giá vốn bất thường'] },
            { title: 'Soát TSCĐ & CCDC', serviceType: 'Sổ sách kế toán', priority: 'medium', estimatedHours: 2, description: 'Kiểm tra khấu hao và hồ sơ tài sản.', subtasks: ['Khấu hao đúng quy định', 'Hồ sơ TSCĐ đầy đủ', 'Phân bổ CCDC hợp lý'] },
          ]},
          { name: 'Soát thuế & tổng hợp', color: '#ef4444', tasks: [
            { title: 'Soát nghĩa vụ thuế', serviceType: 'Kê khai thuế', priority: 'high', estimatedHours: 2, description: 'Đối chiếu tờ khai với sổ sách.', subtasks: ['Đối chiếu tờ khai vs sổ sách', 'Soát thuế GTGT', 'Soát TNDN tạm tính'] },
            { title: 'Lập báo cáo soát xét', serviceType: 'Khác', priority: 'high', estimatedHours: 2, description: 'Tổng hợp sai sót và đề xuất điều chỉnh.', subtasks: ['Tổng hợp các sai sót', 'Đề xuất bút toán điều chỉnh', 'Gửi báo cáo cho khách hàng'] },
          ]},
        ]
      },
      {
        id: 'TPL-FS-AUDIT', name: 'Kiểm toán Báo cáo tài chính',
        description: 'Quy trình kiểm toán BCTC: lập kế hoạch → thử nghiệm kiểm soát → thử nghiệm cơ bản → tổng hợp & phát hành.',
        category: 'Kiểm toán', icon: 'file-check', color: '#ef4444', builtIn: true,
        sections: [
          { name: 'Lập kế hoạch kiểm toán', color: '#3b82f6', tasks: [
            { title: 'Tìm hiểu đơn vị & môi trường', serviceType: 'Khác', priority: 'high', estimatedHours: 3, description: 'Nền tảng đánh giá rủi ro.', subtasks: ['Tìm hiểu ngành nghề & hoạt động', 'Đánh giá hệ thống kiểm soát nội bộ', 'Đánh giá rủi ro có sai sót trọng yếu'] },
            { title: 'Xác định mức trọng yếu', serviceType: 'Khác', priority: 'high', estimatedHours: 2, description: 'Cơ sở xác định phạm vi và cỡ mẫu.', subtasks: ['Mức trọng yếu tổng thể', 'Mức trọng yếu thực hiện', 'Xác định phạm vi kiểm toán'] },
          ]},
          { name: 'Thử nghiệm kiểm soát', color: '#22c55e', tasks: [
            { title: 'Đánh giá kiểm soát nội bộ', serviceType: 'Khác', priority: 'medium', estimatedHours: 3, description: 'Kiểm tra tính hữu hiệu các chu trình chính.', subtasks: ['Chu trình bán hàng – thu tiền', 'Chu trình mua hàng – trả tiền', 'Chu trình tiền lương'] },
          ]},
          { name: 'Thử nghiệm cơ bản', color: '#f59e0b', tasks: [
            { title: 'Kiểm tra tiền & tương đương tiền', serviceType: 'Khác', priority: 'high', estimatedHours: 2, description: 'Xác nhận số dư và kiểm kê.', subtasks: ['Gửi thư xác nhận ngân hàng', 'Chứng kiến kiểm kê quỹ'] },
            { title: 'Kiểm tra công nợ', serviceType: 'Khác', priority: 'high', estimatedHours: 3, description: 'Xác nhận và kiểm tra sau niên độ.', subtasks: ['Gửi thư xác nhận 131 / 331', 'Kiểm tra nghiệp vụ sau niên độ'] },
            { title: 'Kiểm tra hàng tồn kho', serviceType: 'Khác', priority: 'high', estimatedHours: 3, description: 'Hiện hữu và giá trị thuần.', subtasks: ['Chứng kiến kiểm kê', 'Kiểm tra giá trị thuần có thể thực hiện'] },
            { title: 'Kiểm tra TSCĐ, doanh thu & chi phí', serviceType: 'Khác', priority: 'high', estimatedHours: 4, description: 'Kiểm tra tính đầy đủ và đúng kỳ.', subtasks: ['Kiểm tra tăng / giảm TSCĐ', 'Kiểm tra cut-off doanh thu', 'Kiểm tra tính đầy đủ của chi phí'] },
          ]},
          { name: 'Tổng hợp & phát hành', color: '#8b5cf6', tasks: [
            { title: 'Tổng hợp bút toán điều chỉnh', serviceType: 'Khác', priority: 'high', estimatedHours: 2, description: 'Trao đổi và thống nhất với đơn vị.', subtasks: ['Lập danh sách bút toán điều chỉnh', 'Trao đổi với đơn vị được kiểm toán'] },
            { title: 'Phát hành báo cáo kiểm toán', serviceType: 'Khác', priority: 'high', estimatedHours: 3, description: 'Soát xét hồ sơ và phát hành ý kiến.', subtasks: ['Soát xét hồ sơ kiểm toán', 'Lập thư quản lý', 'Phát hành BCKT & ý kiến kiểm toán'] },
          ]},
        ]
      }
    ];
  }

  function buildDefaultTaxObligationTypes() {
    return [
      { id: 'TAX-GTGT',    code: 'GTGT',    name: 'Tờ khai thuế GTGT',                  freqOptions: ['monthly', 'quarterly'], defaultFrequency: 'monthly',   serviceType: 'Kê khai thuế', color: '#3b82f6', icon: 'receipt' },
      { id: 'TAX-TNCN',    code: 'TNCN',    name: 'Tờ khai thuế TNCN',                  freqOptions: ['monthly', 'quarterly'], defaultFrequency: 'monthly',   serviceType: 'Kê khai thuế', color: '#8b5cf6', icon: 'user' },
      { id: 'TAX-TNDN-TT', code: 'TNDN_TT', name: 'Tạm nộp thuế TNDN',                  freqOptions: ['quarterly'],            defaultFrequency: 'quarterly', serviceType: 'Kê khai thuế', color: '#f59e0b', icon: 'building-2' },
      { id: 'TAX-HDON',    code: 'BC_HDON', name: 'Báo cáo tình hình sử dụng hóa đơn',  freqOptions: ['quarterly'],            defaultFrequency: 'quarterly', serviceType: 'Kê khai thuế', color: '#06b6d4', icon: 'file-text' },
      { id: 'TAX-MONBAI',  code: 'MON_BAI', name: 'Lệ phí môn bài',                      freqOptions: ['yearly'],               defaultFrequency: 'yearly',    serviceType: 'Kê khai thuế', color: '#ef4444', icon: 'coins' },
      { id: 'TAX-BCTC',    code: 'BCTC',    name: 'Quyết toán TNDN & BCTC năm',          freqOptions: ['yearly'],               defaultFrequency: 'yearly',    serviceType: 'BCTC',         color: '#22c55e', icon: 'book-open-check' },
      { id: 'TAX-QTTNCN',  code: 'QT_TNCN', name: 'Quyết toán thuế TNCN năm',            freqOptions: ['yearly'],               defaultFrequency: 'yearly',    serviceType: 'Kê khai thuế', color: '#a855f7', icon: 'user-check' },
    ];
  }

  function buildDefaultTaxConfigs() {
    const full = (freq) => ([
      { typeId: 'TAX-GTGT',    frequency: freq,        active: true },
      { typeId: 'TAX-TNCN',    frequency: freq,        active: true },
      { typeId: 'TAX-TNDN-TT', frequency: 'quarterly', active: true },
      { typeId: 'TAX-HDON',    frequency: 'quarterly', active: true },
      { typeId: 'TAX-MONBAI',  frequency: 'yearly',    active: true },
      { typeId: 'TAX-BCTC',    frequency: 'yearly',    active: true },
      { typeId: 'TAX-QTTNCN',  frequency: 'yearly',    active: true },
    ]);
    return [
      { id: 'TXC-001', customerId: 'KH-001', obligations: full('monthly') },
      { id: 'TXC-002', customerId: 'KH-002', obligations: full('monthly') },
      { id: 'TXC-003', customerId: 'KH-003', obligations: full('quarterly') },
      { id: 'TXC-004', customerId: 'KH-004', obligations: full('monthly') },
      { id: 'TXC-005', customerId: 'KH-005', obligations: full('quarterly') },
      { id: 'TXC-006', customerId: 'KH-006', obligations: full('monthly') },
    ];
  }

  // Đảm bảo các mẫu/danh mục mặc định tồn tại; chỉ ghi lên Firestore những bản GHI MỚI.
  function ensureDefaults() {
    COLLECTIONS.forEach(ensureCollection);

    // Mẫu dự án hệ thống còn thiếu (giữ nguyên mẫu tự tạo)
    const existingTplIds = new Set((data.projectTemplates || []).map(t => t.id));
    buildDefaultProjectTemplates().forEach(def => {
      if (!existingTplIds.has(def.id)) {
        data.projectTemplates.push(def);
        _fsSet('projectTemplates', def);
      }
    });

    // Danh mục loại nghĩa vụ thuế còn thiếu
    const existTypeIds = new Set((data.taxObligationTypes || []).map(t => t.id));
    buildDefaultTaxObligationTypes().forEach(def => {
      if (!existTypeIds.has(def.id)) {
        data.taxObligationTypes.push(def);
        _fsSet('taxObligationTypes', def);
      }
    });

    // Cấu hình nghĩa vụ thuế mặc định (chỉ khi chưa có)
    if (!data.taxObligationConfigs || data.taxObligationConfigs.length === 0) {
      data.taxObligationConfigs = buildDefaultTaxConfigs();
      data.taxObligationConfigs.forEach(cfg => _fsSet('taxObligationConfigs', cfg));
    }

    // Vai trò mặc định (RBAC) — seed khi chưa có. Chỉ admin ghi được lên Firestore
    // (rules), nên thực tế sẽ được seed lần đầu admin đăng nhập.
    if ((!data.roleDefinitions || data.roleDefinitions.length === 0) &&
        window.ASMS.Permissions && ASMS.Permissions.buildDefaultRoleDefinitions) {
      data.roleDefinitions = ASMS.Permissions.buildDefaultRoleDefinitions();
      data.roleDefinitions.forEach(def => _fsSet('roleDefinitions', def));
    }
  }

  // Initialize — BẤT ĐỒNG BỘ: tải Firestore -> RAM, seed lần đầu nếu DB trống.
  // userCtx = { employeeId, isAdmin, canEditCustomers, scoped } từ Auth.fetchRolesContext().
  async function init(userCtx) {
    // Cache cục bộ để có fallback offline
    loadFromStorage();

    try {
      await _startSync(userCtx); // tải collection từ Firestore (filtered nếu cần) + gắn realtime
    } catch (e) {
      console.error('[Store] Không kết nối được Firestore, dùng cache offline:', e);
      // Vẫn cho app chạy bằng dữ liệu cache (chỉ đọc) nếu mất mạng
      return;
    }

    // DB trống (lần đầu triển khai) -> seed dữ liệu mẫu rồi đẩy lên Firestore
    const isEmpty = !(data.users && data.users.length) ||
                    !(data.customers && data.customers.length) ||
                    !(data.projects && data.projects.length);

    if (isEmpty) {
      console.log('[Store] Firestore trống -> seed dữ liệu mẫu lần đầu...');
      seedData();        // điền data trong RAM
      ensureDefaults();  // bổ sung mẫu/danh mục mặc định
      await _seedToFirestore();
      console.log('[Store] Đã seed xong lên Firestore.');
    } else {
      ensureDefaults();  // chỉ bổ sung bản ghi mặc định còn thiếu
    }

    saveToStorage();
  }

  return {
    getAll,
    getById,
    add,
    update,
    remove,
    query,
    count,
    clearAll,
    init,
    seedData,
    isInitialized
  };
})();
