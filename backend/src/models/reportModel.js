import pool from '../config/db.js';

// isi laporan tidak ikut dikembalikan setelah disimpan, supaya simpan otomatis tetap ringan di HP.
const STATUS_COLUMNS = `id_report, to_char(tanggal, 'YYYY-MM-DD') AS tanggal, status, versi,
  catatan_revisi, updated_at, submitted_at`;

const ADMIN_COLUMNS = `r.id_report AS id,
  to_char(r.tanggal, 'YYYY-MM-DD') AS date,
  r.id_store AS "branchId",
  s.nama_cabang AS "branchName",
  u.nama_lengkap AS "picName",
  r.status,
  r.jumlah_pesanan AS "orderCount",
  (r.pemasukan_langsung + r.pemasukan_ojol)::float8 AS revenue,
  r.pengeluaran::float8 AS expenses,
  r.submitted_at AS "submittedAt",
  r.catatan_revisi AS "revisionNote"`;

const ADMIN_TABLES = `daily_reports r
  JOIN stores s ON s.id_store = r.id_store
  LEFT JOIN users u ON u.id_user = r.id_user`;

const first = ({ rows }) => rows[0] ?? null;

// Laporan tanggal itu, laporan sehari sebelumnya (untuk sisa stok), dan yang masih perlu direvisi.
export const findBranchReports = async (idStore, tanggal) => {
  const result = await pool.query(
    `SELECT ${STATUS_COLUMNS}, isi
     FROM daily_reports
     WHERE id_store = $1
       AND (tanggal BETWEEN $2::date - 1 AND $2::date OR status = 'needs_revision')
     ORDER BY daily_reports.tanggal`,
    [idStore, tanggal]
  );
  return result.rows;
};

export const findReport = async (idReport, idStore) => first(await pool.query(
  `SELECT ${STATUS_COLUMNS}, isi FROM daily_reports WHERE id_report = $1 AND id_store = $2`,
  [idReport, idStore]
));

// null kalau cabang itu sudah punya laporan di tanggal yang sama.
export const createReport = async ({ idStore, idUser, tanggal, isi }) => first(await pool.query(
  `INSERT INTO daily_reports (id_store, id_user, tanggal, isi)
   VALUES ($1, $2, $3, $4)
   ON CONFLICT (id_store, tanggal) DO NOTHING
   RETURNING ${STATUS_COLUMNS}`,
  [idStore, idUser, tanggal, isi]
));

// Dua perintah di bawah mengembalikan null kalau laporannya bukan milik cabang itu, sudah terkirim,
// atau versinya sudah berubah.
export const saveReport = async ({ idReport, idStore, idUser, versi, isi }) => first(await pool.query(
  `UPDATE daily_reports
   SET isi = $5, id_user = $3, versi = versi + 1, updated_at = NOW()
   WHERE id_report = $1 AND id_store = $2 AND versi = $4 AND status <> 'submitted'
   RETURNING ${STATUS_COLUMNS}`,
  [idReport, idStore, idUser, versi, isi]
));

export const submitReport = async ({ idReport, idStore, versi, totals }) => first(await pool.query(
  `UPDATE daily_reports
   SET status = 'submitted', submitted_at = NOW(), updated_at = NOW(), versi = versi + 1,
       catatan_revisi = NULL, jumlah_pesanan = $4, pemasukan_langsung = $5, pemasukan_ojol = $6,
       pengeluaran = $7
   WHERE id_report = $1 AND id_store = $2 AND versi = $3 AND status <> 'submitted'
   RETURNING ${STATUS_COLUMNS}`,
  [
    idReport, idStore, versi,
    totals.jumlah_pesanan, totals.pemasukan_langsung, totals.pemasukan_ojol, totals.pengeluaran,
  ]
));

export const listAdminReports = async (sejak) => {
  const result = await pool.query(
    `SELECT ${ADMIN_COLUMNS} FROM ${ADMIN_TABLES}
     WHERE r.tanggal >= $1
     ORDER BY r.tanggal DESC, s.display_order NULLS LAST`,
    [sejak]
  );
  return result.rows;
};

export const findAdminReport = async (idReport) => first(await pool.query(
  `SELECT ${ADMIN_COLUMNS}, r.isi AS closing FROM ${ADMIN_TABLES} WHERE r.id_report = $1`,
  [idReport]
));

// null kalau laporannya belum terkirim.
export const openForRevision = async (idReport, catatan) => first(await pool.query(
  `UPDATE daily_reports
   SET status = 'needs_revision', catatan_revisi = $2, versi = versi + 1, updated_at = NOW()
   WHERE id_report = $1 AND status = 'submitted'
   RETURNING id_report`,
  [idReport, catatan]
));

// Laporan terkirim yang paling baru, berapa pun umurnya. Urut dari tanggal paling lama seperti daftar lainnya.
export const listLatestReports = async ({ branchId, limit }) => {
  const result = await pool.query(
    `SELECT to_char(tanggal, 'YYYY-MM-DD') AS date, isi AS closing
     FROM daily_reports
     WHERE id_store = $1 AND status = 'submitted'
     ORDER BY daily_reports.tanggal DESC
     LIMIT $2`,
    [branchId, limit]
  );
  return result.rows.toReversed();
};

// Dipakai semua hitungan admin. Isi laporan yang belum terkirim tidak ikut diambil karena angkanya belum final.
export const listReportsForRecap = async ({ from, to, branchId = null }) => {
  const result = await pool.query(
    `SELECT r.id_report AS id, to_char(r.tanggal, 'YYYY-MM-DD') AS date, r.id_store AS "branchId",
            s.nama_cabang AS "branchName", r.status, r.submitted_at AS "submittedAt",
            CASE WHEN r.status = 'submitted' THEN r.isi END AS closing
     FROM daily_reports r
     JOIN stores s ON s.id_store = r.id_store
     WHERE r.tanggal BETWEEN $1 AND $2 AND ($3::text IS NULL OR r.id_store = $3)
     ORDER BY r.tanggal, s.display_order NULLS LAST`,
    [from, to, branchId]
  );
  return result.rows;
};
