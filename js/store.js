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
    'risks', 'salaryComponents', 'sections', 'services', 'tasks',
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
        if (err && err.code === 'permission-denied') {
          // Không đọc được từ Firestore → xóa cache cũ (tránh re-seed dữ liệu stale)
          data[name] = [];
          console.warn('[FS] không có quyền đọc:', name, '(đã xóa cache cũ)');
        } else {
          console.error('[FS] listen lỗi', name, err);
          ensureCollection(name);
        }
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
    // Không có cấu hình mặc định — tạo theo từng khách hàng thực tế
    return [];
  }

  // Danh mục dịch vụ chuẩn (master data). KHÔNG phải dữ liệu khách hàng —
  // chỉ là danh sách dịch vụ tham chiếu để admin chọn khi cấu hình phí KH.
  // defaultPrice chỉ là gợi ý điền nhanh trong form; KHÔNG ảnh hưởng báo cáo
  // (báo cáo dùng agreedPrice riêng của từng KH). Admin có thể sửa/xóa thoải mái.
  function buildDefaultServices() {
    return [
      { id: 'svc-ketoan',   name: 'Kế toán trọn gói',      category: 'accounting', defaultPrice: 3000000, unit: 'tháng', defaultBilling: 'monthly',  isActive: true },
      { id: 'svc-bcthue',   name: 'Báo cáo thuế định kỳ',  category: 'tax',        defaultPrice: 1000000, unit: 'tháng', defaultBilling: 'monthly',  isActive: true },
      { id: 'svc-bhxh',     name: 'Dịch vụ BHXH',          category: 'insurance',  defaultPrice: 500000,  unit: 'tháng', defaultBilling: 'monthly',  isActive: true },
      { id: 'svc-luong',    name: 'Tính lương nhân sự',    category: 'payroll',    defaultPrice: 500000,  unit: 'tháng', defaultBilling: 'monthly',  isActive: true },
      { id: 'svc-bctc',     name: 'Báo cáo tài chính năm', category: 'accounting', defaultPrice: 5000000, unit: 'năm',   defaultBilling: 'one-time', isActive: true },
      { id: 'svc-qttncn',   name: 'Quyết toán thuế TNCN',  category: 'tax',        defaultPrice: 2000000, unit: 'lần',   defaultBilling: 'one-time', isActive: true },
      { id: 'svc-qttndn',   name: 'Quyết toán thuế TNDN',  category: 'tax',        defaultPrice: 3000000, unit: 'lần',   defaultBilling: 'one-time', isActive: true },
      { id: 'svc-thanhlap', name: 'Thành lập doanh nghiệp',category: 'consulting', defaultPrice: 2000000, unit: 'lần',   defaultBilling: 'one-time', isActive: true },
      { id: 'svc-hoadon',   name: 'Hóa đơn điện tử',       category: 'other',      defaultPrice: 0,       unit: 'gói',   defaultBilling: 'one-time', isActive: true },
      { id: 'svc-tuvan',    name: 'Tư vấn thuế - kế toán', category: 'consulting', defaultPrice: 0,       unit: 'giờ',   defaultBilling: 'one-time', isActive: true }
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

    // Danh mục dịch vụ chuẩn còn thiếu (master data — seed lần đầu, giữ bản tự tạo)
    const existSvcIds = new Set((data.services || []).map(s => s.id));
    buildDefaultServices().forEach(def => {
      if (!existSvcIds.has(def.id)) {
        data.services.push(def);
        _fsSet('services', def);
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

    // Lần đầu khởi động (chưa có roleDefinitions) -> đẩy cấu hình mặc định lên Firestore
    const isFirstRun = !(data.roleDefinitions && data.roleDefinitions.length);

    ensureDefaults();  // bổ sung mẫu/danh mục/vai trò mặc định còn thiếu

    if (isFirstRun) {
      console.log('[Store] Lần đầu khởi động -> đẩy cấu hình mặc định lên Firestore...');
      await _seedToFirestore();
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
    isInitialized
  };
})();
