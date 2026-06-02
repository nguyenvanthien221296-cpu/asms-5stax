/* ========================================
   ASMS - Data Store
   LocalStorage-based data management
   ======================================== */
window.ASMS = window.ASMS || {};

ASMS.Store = (() => {
  const STORAGE_KEY = 'asms_data';
  let data = {};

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

  function add(collection, item) {
    ensureCollection(collection);
    
    let id = item.id;
    if (!id) {
      const prefix = collection === 'customers' ? 'KH' : collection.toUpperCase().slice(0, 3);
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
    data[collection].push(newItem);
    saveToStorage();

    // Trigger rollup if task is a subtask
    if (collection === 'tasks' && newItem.parentId) {
      rollupProgress(newItem.parentId);
    }

    return newItem;
  }

  function update(collection, id, updates) {
    ensureCollection(collection);
    const index = data[collection].findIndex(item => item.id === id);
    if (index === -1) return null;
    
    const originalItem = data[collection][index];
    data[collection][index] = {
      ...originalItem,
      ...updates,
      updatedAt: new Date().toISOString()
    };
    saveToStorage();

    // Trigger rollup if task is a subtask
    if (collection === 'tasks') {
      if (data[collection][index].parentId) {
        rollupProgress(data[collection][index].parentId);
      }
      // If parentId was changed/cleared
      if (originalItem.parentId && originalItem.parentId !== data[collection][index].parentId) {
        rollupProgress(originalItem.parentId);
      }
    }

    return data[collection][index];
  }

  function remove(collection, id) {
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
      { id: 'KH-001', name: 'Công ty TNHH ABC Logistics', taxCode: '0312345678', address: '123 Nguyễn Huệ, Q.1, TP.HCM', phone: '028-1234-5678', email: 'ketoan@abclogistics.vn', contactPerson: 'Nguyễn Văn An', contractStatus: 'active', contractStart: '2025-01-01', contractEnd: '2025-12-31', monthlyFee: 8000000, services: ['Kê khai thuế', 'Sổ sách kế toán', 'BCTC năm'], notes: 'Khách hàng VIP', createdAt: '2025-01-01T00:00:00', updatedAt: '2026-05-01T00:00:00' },
      { id: 'KH-002', name: 'Công ty CP Thương Mại Hoàng Long', taxCode: '0312345679', address: '456 Lê Lợi, Q.3, TP.HCM', phone: '028-2345-6789', email: 'info@hoanglong.com', contactPerson: 'Trần Thị Bình', contractStatus: 'active', contractStart: '2025-03-01', contractEnd: '2026-02-28', monthlyFee: 12000000, services: ['Kê khai thuế', 'Sổ sách kế toán', 'BCTC năm', 'Tư vấn thuế'], notes: '', createdAt: '2025-03-01T00:00:00', updatedAt: '2026-04-15T00:00:00' },
      { id: 'KH-003', name: 'Cửa hàng Thời trang Minh Anh', taxCode: '0312345680', address: '789 Hai Bà Trưng, Q.1, TP.HCM', phone: '028-3456-7890', email: 'minhanh@gmail.com', contactPerson: 'Lê Minh Anh', contractStatus: 'active', contractStart: '2025-06-01', contractEnd: '2026-05-31', monthlyFee: 5000000, services: ['Kê khai thuế', 'Sổ sách kế toán'], notes: 'Hộ kinh doanh nhỏ', createdAt: '2025-06-01T00:00:00', updatedAt: '2026-03-10T00:00:00' },
      { id: 'KH-004', name: 'Công ty TNHH Xây dựng Phú Thịnh', taxCode: '0312345681', address: '321 Cách Mạng Tháng 8, Q.10, TP.HCM', phone: '028-4567-8901', email: 'phuthinh@email.vn', contactPerson: 'Phạm Đức Phú', contractStatus: 'active', contractStart: '2025-02-01', contractEnd: '2026-01-31', monthlyFee: 15000000, services: ['Kê khai thuế', 'Sổ sách kế toán', 'BCTC năm', 'Tư vấn thuế', 'Hoàn thuế GTGT'], notes: 'Công ty xây dựng lớn, nhiều hóa đơn', createdAt: '2025-02-01T00:00:00', updatedAt: '2026-05-20T00:00:00' },
      { id: 'KH-005', name: 'Nhà hàng Sài Gòn Xanh', taxCode: '0312345682', address: '654 Điện Biên Phủ, Q.Bình Thạnh, TP.HCM', phone: '028-5678-9012', email: 'saigonxanh@gmail.com', contactPerson: 'Hoàng Thị Lan', contractStatus: 'active', contractStart: '2025-04-01', contractEnd: '2026-03-31', monthlyFee: 6000000, services: ['Kê khai thuế', 'Sổ sách kế toán'], notes: '', createdAt: '2025-04-01T00:00:00', updatedAt: '2026-02-28T00:00:00' },
      { id: 'KH-006', name: 'Công ty TNHH Phần mềm TechViet', taxCode: '0312345683', address: '99 Nguyễn Thị Minh Khai, Q.1, TP.HCM', phone: '028-6789-0123', email: 'hr@techviet.io', contactPerson: 'Đỗ Quang Huy', contractStatus: 'active', contractStart: '2025-05-01', contractEnd: '2026-04-30', monthlyFee: 10000000, services: ['Kê khai thuế', 'Sổ sách kế toán', 'BCTC năm', 'Tư vấn thuế'], notes: 'Công ty IT, nhiều nhân viên', createdAt: '2025-05-01T00:00:00', updatedAt: '2026-05-15T00:00:00' },
      { id: 'KH-007', name: 'Công ty CP Du lịch Sao Việt', taxCode: '0312345684', address: '222 Trần Hưng Đạo, Q.5, TP.HCM', phone: '028-7890-1234', email: 'booking@saoviet.vn', contactPerson: 'Vũ Thị Hồng', contractStatus: 'paused', contractStart: '2025-01-15', contractEnd: '2025-12-31', monthlyFee: 7000000, services: ['Kê khai thuế', 'Sổ sách kế toán'], notes: 'Tạm ngưng do dịch bệnh', createdAt: '2025-01-15T00:00:00', updatedAt: '2026-01-01T00:00:00' },
      { id: 'KH-008', name: 'Công ty TNHH Nội thất Đẹp', taxCode: '0312345685', address: '555 Phan Xích Long, Q.Phú Nhuận, TP.HCM', phone: '028-8901-2345', email: 'info@noithatdep.vn', contactPerson: 'Ngô Văn Tùng', contractStatus: 'ended', contractStart: '2024-06-01', contractEnd: '2025-05-31', monthlyFee: 4000000, services: ['Kê khai thuế'], notes: 'Đã kết thúc hợp đồng', createdAt: '2024-06-01T00:00:00', updatedAt: '2025-06-01T00:00:00' },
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
    data.projects = [
      { id: 'PRO-001', name: 'Kê khai Thuế Quý 2 - 2026', description: 'Chiến dịch kê khai quyết toán thuế các loại cho quý 2/2026', managerId: 'NV-001', customerId: 'KH-001', status: 'active', createdAt: daysAgo(30) },
      { id: 'PRO-002', name: 'Quyết toán BCTC Năm 2025', description: 'Thực hiện đối chiếu sổ sách và kết chuyển BCTC năm trước', managerId: 'NV-001', customerId: 'KH-002', status: 'active', createdAt: daysAgo(45) },
      { id: 'PRO-003', name: 'Hồ sơ Hoàn Thuế GTGT Xây Dựng', description: 'Lập và theo dõi phê duyệt hồ sơ hoàn thuế giá trị gia tăng các công trình', managerId: 'NV-001', customerId: 'KH-004', status: 'active', createdAt: daysAgo(20) },
      { id: 'PRO-004', name: 'Dịch vụ Kế toán Nội bộ', description: 'Hỗ trợ nghiệp vụ và rà soát sổ sách hàng ngày cho khách hàng lớn', managerId: 'NV-002', customerId: 'KH-006', status: 'active', createdAt: daysAgo(10) }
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
        employeeCode: '', password: 'admin123',
        fullName: 'Giám đốc', role: 'admin', avatar: 'GĐ', color: '#58a6ff', employeeId: null,
        dateOfBirth: '1975-05-20', gender: 'male', nationalId: '079075012345',
        address: 'TP. Hồ Chí Minh', bankAccount: '1234567890', bankName: 'Vietcombank',
        status: 'active', emailVerified: true, lastLoginAt: null,
        createdAt: '2023-01-01T00:00:00', updatedAt: '2026-01-01T00:00:00'
      },
      {
        id: 'USR-002', username: 'huong', email: 'huong.le@asms.vn', phone: '0901234567',
        employeeCode: 'NV-001', password: '123456',
        fullName: 'Lê Thị Hương', role: 'manager', avatar: 'LH', color: '#58a6ff', employeeId: 'NV-001',
        dateOfBirth: '1990-03-15', gender: 'female', nationalId: '079090034567',
        address: '123 Nguyễn Huệ, Q.1, TP.HCM', bankAccount: '9876543210', bankName: 'Techcombank',
        status: 'active', emailVerified: true, lastLoginAt: null,
        createdAt: '2023-01-15T00:00:00', updatedAt: '2026-05-01T00:00:00'
      },
      {
        id: 'USR-003', username: 'tuan', email: 'tuan.pham@asms.vn', phone: '0902345678',
        employeeCode: 'NV-002', password: '123456',
        fullName: 'Phạm Minh Tuấn', role: 'staff', avatar: 'PT', color: '#3fb950', employeeId: 'NV-002',
        dateOfBirth: '1995-08-22', gender: 'male', nationalId: '079095056789',
        address: '456 Lê Văn Sỹ, Q.3, TP.HCM', bankAccount: '1111222233', bankName: 'BIDV',
        status: 'active', emailVerified: true, lastLoginAt: null,
        createdAt: '2023-06-01T00:00:00', updatedAt: '2026-05-01T00:00:00'
      },
      {
        id: 'USR-004', username: 'ha', email: 'ha.nguyen@asms.vn', phone: '0903456789',
        employeeCode: 'NV-003', password: '123456',
        fullName: 'Nguyễn Thanh Hà', role: 'staff', avatar: 'NH', color: '#a371f7', employeeId: 'NV-003',
        dateOfBirth: '1997-11-08', gender: 'female', nationalId: '079097078901',
        address: '789 Đinh Tiên Hoàng, Bình Thạnh, TP.HCM', bankAccount: '4444555566', bankName: 'Agribank',
        status: 'active', emailVerified: true, lastLoginAt: null,
        createdAt: '2024-02-01T00:00:00', updatedAt: '2026-05-01T00:00:00'
      },
    ];

    // Verification tokens (OTP cho xác thực email & reset mật khẩu)
    data.verificationTokens = [];

    // Tasks (including Subtasks, Projects, and Lark Task properties)
    data.tasks = [
      // --- Task 1 ---
      { 
        id: 'TASK-001', sectionId: 'SEC-002',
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
      { id: 'SUB-001', title: 'Thu thập và phân loại hóa đơn đầu vào/đầu ra', parentId: 'TASK-001', assigneeId: 'NV-002', dueDate: daysAgo(2), status: 'completed', progress: 100, creatorId: 'NV-001', priority: 'medium', createdAt: daysAgo(5) },
      { id: 'SUB-002', title: 'Nhập liệu chứng từ vào hệ thống MISA', parentId: 'TASK-001', assigneeId: 'NV-002', dueDate: daysLater(1), status: 'in_progress', progress: 60, creatorId: 'NV-001', priority: 'medium', createdAt: daysAgo(5) },
      { id: 'SUB-003', title: 'Lập tờ khai nháp và gửi khách hàng ký duyệt', parentId: 'TASK-001', assigneeId: 'NV-002', dueDate: daysLater(3), status: 'in_progress', progress: 20, creatorId: 'NV-001', priority: 'high', createdAt: daysAgo(5) },

      // --- Task 2 ---
      { 
        id: 'TASK-002', sectionId: 'SEC-004',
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
      { id: 'SUB-004', title: 'Đối chiếu số dư tài khoản ngân hàng và tiền mặt', parentId: 'TASK-002', assigneeId: 'NV-003', dueDate: daysAgo(10), status: 'completed', progress: 100, creatorId: 'NV-001', priority: 'high', createdAt: daysAgo(15) },
      { id: 'SUB-005', title: 'Khấu hao tài sản cố định và phân bổ công cụ dụng cụ', parentId: 'TASK-002', assigneeId: 'NV-003', dueDate: daysAgo(8), status: 'completed', progress: 100, creatorId: 'NV-001', priority: 'medium', createdAt: daysAgo(15) },
      { id: 'SUB-006', title: 'Thực hiện bút toán kết chuyển doanh thu và xác định kết quả', parentId: 'TASK-002', assigneeId: 'NV-001', dueDate: daysAgo(1), status: 'in_progress', progress: 70, creatorId: 'NV-001', priority: 'high', createdAt: daysAgo(15) },

      // --- Task 3 ---
      { 
        id: 'TASK-003', sectionId: 'SEC-008',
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
      { id: 'SUB-007', title: 'Phân loại hóa đơn bán lẻ theo ngày', parentId: 'TASK-003', assigneeId: 'NV-003', dueDate: daysAgo(1), status: 'completed', progress: 100, creatorId: 'NV-003', priority: 'low', createdAt: daysAgo(3) },
      { id: 'SUB-008', title: 'Nhập liệu lên file excel kế toán nội bộ', parentId: 'TASK-003', assigneeId: 'NV-003', dueDate: daysLater(5), status: 'pending', progress: 0, creatorId: 'NV-003', priority: 'medium', createdAt: daysAgo(3) },

      // --- Task 4 ---
      { 
        id: 'TASK-004', sectionId: 'SEC-006',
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

    saveToStorage();
  }

  // Initialize
  function init() {
    // Clear and force re-seed to load new Lark task schema
    loadFromStorage();
    if (!data.projects || !isInitialized()) {
      clearAll();
      seedData();
    }
    // Migrate: add sections if not present yet
    if (!data.sections || data.sections.length === 0) {
      seedData();
    }
    // Migrate: re-seed if activityLogs don't have the new journal schema (relatedType field)
    if (!data.activityLogs || data.activityLogs.length < 10 ||
        (data.activityLogs[0] && !('relatedType' in data.activityLogs[0]))) {
      data.activityLogs = [];
      seedData();
    }
    // Migrate: re-seed if users don't have new v2 schema (email field)
    if (!data.users || !data.users[0] || !('email' in data.users[0])) {
      seedData();
    }
    // Ensure verificationTokens collection exists
    if (!data.verificationTokens) {
      data.verificationTokens = [];
      saveToStorage();
    }
    // Migrate: ensure new salary management collections exist
    if (!data.salaryComponents || data.salaryComponents.length === 0 ||
        !data.employeeSalaryDetails || data.employeeSalaryDetails.length === 0 ||
        !data.benefits || data.benefits.length === 0 ||
        !data.employeeBenefits || !data.payrollRecords) {
      seedData();
    }
    // Ensure all collections are initialized
    ensureCollection('salaryComponents');
    ensureCollection('employeeSalaryDetails');
    ensureCollection('benefits');
    ensureCollection('employeeBenefits');
    ensureCollection('payrollRecords');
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
