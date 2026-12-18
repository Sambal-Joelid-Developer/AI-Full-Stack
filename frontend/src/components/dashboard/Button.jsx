import { Link } from "react-router-dom";

const VARIANTS = {
  accent: "bg-dash-accent text-dash-on-accent hover:brightness-95",
  outline: "border border-dash-line bg-white text-dash-ink hover:bg-dash-head",
  green: "border border-dash-green/30 bg-white text-dash-green hover:bg-pill-green-bg",
  danger: "border border-pill-red/30 bg-pill-red-bg text-pill-red hover:bg-pill-red/15",
  solidDanger: "bg-dash-danger text-white hover:brightness-95",
  ghost: "text-dash-muted hover:bg-dash-head hover:text-dash-ink",
};
const SIZES = {
  sm: "min-h-8 gap-1.5 rounded-lg px-3 text-[13px]",
  md: "min-h-10 gap-2 rounded-xl px-4 text-sm",
};

function buttonClass(variant = "outline", size = "md") {
  return `inline-flex shrink-0 items-center justify-center font-semibold whitespace-nowrap transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dash-green disabled:cursor-not-allowed disabled:opacity-55 ${VARIANTS[variant]} ${SIZES[size]}`;
}

// Satu bentuk tombol untuk semua halaman dashboard. Pakai to untuk pindah halaman, href untuk link luar.
export default function Button({ variant, size, icon: Icon, to, href, className = "", children, ...props }) {
  const classes = `${buttonClass(variant, size)} ${className}`;
  const content = (
    <>
      {Icon && <Icon aria-hidden="true" className="size-4 shrink-0" />}
      {children}
    </>
  );

  if (to) return <Link to={to} className={classes} {...props}>{content}</Link>;
  if (href) return <a href={href} target="_blank" rel="noopener noreferrer" className={classes} {...props}>{content}</a>;
  return <button type="button" className={classes} {...props}>{content}</button>;
}
