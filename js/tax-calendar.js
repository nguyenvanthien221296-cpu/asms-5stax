/* ========================================
   ASMS - Tax Obligation Calendar
   Lịch nghĩa vụ thuế · theo dõi nộp tờ khai · tự sinh công việc
   ======================================== */
window.ASMS = window.ASMS || {};

ASMS.TaxCalendar = (() => {

  // ─── Helpers ngày tháng ──────────────────────────────────────
  const pad = n => String(n).padStart(2, '0');
  const ymd = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
  const lastDay = (y, m) => new Date(y, m, 0).getDate(); // m: 1-12

  function startOfToday() {
    const t = new Date(); t.setHours(0, 0, 0, 0); return t;
  }

  // ─── Danh mục loại nghĩa vụ ─────────────────────────────────
  function getTypes() {
    return ASMS.Store.getAll('taxObligationTypes');
  }
  function getType(id) {
    return ASMS.Store.getById('taxObligationTypes', id);
  }

  // ─── Cấu hình nghĩa vụ theo khách hàng ──────────────────────
  function getConfig(customerId) {
    return ASMS.Store.query('taxObligationConfigs', c => c.customerId === customerId)[0] || null;
  }
  function getCustomerObligations(customerId) {
    const c = getConfig(customerId);
    return c ? (c.obligations || []).filter(o => o.active !== false) : [];
  }
  function setCustomerObligations(customerId, obligations) {
    const existing = getConfig(customerId);
    if (existing) {
      return ASMS.Store.update('taxObligationConfigs', existing.id, { obligations });
    }
    return ASMS.Store.add('taxObligationConfigs', { customerId, obligations });
  }

  // ─── Sinh các kỳ hạn theo năm ───────────────────────────────
  function monthlyPeriods(year) {
    const arr = [];
    for (let m = 1; m <= 12; m++) {
      const due = m < 12 ? ymd(year, m + 1, 20) : ymd(year + 1, 1, 20);
      arr.push({ kind: 'month', year, month: m, periodKey: `M${year}-${pad(m)}`, label: `Tháng ${m}/${year}`, dueDate: due });
    }
    return arr;
  }
  function quarterlyPeriods(year, day /* 'last' | number */) {
    const arr = [];
    for (let q = 1; q <= 4; q++) {
      const dy = q < 4 ? year : year + 1;
      const dm = q < 4 ? q * 3 + 1 : 1; // tháng đầu của quý kế tiếp
      const d  = day === 'last' ? lastDay(dy, dm) : day;
      arr.push({ kind: 'quarter', year, quarter: q, periodKey: `Q${year}-${q}`, label: `Quý ${q}/${year}`, dueDate: ymd(dy, dm, d) });
    }
    return arr;
  }

  // Trả về danh sách kỳ + hạn nộp cho 1 loại nghĩa vụ với 1 tần suất, trong 1 năm
  function periodsFor(typeCode, frequency, year) {
    if (frequency === 'monthly')   return monthlyPeriods(year);
    if (frequency === 'quarterly') return quarterlyPeriods(year, typeCode === 'TNDN_TT' ? 30 : 'last');
    // yearly
    if (typeCode === 'MON_BAI') {
      return [{ kind: 'year', year, periodKey: `Y${year}`, label: `Năm ${year}`, dueDate: ymd(year, 1, 30) }];
    }
    // BCTC / Quyết toán TNDN-TNCN: hạn 90 ngày sau năm tài chính ≈ 31/3 năm sau
    return [{ kind: 'year', year, periodKey: `Y${year}`, label: `Năm ${year}`, dueDate: ymd(year + 1, 3, 31) }];
  }

  // Sinh tất cả deadline (KH × loại × kỳ) trong 1 năm
  function generateDeadlines(year) {
    const out = [];
    const configs = ASMS.Store.getAll('taxObligationConfigs');
    configs.forEach(cfg => {
      const cust = ASMS.Store.getById('customers', cfg.customerId);
      if (!cust) return;
      (cfg.obligations || []).filter(o => o.active !== false).forEach(ob => {
        const type = getType(ob.typeId);
        if (!type) return;
        periodsFor(type.code, ob.frequency, year).forEach(p => {
          out.push({
            customerId: cfg.customerId,
            customerName: cust.name || cust.companyName || cfg.customerId,
            typeId: type.id,
            typeName: type.name,
            code: type.code,
            color: type.color,
            frequency: ob.frequency,
            periodKey: p.periodKey,
            periodLabel: p.label,
            periodMonth: p.kind === 'month' ? p.month : null,
            dueDate: p.dueDate
          });
        });
      });
    });
    out.sort((a, b) => a.dueDate < b.dueDate ? -1 : a.dueDate > b.dueDate ? 1 : 0);
    return out;
  }

  // ─── Bản ghi nộp tờ khai (filings) ──────────────────────────
  function filingId(customerId, typeId, periodKey) {
    return `TF-${customerId}-${typeId}-${periodKey}`;
  }
  function getFiling(d) {
    return ASMS.Store.getById('taxFilings', filingId(d.customerId, d.typeId, d.periodKey));
  }
  function upsertFiling(d, fields) {
    const id = filingId(d.customerId, d.typeId, d.periodKey);
    const existing = ASMS.Store.getById('taxFilings', id);
    const base = existing || {
      id, customerId: d.customerId, typeId: d.typeId,
      periodKey: d.periodKey, periodLabel: d.periodLabel,
      dueDate: d.dueDate, status: 'pending', submittedDate: null, taskId: null
    };
    const merged = { ...base, ...fields };
    return existing
      ? ASMS.Store.update('taxFilings', id, merged)
      : ASMS.Store.add('taxFilings', merged);
  }

  // Trạng thái hiệu lực: submitted | not_required | late | pending
  function getStatus(d) {
    const f = getFiling(d);
    // Nếu công việc liên kết đã hoàn thành → coi như đã nộp
    if (f && f.taskId) {
      const task = ASMS.Store.getById('tasks', f.taskId);
      if (task && task.status === 'completed') return 'submitted';
    }
    if (f && f.status === 'submitted')    return 'submitted';
    if (f && f.status === 'not_required') return 'not_required';
    return new Date(d.dueDate) < startOfToday() ? 'late' : 'pending';
  }

  function setStatus(d, status) {
    return upsertFiling(d, {
      status,
      submittedDate: status === 'submitted' ? new Date().toISOString().split('T')[0] : null
    });
  }

  // ─── Dự án thường trực (retainer) theo khách hàng ───────────
  // Việc định kỳ của 1 KH dồn vào đây → nằm trong nhóm "Khách hàng" của sidebar.
  // Tạo 1 lần/khách hàng (cờ isRetainer), tái dùng cho mọi kỳ sau.
  function getOrCreateRetainerProject(customerId) {
    if (!customerId) return null;
    let proj = ASMS.Store.getAll('projects')
      .find(p => p.customerId === customerId && p.isRetainer && !p.parentId);
    if (!proj) {
      const cust = ASMS.Store.getById('customers', customerId);
      proj = ASMS.Store.add('projects', {
        name: `Dịch vụ định kỳ — ${cust ? cust.name : customerId}`,
        description: 'Dự án thường trực: tập hợp công việc định kỳ (kê khai/nộp thuế…) tự sinh cho khách hàng này.',
        type: 'client',
        isRetainer: true,
        customerId,
        managerId: null,
        status: 'active'
      });
    }
    return proj ? proj.id : null;
  }

  // Section chuẩn trong dự án thường trực để gom việc định kỳ cho gọn view.
  function getOrCreateRetainerSection(projectId) {
    if (!projectId) return null;
    let sec = ASMS.Store.getAll('sections')
      .find(s => s.projectId === projectId && s.isRecurringBucket);
    if (!sec) {
      const order = ASMS.Store.getAll('sections').filter(s => s.projectId === projectId).length + 1;
      sec = ASMS.Store.add('sections', {
        projectId, name: 'Nghĩa vụ thuế định kỳ', isRecurringBucket: true,
        order, color: '#0ea5e9', collapsed: false
      });
    }
    return sec ? sec.id : null;
  }

  // ─── Tự sinh công việc cho 1 deadline ───────────────────────
  function createTaskForDeadline(d, assigneeId, creatorId) {
    const existing = getFiling(d);
    if (existing && existing.taskId && ASMS.Store.getById('tasks', existing.taskId)) {
      return existing.taskId; // đã có việc
    }
    const type = getType(d.typeId);
    // Định tuyến vào dự án thường trực của khách hàng (folder "Khách hàng")
    const projectId = getOrCreateRetainerProject(d.customerId);
    const sectionId = projectId ? getOrCreateRetainerSection(projectId) : null;
    const task = ASMS.Store.add('tasks', {
      title: `${d.typeName} · ${d.periodLabel} · ${d.customerName}`,
      description: `Thực hiện ${d.typeName} kỳ ${d.periodLabel} cho ${d.customerName}.\nHạn nộp: ${ASMS.Utils.formatDate(d.dueDate)}.`,
      customerId: d.customerId,
      projectId: projectId || null,
      sectionId: sectionId || null,
      assigneeId: assigneeId || null,
      creatorId: creatorId || null,
      approverId: null,
      followers: [],
      parentId: null,
      serviceType: type?.serviceType || 'Kê khai thuế',
      priority: 'high',
      status: 'pending',
      progress: 0,
      startDate: null,
      dueDate: d.dueDate,
      completedDate: null,
      estimatedHours: 0,
      actualHours: 0,
      notes: '',
      comments: []
    });
    upsertFiling(d, { taskId: task.id });
    return task.id;
  }

  // ─── Tổng hợp cho nhắc hạn ──────────────────────────────────
  function getSummary(year, withinDays = 7) {
    const deadlines = generateDeadlines(year);
    const today = startOfToday();
    const soon = new Date(today); soon.setDate(soon.getDate() + withinDays);
    let late = 0, dueSoon = 0, submitted = 0, pending = 0;
    deadlines.forEach(d => {
      const st = getStatus(d);
      if (st === 'submitted') submitted++;
      else if (st === 'late') late++;
      else if (st === 'pending') {
        pending++;
        const dd = new Date(d.dueDate);
        if (dd >= today && dd <= soon) dueSoon++;
      }
    });
    return { total: deadlines.length, late, dueSoon, submitted, pending };
  }

  // Số nghĩa vụ quá hạn của năm hiện tại (cho badge sidebar)
  function getOverdueCount() {
    return getSummary(new Date().getFullYear()).late;
  }

  return {
    getTypes, getType,
    getConfig, getCustomerObligations, setCustomerObligations,
    periodsFor, generateDeadlines,
    getFiling, getStatus, setStatus, upsertFiling,
    createTaskForDeadline,
    getSummary, getOverdueCount
  };
})();
