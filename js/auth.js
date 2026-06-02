/* ========================================
   ASMS — Authentication & Authorization
   ======================================== */
window.ASMS = window.ASMS || {};

ASMS.Auth = (() => {
  const SESSION_KEY = 'asms_session';
  let currentUser = null;

  // ─── PHÂN QUYỀN THEO ROLE ────────────────────────────────────────
  const ROLE_PERMISSIONS = {
    admin: ['*'],
    manager: [
      'view_all_tasks', 'create_task', 'edit_task', 'delete_task', 'approve_task',
      'view_all_employees', 'edit_employee',
      'view_finance', 'view_salary_own', 'view_salary_all', 'view_report', 'view_risk',
      'manage_users', 'create_project', 'edit_project', 'delete_project',
      'reset_user_password'
    ],
    staff: [
      'view_own_tasks', 'create_task', 'edit_own_task',
      'view_own_profile', 'edit_own_profile', 'view_salary_own'
    ]
  };

  // ─── SINH MẬT KHẨU NGẪU NHIÊN ───────────────────────────────────
  function _generatePassword(len = 10) {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789@#!';
    let pwd = '';
    for (let i = 0; i < len; i++) {
      pwd += chars[Math.floor(Math.random() * chars.length)];
    }
    return pwd;
  }

  // ─── ĐĂNG NHẬP ───────────────────────────────────────────────────
  // identifier = username | email | số điện thoại | mã nhân viên (NV-xxx)
  function login(identifier, password) {
    const users = ASMS.Store.getAll('users');
    const id = (identifier || '').trim().toLowerCase();

    const user = users.find(u => {
      // Bỏ qua tài khoản bị khoá
      if (u.status === 'suspended' || u.status === 'inactive') return false;
      if (!u.password || u.password !== password) return false;
      return (
        (u.username     && u.username.toLowerCase()              === id) ||
        (u.email        && u.email.toLowerCase()                 === id) ||
        (u.phone        && u.phone.replace(/[\s\-]/g, '')        === id.replace(/[\s\-]/g, '')) ||
        (u.employeeCode && u.employeeCode.toLowerCase()          === id)
      );
    });

    if (!user) return null;

    // Buộc đổi mật khẩu lần đầu (do admin cấp hoặc reset)
    if (user.mustChangePassword) {
      return { mustChangePassword: true, userId: user.id, fullName: user.fullName };
    }

    const session = {
      id:           user.id,
      username:     user.username,
      email:        user.email,
      phone:        user.phone,
      fullName:     user.fullName,
      role:         user.role,
      avatar:       user.avatar,
      color:        user.color || '#58a6ff',
      employeeId:   user.employeeId,
      employeeCode: user.employeeCode
    };

    currentUser = session;
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    ASMS.Store.update('users', user.id, { lastLoginAt: new Date().toISOString() });
    if (ASMS.ActivityLog) {
      ASMS.ActivityLog.log('Đăng nhập hệ thống', 'system', `${user.fullName} đã đăng nhập`);
    }
    return session;
  }

  function logout() {
    if (currentUser && ASMS.ActivityLog) {
      ASMS.ActivityLog.log('Đăng xuất hệ thống', 'system', `${currentUser.fullName} đã đăng xuất`);
    }
    currentUser = null;
    sessionStorage.removeItem(SESSION_KEY);
  }

  function getCurrentUser() {
    if (!currentUser) {
      try {
        const saved = sessionStorage.getItem(SESSION_KEY);
        if (saved) currentUser = JSON.parse(saved);
      } catch (e) {}
    }
    return currentUser;
  }

  function isLoggedIn() { return getCurrentUser() !== null; }

  // ─── KIỂM TRA QUYỀN ─────────────────────────────────────────────
  function hasRole(role) {
    const u = getCurrentUser();
    if (!u) return false;
    if (u.role === 'admin') return true;
    if (role === 'manager') return u.role === 'manager';
    return u.role === role;
  }

  function hasPermission(action) {
    const u = getCurrentUser();
    if (!u) return false;
    const perms = ROLE_PERMISSIONS[u.role] || [];
    return perms.includes('*') || perms.includes(action);
  }

  function getPermissions(role) {
    return [...(ROLE_PERMISSIONS[role] || [])];
  }

  // ─── OTP HELPERS ────────────────────────────────────────────────
  function _generateOTP() {
    return String(Math.floor(100000 + Math.random() * 900000));
  }

  function _createToken(userId, type, email) {
    const otp      = _generateOTP();
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString(); // 30 phút
    return ASMS.Store.add('verificationTokens', { userId, type, email, otp, expiresAt, used: false });
  }

  function _invalidateTokens(userId, type) {
    const old = ASMS.Store.query('verificationTokens', t => t.userId === userId && t.type === type && !t.used);
    old.forEach(t => ASMS.Store.update('verificationTokens', t.id, { used: true }));
  }

  function _getValidToken(userId, type) {
    const tokens = ASMS.Store.query('verificationTokens',
      t => t.userId === userId && t.type === type && !t.used && new Date(t.expiresAt) > new Date()
    );
    return tokens.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0] || null;
  }

  // ─── XÁC THỰC EMAIL ─────────────────────────────────────────────
  async function sendVerificationEmail(userId) {
    const user = ASMS.Store.getById('users', userId);
    if (!user) return { error: 'Không tìm thấy người dùng.' };

    _invalidateTokens(userId, 'email_verify');
    const token = _createToken(userId, 'email_verify', user.email);

    try {
      const result = await ASMS.Email.sendActivation(user.email, {
        fullName: user.fullName,
        otp:      token.otp
      });
      return { success: true, ...result };
    } catch (e) {
      return { error: 'Không thể gửi email: ' + (e.message || e) };
    }
  }

  function verifyEmail(userId, otp) {
    const token = _getValidToken(userId, 'email_verify');
    if (!token) return { error: 'Mã xác nhận đã hết hạn. Nhấn "Gửi lại mã" để nhận mã mới.' };
    if (token.otp !== String(otp).trim()) return { error: 'Mã xác nhận không đúng.' };

    ASMS.Store.update('verificationTokens', token.id, { used: true });

    // Nếu tài khoản chưa có mật khẩu → đây là lần kích hoạt đầu tiên, chuyển sang màn đặt mật khẩu
    const user = ASMS.Store.getById('users', userId);
    const needsPassword = !user.password;
    ASMS.Store.update('users', userId, { emailVerified: true, status: needsPassword ? 'pending_password' : 'active' });

    return { success: true, needsPassword };
  }

  function setInitialPassword(userId, password) {
    if (!password || password.length < 6) return { error: 'Mật khẩu phải có ít nhất 6 ký tự.' };
    const user = ASMS.Store.getById('users', userId);
    if (!user) return { error: 'Không tìm thấy tài khoản.' };
    ASMS.Store.update('users', userId, { password, mustChangePassword: false, status: 'active', lastLoginAt: new Date().toISOString() });
    // Đồng bộ trạng thái nhân viên: pending_activation → active
    _syncEmployeeStatusOnActivation(userId);
    // Tự tạo session sau khi đổi mật khẩu thành công
    const updated = ASMS.Store.getById('users', userId);
    const session = {
      id:           updated.id,
      username:     updated.username,
      email:        updated.email,
      phone:        updated.phone,
      fullName:     updated.fullName,
      role:         updated.role,
      avatar:       updated.avatar,
      color:        updated.color || '#58a6ff',
      employeeId:   updated.employeeId,
      employeeCode: updated.employeeCode
    };
    currentUser = session;
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    if (ASMS.ActivityLog) {
      ASMS.ActivityLog.log('Kích hoạt tài khoản', 'system', updated.fullName + ' đã đổi mật khẩu và kích hoạt tài khoản');
    }
    return { success: true, session };
  }

  // ─── QUÊN MẬT KHẨU ──────────────────────────────────────────────
  async function requestPasswordReset(identifier) {
    const users = ASMS.Store.getAll('users');
    const id    = (identifier || '').trim().toLowerCase();
    const user  = users.find(u =>
      (u.email        && u.email.toLowerCase()              === id) ||
      (u.phone        && u.phone.replace(/[\s\-]/g, '')     === id.replace(/[\s\-]/g, '')) ||
      (u.employeeCode && u.employeeCode.toLowerCase()       === id)
    );
    if (!user) return { error: 'Không tìm thấy tài khoản với thông tin này.' };

    _invalidateTokens(user.id, 'password_reset');
    const token = _createToken(user.id, 'password_reset', user.email);

    try {
      const result = await ASMS.Email.sendPasswordReset(user.email, {
        fullName: user.fullName,
        otp:      token.otp
      });
      return { success: true, userId: user.id, email: user.email, fullName: user.fullName, ...result };
    } catch (e) {
      return { error: 'Không thể gửi email: ' + (e.message || e) };
    }
  }

  function confirmPasswordReset(userId, otp, newPassword) {
    if (!newPassword || newPassword.length < 6) return { error: 'Mật khẩu phải có ít nhất 6 ký tự.' };
    const token = _getValidToken(userId, 'password_reset');
    if (!token) return { error: 'Mã xác nhận đã hết hạn. Vui lòng thử lại.' };
    if (token.otp !== String(otp).trim()) return { error: 'Mã xác nhận không đúng.' };

    ASMS.Store.update('verificationTokens', token.id, { used: true });
    ASMS.Store.update('users', userId, { password: newPassword });
    return { success: true };
  }

  // ─── QUẢN LÝ NGƯỜI DÙNG (Admin only) ────────────────────────────
  function createUser({ email, phone, fullName, role, employeeId }) {
    if (!email) return { error: 'Email là bắt buộc.' };

    const existing = ASMS.Store.query('users',
      u => u.email && u.email.toLowerCase() === email.toLowerCase()
    );
    if (existing.length > 0) return { error: 'Email đã tồn tại trong hệ thống.' };

    const emp          = employeeId ? ASMS.Store.getById('employees', employeeId) : null;
    const resolvedName = fullName || (emp ? emp.fullName : '');
    const initials     = resolvedName.split(' ').slice(-2).map(w => w[0]).join('').toUpperCase();
    const rawPassword  = _generatePassword();

    const newUser = ASMS.Store.add('users', {
      username:          email.split('@')[0].toLowerCase().replace(/[^a-z0-9._]/g, ''),
      email:             email.trim().toLowerCase(),
      phone:             phone ? phone.trim() : '',
      employeeCode:      employeeId || '',
      password:          rawPassword,
      fullName:          resolvedName,
      role:              role || 'staff',
      avatar:            initials || '??',
      color:             emp ? (emp.color || '#58a6ff') : '#58a6ff',
      employeeId:        employeeId || null,
      dateOfBirth:       emp ? (emp.dateOfBirth || '') : '',
      gender:            '',
      nationalId:        '',
      address:           '',
      bankAccount:       '',
      bankName:          '',
      status:            'active',
      emailVerified:     true,
      mustChangePassword: true,   // Buộc đổi mật khẩu lần đầu đăng nhập
      lastLoginAt:       null
    });

    if (ASMS.ActivityLog) {
      ASMS.ActivityLog.log('Tạo tài khoản', 'system', `Tạo tài khoản cho ${resolvedName} (${email})`);
    }
    return { success: true, user: newUser, rawPassword };
  }

  function updateProfile(userId, updates) {
    const allowed = ['fullName', 'phone', 'dateOfBirth', 'gender', 'nationalId',
                     'address', 'bankAccount', 'bankName', 'avatar', 'color'];
    const safe = {};
    allowed.forEach(k => { if (k in updates) safe[k] = updates[k]; });
    const updated = ASMS.Store.update('users', userId, safe);
    // Sync session nếu đang là user hiện tại
    if (currentUser && currentUser.id === userId) {
      Object.assign(currentUser, safe);
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(currentUser));
    }
    return updated;
  }

  function changePassword(userId, oldPassword, newPassword) {
    const user = ASMS.Store.getById('users', userId);
    if (!user) return { error: 'Không tìm thấy tài khoản.' };
    if (user.password !== oldPassword) return { error: 'Mật khẩu hiện tại không đúng.' };
    if (!newPassword || newPassword.length < 6) return { error: 'Mật khẩu mới phải có ít nhất 6 ký tự.' };
    ASMS.Store.update('users', userId, { password: newPassword });
    return { success: true };
  }

  function setUserStatus(userId, status) {
    const valid = ['active', 'suspended', 'inactive', 'pending_verification'];
    if (!valid.includes(status)) return { error: 'Trạng thái không hợp lệ.' };
    const user = ASMS.Store.getById('users', userId);
    ASMS.Store.update('users', userId, { status });
    if (ASMS.ActivityLog) {
      const label = { active: 'Kích hoạt', suspended: 'Vô hiệu hoá', inactive: 'Không hoạt động', pending_verification: 'Chờ xác nhận' }[status] || status;
      ASMS.ActivityLog.log('Đổi trạng thái tài khoản', 'system', `${user ? user.fullName : userId} → ${label}`);
    }
    return { success: true };
  }

  // Đồng bộ trạng thái employee khi user xác nhận tài khoản thành công
  function _syncEmployeeStatusOnActivation(userId) {
    const user = ASMS.Store.getById('users', userId);
    if (!user || !user.employeeId) return;
    const emp = ASMS.Store.getById('employees', user.employeeId);
    if (emp && emp.status === 'pending_activation') {
      ASMS.Store.update('employees', emp.id, { status: 'active' });
      if (ASMS.ActivityLog) {
        ASMS.ActivityLog.log('Nhân viên xác nhận tài khoản', 'employee', `${user.fullName} đã kích hoạt tài khoản và đang làm việc`, emp.id);
      }
    }
  }

  function setUserRole(userId, role) {
    if (!ROLE_PERMISSIONS[role]) return { error: 'Vai trò không hợp lệ.' };
    ASMS.Store.update('users', userId, { role });
    return { success: true };
  }

  // Admin đặt lại mật khẩu ngẫu nhiên — không cần email
  function adminResetPassword(userId) {
    const user = ASMS.Store.getById('users', userId);
    if (!user) return { error: 'Không tìm thấy tài khoản.' };
    const rawPassword = _generatePassword();
    ASMS.Store.update('users', userId, {
      password:          rawPassword,
      mustChangePassword: true,
      status:            user.status === 'suspended' ? 'suspended' : 'active'
    });
    if (ASMS.ActivityLog) {
      ASMS.ActivityLog.log('Reset mật khẩu', 'system', `Admin đặt lại mật khẩu cho ${user.fullName}`);
    }
    return { success: true, rawPassword, fullName: user.fullName, email: user.email };
  }

  return {
    login, logout, getCurrentUser, isLoggedIn,
    hasRole, hasPermission, getPermissions,
    setInitialPassword,
    createUser, updateProfile, changePassword,
    setUserStatus, setUserRole,
    adminResetPassword
  };
})();
