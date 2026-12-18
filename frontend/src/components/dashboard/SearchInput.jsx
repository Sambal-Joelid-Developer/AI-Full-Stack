import { Search } from "lucide-react";
import { inputClass } from "./Field";

export default function SearchInput({ label, className = "", ...props }) {
  return (
    <div className={`relative min-w-0 ${className}`}>
      <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-dash-muted" />
      <input type="search" aria-label={label} placeholder={label} className={`${inputClass} pl-10`} {...props} />
    </div>
  );
}
