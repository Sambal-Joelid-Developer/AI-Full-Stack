const dateFormat = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Jakarta',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const HOUR = 60 * 60 * 1000;
// Closing sering selesai lewat tengah malam, jadi sampai jam 4 pagi masih dihitung hari sebelumnya.
const DAY_STARTS_AT = 4;

const noonOf = (tanggal) => Date.parse(`${tanggal}T12:00:00+07:00`);

export const getOperationalDate = (now = new Date()) => (
  dateFormat.format(now.getTime() - DAY_STARTS_AT * HOUR)
);

export const shiftDate = (tanggal, days) => dateFormat.format(noonOf(tanggal) + days * 24 * HOUR);

export const isValidDate = (tanggal) => {
  const time = noonOf(tanggal);
  return !Number.isNaN(time) && dateFormat.format(time) === tanggal;
};

// Semua tanggal dari awal sampai akhir, dua-duanya ikut.
export const getDatesBetween = (from, to) => {
  const dates = [];
  for (let date = from; date <= to; date = shiftDate(date, 1)) dates.push(date);
  return dates;
};
