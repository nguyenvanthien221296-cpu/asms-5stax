/* ========================================
   ASMS - Notification Service
   Thông báo công việc trong app (+ email tùy chọn)
   ======================================== */
window.ASMS = window.ASMS || {};

ASMS.Notify = (() => {
  const PREFS_KEY = 'asms_notify_prefs';
  const SEEN_KEY  = 'asms_notify_seen';

  const TYPE_META = {
    assigned: { icon: 'user-plus',     color: '#3b82f6', label: 'Giao việc' },
    review:   { icon: 'help-circle',   color: '#f59e0b', label: 'Cần duyệt' },
    approved: { icon: 'check-circle',  color: '#22c55e', label: 'Đã duyệt' },
    returned: { icon: 'rotate-ccw',    color: '#ef4444', label: 'Trả lại' },
    comment:  { icon: 'message-circle',color: '#8b5cf6', label: 'Bình luận' },
    due_soon: { icon: 'alarm-clock',   color: '#f59e0b', label: 'Sắp đến hạn' },
    overdue:  { icon: 'alert-octagon', color: '#ef4444', label: 'Quá hạn' },
    escalated:{ icon: 'alert-triangle',color: '#b91c1c', label: 'Leo thang (việc tôi duyệt)' },
  };

  const DEFAULT_PREFS = {
    reminderOffsetMinutes: 30, // mặc định nhắc 30 phút trước hạn (mỗi task có thể chỉnh riêng)
    defaultDueTime: '17:00',   // giờ hạn mặc định khi task chỉ có ngày
    escalatePreDueDays: 1,     // leo thang cho người duyệt khi còn ≤ N ngày mà việc chưa đẩy duyệt
    // Nhận thông báo TRONG APP theo loại
    types:      { assigned: true, review: true, approved: true, returned: true, comment: true,  due_soon: true, overdue: true, escalated: true },
    // Gửi EMAIL theo loại (tùy chỉnh riêng — mặc định tắt bình luận để tránh spam mail)
    emailTypes: { assigned: true, review: true, approved: true, returned: true, comment: false, due_soon: true, overdue: true, escalated: true }
  };

  // ─── Prefs (lưu theo từng người dùng) ───────────────────────
  function _keyFor(userId) { return `${PREFS_KEY}_${userId || 'default'}`; }
  function _userIdOfEmployee(empId) { const u = _userByEmployee(empId); return u ? u.id : null; }

  function _normalize(p) {
    const out = {
      ...DEFAULT_PREFS, ...p,
      types:      { ...DEFAULT_PREFS.types,      ...(p.types || {}) },
      emailTypes: { ...DEFAULT_PREFS.emailTypes, ...(p.emailTypes || {}) }
    };
    // Tương thích ngược: cấu hình cũ chỉ có 1 cờ email (bool) → suy ra emailTypes
    if (typeof p.email === 'boolean' && !p.emailTypes) {
      Object.keys(out.emailTypes).forEach(k => { out.emailTypes[k] = p.email; });
    }
    return out;
  }
  function getPrefsRaw(userId) {
    try { return _normalize(JSON.parse(localStorage.getItem(_keyFor(userId)) || '{}')); }
    catch { return { ...DEFAULT_PREFS }; }
  }
  // Prefs của người dùng đang đăng nhập (dùng cho màn hình tùy chọn)
  function getPrefs() { return getPrefsRaw(ASMS.Auth && ASMS.Auth.getCurrentUser() ? ASMS.Auth.getCurrentUser().id : null); }
  // Prefs của người NHẬN (theo employeeId) — quyết định có gửi in-app/email hay không
  function getPrefsFor(employeeId) { return getPrefsRaw(_userIdOfEmployee(employeeId)); }
  function setPrefs(p) {
    const uid = ASMS.Auth && ASMS.Auth.getCurrentUser() ? ASMS.Auth.getCurrentUser().id : null;
    const merged = { ...getPrefsRaw(uid), ...p };
    localStorage.setItem(_keyFor(uid), JSON.stringify(merged));
    return merged;
  }

  // ─── Helpers ────────────────────────────────────────────────
  const meta = (type) => TYPE_META[type] || { icon: 'bell', color: '#94a3b8', label: 'Thông báo' };
  function _emp(id) { return id ? ASMS.Store.getById('employees', id) : null; }
  function _userByEmployee(empId) { return ASMS.Store.query('users', u => u.employeeId === empId)[0] || null; }
  function _todayStr() { return new Date().toISOString().split('T')[0]; }
  function _startToday() { const t = new Date(); t.setHours(0, 0, 0, 0); return t; }
  function _emit() { try { window.dispatchEvent(new CustomEvent('asms:notify-changed')); } catch {} }

  // ─── Tạo 1 thông báo ────────────────────────────────────────
  function push({ recipientId, type, title, message, taskId, actorId }) {
    if (!recipientId) return null;
    if (actorId && recipientId === actorId) return null;       // không tự báo cho người vừa thao tác
    const prefs = getPrefsFor(recipientId);                    // theo tùy chọn của NGƯỜI NHẬN
    if (prefs.types && prefs.types[type] === false) return null;

    const rec = ASMS.Store.add('notifications', {
      recipientId, type, title: title || '', message: message || '',
      taskId: taskId || null, actorId: actorId || null, read: false
    });
    _emit();
    _maybeEmail(recipientId, type, title, message, prefs);
    return rec;
  }

  function _maybeEmail(recipientId, type, title, message, prefs) {
    prefs = prefs || getPrefsFor(recipientId);
    if (!prefs.emailTypes || prefs.emailTypes[type] === false) return;  // email tùy chỉnh theo loại
    if (!ASMS.Email || !ASMS.Email.sendTaskNotification) return;
    const emp = _emp(recipientId);
    const usr = _userByEmployee(recipientId);
    const email = (usr && usr.email) || (emp && emp.email);
    if (!email) return;
    Promise.resolve(
      ASMS.Email.sendTaskNotification(email, { fullName: (emp && emp.fullName) || (usr && usr.fullName) || '', title, message })
    ).catch(() => {});
  }

  // ─── Truy vấn ───────────────────────────────────────────────
  function listFor(empId, limit = 50) {
    if (!empId) return [];
    return ASMS.Store.query('notifications', n => n.recipientId === empId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, limit);
  }
  function unreadCount(empId) {
    if (!empId) return 0;
    return ASMS.Store.query('notifications', n => n.recipientId === empId && !n.read).length;
  }
  function markRead(id) {
    const n = ASMS.Store.getById('notifications', id);
    if (n && !n.read) { ASMS.Store.update('notifications', id, { read: true }); _emit(); }
  }
  function markAllRead(empId) {
    ASMS.Store.query('notifications', n => n.recipientId === empId && !n.read)
      .forEach(n => ASMS.Store.update('notifications', n.id, { read: true }));
    _emit();
  }

  // ─── Dọn thông báo cũ (> 30 ngày) ──────────────────────────
  function pruneOld(days = 30) {
    const cutoff = new Date(); cutoff.setDate(cutoff.getDate() - days);
    ASMS.Store.query('notifications', n => new Date(n.createdAt) < cutoff)
      .forEach(n => ASMS.Store.remove('notifications', n.id));
  }

  // ─── Trigger cấp cao ────────────────────────────────────────
  function notifyAssignment(task, actorId) {
    if (!task || !task.assigneeId) return;
    const due = task.dueDate ? ` · Hạn ${ASMS.Utils.formatDate(task.dueDate)}` : '';
    push({ recipientId: task.assigneeId, type: 'assigned', actorId, taskId: task.id,
      title: `Bạn được giao việc: ${task.title}`, message: `Ưu tiên ${task.priority || 'thường'}${due}` });
  }

  function notifyStatus(task, targetStatus, actorId) {
    if (!task) return;
    if (targetStatus === 'review') {
      push({ recipientId: task.approverId, type: 'review', actorId, taskId: task.id,
        title: `Cần bạn duyệt: ${task.title}`, message: 'Một công việc vừa được đẩy lên chờ duyệt' });
    } else if (targetStatus === 'completed') {
      push({ recipientId: task.assigneeId, type: 'approved', actorId, taskId: task.id,
        title: `Đã duyệt & hoàn thành: ${task.title}`, message: 'Công việc đã được xác nhận hoàn thành' });
    } else if (targetStatus === 'in_progress') {
      push({ recipientId: task.assigneeId, type: 'returned', actorId, taskId: task.id,
        title: `Bị trả lại để chỉnh sửa: ${task.title}`, message: 'Người duyệt yêu cầu chỉnh sửa' });
    }
  }

  function notifyComment(task, actorId, snippet) {
    if (!task) return;
    const set = new Set([task.assigneeId, task.approverId, ...(task.followers || [])].filter(Boolean));
    set.delete(actorId);
    set.forEach(rid => push({ recipientId: rid, type: 'comment', actorId, taskId: task.id,
      title: `Bình luận mới: ${task.title}`, message: snippet || '' }));
  }

  // ─── Quét hạn (dedupe theo ngày) ───────────────────────────
  function _seen() {
    try {
      const s = JSON.parse(localStorage.getItem(SEEN_KEY) || '{}');
      if (s.date !== _todayStr()) return { date: _todayStr(), keys: {} };
      return s;
    } catch { return { date: _todayStr(), keys: {} }; }
  }
  function _saveSeen(s) { localStorage.setItem(SEEN_KEY, JSON.stringify(s)); }

  // Giờ hạn đầy đủ của task (ngày + giờ; mặc định 17:00 nếu chỉ có ngày)
  function dueDateTime(task) {
    if (!task.dueDate) return null;
    const time = task.dueTime || getPrefs().defaultDueTime || '17:00';
    const dt = new Date(`${task.dueDate}T${time}:00`);
    return isNaN(dt) ? null : dt;
  }
  function _fmtDue(task) {
    const t = task.dueTime || getPrefs().defaultDueTime || '17:00';
    return `${ASMS.Utils.formatDate(task.dueDate)} ${t}`;
  }
  function _humanize(ms) {
    const m = Math.max(0, Math.round(ms / 60000));
    if (m < 60) return `${m} phút`;
    const h = Math.round(m / 60);
    if (h < 24) return `${h} giờ`;
    return `${Math.round(h / 24)} ngày`;
  }

  // Leo thang cấp 2: báo cho NGƯỜI DUYỆT (fallback: quản lý dự án) về việc của NGƯỜI KHÁC khi
  // (a) đã quá hạn, hoặc (b) còn ≤ escalatePreDueDays ngày mà vẫn chưa đẩy duyệt.
  // Nhắc lại 1 lần/ngày cho tới khi việc được xử lý (dedupe qua _seen).
  function _escRecipient(t) {
    if (t.approverId) return t.approverId;
    const proj = t.projectId ? ASMS.Store.getById('projects', t.projectId) : null;
    return (proj && proj.managerId) || null;
  }

  function _scanEscalations(empId, now, seen, prefs) {
    let created = 0;
    const preDueMs = (prefs.escalatePreDueDays != null ? prefs.escalatePreDueDays : 1) * 86400000;

    ASMS.Store.query('tasks', t => !t.parentId && t.status !== 'completed' && t.dueDate && t.assigneeId !== empId)
      .forEach(t => {
        if (_escRecipient(t) !== empId) return;
        const dueDT = dueDateTime(t);
        if (!dueDT) return;
        const who = _emp(t.assigneeId);
        const whoName = (who && who.fullName) || 'Chưa giao';

        if (now >= dueDT) {
          const key = `${t.id}|esc_overdue`;
          if (seen.keys[key]) return;
          seen.keys[key] = true;
          const days = Math.floor((now - dueDT) / 86400000);
          const r = push({ recipientId: empId, type: 'escalated', taskId: t.id,
            title: `Quá hạn${days > 0 ? ` ${days} ngày` : ''}: ${t.title}`,
            message: `Phụ trách: ${whoName} · Hạn: ${_fmtDue(t)}` });
          if (r) created++;
        } else if (t.status !== 'review' && (dueDT - now) <= preDueMs) {
          const key = `${t.id}|esc_predue`;
          if (seen.keys[key]) return;
          seen.keys[key] = true;
          const r = push({ recipientId: empId, type: 'escalated', taskId: t.id,
            title: `Sắp đến hạn nhưng chưa đẩy duyệt: ${t.title}`,
            message: `Phụ trách: ${whoName} · Còn ${_humanize(dueDT - now)} · hạn ${_fmtDue(t)}` });
          if (r) created++;
        }
      });
    return created;
  }

  // Lần 2: nhắc trước hạn theo MỐC GIỜ + độ trễ riêng của từng task (mặc định 30 phút).
  // Quá hạn: nhắc 1 lần/ngày. Pre-due: nhắc đúng 1 lần (cờ task.reminderSent).
  function scanDeadlines(empId) {
    if (!empId) return 0;
    const prefs = getPrefs();
    const now = new Date();
    const seen = _seen();
    let created = 0;

    ASMS.Store.query('tasks', t => !t.parentId && t.assigneeId === empId && t.status !== 'completed' && t.dueDate)
      .forEach(t => {
        const dueDT = dueDateTime(t);
        if (!dueDT) return;
        const offsetMin = (t.reminderOffset != null ? t.reminderOffset : (prefs.reminderOffsetMinutes ?? 30));
        const remindAt = new Date(dueDT.getTime() - offsetMin * 60000);

        if (now >= dueDT) {
          // Quá hạn — dedupe theo ngày
          const key = `${t.id}|overdue`;
          if (seen.keys[key]) return;
          seen.keys[key] = true;
          const r = push({ recipientId: empId, type: 'overdue', taskId: t.id,
            title: `Quá hạn: ${t.title}`, message: `Hạn: ${_fmtDue(t)}` });
          if (r) created++;
        } else if (now >= remindAt) {
          // Sắp tới hạn — nhắc đúng 1 lần (cờ trên task, reset khi đổi hạn/giờ/độ trễ)
          if (t.reminderSent) return;
          ASMS.Store.update('tasks', t.id, { reminderSent: true });
          const r = push({ recipientId: empId, type: 'due_soon', taskId: t.id,
            title: `Sắp tới hạn: ${t.title}`, message: `Còn ${_humanize(dueDT - now)} · hạn ${_fmtDue(t)}` });
          if (r) created++;
        }
      });

    created += _scanEscalations(empId, now, seen, prefs);

    _saveSeen(seen);
    return created;
  }

  return {
    TYPE_META, meta,
    getPrefs, getPrefsFor, setPrefs,
    push, listFor, unreadCount, markRead, markAllRead, pruneOld,
    notifyAssignment, notifyStatus, notifyComment, scanDeadlines, dueDateTime
  };
})();
