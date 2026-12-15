import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
// import axios from "axios";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronRight,
  Info,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import PicLayout from "../components/PicLayout";
import useClosingReport from "../hooks/useClosingReport";
import { USE_MOCK } from "../services/closingService";
import { getClosingContext } from "../utils/closingContext";
import "./ClosingPage.css";
import "./ReportPage.css";
import "./OpeningPage.css";

// TODO(NEON API): Ganti data contoh ini dengan response dari backend Neon PostgreSQL:
// - `Sisa kemarin` diambil otomatis dari `stok_akhir` Closing hari sebelumnya (`GET /api/v1/reports/yesterday-closing?id_store=...`)
// - Daftar bahan baku diambil dari tabel `materials` (`GET /api/v1/reports/materials`)
const DEFAULT_OPENING_STOCKS = [
  {
    id: "lele",
    name: "Lele",
    unit: "ekor",
    yesterdayRemainder: 38,
    opening: 40,
    note: "",
  },
  {
    id: "ayam",
    name: "Ayam",
    unit: "potong",
    yesterdayRemainder: 30,
    opening: 30,
    note: "",
  },
  {
    id: "bandeng",
    name: "Bandeng",
    unit: "ekor",
    yesterdayRemainder: 15,
    opening: 15,
    note: "",
  },
  {
    id: "beras",
    name: "Beras",
    unit: "kg",
    yesterdayRemainder: 10,
    opening: 10,
    note: "",
  },
];

const getCurrentTimeHHMM = () => {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
};

// Axios client sesuai checklist wajib Full-Stack (decoupled networking call ke Express /api/v1)
const createApiClient = () => {
  const token = localStorage.getItem("sj_token");
  return axios.create({
    baseURL: import.meta.env.VITE_API_URL || "http://localhost:9000/api/v1",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
};

export default function BukaTokoPage() {
  const navigate = useNavigate();
  const [{ user, reportDate, dateLabel, draftKey }] =
    useState(getClosingContext);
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

  const [operationalDate, setOperationalDate] = useState(reportDate);
  const [openingTime, setOpeningTime] = useState(getCurrentTimeHHMM());
  const [staffOnDuty, setStaffOnDuty] = useState(user?.nama_lengkap || "");
  const [idReport, setIdReport] = useState(null);

  // State untuk form tambah bahan lain (+ Tambah bahan lain)
  const [showAddMaterial, setShowAddMaterial] = useState(false);
  const [customMaterial, setCustomMaterial] = useState({
    name: "",
    unit: "ekor",
    opening: "",
    note: "",
  });

  // Feedback status aksi (berhasil, gagal, atau sedang diproses)
  const [submitting, setSubmitting] = useState(false);
  const [actionFeedback, setActionFeedback] = useState(null); // { type: 'success' | 'error', text: string }

  // Ambil daftar stok awal dari draft atau fallback DEFAULT_OPENING_STOCKS
  const openingStocks = useMemo(() => {
    if (draft?.stocks?.length > 0) {
      return draft.stocks.map((s) => ({
        id: s.id || (s.name || s.nama || "").toLowerCase(),
        name: s.name || s.nama,
        unit: s.unit || s.satuan || "",
        yesterdayRemainder: Number(s.yesterdayRemainder ?? s.sisaKemarin ?? 0),
        opening: s.opening ?? s.stokAwal ?? 0,
        note: s.openingNote ?? s.catatanBuka ?? "",
        isCustom: Boolean(s.isCustom),
      }));
    }
    return DEFAULT_OPENING_STOCKS;
  }, [draft]);

  // Cek apakah ada perbedaan antara Sisa kemarin dan Stok awal hari ini
  const hasStockDiscrepancy = useMemo(
    () =>
      openingStocks.some(
        (item) => Number(item.opening) !== Number(item.yesterdayRemainder),
      ),
    [openingStocks],
  );

  const syncOpeningStocksToDraft = (updatedList) => {
    const mappedStocks = updatedList.map((item) => {
      const existing = (draft?.stocks || []).find(
        (s) => (s.id || (s.name || "").toLowerCase()) === item.id,
      );
      return {
        ...existing,
        id: item.id,
        name: item.name,
        unit: item.unit,
        yesterdayRemainder: Number(item.yesterdayRemainder) || 0,
        opening: Number(item.opening) || 0,
        stokAwal: Number(item.opening) || 0,
        openingNote: item.note,
        catatanBuka: item.note,
        isCustom: item.isCustom,
      };
    });

    updateSection("stocks", mappedStocks);
    updateSection("openingMeta", {
      tanggal_operasional: operationalDate,
      jam_buka: openingTime,
      petugas: staffOnDuty,
    });
  };

  const handleStockFieldChange = (id, field, value) => {
    setActionFeedback(null);
    const updated = openingStocks.map((item) =>
      item.id === id ? { ...item, [field]: value } : item,
    );
    syncOpeningStocksToDraft(updated);
  };

  const handleAddCustomMaterial = (e) => {
    e.preventDefault();
    const trimmedName = customMaterial.name.trim();
    const qty = Number(customMaterial.opening);

    if (!trimmedName) {
      setActionFeedback({
        type: "error",
        text: "Nama bahan tambahan wajib diisi.",
      });
      return;
    }
    if (Number.isNaN(qty) || qty < 0) {
      setActionFeedback({
        type: "error",
        text: "Stok awal tidak boleh negatif.",
      });
      return;
    }

    const newEntry = {
      id: trimmedName.toLowerCase().replace(/\s+/g, "-"),
      name: trimmedName,
      unit: customMaterial.unit.trim() || "pcs",
      yesterdayRemainder: 0,
      opening: qty,
      note: customMaterial.note.trim(),
      isCustom: true,
    };

    syncOpeningStocksToDraft([...openingStocks, newEntry]);
    setCustomMaterial({ name: "", unit: "ekor", opening: "", note: "" });
    setShowAddMaterial(false);
    setActionFeedback({
      type: "success",
      text: `Bahan "${newEntry.name}" berhasil ditambahkan ke daftar stok awal.`,
    });
  };

  const handleRemoveCustomMaterial = (id) => {
    const updated = openingStocks.filter((item) => item.id !== id);
    syncOpeningStocksToDraft(updated);
  };

  const validateBeforeSave = () => {
    if (!operationalDate) return "Tanggal operasional wajib diisi.";
    if (!openingTime) return "Jam toko dibuka wajib diisi.";
    if (!staffOnDuty.trim()) return "Nama petugas yang jaga wajib diisi.";

    const negativeItem = openingStocks.find((item) => Number(item.opening) < 0);
    if (negativeItem) {
      return `Stok awal untuk ${negativeItem.name} tidak boleh negatif.`;
    }
    return null;
  };

  const persistOpeningToBackend = async (proceedToNext) => {
    const validationError = validateBeforeSave();
    if (validationError) {
      setActionFeedback({ type: "error", text: validationError });
      return;
    }

    try {
      setSubmitting(true);
      setActionFeedback(null);

      // Pastikan state draft lokal/hook ikut tersimpan
      await saveDraft();

      // TODO(NEON API): Ubah `USE_MOCK = false` pada `closingService.js` agar request Axios di bawah ini
      // menyimpan data Opening Store langsung ke tabel `daily_reports` & `report_opening_stocks` di Neon PostgreSQL.
      if (!USE_MOCK) {
        const api = createApiClient();
        const payload = {
          tanggal_operasional: operationalDate,
          jam_buka: openingTime,
          petugas: staffOnDuty.trim(),
          status: "draft",
          items: openingStocks.map((item) => ({
            id_material: item.id,
            stok_awal: Number(item.opening) || 0,
            catatan: item.note || "",
          })),
        };

        const response = idReport
          ? await api.put(`/reports/opening/${idReport}`, payload)
          : await api.post("/reports/opening", payload);

        if (response.data?.id_report) {
          setIdReport(response.data.id_report);
        }
      }

      setActionFeedback({
        type: "success",
        text: "Data Buka Toko berhasil disimpan.",
      });

      if (proceedToNext) {
        navigate("/pic/kiriman");
      }
    } catch (err) {
      const serverMsg =
        err.response?.data?.message ||
        err.message ||
        "Gagal menyimpan data Buka Toko ke server.";
      setActionFeedback({ type: "error", text: serverMsg });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PicLayout activeStep={1} user={user} reportDate={dateLabel}>
      {/* Banner Header Hijau (Langkah 1 dari 4) */}
      <header className="pic-hero-banner">
        <div className="pic-hero-banner__copy">
          <span className="pic-hero-banner__step">Langkah 1 dari 4</span>
          <h1 className="pic-hero-banner__title">Buka Toko</h1>
          <p className="pic-hero-banner__subtitle">
            Catat stok awal sebelum toko buka. Hitung stok fisik di freezer dan
            gudang.
          </p>
        </div>

        <span className="kiriman-autosave-badge">
          <Check size={15} strokeWidth={3} />
          {saving || submitting
            ? "Menyimpan..."
            : saveStatus ||
              (USE_MOCK
                ? `Mode contoh · ${getCurrentTimeHHMM().replace(":", ".")}`
                : `Tersimpan otomatis · ${getCurrentTimeHHMM().replace(":", ".")}`)}
        </span>
      </header>

      {loading && (
        <section className="pic-card" role="status">
          <h2 className="pic-section-title">Memuat data Buka Toko...</h2>
          <p className="pic-description">
            Mengambil data sisa stok Closing kemarin.
          </p>
        </section>
      )}

      {loadError && (
        <section className="pic-card" role="alert">
          <AlertCircle size={24} color="#dc2626" />
          <h2 className="pic-section-title">Gagal memuat data Buka Toko</h2>
          <p className="pic-description">{loadError}</p>
          <button
            type="button"
            className="pic-button pic-button-outline"
            onClick={retryLoad}
          >
            Coba lagi
          </button>
        </section>
      )}

      {draft && (
        <div className="pic-sections">
          {/* Feedback Aksi (Berhasil / Gagal) sesuai Checklist UX */}
          {actionFeedback && (
            <div
              role="alert"
              className={`buka-feedback-banner ${
                actionFeedback.type === "error"
                  ? "buka-feedback-banner--error"
                  : "buka-feedback-banner--success"
              }`}
            >
              {actionFeedback.type === "error" ? (
                <AlertCircle size={18} />
              ) : (
                <CheckCircle2 size={18} />
              )}
              <span>{actionFeedback.text}</span>
            </div>
          )}

          {/* Card 1: Informasi Operasional & Petugas Jaga */}
          <section className="pic-card">
            <div className="buka-meta-grid">
              <div className="kiriman-field">
                <label htmlFor="buka-date">Tanggal operasional</label>
                <input
                  id="buka-date"
                  type="date"
                  value={operationalDate}
                  onChange={(e) => setOperationalDate(e.target.value)}
                  className="kiriman-input"
                />
              </div>

              <div className="kiriman-field">
                <label htmlFor="buka-time">Jam toko dibuka</label>
                <input
                  id="buka-time"
                  type="time"
                  value={openingTime}
                  onChange={(e) => setOpeningTime(e.target.value)}
                  className="kiriman-input"
                />
              </div>

              <div className="kiriman-field">
                <label htmlFor="buka-staff">Petugas yang jaga</label>
                <input
                  id="buka-staff"
                  type="text"
                  placeholder="Contoh: Budi, Sari"
                  value={staffOnDuty}
                  onChange={(e) => setStaffOnDuty(e.target.value)}
                  className="kiriman-input"
                />
              </div>
            </div>
          </section>

          {/* Card 2: Tabel Perbandingan Sisa Kemarin & Stok Awal Hari Ini */}
          <section className="pic-card">
            <div className="buka-table-header-note">
              <span>
                Kolom “Sisa kemarin” diambil dari Closing kemarin, untuk
                dibandingkan
              </span>
            </div>

            <div className="buka-stock-table-wrap">
              <table className="buka-stock-table">
                <thead>
                  <tr>
                    <th>Bahan</th>
                    <th>Sisa kemarin</th>
                    <th>Stok awal hari ini</th>
                    <th>Catatan (boleh kosong)</th>
                  </tr>
                </thead>
                <tbody>
                  {openingStocks.map((item, idx) => {
                    const isDiff =
                      Number(item.opening) !== Number(item.yesterdayRemainder);

                    return (
                      <tr key={item.id}>
                        <td className="buka-material-cell">
                          <strong>{item.name}</strong>
                          {item.isCustom && (
                            <button
                              type="button"
                              className="buka-remove-custom"
                              onClick={() =>
                                handleRemoveCustomMaterial(item.id)
                              }
                              title="Hapus bahan tambahan"
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </td>

                        <td className="buka-yesterday-cell">
                          {item.yesterdayRemainder} {item.unit}
                        </td>

                        <td>
                          <div className="buka-qty-group">
                            <input
                              type="number"
                              min="0"
                              step="any"
                              aria-label={`Stok awal ${item.name}`}
                              value={item.opening}
                              onChange={(e) =>
                                handleStockFieldChange(
                                  item.id,
                                  "opening",
                                  e.target.value,
                                )
                              }
                              className={`buka-qty-input${isDiff ? " is-changed" : ""}`}
                            />
                            <span className="buka-unit-label">{item.unit}</span>
                          </div>
                        </td>

                        <td>
                          <input
                            type="text"
                            aria-label={`Catatan ${item.name}`}
                            placeholder={
                              idx === 0 ? "Contoh: tambahan dari freezer" : ""
                            }
                            value={item.note}
                            onChange={(e) =>
                              handleStockFieldChange(
                                item.id,
                                "note",
                                e.target.value,
                              )
                            }
                            className="buka-note-input"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Tombol + Tambah bahan lain */}
            <div className="buka-add-material-area">
              {!showAddMaterial ? (
                <button
                  type="button"
                  className="buka-add-material-btn"
                  onClick={() => setShowAddMaterial(true)}
                >
                  <Plus size={15} strokeWidth={2.75} />
                  Tambah bahan lain
                </button>
              ) : (
                <form
                  className="buka-custom-form"
                  onSubmit={handleAddCustomMaterial}
                >
                  <input
                    type="text"
                    placeholder="Nama bahan (mis. Sambal Ijo)"
                    value={customMaterial.name}
                    onChange={(e) =>
                      setCustomMaterial({
                        ...customMaterial,
                        name: e.target.value,
                      })
                    }
                    className="kiriman-input"
                  />
                  <input
                    type="number"
                    min="0"
                    step="any"
                    placeholder="Stok awal"
                    value={customMaterial.opening}
                    onChange={(e) =>
                      setCustomMaterial({
                        ...customMaterial,
                        opening: e.target.value,
                      })
                    }
                    className="kiriman-input"
                  />
                  <input
                    type="text"
                    placeholder="Satuan (ekor/kg/porsi)"
                    value={customMaterial.unit}
                    onChange={(e) =>
                      setCustomMaterial({
                        ...customMaterial,
                        unit: e.target.value,
                      })
                    }
                    className="kiriman-input"
                  />
                  <button type="submit" className="kiriman-add-btn">
                    Tambah
                  </button>
                  <button
                    type="button"
                    className="kiriman-cancel-edit"
                    onClick={() => setShowAddMaterial(false)}
                  >
                    Batal
                  </button>
                </form>
              )}
            </div>

            {/* Info Banner Kuning di Bagian Bawah Card */}
            <div className="buka-info-callout">
              <Info size={16} className="buka-info-callout__icon" />
              <span>
                {hasStockDiscrepancy
                  ? "Terdeteksi perbedaan antara Sisa kemarin dan Stok awal hari ini. Tulis alasannya di catatan supaya Admin tidak bingung."
                  : "Jika stok fisik berbeda dari sisa kemarin, tulis alasannya di catatan supaya Admin tidak bingung."}
              </span>
            </div>
          </section>

          {/* Footer Tombol Simpan Draf & Lanjut ke Kiriman */}
          <footer className="buka-footer-actions">
            <button
              type="button"
              className="buka-draft-btn"
              disabled={submitting || saving}
              onClick={() => persistOpeningToBackend(false)}
            >
              <Save size={16} />
              {submitting ? "Menyimpan..." : "Simpan draf"}
            </button>

            <button
              type="button"
              className="pic-button kirim-button-red"
              disabled={submitting || saving}
              onClick={() => persistOpeningToBackend(true)}
            >
              Simpan & lanjut ke Kiriman
              <ChevronRight size={17} />
            </button>
          </footer>
        </div>
      )}
    </PicLayout>
  );
}
