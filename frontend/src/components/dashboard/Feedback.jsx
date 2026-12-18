import { AlertCircle, Inbox, LoaderCircle } from "lucide-react";
import Button from "./Button";

export function EmptyState({ icon: Icon = Inbox, title, children, action }) {
  return (
    <div className="grid justify-items-center gap-2 px-4 py-10 text-center">
      <span aria-hidden="true" className="grid size-12 place-items-center rounded-full bg-dash-head text-dash-muted">
        <Icon className="size-5" />
      </span>
      <p className="font-semibold text-dash-ink">{title}</p>
      {children && <p className="max-w-[46ch] text-sm text-dash-muted">{children}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function LoadingState({ label = "Memuat…" }) {
  return (
    <div role="status" className="flex items-center justify-center gap-2 px-4 py-10 text-sm text-dash-muted">
      <LoaderCircle aria-hidden="true" className="size-5 animate-spin motion-reduce:animate-none" />
      {label}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div role="alert" className="grid justify-items-center gap-3 px-4 py-10 text-center">
      <AlertCircle aria-hidden="true" className="size-6 text-dash-danger" />
      <p className="max-w-[50ch] text-sm text-dash-ink">{message}</p>
      {onRetry && <Button size="sm" variant="green" onClick={onRetry}>Coba lagi</Button>}
    </div>
  );
}

// Satu tempat untuk tiga keadaan data: sedang dimuat, gagal, atau kosong.
export function DataState({ loading, error, onRetry, empty, children }) {
  if (error) return <ErrorState message={error} onRetry={onRetry} />;
  if (loading) return <LoadingState />;
  return empty || children;
}
