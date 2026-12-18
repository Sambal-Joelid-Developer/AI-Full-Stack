const TONES = {
  green: "bg-pill-green-bg text-pill-green",
  yellow: "bg-pill-yellow-bg text-pill-yellow",
  red: "bg-pill-red-bg text-pill-red",
  grey: "bg-pill-grey-bg text-pill-grey",
  blue: "bg-pill-blue-bg text-pill-blue",
};

export default function StatusPill({ tone = "grey", children }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${TONES[tone]}`}>
      {children}
    </span>
  );
}
