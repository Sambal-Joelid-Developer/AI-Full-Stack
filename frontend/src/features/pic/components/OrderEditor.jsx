import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { AlertCircle, Plus, Trash2, X } from "lucide-react";
import { ORDER_TYPES, PAYMENT_METHODS, PRODUCTS } from "../../../data/closingData";
import { getStoreMenuItems } from "../../../services/closingService";
import { formatRupiah, toNumber } from "../../../utils/closingCalculations";
import { NumberInput, RupiahInput } from "./ClosingFields";

const DEFAULT_ORDER_KEYWORDS = ["ayam", "nasi putih"];

const normalize = (value = "") => value.trim().toLowerCase();

function getItemPrice(item) {
  const raw = item?.price ?? item?.price_idr ?? 0;
  const num = Number(raw);
  return Number.isFinite(num) && num > 0 ? Math.round(num) : 0;
}

function sumSubtotals(items) {
  const total = items.reduce((sum, item) => sum + toNumber(item.subtotal), 0);
  return total > 0 ? String(Math.round(total)) : "";
}

function deriveLegacyCounts(items) {
  const counts = { lele: "0", ayam: "0", bandeng: "0", nasi: "0" };
  for (const item of items) {
    const qty = toNumber(item.qty);
    if (!qty) continue;
    const lower = normalize(item.name);
    if (lower.includes("lele")) counts.lele = String(toNumber(counts.lele) + qty);
    else if (lower.includes("ayam")) counts.ayam = String(toNumber(counts.ayam) + qty);
    else if (lower.includes("bandeng")) counts.bandeng = String(toNumber(counts.bandeng) + qty);
    else if (lower.includes("nasi")) counts.nasi = String(toNumber(counts.nasi) + qty);
  }
  return counts;
}

function pickDefaultOrderItems(menuItems) {
  const picked = [];
  const usedIds = new Set();

  for (const keyword of DEFAULT_ORDER_KEYWORDS) {
    let match = menuItems.find((item) => (
      !usedIds.has(String(item.id)) && normalize(item.name).includes(keyword)
    ));
    if (!match && keyword === "nasi putih") {
      match = menuItems.find((item) => (
        !usedIds.has(String(item.id)) && normalize(item.name).includes("nasi")
      ));
    }
    if (match) {
      usedIds.add(String(match.id));
      picked.push(match);
    }
  }

  for (const item of menuItems) {
    if (picked.length >= 2) break;
    if (!usedIds.has(String(item.id))) {
      usedIds.add(String(item.id));
      picked.push(item);
    }
  }

  return picked.slice(0, 2).map((item) => ({
    id: `menu-${item.id}`,
    menuItemId: String(item.id),
    name: item.name,
    unitPrice: getItemPrice(item),
    qty: "",
    subtotal: "",
  }));
}

function hydrateLegacyOrderItems(editor, menuItems) {
  const items = [];
  for (const { key, label } of PRODUCTS) {
    const qty = toNumber(editor[key]);
    if (qty <= 0) continue;

    const matched = menuItems.find((m) => normalize(m.name).includes(key));
    const unitPrice = getItemPrice(matched);
    items.push({
      id: matched ? `menu-${matched.id}` : `legacy-${key}`,
      menuItemId: matched ? String(matched.id) : null,
      name: matched ? matched.name : label,
      unitPrice,
      qty: String(qty),
      subtotal: unitPrice > 0 ? String(Math.round(qty * unitPrice)) : "",
    });
  }
  return items;
}

function getFallbackItems(editor) {
  if (editor.id) {
    const existing = hydrateLegacyOrderItems(editor, []);
    if (existing.length > 0) return existing;
  }
  return [
    { id: "legacy-ayam", menuItemId: null, name: "Ayam", unitPrice: 0, qty: "", subtotal: "" },
    { id: "legacy-nasi", menuItemId: null, name: "Nasi", unitPrice: 0, qty: "", subtotal: "" },
  ];
}

function isItemInOrder(menuItem, items) {
  const targetName = normalize(menuItem.name);
  return items.some((row) => (
    (row.menuItemId && row.menuItemId === String(menuItem.id))
    || row.id === `menu-${menuItem.id}`
    || normalize(row.name) === targetName
  ));
}

function matchesQuery(item, q) {
  if (!q) return true;
  return (
    item.name.toLowerCase().includes(q)
    || (item.category || "").toLowerCase().includes(q)
  );
}

export default function OrderEditor({ editor, error, onChange, onClose, onSave }) {
  const [menuItems, setMenuItems] = useState([]);
  const [menuStatus, setMenuStatus] = useState("loading");
  const [menuError, setMenuError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [pickerOpen, setPickerOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const searchBoxRef = useRef(null);

  const items = useMemo(
    () => (Array.isArray(editor.items) ? editor.items : getFallbackItems(editor)),
    [editor],
  );

  const initItemsFromMenu = useEffectEvent((loadedMenu) => {
    if (Array.isArray(editor.items)) return;

    const initialItems = editor.id
      ? hydrateLegacyOrderItems(editor, loadedMenu)
      : pickDefaultOrderItems(loadedMenu);

    if (initialItems.length === 0) return;

    if (editor.id) {
      // Pertahankan total lama saat membuka pesanan yang dibuat sebelum fitur ini.
      onChange({ items: initialItems });
    } else {
      onChange({
        items: initialItems,
        amount: sumSubtotals(initialItems),
        ...deriveLegacyCounts(initialItems),
      });
    }
  });

  useEffect(() => {
    const controller = new AbortController();

    getStoreMenuItems({ signal: controller.signal })
      .then((data) => {
        setMenuItems(data);
        setMenuError("");
        setMenuStatus("ready");
        initItemsFromMenu(data);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setMenuError(err.message || "Gagal memuat menu cabang.");
        setMenuStatus("error");
      });

    return () => controller.abort();
  }, [reloadKey]);

  useEffect(() => {
    if (!dropdownOpen || !pickerOpen) return undefined;

    function handleOutsideClick(event) {
      if (searchBoxRef.current && !searchBoxRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [dropdownOpen, pickerOpen]);

  const normalizedQuery = normalize(query);

  const availableMatches = useMemo(() => (
    menuItems.filter((item) => !isItemInOrder(item, items) && matchesQuery(item, normalizedQuery))
  ), [menuItems, items, normalizedQuery]);

  const alreadyInOrderMatch = useMemo(() => {
    if (!normalizedQuery) return null;
    return menuItems.find((item) => (
      isItemInOrder(item, items)
      && (
        normalize(item.name) === normalizedQuery
        || (availableMatches.length === 0 && matchesQuery(item, normalizedQuery))
      )
    )) || null;
  }, [menuItems, items, normalizedQuery, availableMatches.length]);

  const isCustomCandidate = (
    pickerOpen
    && !alreadyInOrderMatch
    && normalizedQuery.length >= 2
    && (menuStatus === "error" || (menuStatus === "ready" && availableMatches.length === 0))
  );

  function commitItems(nextItems) {
    onChange({
      items: nextItems,
      amount: sumSubtotals(nextItems),
      ...deriveLegacyCounts(nextItems),
    });
  }

  function updateItemQty(id, qty) {
    const nextItems = items.map((item) => {
      if (item.id !== id) return item;
      const numQty = toNumber(qty);
      const nextSubtotal = item.unitPrice > 0
        ? (numQty > 0 ? String(Math.round(numQty * item.unitPrice)) : "")
        : item.subtotal;
      return { ...item, qty, subtotal: nextSubtotal };
    });
    commitItems(nextItems);
  }

  function updateItemSubtotal(id, subtotal) {
    const nextItems = items.map((item) => (
      item.id === id ? { ...item, subtotal } : item
    ));
    commitItems(nextItems);
  }

  function removeItem(id) {
    commitItems(items.filter((item) => item.id !== id));
  }

  function addMenuItem(menuItem) {
    const unitPrice = getItemPrice(menuItem);
    const nextItems = [
      ...items,
      {
        id: `menu-${menuItem.id}`,
        menuItemId: String(menuItem.id),
        name: menuItem.name,
        unitPrice,
        qty: "1",
        subtotal: unitPrice > 0 ? String(unitPrice) : "",
      },
    ];
    commitItems(nextItems);
    setQuery("");
    setPickerOpen(false);
    setDropdownOpen(false);
  }

  function addCustomItem() {
    const name = query.trim();
    if (!name) return;
    const slug = normalize(name).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const id = `tambahan-${slug}`;
    if (items.some((item) => item.id === id || normalize(item.name) === normalize(name))) return;

    commitItems([
      ...items,
      { id, menuItemId: null, name, unitPrice: 0, qty: "1", subtotal: "" },
    ]);
    setQuery("");
    setPickerOpen(false);
    setDropdownOpen(false);
  }

  function retryMenu() {
    setMenuStatus("loading");
    setMenuError("");
    setReloadKey((k) => k + 1);
  }

  return (
    <form className="pic-editor" onSubmit={onSave} noValidate>
      <div className="pic-editor-heading">
        <h3>
          {editor.id
            ? "Ubah pesanan"
            : "Tambah pesanan manual"}
        </h3>

        <button
          type="button"
          className="pic-icon-button"
          aria-label="Tutup form"
          onClick={onClose}
        >
          <X size={20} />
        </button>
      </div>

      {/* Info pelanggan & jenis pesanan */}
      <div className="pic-form-grid">
        <label>
          Nama pelanggan

          <input
            className="pic-input"
            value={editor.customer}
            onChange={(event) => onChange("customer", event.target.value)}
          />
        </label>

        <label>
          Jenis pesanan

          <select
            className="pic-input"
            value={editor.type}
            onChange={(event) => onChange("type", event.target.value)}
          >
            {ORDER_TYPES.map((type) => (
              <option key={type}>{type}</option>
            ))}
          </select>
        </label>
      </div>

      {/* Daftar item pesanan dinamis */}
      <div className="mt-4 space-y-2.5">
        <div className="text-xs font-bold text-stone-700">Menu yang dipesan</div>

        {items.length === 0 ? (
          <p className="rounded-lg border border-dashed border-stone-300 px-3 py-4 text-center text-xs text-stone-500">
            Belum ada menu dipilih. Klik <strong>Tambah menu lain</strong> di bawah.
          </p>
        ) : (
          <div className="space-y-2">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center gap-2 rounded-lg border border-stone-200 bg-white px-3 py-2.5 sm:flex-nowrap"
              >
                <div className="flex w-full min-w-0 items-center justify-between gap-2 sm:w-auto sm:flex-1 sm:justify-start">
                  <div className="min-w-0">
                    <div className="break-words text-sm font-bold leading-snug text-stone-800">
                      {item.name}
                    </div>
                    {item.unitPrice > 0 && (
                      <div className="text-[11px] text-stone-500">
                        {formatRupiah(item.unitPrice)} / porsi
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    className="buka-remove-custom shrink-0"
                    aria-label={`Hapus ${item.name} dari pesanan`}
                    onClick={() => removeItem(item.id)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                <div className="flex w-full items-center gap-2 sm:w-auto">
                  <div className="w-20 shrink-0">
                    <NumberInput
                      value={item.qty}
                      label={`Jumlah ${item.name}`}
                      onChange={(value) => updateItemQty(item.id, value)}
                    />
                  </div>

                  <div className="pic-stock-input flex-1 sm:w-36 sm:flex-none">
                    <span>Rp</span>
                    <RupiahInput
                      value={item.subtotal}
                      label={`Total harga ${item.name}`}
                      onChange={(value) => updateItemSubtotal(item.id, value)}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Tombol & dropdown popup tambah menu lain */}
        <div className="pt-1">
          {!pickerOpen ? (
            <button
              type="button"
              className="buka-add-material-btn"
              onClick={() => {
                setPickerOpen(true);
                setDropdownOpen(true);
              }}
            >
              <Plus size={15} strokeWidth={2.75} />
              Tambah menu lain
            </button>
          ) : (
            <div className="space-y-2">
              {menuStatus === "error" && (
                <div
                  className="flex flex-wrap items-center gap-2 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-700"
                  role="alert"
                >
                  <AlertCircle size={15} className="shrink-0" />
                  <span>Gagal memuat menu: {menuError}</span>
                  <button type="button" className="ml-auto font-bold underline" onClick={retryMenu}>
                    Coba lagi
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative w-full sm:w-72 sm:shrink-0" ref={searchBoxRef}>
                  <input
                    type="text"
                    role="combobox"
                    aria-expanded={dropdownOpen && menuStatus === "ready" && availableMatches.length > 0}
                    aria-controls="order-menu-suggestions"
                    aria-label="Cari menu untuk ditambahkan"
                    placeholder={
                      menuStatus === "loading"
                        ? "Memuat daftar menu..."
                        : "Cari menu (mis. Lele, Tahu)"
                    }
                    value={query}
                    autoComplete="off"
                    autoFocus
                    onFocus={() => setDropdownOpen(true)}
                    onKeyDown={(event) => {
                      if (event.key === "Escape") setDropdownOpen(false);
                      if (event.key === "Enter") {
                        event.preventDefault();
                        if (isCustomCandidate) addCustomItem();
                        else if (availableMatches.length === 1) addMenuItem(availableMatches[0]);
                      }
                    }}
                    onChange={(event) => {
                      setQuery(event.target.value);
                      setDropdownOpen(true);
                    }}
                    className="kiriman-input w-full"
                  />

                  {dropdownOpen && menuStatus === "ready" && availableMatches.length > 0 && (
                    <ul
                      id="order-menu-suggestions"
                      role="listbox"
                      aria-label="Saran menu cabang"
                      className="absolute left-0 top-full z-20 mt-1 max-h-56 w-full overflow-y-auto rounded-lg border border-stone-300 bg-white p-1 shadow-lg"
                    >
                      {availableMatches.map((item) => {
                        const price = getItemPrice(item);
                        return (
                          <li key={item.id} role="option" aria-selected="false">
                            <button
                              type="button"
                              className="flex w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-left text-sm hover:bg-emerald-50"
                              onMouseDown={(event) => event.preventDefault()}
                              onClick={() => addMenuItem(item)}
                            >
                              <span className="min-w-0 leading-snug text-stone-800">
                                <strong className="break-words">{item.name}</strong>
                                {item.available === false && (
                                  <span className="ml-1.5 inline-block rounded bg-stone-200 px-1.5 py-0.5 text-[10px] font-semibold text-stone-600">
                                    Habis
                                  </span>
                                )}
                              </span>
                              {price > 0 && (
                                <span className="shrink-0 rounded bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                                  {formatRupiah(price)}
                                </span>
                              )}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>

                {isCustomCandidate && (
                  <button
                    type="button"
                    className="kiriman-add-btn shrink-0"
                    onClick={addCustomItem}
                  >
                    Tambah “{query.trim()}”
                  </button>
                )}

                <button
                  type="button"
                  className="kiriman-cancel-edit shrink-0"
                  onClick={() => {
                    setPickerOpen(false);
                    setDropdownOpen(false);
                    setQuery("");
                  }}
                >
                  Batal
                </button>
              </div>

              {alreadyInOrderMatch && (
                <p className="flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900" role="alert">
                  <AlertCircle size={14} className="shrink-0" />
                  <span>
                    “{query.trim()}” sudah ada di pesanan ini. Ubah jumlahnya langsung pada baris di atas.
                  </span>
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Metode & total pembayaran */}
      <div className="pic-form-grid mt-4">
        <label>
          Metode pembayaran

          <select
            className="pic-input"
            value={editor.payment}
            onChange={(event) => onChange("payment", event.target.value)}
          >
            {PAYMENT_METHODS.map((method) => (
              <option key={method}>{method}</option>
            ))}
          </select>
        </label>

        <label>
          Total pembayaran (Rp)

          <RupiahInput
            value={editor.amount}
            label="Total pembayaran"
            onChange={(value) => onChange("amount", value)}
          />
        </label>
      </div>

      {error && <p className="kirim-warning-text mb-3" role="alert">{error}</p>}

      <button
        type="submit"
        className="pic-button pic-button-green"
      >
        Simpan pesanan
      </button>
    </form>
  );
}