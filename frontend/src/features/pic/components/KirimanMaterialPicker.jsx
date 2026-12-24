import { useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, Info } from "lucide-react";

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

export function inferUnit(name = "", category = "") {
  const lowerName = name.toLowerCase();
  const lowerCat = category.toLowerCase();

  if (/(lele|nila|bandeng|peda|ikan)/.test(lowerName)) return "ekor";
  if (lowerName.includes("ayam")) return "potong";
  if (lowerName.includes("beras")) return "kg";
  if (/(tahu|tempe|telur|ceker)/.test(lowerName)) return "pcs";
  if (lowerCat === "nasi" || lowerCat === "sayur" || lowerName.includes("nasi")) return "porsi";
  return "porsi";
}

export function buildMaterialOptions(stocks, menuItems) {
  const options = stocks.map((stock) => ({
    key: `stock-${stock.id}`,
    id: stock.id,
    menuItemId: stock.menuItemId ? String(stock.menuItemId) : null,
    name: stock.name,
    category: stock.category || "",
    unit: stock.unit || "porsi",
    available: true,
    inStocks: true,
    isCustom: Boolean(stock.isCustom),
  }));

  for (const item of menuItems) {
    const targetName = normalize(item.name);
    const matchedStock = options.find((opt) => (
      (opt.menuItemId && opt.menuItemId === String(item.id))
      || opt.id === `menu-${item.id}`
      || normalize(opt.name) === targetName
    ));

    if (matchedStock) {
      matchedStock.available = item.available !== false;
      continue;
    }

    options.push({
      key: `menu-${item.id}`,
      id: `menu-${item.id}`,
      menuItemId: String(item.id),
      name: item.name,
      category: item.category || "",
      unit: inferUnit(item.name, item.category),
      available: item.available !== false,
      inStocks: false,
      isCustom: false,
    });
  }

  return options;
}

export default function KirimanMaterialPicker({
  options,
  query,
  selected,
  unit,
  disabled = false,
  menuStatus,
  menuError,
  onRetryMenu,
  onQueryChange,
  onSelect,
  onUnitChange,
}) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const boxRef = useRef(null);

  const normalizedQuery = normalize(query);

  const matches = useMemo(() => (
    options.filter((opt) => (
      !normalizedQuery
      || opt.name.toLowerCase().includes(normalizedQuery)
      || opt.category.toLowerCase().includes(normalizedQuery)
    ))
  ), [options, normalizedQuery]);

  const exactMatch = useMemo(() => (
    options.find((opt) => normalize(opt.name) === normalizedQuery) || null
  ), [options, normalizedQuery]);

  // Munculkan pilihan satuan hanya jika bahannya baru (belum ada di draft.stocks).
  const isNewMaterial = Boolean(
    (selected && !selected.inStocks)
    || (!selected && !exactMatch && normalizedQuery.length >= 2),
  );

  // Tutup dropdown saat klik di luar kotak pencarian.
  useEffect(() => {
    if (!dropdownOpen) return undefined;

    function handleOutsideClick(event) {
      if (boxRef.current && !boxRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [dropdownOpen]);

  return (
    <div className="space-y-1.5" ref={boxRef}>
      <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
        <div className="relative w-full min-w-0 flex-1">
          <input
            id="kiriman-material"
            type="text"
            role="combobox"
            disabled={disabled}
            aria-expanded={dropdownOpen && matches.length > 0}
            aria-controls="kiriman-material-suggestions"
            aria-label="Cari bahan kiriman"
            placeholder={
              menuStatus === "loading" && options.length === 0
                ? "Memuat daftar menu..."
                : "Cari bahan (mis. Lele, Nila)"
            }
            value={query}
            autoComplete="off"
            onFocus={() => setDropdownOpen(true)}
            onKeyDown={(event) => {
              if (event.key === "Escape") setDropdownOpen(false);
            }}
            onChange={(event) => {
              onQueryChange(event.target.value);
              setDropdownOpen(true);
            }}
            className="kiriman-input w-full"
          />

          {dropdownOpen && !disabled && matches.length > 0 && (
            <ul
              id="kiriman-material-suggestions"
              role="listbox"
              aria-label="Saran bahan kiriman"
              className="absolute left-0 top-full z-20 mt-1 max-h-56 w-full min-w-[240px] overflow-y-auto rounded-lg border border-stone-300 bg-white p-1 shadow-lg"
            >
              {matches.map((opt) => (
                <li key={opt.key} role="option" aria-selected={selected?.id === opt.id}>
                  <button
                    type="button"
                    className="flex w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-left text-sm hover:bg-emerald-50"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => {
                      onSelect(opt);
                      setDropdownOpen(false);
                    }}
                  >
                    <span className="min-w-0 leading-snug text-stone-800">
                      <strong className="break-words">{opt.name}</strong>
                      {opt.inStocks && (
                        <span className="ml-1.5 inline-block rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                          Di stok
                        </span>
                      )}
                      {opt.available === false && (
                        <span className="ml-1.5 inline-block rounded bg-stone-200 px-1.5 py-0.5 text-[10px] font-semibold text-stone-600">
                          Habis
                        </span>
                      )}
                    </span>
                    <span className="shrink-0 rounded bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                      {opt.unit}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {isNewMaterial && (
          <div className="w-28 shrink-0">
            <select
              aria-label="Satuan bahan kiriman"
              className="kiriman-input w-full"
              disabled={disabled}
              value={unit}
              onChange={(event) => onUnitChange(event.target.value)}
            >
              {UNIT_OPTIONS.map((itemUnit) => (
                <option key={itemUnit} value={itemUnit}>{itemUnit}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {menuStatus === "error" && (
        <div
          className="flex flex-wrap items-center gap-1.5 rounded-lg border border-red-300 bg-red-50 px-2.5 py-1.5 text-[11px] text-red-700"
          role="alert"
        >
          <AlertCircle size={13} className="shrink-0" />
          <span>Menu DB gagal dimuat ({menuError}).</span>
          <button type="button" className="ml-auto font-bold underline" onClick={onRetryMenu}>
            Coba lagi
          </button>
        </div>
      )}

      {isNewMaterial && !selected && (
        <p className="flex items-center gap-1 text-[11px] text-emerald-800">
          <Info size={12} className="shrink-0" />
          <span>Bahan baru akan ikut ditambahkan ke daftar stok laporan hari ini.</span>
        </p>
      )}
    </div>
  );
}