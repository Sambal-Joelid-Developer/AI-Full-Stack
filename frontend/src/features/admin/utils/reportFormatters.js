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
