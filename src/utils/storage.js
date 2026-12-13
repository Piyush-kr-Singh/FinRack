import { K } from './constants';

let onStorageError = null;
export function setStorageErrorHandler(fn) {
  onStorageError = fn;
}

export const LS = {
  get(k, d) {
    try {
      const v = localStorage.getItem(k);
      return v == null ? d : JSON.parse(v);
    } catch {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
      return true;
    } catch {
      if (onStorageError) {
        onStorageError('Could not save — browser storage is full or blocked.', 'error');
      }
      return false;
    }
  },
  del(k) {
    try {
      localStorage.removeItem(k);
    } catch {
      // ignore
    }
  },
};

export const getProfiles = () => LS.get(K.profiles, []);
export const setProfiles = p => LS.set(K.profiles, p);
export const getUI = () => LS.get(K.ui, {});
export const saveUI = ui => LS.set(K.ui, ui);
