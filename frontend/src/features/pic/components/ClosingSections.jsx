
import { useState } from "react";
import { Plus, Trash2, X } from "lucide-react";

import {
  PRODUCTS,
  PAYMENT_METHODS,
  ORDER_TYPES,
  EMPTY_ORDER,
  calculateOrderTotals,
  calculateIncome,
  calculateStock,
  formatRupiah,
  formatNumber,
  toNumber,
} from "../data/closingData";

// ======================================================
// REUSABLE COMPONENTS
// ======================================================

// Container yang digunakan oleh seluruh section Closing.
function SectionCard({
  id,
  letter,
  title,
  description,
  children,
}) {
  return (
    <section id={id} className="pic-card">
      <h2 className="pic-section-title">
        <span>{letter}.</span> {title}
      </h2>

      {description && (
        <p className="pic-description">{description}</p>
      )}

      {children}
    </section>
  );
}

// Input angka dengan konfigurasi yang dapat digunakan kembali.
function NumberInput({
  value,
  onChange,
  label,
  step = "1",
  required = false,
}) {
  return (
    <input
      type="number"
      className="pic-input pic-number-input"
      min="0"
      step={step}
      value={value ?? ""}
      required={required}
      aria-label={label}
      placeholder="0"
      onChange={(event) => onChange(event.target.value)}
    />
  );
}

// ======================================================
// A. REKAP PESANAN PELANGGAN
// ======================================================

export function OrdersSection({ orders, onChange }) {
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
      // Memperbarui pesanan yang sudah ada.
      onChange(
        orders.map((item) =>
          item.id === order.id ? order : item,
        ),
      );
    } else {
      // TODO: Gunakan ID pesanan dari database.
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

      {/* Form tambah dan edit menggunakan komponen yang sama. */}
      {editor && (
        <form className="pic-editor" onSubmit={saveOrder}>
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
              onClick={() => setEditor(null)}
            >
              <X size={20} />
            </button>
          </div>

          <div className="pic-form-grid">
            <label>
              Nama pelanggan

              <input
                className="pic-input"
                required
                value={editor.customer}
                onChange={(event) =>
                  updateEditor(
                    "customer",
                    event.target.value,
                  )
                }
              />
            </label>

            <label>
              Jenis pesanan

              <select
                className="pic-input"
                value={editor.type}
                onChange={(event) =>
                  updateEditor("type", event.target.value)
                }
              >
                {ORDER_TYPES.map((type) => (
                  <option key={type}>{type}</option>
                ))}
              </select>
            </label>

            {PRODUCTS.map(({ key, label }) => (
              <label key={key}>
                {label}

                <NumberInput
                  value={editor[key]}
                  label={`Jumlah ${label}`}
                  onChange={(value) =>
                    updateEditor(key, value)
                  }
                />
              </label>
            ))}

            <label>
              Metode pembayaran

              <select
                className="pic-input"
                value={editor.payment}
                onChange={(event) =>
                  updateEditor(
                    "payment",
                    event.target.value,
                  )
                }
              >
                {PAYMENT_METHODS.map((method) => (
                  <option key={method}>{method}</option>
                ))}
              </select>
            </label>

            <label>
              Total pembayaran (Rp)

              <NumberInput
                value={editor.amount}
                label="Total pembayaran"
                required
                onChange={(value) =>
                  updateEditor("amount", value)
                }
              />
            </label>
          </div>

          <button
            type="submit"
            className="pic-button pic-button-green"
          >
            Simpan pesanan
          </button>
        </form>
      )}
    </SectionCard>
  );
}

// ======================================================
// B. STOK AKHIR
// ======================================================

export function StockSection({ stocks, orders, onChange }) {
  const totals = calculateOrderTotals(orders);

  function updateStock(id, field, value) {
    onChange(
      stocks.map((stock) =>
        stock.id === id
          ? { ...stock, [field]: value }
          : stock,
      ),
    );
  }

  return (
    <SectionCard
      id="stok"
      letter="B"
      title="Stok akhir"
      description="Isi kolom kuning berdasarkan hasil perhitungan stok fisik."
    >
      <div className="pic-table-wrapper">
        <table className="pic-table">
          <thead>
            <tr>
              <th>Bahan</th>
              <th>Stok awal</th>
              <th>+ Kiriman</th>
              <th>− Terpakai</th>
              <th>Seharusnya sisa</th>
              <th>Stok akhir (hitung fisik)</th>
              <th>Selisih</th>
            </tr>
          </thead>

          <tbody>
            {stocks.map((stock) => {
              const { used, expected, difference } =
                calculateStock(stock, totals);

              return (
                <tr key={stock.id}>
                  <td>
                    <strong>{stock.name}</strong>
                  </td>

                  <td>{stock.initial}</td>
                  <td>+{stock.incoming}</td>

                  <td>
                    {used === null
                      ? "—"
                      : formatNumber(used)}
                  </td>

                  <td>
                    {expected === null
                      ? "—"
                      : `${formatNumber(expected)} ${stock.unit}`}
                  </td>

                  <td>
                    <div className="pic-stock-input">
                      <NumberInput
                        value={stock.actual}
                        step={
                          stock.unit === "kg" ? "0.001" : "1"
                        }
                        label={`Stok akhir ${stock.name}`}
                        onChange={(value) =>
                          updateStock(
                            stock.id,
                            "actual",
                            value,
                          )
                        }
                      />

                      <span>{stock.unit}</span>
                    </div>
                  </td>

                  <td>
                    {difference === null ? (
                      "—"
                    ) : difference === 0 ? (
                      <span className="pic-status-good">
                        Pas
                      </span>
                    ) : (
                      <span className="pic-status-warning">
                        {difference < 0 ? "Kurang" : "Lebih"}{" "}
                        {formatNumber(Math.abs(difference))}
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Alasan wajib dikumpulkan jika terdapat selisih stok.
          TODO: Validasi kelengkapan sebelum pengiriman laporan. */}
      {stocks.map((stock) => {
        const { difference } = calculateStock(stock, totals);

        if (difference === null || difference === 0) {
          return null;
        }

        return (
          <div className="pic-stock-warning" key={stock.id}>
            <label>
              {stock.name}{" "}
              {difference < 0 ? "kurang" : "lebih"}{" "}
              {formatNumber(Math.abs(difference))}{" "}
              {stock.unit}. Apa penyebabnya?

              <textarea
                className="pic-input"
                rows={2}
                value={stock.reason}
                placeholder="Tuliskan alasan selisih stok..."
                onChange={(event) =>
                  updateStock(
                    stock.id,
                    "reason",
                    event.target.value,
                  )
                }
              />
            </label>
          </div>
        );
      })}

      <p className="pic-description">
        Perhitungan beras menunggu aturan konversi porsi
        nasi ke kilogram.
      </p>
    </SectionCard>
  );
}

// ======================================================
// C. PEMASUKAN CABANG
// ======================================================

export function IncomeSection({
  orders,
  deliveries,
  onChange,
}) {
  function updateDelivery(id, field, value) {
    onChange(
      deliveries.map((delivery) =>
        delivery.id === id
          ? { ...delivery, [field]: value }
          : delivery,
      ),
    );
  }

  return (
    <SectionCard
      id="pemasukan"
      letter="C"
      title="Pemasukan"
    >
      {/* Pemasukan berdasarkan metode pembayaran pesanan. */}
      <div className="pic-income-grid">
        {PAYMENT_METHODS.map((method) => {
          const amount = calculateIncome(orders, method);

          return (
            <div className="pic-income-card" key={method}>
              <span>{method}</span>

              <strong>
                {amount === null
                  ? "Belum lengkap"
                  : formatRupiah(amount)}
              </strong>

              <small>Dari pesanan</small>
            </div>
          );
        })}
      </div>

      <h3 className="pic-subtitle">
        Pemasukan aplikasi ojol
      </h3>

      <p className="pic-description">
        Isi berdasarkan data aplikasi merchant.
      </p>

      <div className="pic-table-wrapper">
        <table className="pic-table">
          <thead>
            <tr>
              <th>Aplikasi</th>
              <th>Jumlah pesanan</th>
              <th>Total penjualan</th>
              <th>Potongan aplikasi</th>
              <th>Perkiraan diterima</th>
            </tr>
          </thead>

          <tbody>
            {deliveries.map((delivery) => {
              const received =
                delivery.fee === null ||
                delivery.sales === ""
                  ? null
                  : toNumber(delivery.sales) *
                    (1 - delivery.fee / 100);

              return (
                <tr key={delivery.id}>
                  <td>
                    <strong>{delivery.name}</strong>
                  </td>

                  <td>
                    <NumberInput
                      value={delivery.orders}
                      label={`Jumlah pesanan ${delivery.name}`}
                      onChange={(value) =>
                        updateDelivery(
                          delivery.id,
                          "orders",
                          value,
                        )
                      }
                    />
                  </td>

                  <td>
                    <div className="pic-stock-input">
                      <span>Rp</span>

                      <NumberInput
                        value={delivery.sales}
                        label={`Penjualan ${delivery.name}`}
                        onChange={(value) =>
                          updateDelivery(
                            delivery.id,
                            "sales",
                            value,
                          )
                        }
                      />
                    </div>
                  </td>

                  {/* TODO: Ambil persentase dari pengaturan Admin. */}
                  <td>
                    {delivery.fee === null
                      ? "Belum diatur"
                      : `${delivery.fee}%`}
                  </td>

                  <td>
                    {received === null
                      ? "—"
                      : formatRupiah(received)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="pic-description">
        Persentase potongan aplikasi diatur oleh Admin Pusat.
      </p>
    </SectionCard>
  );
}

// ======================================================
// D. PENGELUARAN CABANG
// ======================================================

export function ExpenseSection({ expenses, onChange }) {
  function addExpense() {
    onChange([
      ...expenses,
      {
        id: crypto.randomUUID(),
        description: "",
        amount: "",
      },
    ]);
  }

  function updateExpense(id, field, value) {
    onChange(
      expenses.map((expense) =>
        expense.id === id
          ? { ...expense, [field]: value }
          : expense,
      ),
    );
  }

  function removeExpense(id) {
    onChange(
      expenses.filter((expense) => expense.id !== id),
    );
  }

  // Total dihitung otomatis dari seluruh pengeluaran.
  const total = expenses.reduce(
    (sum, expense) => sum + toNumber(expense.amount),
    0,
  );

  return (
    <SectionCard
      id="pengeluaran"
      letter="D"
      title="Pengeluaran cabang"
      description="Catat pengeluaran operasional cabang hari ini."
    >
      <div className="pic-table-wrapper">
        <table className="pic-table">
          <thead>
            <tr>
              <th>Keterangan</th>
              <th>Nominal (Rp)</th>
              <th>Aksi</th>
            </tr>
          </thead>

          <tbody>
            {expenses.length === 0 && (
              <tr>
                <td
                  colSpan={3}
                  className="pic-text-center pic-muted"
                >
                  Belum ada pengeluaran.
                </td>
              </tr>
            )}

            {expenses.map((expense) => (
              <tr key={expense.id}>
                <td>
                  <input
                    className="pic-input"
                    value={expense.description}
                    aria-label="Keterangan pengeluaran"
                    placeholder="Contoh: pembelian gas"
                    onChange={(event) =>
                      updateExpense(
                        expense.id,
                        "description",
                        event.target.value,
                      )
                    }
                  />
                </td>

                <td>
                  <NumberInput
                    value={expense.amount}
                    label="Nominal pengeluaran"
                    onChange={(value) =>
                      updateExpense(
                        expense.id,
                        "amount",
                        value,
                      )
                    }
                  />
                </td>

                <td>
                  <button
                    type="button"
                    className="pic-icon-button pic-danger"
                    aria-label="Hapus pengeluaran"
                    onClick={() =>
                      removeExpense(expense.id)
                    }
                  >
                    <Trash2 size={18} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>

          <tfoot>
            <tr>
              <td>Total pengeluaran</td>
              <td colSpan={2}>{formatRupiah(total)}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      <button
        type="button"
        className="pic-button pic-button-green"
        onClick={addExpense}
      >
        <Plus size={18} />
        Tambah pengeluaran
      </button>
    </SectionCard>
  );
}
