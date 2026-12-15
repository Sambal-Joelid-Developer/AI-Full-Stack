import { useState } from "react";
import { Plus, Upload } from "lucide-react";
import { NumberInput, ReportFields } from "../components/ClosingFields";
import ReportStep from "../components/ReportStep";
import { DELIVERY_SOURCES } from "../../../data/closingData";
import usePicReport from "../../../hooks/usePicReport";
import { calculateIncoming, formatNumber, toNumber } from "../../../utils/closingCalculations";
import { formatTime } from "../../../utils/reportDate";
import "./ReportPage.css";
import "./KirimanPage.css";

const createDelivery = () => ({
  time: formatTime(),
  materialId: "",
  quantity: "",
  source: DELIVERY_SOURCES[0],
});

function getFormError({ time, materialId, quantity }) {
  if (!time) return "Jam datang belum diisi.";
  if (!materialId) return "Pilih bahannya dulu.";
  if (toNumber(quantity) <= 0) return "Jumlah kiriman harus lebih dari 0.";
  return "";
}

function KirimanForm() {
  const { draft, updateSection } = usePicReport();
  const { stocks, stockDeliveries, noDeliveryToday } = draft;
  const [form, setForm] = useState(createDelivery);
  const [formError, setFormError] = useState("");

  function updateForm(field, value) {
    setForm((previous) => ({ ...previous, [field]: value }));
  }

  function resetForm() {
    setForm(createDelivery());
    setFormError("");
  }

  function saveDelivery(event) {
    event.preventDefault();
    const error = getFormError(form);
    if (error) {
      setFormError(error);
      return;
    }

    const delivery = { ...form, quantity: toNumber(form.quantity) };
    updateSection("stockDeliveries", form.id
      ? stockDeliveries.map((item) => (item.id === form.id ? delivery : item))
      : [...stockDeliveries, { ...delivery, id: crypto.randomUUID() }]);
    updateSection("noDeliveryToday", false);
    resetForm();
  }

  function removeDelivery(id) {
    updateSection("stockDeliveries", stockDeliveries.filter((item) => item.id !== id));
    if (form.id === id) resetForm();
  }

  return (
    <ReportFields>
      {/* Card 1: Form Input Kiriman Bahan Baku */}
      <form className="kiriman-form-card" onSubmit={saveDelivery} noValidate>
        <div className="kiriman-form-grid">
          <div className="kiriman-field">
            <label htmlFor="kiriman-time">Jam datang</label>
            <input
              id="kiriman-time"
              type="time"
              value={form.time}
              onChange={(event) => updateForm("time", event.target.value)}
              className="kiriman-input"
            />
          </div>

          <div className="kiriman-field">
            <label htmlFor="kiriman-material">Bahan</label>
            <select
              id="kiriman-material"
              value={form.materialId}
              onChange={(event) => updateForm("materialId", event.target.value)}
              className="kiriman-input"
            >
              <option value="">Pilih bahan</option>
              {stocks.map(({ id, name, unit }) => (
                <option key={id} value={id}>{name} ({unit})</option>
              ))}
            </select>
          </div>

          <div className="kiriman-field">
            <label htmlFor="kiriman-qty">Jumlah</label>
            <NumberInput
              id="kiriman-qty"
              step="any"
              value={form.quantity}
              onChange={(value) => updateForm("quantity", value)}
              className="kiriman-input"
            />
          </div>

          <div className="kiriman-field">
            <label htmlFor="kiriman-source">Datang dari</label>
            <select
              id="kiriman-source"
              value={form.source}
              onChange={(event) => updateForm("source", event.target.value)}
              className="kiriman-input"
            >
              {DELIVERY_SOURCES.map((source) => <option key={source}>{source}</option>)}
            </select>
          </div>

          <div className="kiriman-field kiriman-field--action">
            <button type="submit" className="kiriman-add-btn">
              <Plus size={17} strokeWidth={2.75} />
              {form.id ? "Simpan" : "Tambah"}
            </button>
          </div>
        </div>

        <div className="kiriman-upload-row">
          {/* TODO: aktifkan setelah tempat penyimpanan foto nota dipilih tim. */}
          <button type="button" className="kiriman-upload-link" disabled>
            <Upload size={15} />
            Lampirkan foto nota (menyusul)
          </button>

          {form.id && (
            <button type="button" className="kiriman-cancel-edit" onClick={resetForm}>
              Batal ubah
            </button>
          )}
        </div>

        {formError && <p className="kirim-warning-text" role="alert">{formError}</p>}
      </form>

      {/* Card 2: Daftar Riwayat Kiriman & Pill Total Masuk */}
      <section className="pic-card kiriman-list-card">
        {stockDeliveries.length === 0 ? (
          <p className="kiriman-empty-text">Belum ada kiriman bahan baku yang dicatat hari ini.</p>
        ) : (
          <ul className="kiriman-items">
            {stockDeliveries.map((item) => {
              const material = stocks.find(({ id }) => id === item.materialId);

              return (
                <li key={item.id} className="kiriman-item-row">
                  <span className="kiriman-time-badge">{item.time.replace(":", ".")}</span>

                  <div className="kiriman-item-info">
                    <strong>{material.name} · +{formatNumber(item.quantity)} {material.unit}</strong>
                    <span>Dari {item.source}</span>
                  </div>

                  <div className="kiriman-item-actions">
                    <button type="button" className="kiriman-btn-outline" onClick={() => setForm(item)}>
                      Ubah
                    </button>
                    <button
                      type="button"
                      className="kiriman-btn-danger"
                      onClick={() => removeDelivery(item.id)}
                    >
                      Hapus
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <div className="kiriman-totals-bar">
          <span className="kiriman-totals-label">Total masuk hari ini:</span>
          <div className="kiriman-totals-pills">
            {stocks.map(({ id, name, unit }) => {
              const total = calculateIncoming(stockDeliveries, id);

              return (
                <span key={id} className={`kiriman-pill kiriman-pill--${total > 0 ? "active" : "zero"}`}>
                  {name} {total > 0 ? `+${formatNumber(total)} ${unit}` : "0"}
                </span>
              );
            })}
          </div>
        </div>
      </section>

      {/* Card 3: Opsi "Hari ini tidak ada kiriman" */}
      <section className="kiriman-nodelivery-box">
        <label className="kiriman-nodelivery-label">
          <input
            type="checkbox"
            checked={noDeliveryToday}
            disabled={stockDeliveries.length > 0}
            onChange={(event) => updateSection("noDeliveryToday", event.target.checked)}
          />
          <div>
            <strong>Hari ini tidak ada kiriman</strong>
            <span>Centang ini supaya langkah Kiriman tetap dihitung selesai.</span>
          </div>
        </label>
      </section>
    </ReportFields>
  );
}

export default function KirimanPage() {
  return (
    <ReportStep step={2}>
      <KirimanForm />
    </ReportStep>
  );
}
