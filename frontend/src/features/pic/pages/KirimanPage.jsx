import { useEffect, useMemo, useState } from "react";
import { Plus, Upload } from "lucide-react";
import { NumberInput, ReportFields } from "../components/ClosingFields";
import KirimanMaterialPicker, { buildMaterialOptions } from "../components/KirimanMaterialPicker";
import ReportStep from "../components/ReportStep";
import { createStock, DELIVERY_SOURCES } from "../../../data/closingData";
import usePicReport from "../../../hooks/usePicReport";
import { getStoreMenuItems } from "../../../services/closingService";
import { calculateIncoming, formatNumber, toNumber } from "../../../utils/closingCalculations";
import { formatTime } from "../../../utils/reportDate";

const createDelivery = () => ({
  time: formatTime(),
  materialId: "",
  quantity: "",
  source: DELIVERY_SOURCES[0],
});

function getFormError({ time, quantity }, materialName) {
  if (!time) return "Jam datang belum diisi.";
  if (!materialName) return "Pilih atau ketik bahannya dulu.";
  if (toNumber(quantity) <= 0) return "Jumlah kiriman harus lebih dari 0.";
  return "";
}

function KirimanForm() {
  const { draft, updateSection } = usePicReport();
  const { stocks, stockDeliveries, noDeliveryToday } = draft;

  const [form, setForm] = useState(createDelivery);
  const [formError, setFormError] = useState("");

  const [menuItems, setMenuItems] = useState([]);
  const [menuStatus, setMenuStatus] = useState("loading");
  const [menuError, setMenuError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [materialQuery, setMaterialQuery] = useState("");
  const [selectedMaterial, setSelectedMaterial] = useState(null);
  const [materialUnit, setMaterialUnit] = useState("porsi");

  useEffect(() => {
    const controller = new AbortController();

    getStoreMenuItems({ signal: controller.signal })
      .then((items) => {
        setMenuItems(items);
        setMenuError("");
        setMenuStatus("ready");
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setMenuError(err.message || "Gagal memuat menu cabang.");
        setMenuStatus("error");
      });

    return () => controller.abort();
  }, [reloadKey]);

  const materialOptions = useMemo(
    () => buildMaterialOptions(stocks, menuItems),
    [stocks, menuItems],
  );

  function retryMenu() {
    setMenuStatus("loading");
    setMenuError("");
    setReloadKey((key) => key + 1);
  }

  function updateForm(field, value) {
    setFormError("");
    setForm((previous) => ({ ...previous, [field]: value }));
  }

  function resetForm() {
    setForm(createDelivery());
    setSelectedMaterial(null);
    setMaterialQuery("");
    setMaterialUnit("porsi");
    setFormError("");
  }

  function startEdit(item) {
    const matched = materialOptions.find((opt) => opt.id === item.materialId);
    const fallbackStock = matched ? null : stocks.find((s) => s.id === item.materialId);

    setForm({
      id: item.id,
      time: item.time,
      materialId: item.materialId,
      quantity: item.quantity,
      source: item.source,
    });

    if (matched) {
      setSelectedMaterial(matched);
      setMaterialQuery(matched.name);
      setMaterialUnit(matched.unit);
    } else if (fallbackStock) {
      const option = {
        key: `stock-${fallbackStock.id}`,
        id: fallbackStock.id,
        menuItemId: fallbackStock.menuItemId ? String(fallbackStock.menuItemId) : null,
        name: fallbackStock.name,
        category: fallbackStock.category || "",
        unit: fallbackStock.unit || "porsi",
        available: true,
        inStocks: true,
        isCustom: Boolean(fallbackStock.isCustom),
      };
      setSelectedMaterial(option);
      setMaterialQuery(option.name);
      setMaterialUnit(option.unit);
    } else {
      setSelectedMaterial(null);
      setMaterialQuery("");
      setMaterialUnit("porsi");
    }

    setFormError("");
  }

  function saveDelivery(event) {
    event.preventDefault();
    const trimmedName = materialQuery.trim();
    const error = getFormError(form, trimmedName);
    if (error) {
      setFormError(error);
      return;
    }

    const normalizedName = trimmedName.toLowerCase();

    // Tautkan ke bahan yang sudah ada jika user mengetik nama persis tanpa mengklik saran.
    let target = selectedMaterial || materialOptions.find(
      (opt) => opt.name.toLowerCase() === normalizedName,
    );

    if (!target) {
      const slug = normalizedName.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      if (!slug) {
        setFormError("Nama bahan tidak valid.");
        return;
      }

      target = {
        id: `tambahan-${slug}`,
        menuItemId: null,
        name: trimmedName,
        category: "",
        unit: materialUnit || "porsi",
        inStocks: false,
        isCustom: true,
      };
    }

    // Bahan baru dari menu_items / tambahan otomatis masuk ke draft.stocks agar ikut terhitung di Closing.
    if (!target.inStocks && !stocks.some((s) => s.id === target.id)) {
      const newStockRow = {
        ...createStock({ id: target.id, name: target.name, unit: target.unit }),
        initial: "",
        note: "",
        menuItemId: target.menuItemId,
        category: target.category,
        isCustom: target.isCustom,
      };
      updateSection("stocks", [...stocks, newStockRow]);
    }

    const delivery = {
      time: form.time,
      materialId: target.id,
      quantity: toNumber(form.quantity),
      source: form.source,
    };

    updateSection("stockDeliveries", form.id
      ? stockDeliveries.map((item) => (item.id === form.id ? { ...delivery, id: form.id } : item))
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
            <KirimanMaterialPicker
              options={materialOptions}
              query={materialQuery}
              selected={selectedMaterial}
              unit={materialUnit}
              menuStatus={menuStatus}
              menuError={menuError}
              onRetryMenu={retryMenu}
              onQueryChange={(nextQuery) => {
                setFormError("");
                setMaterialQuery(nextQuery);
                setSelectedMaterial((prev) => (prev && nextQuery === prev.name ? prev : null));
                setForm((prev) => ({
                  ...prev,
                  materialId: selectedMaterial && nextQuery === selectedMaterial.name
                    ? selectedMaterial.id
                    : "",
                }));
              }}
              onSelect={(opt) => {
                setFormError("");
                setSelectedMaterial(opt);
                setMaterialQuery(opt.name);
                setMaterialUnit(opt.unit);
                setForm((prev) => ({ ...prev, materialId: opt.id }));
              }}
              onUnitChange={(nextUnit) => {
                setFormError("");
                setMaterialUnit(nextUnit);
              }}
            />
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
              const materialName = material?.name || item.materialId;
              const unitText = material?.unit ? ` ${material.unit}` : "";

              return (
                <li key={item.id} className="kiriman-item-row">
                  <span className="kiriman-time-badge">{item.time.replace(":", ".")}</span>

                  <div className="kiriman-item-info">
                    <strong>{materialName} · +{formatNumber(item.quantity)}{unitText}</strong>
                    <span>Dari {item.source}</span>
                  </div>

                  <div className="kiriman-item-actions">
                    <button type="button" className="kiriman-btn-outline" onClick={() => startEdit(item)}>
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