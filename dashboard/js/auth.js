// Placeholder login: checks the ID against CONFIG.VALID_USER_IDS and remembers it
// for this browser tab. Swap for real auth (backend check) later.
const Auth = {
  login(userId) {
    if (!CONFIG.VALID_USER_IDS.includes(userId.toLowerCase())) return false;
    sessionStorage.setItem('agrimaster_user', userId);
    return true;
  },
  logout() {
    sessionStorage.removeItem('agrimaster_user');
    window.location.href = 'index.html';
  },
  currentUser() {
    return sessionStorage.getItem('agrimaster_user');
  },
  requireLogin() {
    if (!this.currentUser()) window.location.href = 'index.html';
  },
};
