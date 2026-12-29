import React from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export interface ToastMessage {
  id: number;
  type: 'success' | 'error';
  text: string;
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export const Toast: React.FC<ToastProps> = ({ toast, onDismiss }) => {
  if (!toast) return null;
  const isSuccess = toast.type === 'success';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-5 right-5 z-50 max-w-md flex items-start gap-3 px-4 py-3 rounded-lg border shadow-lg transition-all duration-200 ${
        isSuccess
          ? 'bg-[#153B2E] text-white border-[#1F5140]'
          : 'bg-[#7F1D1D] text-white border-[#991B1B]'
      }`}
    >
      {isSuccess ? (
        <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-[#DFC686]" />
      ) : (
        <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-red-200" />
      )}
      <p className="text-sm leading-snug pr-2">{toast.text}</p>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="ml-auto opacity-75 hover:opacity-100 p-0.5 shrink-0"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};
