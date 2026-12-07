const operationalTimeZone = "Asia/Jakarta";
const dateForApi = new Intl.DateTimeFormat("sv-SE", {
  timeZone: operationalTimeZone,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const dateForDisplay = new Intl.DateTimeFormat("id-ID", {
  timeZone: operationalTimeZone,
  weekday: "long",
  day: "numeric",
  month: "short",
  year: "numeric",
});

function readSessionUser() {
  try {
    return JSON.parse(localStorage.getItem("sj_user") || "null");
  } catch {
    return null;
  }
}

export function getClosingContext() {
  const user = readSessionUser();
  const now = new Date();
  const reportDate = dateForApi.format(now);

  // Pertahankan format key agar draft dari versi sebelumnya tetap terbaca.
  const draftKey = [
    "sj_closing_draft",
    user?.id_user || user?.nama_lengkap || "unknown",
    user?.id_store || "unknown",
    reportDate,
  ].join(":");

  return { user, reportDate, dateLabel: dateForDisplay.format(now), draftKey };
}
