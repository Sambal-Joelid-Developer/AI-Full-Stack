import { useEffect, useEffectEvent, useState } from "react";
import { Info, Plus, Trash2 } from "lucide-react";
import { NumberInput, ReportFields } from "../components/ClosingFields";
import ReportStep from "../components/ReportStep";
import { createStock } from "../../../data/closingData";
import usePicReport from "../../../hooks/usePicReport";
import useToday from "../../../hooks/useToday";
import { formatNumber, isBlank, toNumber } from "../../../utils/closingCalculations";
import { shiftDate } from "../../../utils/reportDate";

const MAX_DAYS_BACK = 30;
const DATE_DELAY = 600;

function ReportDateInput() {
  const { reportDate, changeDate } = usePicReport();
  const [value, setValue] = useState(reportDate);
  const max = useToday();
  const min = shiftDate(max, -MAX_DAYS_BACK);
  const isValid = value >= min && value <= max;

  const openReport = useEffectEvent(async () => {
    if (!(await changeDate(value))) setValue(reportDate);
  });

  // Jeda sebentar, supaya tanggal yang diketik per angka tidak langsung membuka laporan lain.
  useEffect(() => {
    if (value === reportDate || !isValid) return undefined;

    const timer = setTimeout(openReport, DATE_DELAY);
    return () => clearTimeout(timer);
  }, [value, reportDate, isValid]);

  return (
    <input
      id="buka-date"
      type="date"
      className="kiriman-input"
      min={min}
      max={max}
      value={value}
      onChange={(event) => setValue(event.target.value)}
      onBlur={() => { if (!isValid) setValue(reportDate); }}
    />
  );
}

function AddMaterial({ stocks, onAdd }) {
  const [form, setForm] = useState(null);
  const [error, setError] = useState("");

  function close() {
    setForm(null);
    setError("");
  }

  function handleSubmit(event) {
    event.preventDefault();
    const name = form.name.trim();
    const id = `tambahan-${name.toLowerCase().replace(/\s+/g, "-")}`;
    const isTaken = stocks.some((stock) => (
      stock.id === id || stock.name.toLowerCase() === name.toLowerCase()
    ));

    if (!name) return setError("Nama bahan belum diisi.");
    if (isTaken) return setError(`${name} sudah ada di daftar.`);

    onAdd({ ...createStock({ id, name, unit: form.unit.trim() || "pcs" }), initial: form.initial, isCustom: true });
    return close();
  }

  if (!form) {
    return (
      <button
        type="button"
        className="buka-add-material-btn"
        onClick={() => setForm({ name: "", unit: "", initial: "" })}
      >
        <Plus size={15} strokeWidth={2.75} />
        Tambah bahan lain
      </button>
    );
  }

  return (
    <form className="buka-custom-form" onSubmit={handleSubmit}>
      <input
        type="text"
        aria-label="Nama bahan tambahan"
        placeholder="Nama bahan (mis. Sambal Ijo)"
        value={form.name}
        onChange={(event) => setForm({ ...form, name: event.target.value })}
        className="kiriman-input"
      />
      <NumberInput
        label="Stok awal bahan tambahan"
        step="any"
        className="kiriman-input"
        value={form.initial}
        onChange={(initial) => setForm({ ...form, initial })}
      />
      <input
        type="text"
        aria-label="Satuan bahan tambahan"
        placeholder="Satuan (ekor/kg/porsi)"
        value={form.unit}
        onChange={(event) => setForm({ ...form, unit: event.target.value })}
        className="kiriman-input"
      />
      <button type="submit" className="kiriman-add-btn">Tambah</button>
      <button type="button" className="kiriman-cancel-edit" onClick={close}>Batal</button>
      {error && <p className="kirim-warning-text col-span-full" role="alert">{error}</p>}
    </form>
  );
}

function OpeningForm() {
  const { draft, reportDate, yesterdayStocks = {}, updateSection } = usePicReport();
  const { opening, stocks, stockDeliveries } = draft;

  function updateOpening(field, value) {
    updateSection("opening", { ...opening, [field]: value });
  }

  function updateStock(id, field, value) {
    updateSection("stocks", stocks.map((stock) => (
      stock.id === id ? { ...stock, [field]: value } : stock
    )));
  }

  const isChanged = ({ id, initial }) => (
    !isBlank(initial) && yesterdayStocks[id] !== undefined && toNumber(initial) !== yesterdayStocks[id]
  );
  // Bahan yang sudah punya kiriman tidak bisa dihapus, supaya catatan kirimannya tidak menggantung.
  const canRemove = ({ id, isCustom }) => (
    isCustom && !stockDeliveries.some(({ materialId }) => materialId === id)
  );

  return (
    <>
      {/* Card 1: Informasi Operasional & Petugas Jaga */}
      <section className="pic-card">
        <div className="buka-meta-grid">
          <div className="kiriman-field">
            <label htmlFor="buka-date">Tanggal operasional</label>
            <ReportDateInput key={reportDate} />
          </div>

          <ReportFields className="contents">
            <div className="kiriman-field">
              <label htmlFor="buka-time">Jam toko dibuka</label>
              <input
                id="buka-time"
                type="time"
                value={opening.time}
                onChange={(event) => updateOpening("time", event.target.value)}
                className="kiriman-input"
              />
            </div>

            <div className="kiriman-field">
              <label htmlFor="buka-staff">Petugas yang jaga</label>
              <input
                id="buka-staff"
                type="text"
                placeholder="Contoh: Budi, Sari"
                value={opening.staff}
                onChange={(event) => updateOpening("staff", event.target.value)}
                className="kiriman-input"
              />
            </div>
          </ReportFields>
        </div>
      </section>

      {/* Card 2: Tabel Perbandingan Sisa Kemarin & Stok Awal Hari Ini */}
      <ReportFields className="pic-card">
        <div className="buka-table-header-note">
          <span>Kolom “Sisa kemarin” diambil dari Closing kemarin, untuk dibandingkan</span>
        </div>

        <div className="buka-stock-table-wrap">
          <table className="buka-stock-table pic-table--stack">
            <thead>
              <tr>
                <th>Bahan</th>
                <th>Sisa kemarin</th>
                <th>Stok awal hari ini</th>
                <th>Catatan</th>
              </tr>
            </thead>
            <tbody>
              {stocks.map((stock) => (
                <tr key={stock.id}>
                  <td className="buka-material-cell">
                    <strong>{stock.name}</strong>
                    {canRemove(stock) && (
                      <button
                        type="button"
                        className="buka-remove-custom"
                        aria-label={`Hapus ${stock.name}`}
                        onClick={() => updateSection("stocks", stocks.filter(({ id }) => id !== stock.id))}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </td>

                  <td className="buka-yesterday-cell" data-label="Sisa kemarin">
                    {yesterdayStocks[stock.id] === undefined
                      ? "Belum ada"
                      : `${formatNumber(yesterdayStocks[stock.id])} ${stock.unit}`}
                  </td>

                  <td data-label="Stok awal hari ini">
                    <div className="buka-qty-group">
                      <NumberInput
                        label={`Stok awal ${stock.name}`}
                        step="any"
                        className={`buka-qty-input${isChanged(stock) ? " is-changed" : ""}`}
                        value={stock.initial}
                        onChange={(value) => updateStock(stock.id, "initial", value)}
                      />
                      <span className="buka-unit-label">{stock.unit}</span>
                    </div>
                  </td>

                  <td className="pic-stack-full" data-label="Catatan">
                    <input
                      type="text"
                      aria-label={`Catatan ${stock.name}`}
                      placeholder={isChanged(stock) ? "Wajib diisi, contoh: tambahan dari freezer" : "Boleh kosong"}
                      value={stock.note}
                      onChange={(event) => updateStock(stock.id, "note", event.target.value)}
                      className="buka-note-input"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="buka-add-material-area">
          <AddMaterial
            stocks={stocks}
            onAdd={(stock) => updateSection("stocks", [...stocks, stock])}
          />
        </div>

        <div className="buka-info-callout">
          <Info size={16} className="buka-info-callout__icon" />
          <span>
            {stocks.some(isChanged)
              ? "Ada stok awal yang beda dari sisa kemarin. Tulis alasannya di catatan supaya Admin tidak bingung."
              : "Kalau stok fisik beda dari sisa kemarin, tulis alasannya di catatan supaya Admin tidak bingung."}
          </span>
        </div>
      </ReportFields>
    </>
  );
}

export default function OpeningPage() {
  return (
    <ReportStep step={1}>
      <OpeningForm />
    </ReportStep>
  );
}
