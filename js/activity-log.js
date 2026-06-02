/* ========================================
   ASMS - Activity Logger
   ======================================== */
window.ASMS = window.ASMS || {};

ASMS.ActivityLog = (() => {
  function log(action, category, details, relatedId, relatedType) {
    const user = ASMS.Auth ? ASMS.Auth.getCurrentUser() : null;
    const entry = {
      userId: user ? user.id : 'SYSTEM',
      userName: user ? user.fullName : 'Hệ thống',
      action: action,
      category: category || 'system',
      details: details || '',
      relatedId: relatedId || null,
      relatedType: relatedType || null, // 'task' | 'project' | 'invoice' | null
      timestamp: new Date().toISOString()
    };
    ASMS.Store.add('activityLogs', entry);
  }

  function getAll(filters) {
    let logs = ASMS.Store.getAll('activityLogs');
    if (filters) {
      if (filters.category) logs = logs.filter(l => l.category === filters.category);
      if (filters.userId)   logs = logs.filter(l => l.userId === filters.userId);
      if (filters.relatedId) logs = logs.filter(l => l.relatedId === filters.relatedId);
      if (filters.relatedIds && filters.relatedIds.length) {
        const idSet = new Set(filters.relatedIds);
        logs = logs.filter(l => l.relatedId && idSet.has(l.relatedId));
      }
      if (filters.fromDate) logs = logs.filter(l => l.timestamp >= filters.fromDate);
      if (filters.toDate)   logs = logs.filter(l => l.timestamp <= filters.toDate);
      if (filters.search) {
        const s = filters.search.toLowerCase();
        logs = logs.filter(l =>
          (l.action  && l.action.toLowerCase().includes(s))  ||
          (l.details && l.details.toLowerCase().includes(s)) ||
          (l.userName && l.userName.toLowerCase().includes(s))
        );
      }
    }
    return logs.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  }

  // Get category info: icon, color, bg, label
  function getCategoryInfo(category) {
    const map = {
      task:     { label: 'Công việc',  icon: 'clipboard-check', color: '#58a6ff', bg: 'rgba(88,166,255,0.15)' },
      customer: { label: 'Khách hàng', icon: 'building-2',      color: '#a371f7', bg: 'rgba(163,113,247,0.15)' },
      finance:  { label: 'Tài chính',  icon: 'wallet',          color: '#3fb950', bg: 'rgba(63,185,80,0.15)' },
      debt:     { label: 'Công nợ',    icon: 'receipt',         color: '#d29922', bg: 'rgba(210,153,34,0.15)' },
      risk:     { label: 'Rủi ro',     icon: 'shield-alert',    color: '#f85149', bg: 'rgba(248,81,73,0.15)' },
      employee: { label: 'Nhân viên',  icon: 'users',           color: '#f778ba', bg: 'rgba(247,120,186,0.15)' },
      system:   { label: 'Hệ thống',   icon: 'settings',        color: '#8b949e', bg: 'rgba(139,148,158,0.15)' }
    };
    return map[category] || map.system;
  }

  // Get all logs related to a specific project (by its tasks)
  function getByProject(projId) {
    const taskIds = ASMS.Store.query('tasks', t => t.projectId === projId).map(t => t.id).filter(Boolean);
    return getAll({ relatedIds: [projId, ...taskIds] });
  }

  // Get all logs for a specific task
  function getByTask(taskId) {
    return getAll({ relatedId: taskId });
  }

  return { log, getAll, getByProject, getByTask, getCategoryInfo };
})();
