import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { EMPTY_ORDER, PRODUCTS } from "../../../data/closingData";
import { calculateOrderTotals, formatRupiah, isBlank, sumBy, toNumber } from "../../../utils/closingCalculations";
import { SectionCard } from "./ClosingFields";
import OrderEditor from "./OrderEditor";

// Ringkasan isi pesanan untuk tampilan HP, contoh "2 lele, 2 nasi". Sama dengan format di halaman Admin.
function describeItems(order) {
  const items = PRODUCTS
    .filter(({ key }) => toNumber(order[key]) > 0)
    .map(({ key, label }) => `${order[key]} ${label.toLowerCase()}`);
  return items.length ? items.join(", ") : "Tanpa menu";
}

// Pesannya sama gayanya dengan form Kiriman, jadi tidak bergantung pada pesan bawaan browser.
function getOrderError({ customer, amount }) {
  if (!customer.trim()) return "Nama pelanggan belum diisi.";
  if (isBlank(amount)) return "Total pembayaran belum diisi.";
  return "";
}

export default function OrdersSection({ orders, onChange }) {
  const [editor, setEditor] = useState(null);
  const [editorError, setEditorError] = useState("");

  const totals = calculateOrderTotals(orders);
  const income = sumBy(orders, "amount");

  function updateEditor(field, value) {
    setEditor((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function openEditor(order) {
    setEditor(order);
    setEditorError("");
  }

  function removeOrder(id) {
    onChange(orders.filter((order) => order.id !== id));
    if (editor?.id === id) openEditor(null);
  }

  function saveOrder(event) {
    event.preventDefault();

    const error = getOrderError(editor);
    if (error) {
      setEditorError(error);
      return;
    }

    const order = {
      ...editor,
      customer: editor.customer.trim(),
      amount: toNumber(editor.amount),
    };

    // Konversi jumlah setiap produk menjadi angka.
    PRODUCTS.forEach(({ key }) => {
      order[key] = toNumber(order[key]);
    });

    if (order.id) {
      onChange(
        orders.map((item) =>
          item.id === order.id ? order : item,
        ),
      );
    } else {
      // ID lokal menjaga baris baru tetap unik sebelum backend menetapkan ID permanen.
      onChange([
        ...orders,
        { ...order, id: crypto.randomUUID() },
      ]);
    }

    openEditor(null);
  }

  return (
    <SectionCard
      id="pesanan"
      letter="A"
      title="Rekap pesanan per pelanggan"
      description="Catat pesanan yang dibayar langsung di cabang. Pesanan ojol diisi di bagian C."
    >
      <div className="pic-table-wrapper">
        <table className="pic-table pic-table--stack pic-table--orders">
          <thead>
            <tr>
              <th>Pelanggan</th>
              <th>Jenis</th>

              {PRODUCTS.map((product) => (
                <th key={product.key}>
                  {product.label}
                </th>
              ))}

              <th>Bayar</th>
              <th>Total</th>
              <th>Aksi</th>
            </tr>
          </thead>

          <tbody>
            {orders.length === 0 && (
              <tr>
                <td
                  colSpan={PRODUCTS.length + 5}
                  className="pic-text-center pic-muted"
                >
                  Belum ada pesanan. Tambahkan lewat tombol di bawah.
                </td>
              </tr>
            )}

            {orders.map((order) => (
              <tr key={order.id}>
                <td className="pic-order-customer">{order.customer}</td>
                <td className="pic-order-summary">
                  {describeItems(order)} · {order.type} · {order.payment}
                </td>

                <td className="pic-hide-hp">{order.type}</td>

                {PRODUCTS.map(({ key }) => (
                  <td key={key} className="pic-text-center pic-hide-hp">
                    {order[key]}
                  </td>
                ))}

                <td className="pic-hide-hp">{order.payment}</td>
                <td className="pic-order-total whitespace-nowrap">{formatRupiah(order.amount)}</td>

                <td className="pic-order-actions">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      className="pic-button pic-button-outline"
                      onClick={() => openEditor({ ...order })}
                    >
                      Ubah
                    </button>

                    <button
                      type="button"
                      className="pic-icon-button pic-danger"
                      aria-label={`Hapus pesanan ${order.customer}`}
                      onClick={() => removeOrder(order.id)}
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>

          <tfoot>
            <tr>
              <td colSpan={2}>
                Total hari ini · {orders.length} pesanan
              </td>

              {PRODUCTS.map(({ key }) => (
                <td key={key} className="pic-text-center pic-hide-hp">
                  {totals[key]}
                </td>
              ))}

              <td className="pic-hide-hp" />
              <td className="whitespace-nowrap">{formatRupiah(income)}</td>
              <td className="pic-hide-hp" />
            </tr>
          </tfoot>
        </table>
      </div>

      <button
        type="button"
        className="pic-button pic-button-green"
        onClick={() => openEditor({ ...EMPTY_ORDER })}
      >
        <Plus size={18} />
        Tambah pesanan manual
      </button>

      {editor && (
        <OrderEditor
          editor={editor}
          error={editorError}
          onChange={updateEditor}
          onClose={() => openEditor(null)}
          onSave={saveOrder}
        />
      )}
    </SectionCard>
  );
}
