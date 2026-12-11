import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

type Tone = "success" | "error" | "info";
interface Toast {
  id: number;
  message: string;
  tone: Tone;
}

const ToastContext = createContext<(message: string, tone?: Tone) => void>(() => {});

const TONE_STYLES: Record<Tone, string> = {
  success: "bg-ink text-paper",
  error: "bg-red-600 text-white",
  info: "bg-white text-ink border border-line",
};
const TONE_ICON: Record<Tone, string> = { success: "🎉", error: "⚠️", info: "ℹ️" };

/** Lightweight toast notifications rendered in a polite live region. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const push = useCallback((message: string, tone: Tone = "success") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, message, tone }]);
    setTimeout(() => setToasts((t) => t.filter((toast) => toast.id !== id)), 4000);
  }, []);

  return (
    <ToastContext.Provider value={push}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col items-center gap-2 sm:inset-x-auto sm:right-6 sm:items-end">
        {toasts.map((toast) => (
          <div key={toast.id} className={`pointer-events-auto flex max-w-sm animate-slide-up items-center gap-2 rounded-2xl px-4 py-3 text-sm font-medium shadow-xl ${TONE_STYLES[toast.tone]}`}>
            <span aria-hidden>{TONE_ICON[toast.tone]}</span>
            {toast.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
