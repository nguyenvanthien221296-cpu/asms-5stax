/* ========================================
   ASMS - Template Instantiation Service (CORE dùng chung)
   Một hàm lõi `instantiate` cho CẢ luồng tạo thủ công (UI) lẫn
   tự sinh theo chu kỳ (catch-up khi mở app). Không có backend —
   "cron" ở đây là catch-up idempotent chạy lúc boot.
   ======================================== */
window.ASMS = window.ASMS || {};

ASMS.Templates = (() => {

  // Tần suất hỗ trợ
  const FREQ = {
    manual:    { label: 'Thủ công (không lặp)', badge: '' },
    monthly:   { label: 'Hàng tháng',           badge: '📅 Hàng tháng' },
    quarterly: { label: 'Hàng quý',             badge: '📅 Hàng quý' },
    yearly:    { label: 'Hàng năm',             badge: '📅 Hàng năm' }
  };

  const pad = n => String(n).padStart(2, '0');

  // Khóa kỳ HIỆN TẠI theo tần suất (idempotency key) + nhãn hiển thị
  function periodKey(frequency, date = new Date()) {
    const y = date.getFullYear();
    if (frequency === 'monthly')   return `M${y}-${pad(date.getMonth() + 1)}`;
    if (frequency === 'quarterly') return `Q${y}-${Math.floor(date.getMonth() / 3) + 1}`;
    if (frequency === 'yearly')    return `Y${y}`;
    return '';
  }
  function periodLabel(frequency, date = new Date()) {
    const y = date.getFullYear();
    if (frequency === 'monthly')   return `Tháng ${date.getMonth() + 1}/${y}`;
    if (frequency === 'quarterly') return `Quý ${Math.floor(date.getMonth() / 3) + 1}/${y}`;
    if (frequency === 'yearly')    return `Năm ${y}`;
    return '';
  }

  // ─── CORE: nhân bản template → project thực (hoặc append vào project có sẵn) ──
  // opts: { name, customerId, managerId, targetProjectId, periodKey, source }
  //  - targetProjectId có → APPEND sections/tasks vào dự án đó (không tạo mới).
  //  - không có → tạo dự án mới.
  function instantiate(tpl, opts = {}) {
    if (!tpl) return null;
    const user = ASMS.Auth && ASMS.Auth.getCurrentUser ? ASMS.Auth.getCurrentUser() : null;
    const creatorId = user && user.employeeId ? user.employeeId : null;
    const { customerId = null, managerId = null, targetProjectId = null } = opts;

    let proj;
    if (targetProjectId) {
      proj = ASMS.Store.getById('projects', targetProjectId);
      if (!proj) return null;
    } else {
      proj = ASMS.Store.add('projects', {
        name: opts.name || tpl.name,
        description: tpl.description || '',
        customerId,
        managerId,
        parentId: null,
        status: 'active',
        fromTemplateId: tpl.id,
        autoPeriodKey: opts.periodKey || null,
        autoSource: opts.source || 'manual'
      });
    }

    // Khi append: nối tiếp thứ tự section hiện có
    const baseOrder = ASMS.Store.getAll('sections').filter(s => s.projectId === proj.id).length;

    (tpl.sections || []).forEach((sec, i) => {
      const section = ASMS.Store.add('sections', {
        projectId: proj.id,
        name: sec.name,
        order: baseOrder + i + 1,
        color: sec.color || '#3b82f6',
        collapsed: false
      });
      (sec.tasks || []).forEach(t => {
        const task = ASMS.Store.add('tasks', {
          sectionId: section.id,
          projectId: proj.id,
          title: t.title,
          description: t.description || '',
          customerId: proj.customerId || customerId || null,
          assigneeId: null,
          creatorId,
          approverId: proj.managerId || managerId || null,
          followers: [],
          parentId: null,
          serviceType: t.serviceType || 'Khác',
          priority: t.priority || 'medium',
          status: 'pending',
          progress: 0,
          startDate: null,
          dueDate: null,
          completedDate: null,
          estimatedHours: t.estimatedHours || 0,
          actualHours: 0,
          notes: '',
          comments: []
        });
        (t.subtasks || []).forEach(sub => {
          ASMS.Store.add('tasks', {
            parentId: task.id,
            title: typeof sub === 'string' ? sub : (sub.title || ''),
            assigneeId: null, creatorId,
            priority: 'medium', status: 'pending', progress: 0, dueDate: null
          });
        });
      });
    });

    return proj;
  }

  // Kiểm tra đã sinh dự án cho (template × KH × kỳ) chưa — chống trùng
  function alreadyGenerated(templateId, customerId, pk, projectsCache) {
    const projects = projectsCache || ASMS.Store.getAll('projects');
    return projects.some(p =>
      p.fromTemplateId === templateId && p.autoPeriodKey === pk && p.customerId === customerId);
  }

  // ─── CATCH-UP: tự sinh dự án kỳ HIỆN TẠI từ template định kỳ (idempotent) ────
  // Gọi lúc boot. Chỉ chạy khi user có quyền sửa Công việc (rules cho phép ghi).
  // KHÔNG back-fill kỳ cũ — chỉ sinh cho kỳ đang diễn ra.
  function runCatchUp(now = new Date()) {
    if (!(ASMS.Auth && ASMS.Auth.canEdit && ASMS.Auth.canEdit('operations'))) {
      return { created: 0, skipped: 0, details: [] };
    }
    const templates = ASMS.Store.getAll('projectTemplates')
      .filter(t => t.frequency && t.frequency !== 'manual' && (t.autoCustomerIds || []).length);
    if (!templates.length) return { created: 0, skipped: 0, details: [] };

    const projects = ASMS.Store.getAll('projects'); // cache + cập nhật dần trong lượt
    let created = 0, skipped = 0; const details = [];

    templates.forEach(tpl => {
      const pk = periodKey(tpl.frequency, now);
      const plabel = periodLabel(tpl.frequency, now);
      (tpl.autoCustomerIds || []).forEach(custId => {
        const cust = ASMS.Store.getById('customers', custId);
        if (!cust) { skipped++; return; }
        if (alreadyGenerated(tpl.id, custId, pk, projects)) { skipped++; return; }
        const name = `${tpl.name} — ${plabel} — ${cust.companyName || cust.name || custId}`;
        const proj = instantiate(tpl, { name, customerId: custId, periodKey: pk, source: 'auto' });
        if (proj) {
          projects.push(proj);
          created++;
          details.push(name);
          if (ASMS.ActivityLog && ASMS.ActivityLog.log) {
            ASMS.ActivityLog.log('Tự sinh dự án định kỳ', 'task',
              `Tự sinh "${name}" từ mẫu "${tpl.name}" (${(FREQ[tpl.frequency] || {}).label || tpl.frequency})`, proj.id);
          }
        }
      });
    });
    return { created, skipped, details };
  }

  return { FREQ, periodKey, periodLabel, instantiate, alreadyGenerated, runCatchUp };
})();
