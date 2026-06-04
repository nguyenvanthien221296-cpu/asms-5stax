/* ========================================
   ASMS — Email Service (EmailJS)
   ========================================
   Hướng dẫn cài đặt:
   1. Tạo tài khoản miễn phí tại https://www.emailjs.com
   2. Tạo Email Service (Gmail / Outlook / …) → lấy SERVICE_ID
   3. Tạo 2 Email Template (xem mẫu bên dưới) → lấy TEMPLATE_ID
   4. Vào Account > API Keys → lấy PUBLIC_KEY
   5. Điền vào CONFIG bên dưới rồi đặt configured: true
   ==========================================
   Mẫu Template kích hoạt (templateActivate):
     Subject: [5S Tax] Mã kích hoạt tài khoản của bạn
     Body:
       Xin chào {{to_name}},
       Mã kích hoạt tài khoản 5S Tax của bạn là: {{otp_code}}
       Mã có hiệu lực trong 30 phút.
       Nếu bạn không yêu cầu, hãy bỏ qua email này.

   Mẫu Template đặt lại mật khẩu (templateReset):
     Subject: [5S Tax] Đặt lại mật khẩu
     Body:
       Xin chào {{to_name}},
       Mã đặt lại mật khẩu 5S Tax của bạn là: {{otp_code}}
       Mã có hiệu lực trong 30 phút.
   ======================================== */
window.ASMS = window.ASMS || {};

ASMS.Email = (() => {

  // ═══════════════════════════════════════════════════════
  //  ↓↓↓  ĐIỀN THÔNG TIN EMAILJS CỦA BẠN VÀO ĐÂY  ↓↓↓
  // ═══════════════════════════════════════════════════════
  const CONFIG = {
    publicKey:        'YOUR_PUBLIC_KEY',       // Account > API Keys
    serviceId:        'YOUR_SERVICE_ID',       // Email Services > tên service > Service ID
    templateActivate: 'YOUR_ACTIVATE_TPL',    // Email Templates > template kích hoạt > Template ID
    templateReset:    'YOUR_RESET_TPL',       // Email Templates > template reset pwd > Template ID
    templateTask:     'YOUR_TASK_TPL',        // Email Templates > template thông báo công việc > Template ID
    appName:          '5S Tax',
    configured:       false                   // ← đổi thành true sau khi điền đủ các trường trên
  };
  // ═══════════════════════════════════════════════════════

  function _isReady() {
    return CONFIG.configured &&
           CONFIG.publicKey   !== 'YOUR_PUBLIC_KEY' &&
           CONFIG.serviceId   !== 'YOUR_SERVICE_ID' &&
           typeof emailjs     !== 'undefined';
  }

  function init() {
    if (typeof emailjs !== 'undefined' && CONFIG.publicKey !== 'YOUR_PUBLIC_KEY') {
      emailjs.init({ publicKey: CONFIG.publicKey });
    }
  }

  /**
   * Gửi email kích hoạt tài khoản.
   * @returns Promise<{ success, demo?, otp? }>
   *   - demo: true khi EmailJS chưa cấu hình → caller phải hiện OTP trên màn hình
   *   - otp:  giá trị OTP khi ở demo mode
   */
  async function sendActivation(toEmail, { fullName, otp }) {
    if (!_isReady()) {
      console.info(`[ASMS Email DEMO] Activation OTP for ${toEmail}: ${otp}`);
      return { success: true, demo: true, otp };
    }
    await emailjs.send(CONFIG.serviceId, CONFIG.templateActivate, {
      to_email:  toEmail,
      to_name:   fullName,
      otp_code:  otp,
      app_name:  CONFIG.appName
    });
    return { success: true, demo: false };
  }

  /**
   * Gửi email đặt lại mật khẩu.
   */
  async function sendPasswordReset(toEmail, { fullName, otp }) {
    if (!_isReady()) {
      console.info(`[ASMS Email DEMO] Password reset OTP for ${toEmail}: ${otp}`);
      return { success: true, demo: true, otp };
    }
    await emailjs.send(CONFIG.serviceId, CONFIG.templateReset, {
      to_email:  toEmail,
      to_name:   fullName,
      otp_code:  otp,
      app_name:  CONFIG.appName
    });
    return { success: true, demo: false };
  }

  /**
   * Gửi email thông báo công việc (giao việc, nhắc hạn, cần duyệt...).
   * Demo-safe: nếu chưa cấu hình EmailJS hoặc thiếu template → chỉ log, không lỗi.
   */
  async function sendTaskNotification(toEmail, { fullName, title, message }) {
    if (!_isReady() || CONFIG.templateTask === 'YOUR_TASK_TPL') {
      console.info(`[ASMS Email DEMO] Task notif → ${toEmail}: ${title}`);
      return { success: true, demo: true };
    }
    await emailjs.send(CONFIG.serviceId, CONFIG.templateTask, {
      to_email: toEmail,
      to_name:  fullName || '',
      subject:  title,
      message:  message || '',
      app_name: CONFIG.appName
    });
    return { success: true, demo: false };
  }

  /** Cập nhật config từ Settings UI */
  function configure(opts) {
    Object.assign(CONFIG, opts);
    init();
  }

  function getConfig() {
    return {
      publicKey:        CONFIG.publicKey,
      serviceId:        CONFIG.serviceId,
      templateActivate: CONFIG.templateActivate,
      templateReset:    CONFIG.templateReset,
      templateTask:     CONFIG.templateTask,
      configured:       CONFIG.configured,
      isReady:          _isReady()
    };
  }

  // Tự khởi tạo khi load
  init();

  return { init, isReady: _isReady, sendActivation, sendPasswordReset, sendTaskNotification, configure, getConfig };
})();
