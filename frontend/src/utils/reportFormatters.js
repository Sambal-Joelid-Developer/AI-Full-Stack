const dateFormatter = new Intl.DateTimeFormat("id-ID", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
const numberFormatter = new Intl.NumberFormat("id-ID");
const timeFormatter = new Intl.DateTimeFormat("id-ID", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "Asia/Jakarta",
});

export function formatReportDate(isoDate) {
  return dateFormatter.format(new Date(isoDate));
}

export function formatReportAmount(value) {
  return value === null ? "—" : `Rp ${numberFormatter.format(value)}`;
}

export function formatReportTime(value) {
  return value === null ? "—" : timeFormatter.format(new Date(value));
}

const compactFormatter = new Intl.NumberFormat("id-ID", { notation: "compact", maximumFractionDigits: 1 });
const decimalFormatter = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 });
const percentFormatter = new Intl.NumberFormat("id-ID", { style: "percent", maximumFractionDigits: 0 });
const longDateFormatter = new Intl.DateTimeFormat("id-ID", {
  weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
});
const dayFormatter = new Intl.DateTimeFormat("id-ID", { weekday: "short", timeZone: "UTC" });
const dateNumberFormatter = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "UTC" });

export function formatRupiah(value) {
  return `Rp ${numberFormatter.format(value ?? 0)}`;
}

// Untuk sumbu grafik: Rp 1,2 jt.
export function formatRupiahShort(value) {
  return value ? `Rp ${compactFormatter.format(value)}` : "Rp 0";
}

export function formatCount(value) {
  return numberFormatter.format(value ?? 0);
}

export function formatQuantity(value, unit) {
  return `${decimalFormatter.format(value ?? 0)} ${unit}`;
}

export function formatPercent(value) {
  return percentFormatter.format(value ?? 0);
}

export function formatLongDate(isoDate) {
  return longDateFormatter.format(new Date(isoDate));
}

export function formatDayName(isoDate) {
  return dayFormatter.format(new Date(isoDate));
}

export function formatShortDate(isoDate) {
  return dateNumberFormatter.format(new Date(isoDate));
}

const jakartaDateFormatter = new Intl.DateTimeFormat("en-CA", {
  year: "numeric", month: "2-digit", day: "2-digit", timeZone: "Asia/Jakarta",
});

// Tanggal (YYYY-MM-DD) menurut jam Jakarta, untuk mengelompokkan chat per hari.
export function toJakartaDate(value) {
  return jakartaDateFormatter.format(new Date(value));
}

// Jam kalau hari ini, tanggal kalau sudah lewat. Dipakai di daftar chat.
export function formatChatTime(value, now = new Date()) {
  if (!value) return "";
  return toJakartaDate(value) === toJakartaDate(now) ? formatReportTime(value) : formatShortDate(toJakartaDate(value));
}
