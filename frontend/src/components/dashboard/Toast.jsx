import { useCallback, useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { ToastContext } from "../../hooks/useToast";

const DURATION = 4500;

export default function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const show = useCallback((message, tone = "success") => {
    const id = crypto.randomUUID();
    setToasts((list) => [...list.slice(-2), { id, message, tone }]);
    setTimeout(() => setToasts((list) => list.filter((toast) => toast.id !== id)), DURATION);
  }, []);

  return (
    <ToastContext value={show}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed top-4 right-4 z-50 grid w-[min(24rem,calc(100%-2rem))] gap-2">
        {toasts.map(({ id, message, tone }) => {
          const Icon = tone === "error" ? XCircle : CheckCircle2;
          return (
            <p key={id} role={tone === "error" ? "alert" : "status"} className={`dash-toast flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg ${tone === "error"
              ? "border-pill-red/25 bg-pill-red-bg text-pill-red"
              : "border-pill-green/25 bg-pill-green-bg text-pill-green"}`}>
              <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              {message}
            </p>
          );
        })}
      </div>
    </ToastContext>
  );
}
