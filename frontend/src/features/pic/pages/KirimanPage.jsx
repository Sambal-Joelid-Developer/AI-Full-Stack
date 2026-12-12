import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  Plus,
  Upload,
} from "lucide-react";
import PicLayout from "../components/PicLayout";
import useClosingReport from "../hooks/useClosingReport";
import { USE_MOCK } from "../services/closingService";
import { getClosingContext } from "../utils/closingContext";
import "./ClosingPage.css";
import "./ReportPage.css";
import "./KirimanPage.css";

// TODO(NEON API): Ganti daftar fallback ini dengan fetch dari tabel `materials` di Neon PostgreSQL
// (misal: GET /api/v1/materials?id_store=${user?.id_store}) saat endpoint master bahan baku sudah siap.
const DEFAULT_MATERIALS = [
  { id: "lele", name: "Lele", unit: "ekor" },
  { id: "ayam", name: "Ayam", unit: "potong" },
  { id: "bandeng", name: "Bandeng", unit: "ekor" },
  { id: "beras", name: "Beras", unit: "kg" },
];

// TODO(NEON API): Opsional — ambil daftar sumber kiriman dari master data Neon jika Admin Pusat bisa mengaturnya.
const DELIVERY_SOURCES = [
  "Gudang pusat",
  "Supplier",
  "Pasar lokal",
  "Transfer cabang lain",
];

const getCurrentTimeHHMM = () => {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
};

export default function KirimanPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const [{ user, reportDate, dateLabel, draftKey }] = useState(getClosingContext);

  // TODO(NEON API): Pastikan di dalam `useClosingReport` / `closingService.js`, flag `USE_MOCK` diubah ke `false`
  // agar `draft` dimuat dan disimpan ke tabel `daily_reports` & `stock_deliveries` di Neon PostgreSQL, bukan sessionStorage.
  const {
    draft,
    loading,
    loadError,
    retryLoad,
    saving,
    saveStatus,
    updateSection,
    saveDraft,
  } = useClosingReport({ reportDate, draftKey });

  const [form, setForm] = useState({
    time: getCurrentTimeHHMM(),
    materialId: "",
    quantity: "",
    source: "Gudang pusat",
    receiptName: "",
    receiptFile: null,
    receiptPreview: "",
  });
  const [editingId, setEditingId] = useState(null);
  const [formError, setFormError] = useState("");
  const [noDeliveryToday, setNoDeliveryToday] = useState(false);

  // Ambil daftar bahan dari draft.stocks agar sinkron dengan Buka Toko & Closing
  const materials = useMemo(() => {
    // TODO(NEON API): Prioritaskan daftar bahan aktif cabang dari Neon (`GET /api/v1/materials`)
    // jika `draft.stocks` belum diinisialisasi oleh langkah Buka Toko di database.
    if (draft?.stocks?.length > 0) {
      return draft.stocks.map((s) => ({
        id: s.id || (s.name || s.nama || "").toLowerCase(),
        name: s.name || s.nama,
        unit: s.unit || s.satuan || "",
      }));
    }
    return DEFAULT_MATERIALS;
  }, [draft]);

  // TODO(NEON API): Saat mode live (`!USE_MOCK`), daftar ini harus berasal dari tabel `stock_deliveries`
  // di Neon (`GET /api/v1/reports/${reportDate}/deliveries?id_store=${user?.id_store}`).
  const stockDeliveries = useMemo(
    () => draft?.stockDeliveries || [],
    [draft]
  );

  // Hitung total masuk per bahan hari ini (untuk pill ringkasan di bawah daftar)
  const totalsByMaterial = useMemo(() => {
    return materials.map((mat) => {
      const total = stockDeliveries
        .filter((item) => item.materialId === mat.id)
        .reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
      return {
        ...mat,
        total,
      };
    });
  }, [materials, stockDeliveries]);

  // Sinkronkan jumlah incoming ke draft.stocks agar Closing & Kirim Laporan otomatis terupdate
  const syncIncomingStocks = (updatedDeliveries) => {
    updateSection("stockDeliveries", updatedDeliveries);

    if (draft?.stocks?.length > 0) {
      const updatedStocks = draft.stocks.map((stock) => {
        const matId = stock.id || (stock.name || stock.nama || "").toLowerCase();
        const totalIncoming = updatedDeliveries
          .filter((entry) => entry.materialId === matId)
          .reduce((sum, entry) => sum + (Number(entry.quantity) || 0), 0);

        return {
          ...stock,
          incoming: totalIncoming,
          kiriman: totalIncoming,
        };
      });
      updateSection("stocks", updatedStocks);
    }
  };

  const resetForm = () => {
    setForm({
      time: getCurrentTimeHHMM(),
      materialId: "",
      quantity: "",
      source: "Gudang pusat",
      receiptName: "",
      receiptFile: null,
      receiptPreview: "",
    });
    setEditingId(null);
    setFormError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // TODO(NEON API): Simpan object `file` di state lalu unggah via `FormData` ke backend
    // (misal: POST /api/v1/uploads/receipt -> Cloudinary/S3) agar URL gambar permanen tersimpan di kolom `receipt_url` Neon.
    setForm((prev) => ({
      ...prev,
      receiptName: file.name,
      receiptFile: file,
      receiptPreview: URL.createObjectURL(file),
    }));
  };

  const handleAddOrUpdateDelivery = async (e) => {
    e.preventDefault();
    setFormError("");

    const selectedMat = materials.find((m) => m.id === form.materialId);
    const qty = Number(form.quantity);

    if (!form.time) {
      setFormError("Jam datang wajib diisi.");
      return;
    }
    if (!selectedMat) {
      setFormError("Pilih bahan baku terlebih dahulu.");
      return;
    }
    if (!qty || qty <= 0) {
      setFormError("Jumlah kiriman harus lebih dari 0.");
      return;
    }

    // TODO(NEON API): Ganti pembuatan ID lokal `deliv-${Date.now()}` dan penyimpanan state-only ini
    // dengan request ke backend Express -> Neon PostgreSQL:
    // - Tambah baru: POST /api/v1/reports/deliveries (menyimpan ke tabel `stock_deliveries` & mengembalikan `id_delivery` UUID dari Neon)
    // - Edit item:   PUT /api/v1/reports/deliveries/${editingId}
    const entryPayload = {
      id: editingId || `deliv-${Date.now()}`,
      time: form.time,
      materialId: selectedMat.id,
      materialName: selectedMat.name,
      unit: selectedMat.unit,
      quantity: qty,
      source: form.source,
      hasPhoto: Boolean(form.receiptName),
      receiptName: form.receiptName,
    };

    const nextList = editingId
      ? stockDeliveries.map((item) => (item.id === editingId ? entryPayload : item))
      : [...stockDeliveries, entryPayload];

    setNoDeliveryToday(false);
    syncIncomingStocks(nextList);
    resetForm();
  };

  const handleEditItem = (item) => {
    setEditingId(item.id);
    setFormError("");
    setForm({
      time: item.time,
      materialId: item.materialId,
      quantity: String(item.quantity),
      source: item.source,
      receiptName: item.receiptName || "",
      receiptFile: null,
      receiptPreview: "",
    });
  };

  const handleDeleteItem = async (id) => {
    // TODO(NEON API): Saat `!USE_MOCK`, panggil `DELETE /api/v1/reports/deliveries/${id}`
    // untuk menghapus baris kiriman dari tabel `stock_deliveries` di Neon PostgreSQL sebelum memperbarui UI.
    const nextList = stockDeliveries.filter((item) => item.id !== id);
    if (editingId === id) resetForm();
    syncIncomingStocks(nextList);
  };

  const handleToggleNoDelivery = (checked) => {
    // TODO(NEON API): Simpan status `no_delivery_today` ke kolom tabel `daily_reports` di Neon
    // agar langkah 2 tetap tercatat selesai saat dibuka ulang dari perangkat lain.
    setNoDeliveryToday(checked);
    updateSection("noDeliveryToday", checked);
  };

  const handleContinueToClosing = async () => {
    // TODO(NEON API): Pastikan `saveDraft()` memanggil `PUT /api/v1/reports/draft` ke Neon PostgreSQL
    // sehingga data kiriman otomatis tersedia saat halaman `/pic/closing` memuat data dari database.
    await saveDraft();
    navigate("/pic/closing");
  };

  const canProceed = stockDeliveries.length > 0 || noDeliveryToday;

  return (
    <PicLayout activeStep={2} user={user} reportDate={dateLabel}>
      {/* Banner Header Hijau (Langkah 2 dari 4) */}
      <header className="pic-hero-banner">
        <div className="pic-hero-banner__copy">
          <span className="pic-hero-banner__step">Langkah 2 dari 4</span>
          <h1 className="pic-hero-banner__title">Kiriman Bahan Baku</h1>
          <p className="pic-hero-banner__subtitle">
            Catat bahan yang datang hari ini. Boleh diisi beberapa kali setiap ada kiriman.
          </p>
        </div>

        <span className="kiriman-autosave-badge">
          <Check size={15} strokeWidth={3} />
          {/* TODO(NEON API): Tampilkan timestamp `updated_at` asli dari response Neon PostgreSQL */}
          {saving
            ? "Menyimpan..."
            : saveStatus ||
              (USE_MOCK
                ? `Mode contoh · ${getCurrentTimeHHMM().replace(":", ".")}`
                : `Tersimpan otomatis · ${getCurrentTimeHHMM().replace(":", ".")}`)}
        </span>
      </header>

      {loading && (
        <section className="pic-card" role="status">
          <h2 className="pic-section-title">Memuat data kiriman...</h2>
          <p className="pic-description">Sedang mengambil catatan kiriman harian cabang.</p>
        </section>
      )}

      {loadError && (
        <section className="pic-card" role="alert">
          <AlertCircle size={24} color="#dc2626" />
          <h2 className="pic-section-title">Gagal memuat data kiriman</h2>
          <p className="pic-description">{loadError}</p>
          <button type="button" className="pic-button pic-button-outline" onClick={retryLoad}>
            Coba lagi
          </button>
        </section>
      )}

      {draft && (
        <div className="pic-sections">
          {/* Card 1: Form Input Kiriman Bahan Baku */}
          <form className="kiriman-form-card" onSubmit={handleAddOrUpdateDelivery} noValidate>
            <div className="kiriman-form-grid">
              <div className="kiriman-field">
                <label htmlFor="kiriman-time">Jam datang</label>
                <input
                  id="kiriman-time"
                  type="time"
                  value={form.time}
                  onChange={(e) => setForm({ ...form, time: e.target.value })}
                  className="kiriman-input"
                />
              </div>

              <div className="kiriman-field">
                <label htmlFor="kiriman-material">Bahan</label>
                <select
                  id="kiriman-material"
                  value={form.materialId}
                  onChange={(e) => setForm({ ...form, materialId: e.target.value })}
                  className="kiriman-input"
                >
                  <option value="">Pilih bahan</option>
                  {materials.map((mat) => (
                    <option key={mat.id} value={mat.id}>
                      {mat.name} ({mat.unit})
                    </option>
                  ))}
                </select>
              </div>

              <div className="kiriman-field">
                <label htmlFor="kiriman-qty">Jumlah</label>
                <input
                  id="kiriman-qty"
                  type="number"
                  min="0"
                  step="any"
                  placeholder="0"
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                  className="kiriman-input"
                />
              </div>

              <div className="kiriman-field">
                <label htmlFor="kiriman-source">Datang dari</label>
                <select
                  id="kiriman-source"
                  value={form.source}
                  onChange={(e) => setForm({ ...form, source: e.target.value })}
                  className="kiriman-input"
                >
                  {DELIVERY_SOURCES.map((src) => (
                    <option key={src} value={src}>
                      {src}
                    </option>
                  ))}
                </select>
              </div>

              <div className="kiriman-field kiriman-field--action">
                <button type="submit" className="kiriman-add-btn">
                  <Plus size={17} strokeWidth={2.75} />
                  {editingId ? "Simpan" : "Tambah"}
                </button>
              </div>
            </div>

            {/* Lampirkan Foto Nota / Surat Jalan */}
            <div className="kiriman-upload-row">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                hidden
              />
              <button
                type="button"
                className="kiriman-upload-link"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload size={15} />
                {form.receiptName
                  ? `Foto terlampir: ${form.receiptName}`
                  : "Lampirkan foto nota atau surat jalan (boleh dilewati)"}
              </button>

              {editingId && (
                <button type="button" className="kiriman-cancel-edit" onClick={resetForm}>
                  Batal ubah
                </button>
              )}
            </div>

            {formError && (
              <p className="kirim-warning-text" role="alert">
                {formError}
              </p>
            )}
          </form>

          {/* Card 2: Daftar Riwayat Kiriman & Pill Total Masuk */}
          <section className="pic-card kiriman-list-card">
            {stockDeliveries.length === 0 ? (
              <p className="kiriman-empty-text">
                Belum ada kiriman bahan baku yang dicatat hari ini.
              </p>
            ) : (
              <ul className="kiriman-items">
                {stockDeliveries.map((item) => (
                  <li key={item.id} className="kiriman-item-row">
                    <span className="kiriman-time-badge">
                      {item.time.replace(":", ".")}
                    </span>

                    <div className="kiriman-item-info">
                      <strong>
                        {item.materialName}  ·  +{item.quantity} {item.unit}
                      </strong>
                      <span>
                        Dari {item.source}  · {" "}
                        {item.hasPhoto ? "Foto nota terlampir" : "Tanpa foto"}
                      </span>
                    </div>

                    <div className="kiriman-item-actions">
                      <button
                        type="button"
                        className="kiriman-btn-outline"
                        onClick={() => handleEditItem(item)}
                      >
                        Ubah
                      </button>
                      <button
                        type="button"
                        className="kiriman-btn-danger"
                        onClick={() => handleDeleteItem(item.id)}
                      >
                        Hapus
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {/* Bar Ringkasan Total Masuk Hari Ini */}
            <div className="kiriman-totals-bar">
              <span className="kiriman-totals-label">Total masuk hari ini:</span>
              <div className="kiriman-totals-pills">
                {totalsByMaterial.map((mat) => (
                  <span
                    key={mat.id}
                    className={`kiriman-pill ${
                      mat.total > 0 ? "kiriman-pill--active" : "kiriman-pill--zero"
                    }`}
                  >
                    {mat.name} {mat.total > 0 ? `+${mat.total} ${mat.unit}` : "0"}
                  </span>
                ))}
              </div>
            </div>
          </section>

          {/* Card 3: Opsi "Hari ini tidak ada kiriman" */}
          <section className="kiriman-nodelivery-box">
            <label className="kiriman-nodelivery-label">
              <input
                type="checkbox"
                checked={noDeliveryToday}
                onChange={(e) => handleToggleNoDelivery(e.target.checked)}
              />
              <div>
                <strong>Hari ini tidak ada kiriman</strong>
                <span>Centang ini supaya langkah Kiriman tetap dihitung selesai.</span>
              </div>
            </label>
          </section>

          {/* Footer Navigasi Bawah */}
          <footer className="kiriman-nav-footer">
            <button
              type="button"
              className="kiriman-back-btn"
              onClick={() => navigate("/pic/buka-toko")}
            >
              <ChevronLeft size={16} />
              Kembali ke Buka Toko
            </button>

            <button
              type="button"
              className="pic-button kirim-button-red"
              disabled={!canProceed}
              onClick={handleContinueToClosing}
            >
              Lanjut ke Closing
              <ChevronRight size={17} />
            </button>
          </footer>
        </div>
      )}
    </PicLayout>
  );
}