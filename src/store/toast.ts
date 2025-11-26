import {create} from 'zustand';

import type {ToastMessage} from '@/components/Toast';

interface ToastStore {
  message: ToastMessage | null;
  showToast: (message: Omit<ToastMessage, 'id'>) => void;
  showSuccess: (message: string, action?: ToastMessage['action']) => void;
  showError: (message: string, action?: ToastMessage['action']) => void;
  showWarning: (message: string, action?: ToastMessage['action']) => void;
  showInfo: (message: string, action?: ToastMessage['action']) => void;
  hideToast: () => void;
}

export const useToastStore = create<ToastStore>(set => ({
  message: null,

  showToast: messageData => {
    const message: ToastMessage = {
      id: Date.now().toString(),
      ...messageData,
    };
    set({message});
  },

  showSuccess: (message, action) => {
    set({
      message: {
        id: Date.now().toString(),
        message,
        type: 'success',
        action,
      },
    });
  },

  showError: (message, action) => {
    set({
      message: {
        id: Date.now().toString(),
        message,
        type: 'error',
        action,
      },
    });
  },

  showWarning: (message, action) => {
    set({
      message: {
        id: Date.now().toString(),
        message,
        type: 'warning',
        action,
      },
    });
  },

  showInfo: (message, action) => {
    set({
      message: {
        id: Date.now().toString(),
        message,
        type: 'info',
        action,
      },
    });
  },

  hideToast: () => {
    set({message: null});
  },
}));
