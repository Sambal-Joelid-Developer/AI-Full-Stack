import { LoaderCircle } from "lucide-react";

// Tampil sebentar saat kode halaman Admin masih diunduh.
export default function AdminLoading() {
  return (
    <div role="status" className="grid min-h-dvh place-items-center bg-[#fafaf7] text-sm text-[#6b6f6a]">
      <span className="flex items-center gap-2">
        <LoaderCircle aria-hidden="true" className="size-5 animate-spin motion-reduce:animate-none" /> Memuat halaman Admin…
      </span>
    </div>
  );
}
