import { PAYMENT_METHODS } from "../../../data/closingData";
import { calculateDeliveryIncome, calculateIncome, formatRupiah } from "../../../utils/closingCalculations";
import { NumberInput, RupiahInput, SectionCard } from "./ClosingFields";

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
        {PAYMENT_METHODS.map((method) => (
          <div className="pic-income-card" key={method}>
            <span>{method}</span>

            <strong>
              {formatRupiah(calculateIncome(orders, method))}
            </strong>

            <small>Dari pesanan</small>
          </div>
        ))}
      </div>

      <h3 className="pic-subtitle">
        Pemasukan aplikasi ojol
      </h3>

      <p className="pic-description">
        Isi berdasarkan data aplikasi merchant.
      </p>

      <div className="pic-table-wrapper">
        <table className="pic-table pic-table--stack">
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

                  <td data-label="Jumlah pesanan">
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

                  <td data-label="Total penjualan">
                    <div className="pic-stock-input">
                      <span>Rp</span>

                      <RupiahInput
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

                  <td data-label="Potongan aplikasi">
                    {delivery.fee == null
                      ? "Belum diatur"
                      : `${delivery.fee}%`}
                  </td>

                  <td data-label="Perkiraan diterima">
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