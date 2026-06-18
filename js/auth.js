/* ========================================
   ASMS — Authentication & Authorization
   ======================================== */
window.ASMS = window.ASMS || {};

ASMS.Auth = (() => {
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

  // ─── SINH MẬT KHẨU NGẪU NHIÊN (cryptographically secure) ─────────
  function _generatePassword(len = 12) {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789@#!';
    let pwd = '';
    const cryptoObj = (typeof window !== 'undefined' && window.crypto) || (typeof crypto !== 'undefined' ? crypto : null);
    if (cryptoObj && cryptoObj.getRandomValues) {
      // Lấy số ngẫu nhiên an toàn, loại bỏ modulo-bias bằng rejection sampling.
      const max = Math.floor(256 / chars.length) * chars.length;
      const buf = new Uint8Array(1);
      while (pwd.length < len) {
        cryptoObj.getRandomValues(buf);
        if (buf[0] < max) pwd += chars[buf[0] % chars.length];
      }
    } else {
      for (let i = 0; i < len; i++) pwd += chars[Math.floor(Math.random() * chars.length)];
    }
    return pwd;
  }

  // Tạo tài khoản Firebase Auth qua APP PHỤ để KHÔNG đăng xuất admin hiện tại.
  // (createUserWithEmailAndPassword trên app chính sẽ tự đăng nhập thành user mới.)
  async function _createAuthAccount(email, password) {
    const fbNS   = window.ASMS.fb && window.ASMS.fb.firebase;
    const primary = window.ASMS.fb && window.ASMS.fb.app;
    if (!fbNS || !primary) throw new Error('Firebase chưa sẵn sàng');
    const secondary = fbNS.initializeApp(primary.options, 'userCreator_' + Date.now());
    try {
      const cred = await secondary.auth().createUserWithEmailAndPassword(email, password);
      const uid = cred.user.uid;
      await secondary.auth().signOut();
      return uid;
    } finally {
      try { await secondary.delete(); } catch (e) {}
    }
  }

  // ─── FIREBASE AUTH HELPERS ──────────────────────────────────────
  const _auth = () => (window.ASMS.fb && window.ASMS.fb.auth) || null;

  function _buildSession(profile) {
    const fb = _auth();
    return {
      id:           profile.id,
      uid:          fb && fb.currentUser ? fb.currentUser.uid : null,
      username:     profile.username,
      email:        profile.email,
      phone:        profile.phone,
      fullName:     profile.fullName,
      role:         profile.role,
      avatar:       profile.avatar,
      color:        profile.color || '#58a6ff',
      employeeId:   profile.employeeId,
      employeeCode: profile.employeeCode,
      mustChangePassword: !!profile.mustChangePassword
    };
  }

  // Khởi tạo: chờ Firebase xác định trạng thái đăng nhập LẦN ĐẦU.
  // Trả về firebaseUser (đang đăng nhập) hoặc null. Listener tiếp tục
  // chạy để tự xoá session khi đăng xuất ở nơi khác.
  let _initResolved = false;
  function init() {
    const fb = _auth();
    if (!fb) return Promise.reject(new Error('Firebase Auth chưa sẵn sàng'));
    return new Promise((resolve) => {
      fb.onAuthStateChanged((fbUser) => {
        if (!fbUser) {
          currentUser = null;
        }
        if (!_initResolved) {
          _initResolved = true;
          resolve(fbUser || null);
        }
      });
    });
  }

  // Đăng nhập bằng EMAIL + mật khẩu qua Firebase Auth.
  // Không đụng tới Store (lúc này có thể chưa tải dữ liệu).
  async function signIn(email, password) {
    const fb = _auth();
    if (!fb) return { error: 'Hệ thống xác thực chưa sẵn sàng.' };
    const mail = (email || '').trim().toLowerCase();
    if (!mail || !mail.includes('@')) {
      return { error: 'Vui lòng đăng nhập bằng địa chỉ email.' };
    }
    try {
      await fb.signInWithEmailAndPassword(mail, password);
      return { success: true };
    } catch (e) {
      console.warn('[Auth] Đăng nhập lỗi:', e.code || e.message);
      if (e.code === 'auth/too-many-requests') {
        return { error: 'Đăng nhập sai quá nhiều lần. Vui lòng thử lại sau ít phút.' };
      }
      return { error: 'Email hoặc mật khẩu không đúng.' };
    }
  }

  // Sau khi đã đăng nhập Firebase + Store đã tải: ánh xạ email -> hồ sơ user
  // trong Firestore để dựng session (role, tên, quyền...).
  function resolveProfile() {
    const fb = _auth();
    if (!fb || !fb.currentUser) { currentUser = null; return null; }
    const email = (fb.currentUser.email || '').toLowerCase();
    const profile = ASMS.Store.getAll('users')
      .find(u => u.email && u.email.toLowerCase() === email);

    if (!profile) { currentUser = null; return null; }
    if (profile.status === 'suspended' || profile.status === 'inactive') {
      currentUser = null;
      return { blocked: true };
    }

    currentUser = _buildSession(profile);
    // Tính quyền hiệu lực (vị trí + quyền RIÊNG ghi đè nếu có) vào session để gating UI
    const roleIds = ASMS.Permissions.rolesOf(profile);
    const eff = ASMS.Permissions.computeEffectiveForUser(profile);
    currentUser.roleIds     = roleIds;
    currentUser.grants      = eff.grants;
    currentUser.permissions = eff.permissions;
    currentUser.sections    = eff.sections;
    currentUser.actions     = eff.actions;
    currentUser.isAdmin     = eff.isAdmin;
    // Pha 4: phạm vi dự án (row-level scope)
    currentUser.scoped       = !!profile.scoped;
    currentUser.projectScope = Array.isArray(profile.projectScope) ? profile.projectScope : [];

    const uid = fb.currentUser.uid;

    // Lưu liên kết authUid vào hồ sơ (để UI quản lý vai trò biết uid)
    const patch = { lastLoginAt: new Date().toISOString() };
    if (profile.authUid !== uid) patch.authUid = uid;
    ASMS.Store.update('users', profile.id, patch);

    // roles/{uid} (quyền tổng hợp cho Security Rules) CHỈ do admin ghi.
    // Khi admin đăng nhập -> migrate vai trò cũ sang grants (1 lần) + đồng bộ roles/{uid}.
    if (eff.isAdmin) {
      _ensureGrantsMigration();
      syncAllRolesDocs();
    }

    if (ASMS.ActivityLog) {
      ASMS.ActivityLog.log('Đăng nhập hệ thống', 'system', `${profile.fullName} đã đăng nhập`);
    }
    return currentUser;
  }

  // Ghi 1 doc roles/{uid} = quyền tổng hợp của user (chỉ admin gọi được do rules).
  function _writeRolesDoc(uid, user) {
    const db = window.ASMS.fb && window.ASMS.fb.db;
    if (!db || !uid || !user) return;
    const roleIds = ASMS.Permissions.rolesOf(user);
    const eff = ASMS.Permissions.computeEffectiveForUser(user);
    db.collection('roles').doc(uid).set({
      roleIds, role: roleIds[0] || 'staff',
      grants: eff.grants, permissions: eff.permissions, sections: eff.sections,
      actions: eff.actions, isAdmin: eff.isAdmin,
      // Pha 4: phạm vi dự án (cho Firestore Rules row-level)
      scoped: !!user.scoped,
      scopedProjectIds: (Array.isArray(user.projectScope) ? user.projectScope : []).map(s => s.projectId).filter(Boolean),
      userId: user.id, employeeId: user.employeeId || null,
      email: user.email, fullName: user.fullName,
      updatedAt: new Date().toISOString()
    }, { merge: true }).catch(e => console.warn('[Auth] ghi roles lỗi', uid, e.code || e.message));
  }

  // Đồng bộ roles/{uid} cho mọi user đã có authUid (admin gọi).
  function syncAllRolesDocs() {
    ASMS.Store.getAll('users').forEach(u => { if (u.authUid) _writeRolesDoc(u.authUid, u); });
  }

  // Migrate vai trò CŨ (chỉ có permissions/actions) sang mô hình ma trận grants
  // + hạng mục dữ liệu sections — CHẠY 1 LẦN/vai trò (cờ _grantsMigrated).
  // Vai trò đã có grants sẽ được bổ sung đối tượng/section còn thiếu mà không ghi đè.
  function _ensureGrantsMigration() {
    const P = ASMS.Permissions;
    ASMS.Store.getAll('roleDefinitions').forEach(rd => {
      if (rd._grantsMigrated) return;
      // grants: ưu tiên cái đã có; suy ra phần thiếu từ định nghĩa cũ
      const derived = P.grantsFromLegacy(rd);
      const grants = Object.assign({}, derived, rd.grants || {});
      // sections: suy ra (giữ hành vi cũ) rồi đè bằng cái đã lưu nếu có
      const secDerived = P.sectionsOfRole(rd);
      const sections = Object.assign({}, secDerived, rd.sections || {});
      ASMS.Store.update('roleDefinitions', rd.id, { grants, sections, _grantsMigrated: true });
    });
  }

  async function logout() {
    if (currentUser && ASMS.ActivityLog) {
      ASMS.ActivityLog.log('Đăng xuất hệ thống', 'system', `${currentUser.fullName} đã đăng xuất`);
    }
    currentUser = null;
    const fb = _auth();
    if (fb) { try { await fb.signOut(); } catch (e) {} }
  }

  // Đổi mật khẩu của chính user đang đăng nhập (qua Firebase)
  async function updateOwnPassword(newPassword) {
    const fb = _auth();
    if (!fb || !fb.currentUser) return { error: 'Chưa đăng nhập.' };
    if (!newPassword || newPassword.length < 6) return { error: 'Mật khẩu phải có ít nhất 6 ký tự.' };
    try {
      await fb.currentUser.updatePassword(newPassword);
      return { success: true };
    } catch (e) {
      if (e.code === 'auth/requires-recent-login') {
        return { error: 'Phiên đăng nhập đã cũ. Vui lòng đăng xuất và đăng nhập lại rồi thử lại.' };
      }
      return { error: 'Không đổi được mật khẩu: ' + (e.message || e) };
    }
  }

  function getCurrentUser() { return currentUser; }

  function isLoggedIn() { return currentUser !== null; }

  // ─── RBAC: kiểm tra quyền từ quyền tổng hợp trong session ────────
  const isSuperAdmin = (u) => !!u && u.isAdmin === true;

  // Quyền XEM một phân hệ (module id: operations/customers/finance/payroll/tax/system)
  function canView(moduleId) {
    const u = getCurrentUser();
    if (!u) return false;
    if (isSuperAdmin(u)) return true;
    return !!(u.permissions && u.permissions[moduleId] && u.permissions[moduleId].view);
  }
  // Quyền SỬA một phân hệ
  function canEdit(moduleId) {
    const u = getCurrentUser();
    if (!u) return false;
    if (isSuperAdmin(u)) return true;
    return !!(u.permissions && u.permissions[moduleId] && u.permissions[moduleId].edit);
  }
  // Quyền TINH (action id) — chỉ enforce ở UI
  function canDo(action) {
    const u = getCurrentUser();
    if (!u) return false;
    if (isSuperAdmin(u)) return true;
    return !!(u.actions && u.actions.includes(action));
  }

  // Quyền THAO TÁC chi tiết trên 1 đối tượng (object id + op id).
  //  op ∈ use/add/edit/delete/export/approve/config.
  function canPerform(objectId, op) {
    const u = getCurrentUser();
    if (!u) return false;
    if (isSuperAdmin(u)) return true;
    return !!(u.grants && u.grants[objectId] && u.grants[objectId][op]);
  }

  // Quyền XEM một HẠNG MỤC CON (section id, vd: 'customers_fees').
  //  - section nhạy cảm: phải được cấp tường minh mới thấy.
  //  - section không nhạy cảm: kế thừa quyền view của phân hệ cha.
  function canViewSection(sectionId) {
    const u = getCurrentUser();
    if (!u) return false;
    if (isSuperAdmin(u)) return true;
    if (u.sections && u.sections[sectionId] && u.sections[sectionId].view) return true;
    const def = ASMS.Permissions.sectionDef(sectionId);
    if (def && !def.sensitive) return canView(def.module);
    return false;
  }
  // Quyền SỬA một hạng mục con
  function canEditSection(sectionId) {
    const u = getCurrentUser();
    if (!u) return false;
    if (isSuperAdmin(u)) return true;
    if (u.sections && u.sections[sectionId] && u.sections[sectionId].edit) return true;
    const def = ASMS.Permissions.sectionDef(sectionId);
    if (def && !def.sensitive) return canEdit(def.module);
    return false;
  }

  // ─── KIỂM TRA QUYỀN (cũ — giữ tương thích) ──────────────────────
  function hasRole(role) {
    const u = getCurrentUser();
    if (!u) return false;
    if (isSuperAdmin(u)) return true;
    const ids = u.roleIds || (u.role ? [u.role] : []);
    return ids.includes(role);
  }

  function hasPermission(action) {
    const u = getCurrentUser();
    if (!u) return false;
    if (isSuperAdmin(u)) return true;
    // Ưu tiên ma trận RBAC mới nếu đã nạp; fallback bảng cũ
    if (u.actions && u.actions.length) return u.actions.includes(action);
    const perms = ROLE_PERMISSIONS[u.role] || [];
    return perms.includes('*') || perms.includes(action);
  }

  function getPermissions(role) {
    return [...(ROLE_PERMISSIONS[role] || [])];
  }

  // ─── BOOTSTRAP: Tạo admin đầu tiên khi Firestore trống ──────────
  // Gọi khi users collection rỗng; không cần admin hiện hành (bootstrap rules cho phép).
  async function bootstrapFirstAdmin(fullName) {
    const fb = _auth();
    if (!fb || !fb.currentUser) return { error: 'Chưa đăng nhập.' };
    const db = window.ASMS.fb && window.ASMS.fb.db;
    if (!db) return { error: 'Firestore chưa sẵn sàng.' };

    const email = fb.currentUser.email.toLowerCase();
    const uid   = fb.currentUser.uid;

    // Tìm vai trò admin trong roleDefinitions (đã được ensureDefaults tạo trong RAM)
    const adminRoleDef = (ASMS.Store.getAll('roleDefinitions') || []).find(r => r.isAdmin);
    const adminRoleId  = adminRoleDef ? adminRoleDef.id : null;
    const initials     = fullName.split(' ').slice(-2).map(w => w[0] || '').join('').toUpperCase() || 'AD';

    // Tạo hồ sơ trong Store (RAM + Firestore qua bootstrap rule)
    const newUser = ASMS.Store.add('users', {
      username:           email.split('@')[0].replace(/[^a-z0-9._]/g, ''),
      email,
      phone:              '',
      employeeCode:       '',
      authUid:            uid,
      fullName,
      role:               'admin',
      roles:              adminRoleId ? [adminRoleId] : [],
      avatar:             initials,
      color:              '#58a6ff',
      employeeId:         null,
      dateOfBirth:        '',
      gender:             '',
      nationalId:         '',
      address:            '',
      bankAccount:        '',
      bankName:           '',
      status:             'active',
      emailVerified:      true,
      mustChangePassword: false,
      lastLoginAt:        new Date().toISOString()
    });
    if (!newUser) return { error: 'Không tạo được hồ sơ người dùng.' };

    // Tính quyền hiệu lực và ghi roles/{uid} trực tiếp (bootstrap rule cho phép)
    const eff = ASMS.Permissions.computeEffectiveForUser(newUser);
    try {
      await db.collection('roles').doc(uid).set({
        isAdmin:         true,
        employeeId:      null,
        scoped:          false,
        scopedProjectIds: [],
        permissions:     eff.permissions || {}
      });
    } catch (e) {
      console.error('[Auth] bootstrap ghi roles lỗi:', e);
      return { error: 'Không ghi được quyền: ' + (e.message || e) };
    }

    // Đánh dấu bootstrap xong — tắt bootstrap rules từ đây trở đi
    try {
      await db.collection('config').doc('app_initialized').set({
        at: new Date().toISOString(),
        by: email
      });
    } catch (e) {
      console.warn('[Auth] Không ghi được config/app_initialized:', e);
    }

    return { success: true, user: newUser };
  }

  // ─── QUẢN LÝ NGƯỜI DÙNG (Admin only) ────────────────────────────
  // ASYNC: tạo tài khoản Firebase Auth + hồ sơ Firestore + vai trò.
  async function createUser({ email, phone, fullName, role, employeeId }) {
    if (!email) return { error: 'Email là bắt buộc.' };
    const mail = email.trim().toLowerCase();

    const existing = ASMS.Store.query('users',
      u => u.email && u.email.toLowerCase() === mail
    );
    if (existing.length > 0) return { error: 'Email đã tồn tại trong hệ thống.' };

    const emp          = employeeId ? ASMS.Store.getById('employees', employeeId) : null;
    const resolvedName = fullName || (emp ? emp.fullName : '');
    const initials     = resolvedName.split(' ').slice(-2).map(w => w[0]).join('').toUpperCase();
    const rawPassword  = _generatePassword();
    const newRole      = role || 'staff';

    // 1) Tạo tài khoản đăng nhập trên Firebase Auth (qua app phụ)
    let uid;
    try {
      uid = await _createAuthAccount(mail, rawPassword);
    } catch (e) {
      if (e.code === 'auth/email-already-in-use') return { error: 'Email này đã có tài khoản đăng nhập.' };
      if (e.code === 'auth/invalid-email')        return { error: 'Email không hợp lệ.' };
      if (e.code === 'auth/weak-password')        return { error: 'Mật khẩu quá yếu (cần ≥ 6 ký tự).' };
      return { error: 'Không tạo được tài khoản: ' + (e.message || e) };
    }

    // 2) Tạo hồ sơ trong Firestore (KHÔNG lưu mật khẩu — Firebase Auth giữ)
    const newUser = ASMS.Store.add('users', {
      username:          mail.split('@')[0].replace(/[^a-z0-9._]/g, ''),
      email:             mail,
      phone:             phone ? phone.trim() : '',
      employeeCode:      employeeId || '',
      authUid:           uid,
      fullName:          resolvedName,
      role:              newRole,
      roles:             [newRole],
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
      mustChangePassword: true,
      lastLoginAt:       null
    });

    // 3) Ghi roles/{uid} = quyền tổng hợp (admin đang đăng nhập -> được phép)
    _writeRolesDoc(uid, newUser);

    if (ASMS.ActivityLog) {
      ASMS.ActivityLog.log('Tạo tài khoản', 'system', `Tạo tài khoản cho ${resolvedName} (${mail})`);
    }
    return { success: true, user: newUser, rawPassword };
  }

  function updateProfile(userId, updates) {
    const allowed = ['fullName', 'phone', 'dateOfBirth', 'gender', 'nationalId',
                     'address', 'bankAccount', 'bankName', 'avatar', 'color'];
    const safe = {};
    allowed.forEach(k => { if (k in updates) safe[k] = updates[k]; });
    const updated = ASMS.Store.update('users', userId, safe);
    // Đồng bộ session trong RAM nếu đang là user hiện tại
    if (currentUser && currentUser.id === userId) {
      Object.assign(currentUser, safe);
    }
    return updated;
  }

  // Đổi mật khẩu của CHÍNH user đang đăng nhập (xác thực lại bằng mật khẩu cũ).
  async function changePassword(userId, oldPassword, newPassword) {
    const fb = _auth();
    if (!fb || !fb.currentUser) return { error: 'Chưa đăng nhập.' };
    if (!newPassword || newPassword.length < 6) return { error: 'Mật khẩu mới phải có ít nhất 6 ký tự.' };
    const fbNS = window.ASMS.fb && window.ASMS.fb.firebase;
    try {
      const cred = fbNS.auth.EmailAuthProvider.credential(fb.currentUser.email, oldPassword);
      await fb.currentUser.reauthenticateWithCredential(cred);
      await fb.currentUser.updatePassword(newPassword);
      return { success: true };
    } catch (e) {
      if (e.code === 'auth/wrong-password' || e.code === 'auth/invalid-credential') {
        return { error: 'Mật khẩu hiện tại không đúng.' };
      }
      return { error: 'Không đổi được mật khẩu: ' + (e.message || e) };
    }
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

  // Xóa hồ sơ user khỏi Firestore + doc vai trò. (Tài khoản Firebase Auth phải
  // xóa thủ công trong Console → Authentication; client SDK không xóa được người khác.)
  function deleteUser(userId) {
    const me = getCurrentUser();
    const user = ASMS.Store.getById('users', userId);
    if (!user) return { error: 'Không tìm thấy tài khoản.' };
    if (me && me.id === userId) return { error: 'Không thể xóa tài khoản bạn đang đăng nhập.' };

    // Chặn xóa admin cuối cùng (còn hoạt động)
    const isUserAdmin = ASMS.Permissions.rolesOf(user).includes('admin');
    if (isUserAdmin) {
      const activeAdmins = ASMS.Store.getAll('users').filter(u =>
        ASMS.Permissions.rolesOf(u).includes('admin') && u.status !== 'suspended' && u.status !== 'inactive');
      if (activeAdmins.length <= 1) return { error: 'Không thể xóa admin cuối cùng còn hoạt động.' };
    }

    const ok = ASMS.Store.remove('users', userId);
    if (!ok) return { error: 'Không xóa được hồ sơ (kiểm tra quyền).' };

    const db = window.ASMS.fb && window.ASMS.fb.db;
    if (db && user.authUid) {
      db.collection('roles').doc(user.authUid).delete()
        .catch(e => console.warn('[Auth] xóa roles lỗi', e.code || e.message));
    }
    if (ASMS.ActivityLog) {
      ASMS.ActivityLog.log('Xóa tài khoản', 'system', `Xóa hồ sơ tài khoản ${user.fullName} (${user.email})`);
    }
    return { success: true, email: user.email, fullName: user.fullName, hadAuth: !!user.authUid };
  }

  // Gán nhiều vai trò cho user (đa vai trò). roleIds = mảng id vai trò.
  function setUserRoles(userId, roleIds) {
    const defs = ASMS.Store.getAll('roleDefinitions');
    const valid = (roleIds || []).filter(r => defs.some(d => d.id === r));
    if (!valid.length) return { error: 'Phải chọn ít nhất 1 vai trò hợp lệ.' };
    // Lưu cả roles[] và role (vai trò đầu) để tương thích
    ASMS.Store.update('users', userId, { roles: valid, role: valid[0] });
    // Cập nhật roles/{uid} (quyền tổng hợp) để Security Rules nhận ngay
    const user = ASMS.Store.getById('users', userId);
    if (user && user.authUid) _writeRolesDoc(user.authUid, user);
    return { success: true };
  }
  // Tương thích cũ: gán 1 vai trò
  function setUserRole(userId, role) { return setUserRoles(userId, [role]); }

  // TẦNG 2 — đặt quyền RIÊNG cho 1 nhân viên (ghi đè vị trí). grants/sections từ ma trận.
  function setUserPermissions(userId, grants, sections) {
    const user = ASMS.Store.getById('users', userId);
    if (!user) return { error: 'Không tìm thấy người dùng.' };
    if (ASMS.Permissions.rolesOf(user).includes('admin'))
      return { error: 'Không thể đặt quyền riêng cho tài khoản Quản trị viên (luôn toàn quyền).' };
    ASMS.Store.update('users', userId, { customPermissions: true, grants: grants || {}, sections: sections || {} });
    const u2 = ASMS.Store.getById('users', userId);
    if (u2 && u2.authUid) _writeRolesDoc(u2.authUid, u2);
    if (ASMS.ActivityLog) ASMS.ActivityLog.log('Phân quyền riêng', 'system', `Đặt quyền riêng cho ${user.fullName}`);
    return { success: true };
  }

  // PHA 4 — đặt PHẠM VI DỰ ÁN cho 1 nhân viên.
  //  scoped=false -> thấy tất cả; scoped=true -> chỉ thấy projectScope=[{projectId,mode}].
  function setUserScope(userId, scoped, projectScope) {
    const user = ASMS.Store.getById('users', userId);
    if (!user) return { error: 'Không tìm thấy người dùng.' };
    const clean = (Array.isArray(projectScope) ? projectScope : [])
      .filter(s => s && s.projectId)
      .map(s => ({ projectId: s.projectId, mode: s.mode === 'assigned' ? 'assigned' : 'full' }));
    ASMS.Store.update('users', userId, { scoped: !!scoped, projectScope: clean });
    const u2 = ASMS.Store.getById('users', userId);
    if (u2 && u2.authUid) _writeRolesDoc(u2.authUid, u2);
    if (ASMS.ActivityLog) ASMS.ActivityLog.log('Đặt phạm vi dự án', 'system',
      `${user.fullName}: ${scoped ? clean.length + ' dự án' : 'toàn bộ'}`);
    return { success: true };
  }

  // PHA 4 — gán THÀNH VIÊN cho 1 dự án (cập nhật projectScope của từng user).
  //  members = [{userId, mode}]. KHÔNG đổi cờ scoped của user (membership chỉ có
  //  tác dụng với user đã bật scoped). Chỉ ghi user có thay đổi.
  function setProjectMembers(projectId, members) {
    if (!projectId) return { error: 'Thiếu dự án.' };
    const want = {};
    (Array.isArray(members) ? members : []).forEach(m => {
      if (m && m.userId) want[m.userId] = (m.mode === 'assigned' ? 'assigned' : 'full');
    });
    let changed = 0;
    ASMS.Store.getAll('users').forEach(u => {
      const list = Array.isArray(u.projectScope) ? u.projectScope.slice() : [];
      const idx = list.findIndex(s => s.projectId === projectId);
      const has = Object.prototype.hasOwnProperty.call(want, u.id);
      let dirty = false;
      if (has) {
        if (idx === -1) { list.push({ projectId, mode: want[u.id] }); dirty = true; }
        else if (list[idx].mode !== want[u.id]) { list[idx] = { projectId, mode: want[u.id] }; dirty = true; }
      } else if (idx !== -1) {
        list.splice(idx, 1); dirty = true;
      }
      if (dirty) {
        ASMS.Store.update('users', u.id, { projectScope: list });
        const u2 = ASMS.Store.getById('users', u.id);
        if (u2 && u2.authUid) _writeRolesDoc(u2.authUid, u2);
        changed++;
      }
    });
    if (ASMS.ActivityLog) ASMS.ActivityLog.log('Cập nhật thành viên dự án', 'operations',
      `Dự án ${projectId}: ${Object.keys(want).length} thành viên`);
    return { success: true, changed };
  }

  // Bỏ quyền riêng -> quay về theo vị trí (vai trò).
  function clearUserPermissions(userId) {
    const user = ASMS.Store.getById('users', userId);
    if (!user) return { error: 'Không tìm thấy người dùng.' };
    // §2.7: dọn luôn grants/sections riêng để không còn rác trên user doc.
    ASMS.Store.update('users', userId, { customPermissions: false, grants: {}, sections: {} });
    const u2 = ASMS.Store.getById('users', userId);
    if (u2 && u2.authUid) _writeRolesDoc(u2.authUid, u2);
    if (ASMS.ActivityLog) ASMS.ActivityLog.log('Bỏ quyền riêng', 'system', `${user.fullName} quay về quyền theo vị trí`);
    return { success: true };
  }

  // Admin đặt lại mật khẩu: gửi email đặt lại của Firebase tới user.
  // (Client SDK không thể tự đặt mật khẩu cho tài khoản khác — đây là cách chuẩn.)
  async function adminResetPassword(userId) {
    const user = ASMS.Store.getById('users', userId);
    if (!user || !user.email) return { error: 'Không tìm thấy tài khoản.' };
    const fb = _auth();
    if (!fb) return { error: 'Hệ thống xác thực chưa sẵn sàng.' };
    try {
      await fb.sendPasswordResetEmail(user.email);
    } catch (e) {
      if (e.code === 'auth/user-not-found') {
        return { error: 'Tài khoản này chưa có trên Firebase Auth (chưa từng được tạo qua hệ thống mới).' };
      }
      return { error: 'Không gửi được email đặt lại: ' + (e.message || e) };
    }
    if (ASMS.ActivityLog) {
      ASMS.ActivityLog.log('Reset mật khẩu', 'system', `Admin gửi email đặt lại mật khẩu cho ${user.fullName}`);
    }
    return { success: true, viaEmail: true, fullName: user.fullName, email: user.email };
  }

  // Đọc roles/{uid} từ Firestore để lấy context phân quyền TRƯỚC khi sync dữ liệu.
  // Dùng bởi Store.init() để xây dựng filtered queries phù hợp với quyền user.
  async function fetchRolesContext(uid) {
    const db = window.ASMS.fb && window.ASMS.fb.db;
    if (!db || !uid) return null;
    try {
      const snap = await db.collection('roles').doc(uid).get();
      if (!snap.exists) return null;
      const d = snap.data();
      return {
        employeeId:        d.employeeId || null,
        isAdmin:           !!d.isAdmin,
        canEditCustomers:  !!(d.isAdmin || (d.permissions && d.permissions.customers && d.permissions.customers.edit)),
        scoped:            !!d.scoped,
        scopedProjectIds:  Array.isArray(d.scopedProjectIds) ? d.scopedProjectIds : []
      };
    } catch (e) {
      // permission-denied → user chưa được gán roles/{uid} → coi như không scoped
      console.warn('[Auth] fetchRolesContext lỗi:', e.code || e.message);
      return null;
    }
  }

  return {
    init, signIn, resolveProfile, logout, updateOwnPassword, bootstrapFirstAdmin,
    getCurrentUser, isLoggedIn,
    hasRole, hasPermission, getPermissions,
    canView, canEdit, canDo, canPerform, canViewSection, canEditSection,
    createUser, updateProfile, changePassword,
    setUserStatus, setUserRole, setUserRoles, setUserPermissions, clearUserPermissions, setUserScope, setProjectMembers, syncAllRolesDocs,
    adminResetPassword, deleteUser, fetchRolesContext
  };
})();
