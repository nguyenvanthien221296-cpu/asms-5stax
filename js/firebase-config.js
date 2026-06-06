/* ========================================
   ASMS / 5S Tax - Firebase bootstrap
   Khởi tạo Firebase App + Firestore + Auth (compat SDK)
   Expose: window.ASMS.fb = { app, db, auth }
   ======================================== */
window.ASMS = window.ASMS || {};

(() => {
  // Cấu hình web app — KHÔNG phải bí mật (nhúng công khai trong client).
  // Bảo mật thật nằm ở Firestore Security Rules.
  const firebaseConfig = {
    apiKey: "AIzaSyBcw4LvZoeUZ-8bA3lJLYLxKX2pBL68wHg",
    authDomain: "fir-tax-7d374.firebaseapp.com",
    projectId: "fir-tax-7d374",
    storageBucket: "fir-tax-7d374.firebasestorage.app",
    messagingSenderId: "855385784277",
    appId: "1:855385784277:web:a55841ee4ca56cf467075c",
    measurementId: "G-NDB80N5STE"
  };

  if (typeof firebase === 'undefined') {
    console.error('[Firebase] SDK chưa được nạp. Kiểm tra thẻ <script> firebase-*-compat trong index.html.');
    return;
  }

  const app = firebase.initializeApp(firebaseConfig);
  const db = firebase.firestore();
  const auth = firebase.auth();

  // Giữ session đăng nhập kể cả khi đóng/mở lại trình duyệt.
  auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL).catch((e) => {
    console.warn('[Firebase] setPersistence lỗi:', e);
  });

  ASMS.fb = { app, db, auth, firebase };
  console.log('[Firebase] Đã khởi tạo project:', firebaseConfig.projectId);
})();
