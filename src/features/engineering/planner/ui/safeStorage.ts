import type { StateStorage } from 'zustand/middleware';
import { useUi } from './store';
import { prefix } from './scope';

// localStorage có thể bị chặn / đầy: không để lỗi làm hỏng thao tác, chỉ báo cho người dùng
export const safeStorage: StateStorage = {
  getItem: (k) => {
    try {
      return localStorage.getItem(prefix+k);
    } catch {
      return null;
    }
  },
  setItem: (k, v) => {
    try {
      localStorage.setItem(prefix+k, v);
    } catch {
      useUi.getState().showToast('Không lưu được vào trình duyệt (bộ nhớ đầy hoặc bị chặn)');
    }
  },
  removeItem: (k) => {
    try {
      localStorage.removeItem(prefix+k);
    } catch {
      /* bỏ qua */
    }
  },
};
