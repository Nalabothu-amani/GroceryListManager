/* LocalStorage wrapper with safe JSON handling */
const Storage = {
  PREFIX: 'freshcart_',
  get(key, fallback) {
    try { const v = localStorage.getItem(this.PREFIX + key); return v ? JSON.parse(v) : fallback; }
    catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(this.PREFIX + key, JSON.stringify(value)); } catch (e) { console.warn('Storage failed', e); }
  }
};
