import { useState } from "react";
import { Plus } from "lucide-react";
import { EMPTY_ORDER, PRODUCTS } from "../data/closingData";
import { calculateOrderTotals, toNumber } from "../utils/closingCalculations";
import { SectionCard } from "./ClosingFields";
import OrderEditor from "./OrderEditor";

export default function OrdersSection({ orders, onChange }) {
  const [editor, setEditor] = useState(null);

  const totals = calculateOrderTotals(orders);

  function updateEditor(field, value) {
    setEditor((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function saveOrder(event) {
    event.preventDefault();

    const order = {
      ...editor,
      customer: editor.customer.trim(),
      amount: toNumber(editor.amount),
    };

    if (!order.customer) return;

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

    setEditor(null);
  }

  return (
    <SectionCard
      id="pesanan"
      letter="A"
      title="Rekap pesanan per pelanggan"
      description="Pesanan website masuk otomatis setelah API terintegrasi. Pesanan lainnya diisi manual."
    >
      <div className="pic-table-wrapper">
        <table className="pic-table">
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
              <th>Aksi</th>
            </tr>
          </thead>

          <tbody>
            {orders.map((order) => (
              <tr key={order.id}>
                <td>{order.customer}</td>

                <td>
                  {order.source === "Web" && (
                    <span className="pic-web-label">
                      Web
                    </span>
                  )}

                  {order.type}
                </td>

                {PRODUCTS.map(({ key }) => (
                  <td key={key} className="pic-text-center">
                    {order[key]}
                  </td>
                ))}

                <td>{order.payment}</td>

                <td>
                  <button
                    type="button"
                    className="pic-button pic-button-outline"
                    onClick={() => setEditor({ ...order })}
                  >
                    Ubah
                  </button>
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
                <td key={key} className="pic-text-center">
                  {totals[key]}
                </td>
              ))}

              <td colSpan={2}>Dihitung otomatis</td>
            </tr>
          </tfoot>
        </table>
      </div>

      <button
        type="button"
        className="pic-button pic-button-green"
        onClick={() => setEditor({ ...EMPTY_ORDER })}
      >
        <Plus size={18} />
        Tambah pesanan manual
      </button>

      {editor && (
        <OrderEditor
          editor={editor}
          onChange={updateEditor}
          onClose={() => setEditor(null)}
          onSave={saveOrder}
        />
      )}
    </SectionCard>
  );
}
