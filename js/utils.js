/* ========================================
   ASMS - Utilities
   Formatters, helpers, Excel export/import
   ======================================== */
window.ASMS = window.ASMS || {};

ASMS.Utils = (() => {
  let idCounters = {};

  function generateId(prefix) {
    const key = prefix || 'ID';
    if (!idCounters[key]) {
      idCounters[key] = Date.now() % 100000;
    }
    idCounters[key]++;
    return `${key}-${String(idCounters[key]).padStart(3, '0')}`;
  }

  function formatCurrency(amount) {
    if (amount == null || isNaN(amount)) return '0 ₫';
    return new Intl.NumberFormat('vi-VN').format(amount) + ' ₫';
  }

  function formatNumber(num) {
    if (num == null || isNaN(num)) return '0';
    return new Intl.NumberFormat('vi-VN').format(num);
  }

  function formatDate(dateStr, format) {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '—';
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    if (format === 'iso') return `${year}-${month}-${day}`;
    return `${day}/${month}/${year}`;
  }

  function formatDateTime(dateStr) {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '—';
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    const hour = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    return `${day}/${month}/${year} ${hour}:${min}`;
  }

  function formatRelativeTime(dateStr) {
    if (!dateStr) return '';
    const now = new Date();
    const d = new Date(dateStr);
    const diff = now - d;
    const mins = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    if (mins < 1) return 'Vừa xong';
    if (mins < 60) return `${mins} phút trước`;
    if (hours < 24) return `${hours} giờ trước`;
    if (days < 7) return `${days} ngày trước`;
    return formatDate(dateStr);
  }

  function daysUntil(dateStr) {
    if (!dateStr) return null;
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const target = new Date(dateStr);
    target.setHours(0, 0, 0, 0);
    return Math.ceil((target - now) / 86400000);
  }

  function escapeHtml(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  // Notifications
  function showNotification(message, type = 'info') {
    const container = document.getElementById('notification-container');
    if (!container) return;
    const icons = {
      success: 'check-circle',
      error: 'x-circle',
      warning: 'alert-triangle',
      info: 'info'
    };
    const id = 'notif-' + Date.now();
    const notif = document.createElement('div');
    notif.id = id;
    notif.className = `notification notification--${type === 'error' ? 'error' : type}`;
    notif.innerHTML = `
      <div class="notification__icon"><i data-lucide="${icons[type] || 'info'}"></i></div>
      <div class="notification__content">${escapeHtml(message)}</div>
      <button class="notification__close" onclick="ASMS.Utils.removeNotification('${id}')">
        <i data-lucide="x"></i>
      </button>
    `;
    container.appendChild(notif);
    if (window.lucide) lucide.createIcons({ nodes: [notif] });
    setTimeout(() => removeNotification(id), 4000);
  }

  function removeNotification(id) {
    const el = document.getElementById(id);
    if (el) {
      el.classList.add('removing');
      setTimeout(() => el.remove(), 300);
    }
  }

  // Confirm Dialog
  function showConfirm(message, subMessage, { cancelLabel = 'Tiếp tục chỉnh sửa', okLabel = 'Đóng không lưu', okClass = 'btn--danger' } = {}) {
    return new Promise((resolve) => {
      const overlay = document.createElement('div');
      overlay.className = 'modal-overlay';
      overlay.innerHTML = `
        <div class="modal" style="max-width: 420px;">
          <div class="modal__body">
            <div class="confirm-dialog">
              <div class="confirm-dialog__icon"><i data-lucide="alert-triangle"></i></div>
              <div class="confirm-dialog__message">${escapeHtml(message)}</div>
              ${subMessage ? `<div class="confirm-dialog__sub">${escapeHtml(subMessage)}</div>` : ''}
            </div>
          </div>
          <div class="modal__footer">
            <button class="btn btn--secondary" id="confirm-cancel">${escapeHtml(cancelLabel)}</button>
            <button class="btn ${escapeHtml(okClass)}" id="confirm-ok">${escapeHtml(okLabel)}</button>
          </div>
        </div>
      `;
      document.body.appendChild(overlay);

      // Attach event listeners FIRST to guarantee click works even if Lucide fails
      overlay.querySelector('#confirm-ok').addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        overlay.remove();
        resolve(true);
      });
      overlay.querySelector('#confirm-cancel').addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        overlay.remove();
        resolve(false);
      });
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) {
          e.preventDefault();
          e.stopPropagation();
          overlay.remove();
          resolve(false);
        }
      });

      // Call Lucide icon replacement LAST and wrap in try-catch to be completely bulletproof
      try {
        if (window.lucide) {
          lucide.createIcons({ nodes: [overlay] });
        }
      } catch (err) {
        console.error('Lucide rendering failed inside showConfirm:', err);
      }
    });
  }

  // Modal helper
  function createModal({ title, content, body, size, width, onSave, saveText, hideFooter, footer, onCancel }) {
    let overlay = null;
    let isDirty = false;

    const bodyContent = body || content || '';

    // Build footer HTML: custom footer > default footer > hidden
    const footerHtml = footer
      ? `<div class="modal__footer">${footer}</div>`
      : !hideFooter
        ? `<div class="modal__footer">
            <button class="btn btn--secondary" id="modal-cancel-btn">Hủy</button>
            <button class="btn btn--primary" id="modal-save-btn">${saveText || 'Lưu'}</button>
           </div>`
        : '';

    function show() {
      overlay = document.createElement('div');
      overlay.className = 'modal-overlay';
      const sizeClass = size === 'lg' ? 'modal--lg' : size === 'xl' ? 'modal--xl' : '';
      const widthStyle = width ? ` style="width:${width};max-width:${width};"` : '';
      overlay.innerHTML = `
        <div class="modal ${sizeClass}"${widthStyle}>
          <div class="modal__header">
            <h3 class="modal__title">${title}</h3>
            <button class="modal__close" id="modal-close-btn"><i data-lucide="x"></i></button>
          </div>
          <div class="modal__body">${bodyContent}</div>
          ${footerHtml}
        </div>
      `;
      document.body.appendChild(overlay);
      if (window.lucide) lucide.createIcons({ nodes: [overlay] });

      // Track dirtiness via standard events (input and change)
      // Delay registration to avoid false positives from browser autofill / initial render
      let trackingEnabled = false;
      setTimeout(() => { trackingEnabled = true; }, 300);
      const trackDirtiness = (e) => {
        if (!trackingEnabled) return;
        // Ignore auto-saved/instant fields that don't represent pending unsaved work
        if (e.target.id === 'quick-subtask-assignee' || e.target.id === 'comment-input') return;
        if (e.target.classList.contains('subtask-checkbox')) return;
        isDirty = true;
      };
      overlay.addEventListener('input', trackDirtiness);
      overlay.addEventListener('change', trackDirtiness);

      let isConfirming = false;

      const handleClose = async () => {
        if (isConfirming) return;
        if (isDirty) {
          isConfirming = true;
          let leave = false;
          try {
            leave = await showConfirm(
              'Bạn có thay đổi chưa được lưu!',
              'Bạn muốn đóng và hủy bỏ các thay đổi chưa lưu không?'
            );
          } catch (err) {
            leave = true; // If confirm dialog fails, allow close
          } finally {
            isConfirming = false;
          }
          if (!leave) return;
        }
        hide();
        if (onCancel) onCancel();
      };

      overlay.querySelector('#modal-close-btn').addEventListener('click', handleClose);
      if (!footer && !hideFooter) {
        overlay.querySelector('#modal-cancel-btn')?.addEventListener('click', handleClose);
        if (onSave) {
          overlay.querySelector('#modal-save-btn')?.addEventListener('click', () => {
            try {
              onSave(overlay, hide);
            } catch (err) {
              console.error('onSave error:', err);
              hide();
            }
          });
        }
      }
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) handleClose();
        if (e.target.closest('[data-modal-close]')) handleClose();
      });

      // Focus first input
      setTimeout(() => {
        const firstInput = overlay.querySelector('input, select, textarea');
        if (firstInput) firstInput.focus();
      }, 100);

      return overlay;
    }

    function hide() {
      if (overlay) {
        const el = overlay;
        overlay = null;
        el.classList.add('closing');
        setTimeout(() => el.remove(), 150);
      }
    }

    return { show, hide };
  }

  // Export to Excel
  function exportToExcel(data, columns, filename) {
    // Quyền tinh: xuất dữ liệu (export_data) — chặn tập trung cho mọi nút Xuất Excel
    if (window.ASMS && ASMS.Auth && ASMS.Auth.getCurrentUser && ASMS.Auth.getCurrentUser()
        && ASMS.Auth.canDo && !ASMS.Auth.canDo('export_data')) {
      showNotification('Bạn không có quyền xuất dữ liệu.', 'error');
      return;
    }
    if (!window.XLSX) {
      showNotification('Thư viện xuất Excel chưa được tải', 'error');
      return;
    }
    const headers = columns.map(c => c.label);
    const rows = data.map(item => columns.map(c => {
      const val = typeof c.value === 'function' ? c.value(item) : item[c.key];
      return val != null ? val : '';
    }));

    const wsData = [headers, ...rows];
    const ws = XLSX.utils.aoa_to_sheet(wsData);

    // Auto-width
    const colWidths = headers.map((h, i) => {
      const maxLen = Math.max(h.length, ...rows.map(r => String(r[i] || '').length));
      return { wch: Math.min(maxLen + 2, 40) };
    });
    ws['!cols'] = colWidths;

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Dữ liệu');
    XLSX.writeFile(wb, `${filename}_${formatDate(new Date(), 'iso')}.xlsx`);
    showNotification(`Đã xuất file ${filename}.xlsx thành công!`, 'success');
  }

  // Import from Excel
  function importFromExcel(file) {
    return new Promise((resolve, reject) => {
      if (!window.XLSX) {
        reject('Thư viện đọc Excel chưa được tải');
        return;
      }
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const wb = XLSX.read(e.target.result, { type: 'binary' });
          const wsName = wb.SheetNames[0];
          const ws = wb.Sheets[wsName];
          const data = XLSX.utils.sheet_to_json(ws);
          resolve(data);
        } catch (err) {
          reject('Lỗi đọc file Excel: ' + err.message);
        }
      };
      reader.onerror = () => reject('Lỗi đọc file');
      reader.readAsBinaryString(file);
    });
  }

  function debounce(fn, delay = 300) {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), delay);
    };
  }

  function getStatusBadge(status) {
    const map = {
      pending: { label: 'Chờ xử lý', class: 'badge--neutral' },
      in_progress: { label: 'Đang thực hiện', class: 'badge--primary' },
      review: { label: 'Chờ duyệt', class: 'badge--info' },
      completed: { label: 'Hoàn thành', class: 'badge--success' },
      overdue: { label: 'Trễ hạn', class: 'badge--danger' },
      active: { label: 'Đang hoạt động', class: 'badge--success' },
      paused: { label: 'Tạm ngưng', class: 'badge--warning' },
      ended: { label: 'Kết thúc', class: 'badge--neutral' },
      paid: { label: 'Đã thanh toán', class: 'badge--success' },
      partial: { label: 'Thanh toán 1 phần', class: 'badge--warning' },
      unpaid: { label: 'Chưa thanh toán', class: 'badge--danger' }
    };
    const s = map[status] || { label: status, class: 'badge--neutral' };
    return `<span class="badge badge--dot ${s.class}">${s.label}</span>`;
  }

  function getPriorityBadge(priority) {
    const map = {
      high:   { label: 'Cao',        cls: 'badge--priority-high' },
      medium: { label: 'Trung bình', cls: 'badge--priority-medium' },
      low:    { label: 'Thấp',       cls: 'badge--priority-low' }
    };
    const p = map[priority] || { label: priority, cls: 'badge--neutral' };
    return `<span class="badge ${p.cls}">${p.label}</span>`;
  }

  function getAvatarHtml(text, color, size) {
    const sizeClass = size === 'sm' ? 'avatar--sm' : size === 'lg' ? 'avatar--lg' : size === 'xl' ? 'avatar--xl' : '';
    return `<div class="avatar ${sizeClass}" style="background: linear-gradient(135deg, ${color || '#58a6ff'}, ${adjustColor(color || '#58a6ff', 40)})">${escapeHtml(text || '?')}</div>`;
  }

  function adjustColor(hex, amount) {
    const clamp = (v) => Math.max(0, Math.min(255, v));
    let r = parseInt(hex.slice(1, 3), 16);
    let g = parseInt(hex.slice(3, 5), 16);
    let b = parseInt(hex.slice(5, 7), 16);
    r = clamp(r + amount);
    g = clamp(g + amount);
    b = clamp(b + amount);
    return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
  }

  return {
    generateId,
    formatCurrency,
    formatNumber,
    formatDate,
    formatDateTime,
    formatRelativeTime,
    daysUntil,
    escapeHtml,
    showNotification,
    removeNotification,
    showConfirm,
    createModal,
    exportToExcel,
    importFromExcel,
    debounce,
    getStatusBadge,
    getPriorityBadge,
    getAvatarHtml,
    adjustColor
  };
})();
