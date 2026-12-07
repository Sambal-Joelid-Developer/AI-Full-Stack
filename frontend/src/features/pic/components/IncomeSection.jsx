import { PAYMENT_METHODS } from "../data/closingData";
import { calculateDeliveryIncome, calculateIncome, formatRupiah } from "../utils/closingCalculations";
import { NumberInput, SectionCard } from "./ClosingFields";

export default function IncomeSection({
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
              const received = calculateDeliveryIncome(delivery);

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

                  <td>
                    {delivery.fee == null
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
