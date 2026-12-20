import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { AlertCircle, Info, Plus, RotateCcw, Trash2 } from "lucide-react";
import { NumberInput, ReportFields } from "../components/ClosingFields";
import ReportStep from "../components/ReportStep";
import { createStock } from "../../../data/closingData";
import usePicReport from "../../../hooks/usePicReport";
import useToday from "../../../hooks/useToday";
import { getStoreMenuItems } from "../../../services/closingService";
import { formatNumber, isBlank, toNumber } from "../../../utils/closingCalculations";
import { shiftDate } from "../../../utils/reportDate";

const MAX_DAYS_BACK = 30;
const DATE_DELAY = 600;
const LEGACY_DEFAULT_IDS = new Set(["lele", "ayam", "bandeng", "beras"]);
const PREFERRED_DEFAULTS = ["lele", "ayam", "bandeng", "nasi putih"];
const UNIT_OPTIONS = [
  "ekor",
  "potong",
  "kg",
  "gram",
  "liter",
  "porsi",
  "pcs",
  "ikat",
  "bungkus",
];

const normalize = (value = "") => value.trim().toLowerCase();

function inferUnit(name = "", category = "") {
  const lowerName = name.toLowerCase();
  const lowerCat = category.toLowerCase();

  if (/(lele|nila|bandeng|peda|ikan)/.test(lowerName)) return "ekor";
  if (lowerName.includes("ayam")) return "potong";
  if (lowerName.includes("beras")) return "kg";
  if (/(tahu|tempe|telur|ceker)/.test(lowerName)) return "pcs";
  if (lowerCat === "nasi" || lowerCat === "sayur" || lowerName.includes("nasi")) return "porsi";
  return "porsi";
}

function toStockRow(item, unitOverride, initial = "") {
  return {
    ...createStock({
      id: `menu-${item.id}`,
      name: item.name,
      unit: unitOverride || inferUnit(item.name, item.category),
    }),
    initial,
    menuItemId: String(item.id),
    category: item.category || "",
    isCustom: false,
  };
}

function pickDefaultMenuStocks(menuItems, count = 4) {
  const picked = [];
  const usedIds = new Set();

  for (const keyword of PREFERRED_DEFAULTS) {
    const match = menuItems.find((item) => (
      !usedIds.has(String(item.id))
      && item.name.toLowerCase().includes(keyword)
    ));
    if (match) {
      usedIds.add(String(match.id));
      picked.push(match);
    }
  }

  for (const item of menuItems) {
    if (picked.length >= count) break;
    if (!usedIds.has(String(item.id))) {
      usedIds.add(String(item.id));
      picked.push(item);
    }
  }

  return picked.slice(0, count).map((item) => toStockRow(item));
}

function isItemInStocks(menuItem, stocks) {
  const targetName = normalize(menuItem.name);
  return stocks.some((stock) => (
    (stock.menuItemId && stock.menuItemId === String(menuItem.id))
    || stock.id === `menu-${menuItem.id}`
    || normalize(stock.name) === targetName
  ));
}

function matchesQuery(item, q) {
  if (!q) return true;
  return (
    item.name.toLowerCase().includes(q)
    || (item.category || "").toLowerCase().includes(q)
  );
}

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

function AddMaterial({ stocks, menuItems, menuStatus, menuError, onRetryMenu, onAdd }) {
  const [form, setForm] = useState(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [error, setError] = useState("");
  const searchBoxRef = useRef(null);

  const normalizedQuery = normalize(form?.query || "");
  const selectedItem = form?.selectedItem || null;

  const availableMatches = useMemo(() => (
    menuItems.filter((item) => !isItemInStocks(item, stocks) && matchesQuery(item, normalizedQuery))
  ), [menuItems, stocks, normalizedQuery]);

  const alreadyInTableMatch = useMemo(() => {
    if (!normalizedQuery || selectedItem) return null;
    return menuItems.find((item) => (
      isItemInStocks(item, stocks)
      && (
        normalize(item.name) === normalizedQuery
        || (availableMatches.length === 0 && matchesQuery(item, normalizedQuery))
      )
    )) || null;
  }, [menuItems, stocks, normalizedQuery, selectedItem, availableMatches.length]);

  const isCustomReportOnly = (
    Boolean(form)
    && menuStatus === "ready"
    && !selectedItem
    && !alreadyInTableMatch
    && normalizedQuery.length >= 2
    && availableMatches.length === 0
  );

  // Tutup dropdown saat klik di luar kotak pencarian.
  useEffect(() => {
    if (!dropdownOpen || !form) return undefined;

    function handleOutsideClick(event) {
      if (searchBoxRef.current && !searchBoxRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [dropdownOpen, form]);

  function close() {
    setForm(null);
    setDropdownOpen(false);
    setError("");
  }

  function selectMenuItem(item) {
    setForm((prev) => ({
      ...prev,
      query: item.name,
      unit: inferUnit(item.name, item.category),
      selectedItem: item,
    }));
    setDropdownOpen(false);
    setError("");
  }

  function handleSubmit(event) {
    event.preventDefault();
    const name = (form?.query || "").trim();
    const unit = form?.unit || "porsi";

    if (!name) return setError("Nama bahan belum diisi.");

    if (alreadyInTableMatch) {
      return setError(`${alreadyInTableMatch.name} sudah ada di daftar. Ubah stok awalnya di baris tersebut.`);
    }

    // Jika user mengetik nama persis dari menu tanpa mengklik saran, tetap tautkan ke ID database.
    const exactMatch = selectedItem || menuItems.find((item) => (
      !isItemInStocks(item, stocks) && normalize(item.name) === normalize(name)
    ));

    if (exactMatch) {
      onAdd(toStockRow(exactMatch, unit, form.initial));
      return close();
    }

    const slug = normalize(name).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const id = `tambahan-${slug}`;
    const isTaken = stocks.some((stock) => (
      stock.id === id || normalize(stock.name) === normalize(name)
    ));

    if (isTaken) return setError(`${name} sudah ada di daftar.`);

    if (isCustomReportOnly || menuStatus === "error") {
      onAdd({
        ...createStock({ id, name, unit }),
        initial: form.initial,
        menuItemId: null,
        isCustom: true,
      });
      return close();
    }

    setDropdownOpen(true);
    return setError("Pilih salah satu bahan dari saran menu di atas.");
  }

  if (!form) {
    return (
      <button
        type="button"
        className="buka-add-material-btn"
        onClick={() => {
          setForm({ query: "", unit: "porsi", initial: "", selectedItem: null });
          setDropdownOpen(true);
        }}
      >
        <Plus size={15} strokeWidth={2.75} />
        Tambah bahan lain
      </button>
    );
  }

  return (
    <div className="space-y-2">
      {menuStatus === "error" && (
        <div
          className="flex flex-wrap items-center gap-2 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-700"
          role="alert"
        >
          <AlertCircle size={15} className="shrink-0" />
          <span>Gagal memuat daftar menu: {menuError}</span>
          <button type="button" className="ml-auto font-bold underline" onClick={onRetryMenu}>
            Coba lagi
          </button>
        </div>
      )}

      <form className="flex flex-wrap items-center gap-2" onSubmit={handleSubmit}>
        {/* Penuh di HP (<640px); dikunci 288px di tablet/desktop supaya tidak melebar */}
        <div className="relative w-full sm:w-72 sm:shrink-0" ref={searchBoxRef}>
          <input
            type="text"
            role="combobox"
            aria-expanded={dropdownOpen && menuStatus === "ready" && availableMatches.length > 0}
            aria-controls="menu-material-suggestions"
            aria-label="Cari bahan dari menu"
            placeholder={
              menuStatus === "loading"
                ? "Memuat daftar menu..."
                : "Cari menu (mis. Nila, Tahu)"
            }
            value={form.query}
            autoComplete="off"
            onFocus={() => setDropdownOpen(true)}
            onKeyDown={(event) => {
              if (event.key === "Escape") setDropdownOpen(false);
            }}
            onChange={(event) => {
              const nextQuery = event.target.value;
              setError("");
              setDropdownOpen(true);
              setForm((prev) => ({
                ...prev,
                query: nextQuery,
                selectedItem:
                  prev.selectedItem && nextQuery === prev.selectedItem.name
                    ? prev.selectedItem
                    : null,
              }));
            }}
            className="kiriman-input w-full"
          />

          {dropdownOpen && !selectedItem && menuStatus === "ready" && availableMatches.length > 0 && (
            <ul
              id="menu-material-suggestions"
              role="listbox"
              aria-label="Saran menu cabang"
              className="absolute left-0 top-full z-20 mt-1 max-h-56 w-full overflow-y-auto rounded-lg border border-stone-300 bg-white p-1 shadow-lg"
            >
              {availableMatches.map((item) => (
                <li key={item.id} role="option" aria-selected="false">
                  <button
                    type="button"
                    className="flex w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-left text-sm hover:bg-emerald-50"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => selectMenuItem(item)}
                  >
                    <span className="min-w-0 leading-snug text-stone-800">
                      <strong className="break-words">{item.name}</strong>
                      {item.available === false && (
                        <span className="ml-1.5 inline-block rounded bg-stone-200 px-1.5 py-0.5 text-[10px] font-semibold text-stone-600">
                          Habis
                        </span>
                      )}
                    </span>
                    <span className="shrink-0 rounded bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                      {inferUnit(item.name, item.category)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Wrapper lebar tetap supaya tidak tertimpa width: 100% bawaan .kiriman-input */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="w-20 shrink-0">
            <NumberInput
              label="Stok awal bahan tambahan"
              step="any"
              className="kiriman-input"
              value={form.initial}
              onChange={(initial) => setForm((prev) => ({ ...prev, initial }))}
            />
          </div>

          <div className="w-28 shrink-0">
            <select
              aria-label="Satuan bahan tambahan"
              className="kiriman-input"
              value={form.unit}
              onChange={(event) => setForm((prev) => ({ ...prev, unit: event.target.value }))}
            >
              {UNIT_OPTIONS.map((unit) => (
                <option key={unit} value={unit}>{unit}</option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            className="kiriman-add-btn shrink-0"
            disabled={Boolean(alreadyInTableMatch)}
          >
            Tambah
          </button>

          <button type="button" className="kiriman-cancel-edit shrink-0" onClick={close}>
            Batal
          </button>
        </div>

        {alreadyInTableMatch && (
          <p className="flex w-full items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900" role="alert">
            <AlertCircle size={14} className="shrink-0" />
            <span>
              “{form.query.trim()}” sudah terwakili oleh <strong>{alreadyInTableMatch.name}</strong> di tabel atas.
            </span>
          </p>
        )}

        {isCustomReportOnly && (
          <p className="flex w-full items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
            <Info size={14} className="shrink-0" />
            <span>
              “{form.query.trim()}” tidak ada di daftar menu cabang — ditambahkan hanya ke laporan ini.
            </span>
          </p>
        )}

        {error && <p className="kirim-warning-text w-full" role="alert">{error}</p>}
      </form>
    </div>
  );
}

function OpeningForm() {
  const { draft, reportDate, yesterdayStocks = {}, updateSection, applyDefault } = usePicReport();
  const { opening, stocks, stockDeliveries } = draft;

  const [menuItems, setMenuItems] = useState([]);
  const [menuStatus, setMenuStatus] = useState("loading");
  const [menuError, setMenuError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [lastRemoved, setLastRemoved] = useState(null);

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

  const isUntouchedLegacy = (
    stocks.length > 0
    && stockDeliveries.length === 0
    && stocks.every((stock) => (
      LEGACY_DEFAULT_IDS.has(stock.id)
      && !stock.menuItemId
      && isBlank(stock.initial)
      && isBlank(stock.note)
    ))
  );

  const applyDefaultMenuStocks = useEffectEvent((items) => {
    const initialFour = pickDefaultMenuStocks(items, 4);
    if (initialFour.length > 0) {
      applyDefault("stocks", initialFour);
    }
  });

  // Ganti 4 baris default bawaan sekali saja ketika laporan belum terisi.
  useEffect(() => {
    if (menuStatus !== "ready" || menuItems.length === 0 || !isUntouchedLegacy) return;
    applyDefaultMenuStocks(menuItems);
  }, [menuStatus, menuItems, reportDate, isUntouchedLegacy]);

  function retryMenu() {
    setMenuStatus("loading");
    setMenuError("");
    setReloadKey((k) => k + 1);
  }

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

  // Semua bahan boleh dihapus dari frontend (tidak menghapus dari database),
  // kecuali yang sudah punya catatan kiriman agar halaman Kiriman tidak menggantung.
  const hasDelivery = (id) => stockDeliveries.some(({ materialId }) => materialId === id);

  function removeStock(stockToRemove) {
    const index = stocks.findIndex(({ id }) => id === stockToRemove.id);
    if (index === -1 || hasDelivery(stockToRemove.id)) return;

    updateSection("stocks", stocks.filter(({ id }) => id !== stockToRemove.id));
    setLastRemoved({ stock: stockToRemove, index, reportDate });
  }

  function undoRemove() {
    if (!lastRemoved || lastRemoved.reportDate !== reportDate) return;
    if (stocks.some(({ id }) => id === lastRemoved.stock.id)) {
      setLastRemoved(null);
      return;
    }

    const restored = [...stocks];
    restored.splice(Math.min(lastRemoved.index, restored.length), 0, lastRemoved.stock);
    updateSection("stocks", restored);
    setLastRemoved(null);
  }

  const activeUndo = lastRemoved?.reportDate === reportDate ? lastRemoved : null;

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

        {activeUndo && (
          <div
            role="status"
            className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900"
          >
            <span>
              <strong>{activeUndo.stock.name}</strong> dihapus dari daftar laporan ini (tidak dihapus dari database).
            </span>
            <button
              type="button"
              className="ml-auto inline-flex items-center gap-1 rounded border border-emerald-300 bg-white px-2.5 py-1 font-bold text-emerald-800 hover:bg-emerald-100"
              onClick={undoRemove}
            >
              <RotateCcw size={13} />
              Urungkan
            </button>
          </div>
        )}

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
              {stocks.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-sm text-stone-500">
                    Daftar bahan kosong. Klik <strong>Tambah bahan lain</strong> untuk memilih dari menu cabang.
                  </td>
                </tr>
              ) : (
                stocks.map((stock) => {
                  const lockedByDelivery = hasDelivery(stock.id);
                  return (
                    <tr key={stock.id}>
                      <td className="buka-material-cell">
                        <div className="inline-flex items-center gap-1.5">
                          <strong>{stock.name}</strong>
                          <button
                            type="button"
                            className="buka-remove-custom disabled:cursor-not-allowed disabled:opacity-35"
                            disabled={lockedByDelivery}
                            title={
                              lockedByDelivery
                                ? "Tidak bisa dihapus karena sudah ada catatan kiriman hari ini"
                                : `Hapus ${stock.name} dari daftar laporan`
                            }
                            aria-label={`Hapus ${stock.name}`}
                            onClick={() => removeStock(stock)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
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
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="buka-add-material-area">
          <AddMaterial
            stocks={stocks}
            menuItems={menuItems}
            menuStatus={menuStatus}
            menuError={menuError}
            onRetryMenu={retryMenu}
            onAdd={(stock) => {
              updateSection("stocks", [...stocks, stock]);
              setLastRemoved(null);
            }}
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