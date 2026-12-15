const timeZone = "Asia/Jakarta";
const dateForApi = new Intl.DateTimeFormat("sv-SE", {
  timeZone,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const dateForDisplay = new Intl.DateTimeFormat("id-ID", {
  timeZone,
  weekday: "long",
  day: "numeric",
  month: "short",
  year: "numeric",
});
const clock = new Intl.DateTimeFormat("sv-SE", { timeZone, hour: "2-digit", minute: "2-digit" });

const HOUR = 60 * 60 * 1000;
// Closing sering selesai lewat tengah malam, jadi sampai jam 4 pagi masih dihitung hari sebelumnya.
const DAY_STARTS_AT = 4;

const noonOf = (reportDate) => Date.parse(`${reportDate}T12:00:00+07:00`);

export function getOperationalDate(now = new Date()) {
  return dateForApi.format(now.getTime() - DAY_STARTS_AT * HOUR);
}

export function shiftDate(reportDate, days) {
  return dateForApi.format(noonOf(reportDate) + days * 24 * HOUR);
}

export function formatReportDate(reportDate) {
  return dateForDisplay.format(noonOf(reportDate));
}

// Jam WIB dengan format HH:MM, sama dengan isi input bertipe time.
export function formatTime(value = new Date()) {
  return clock.format(new Date(value));
}
