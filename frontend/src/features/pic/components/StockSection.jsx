import { calculateOrderTotals, calculateStock, formatNumber } from "../utils/closingCalculations";
import { NumberInput, SectionCard } from "./ClosingFields";

export default function StockSection({ stocks, orders, onChange }) {
  const totals = calculateOrderTotals(orders);
  const stockSummaries = stocks.map((stock) => ({ stock, ...calculateStock(stock, totals) }));
  const discrepancies = stockSummaries.filter(({ difference }) => difference !== null && difference !== 0);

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
            {stockSummaries.map(({ stock, used, expected, difference }) => (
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
            ))}
          </tbody>
        </table>
      </div>

      {/* Validasi alasan dilakukan saat alur Kirim Laporan terintegrasi. */}
      {discrepancies.map(({ stock, difference }) => (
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
              onChange={(event) => updateStock(stock.id, "reason", event.target.value)}
            />
          </label>
        </div>
      ))}

      <p className="pic-description">
        Perhitungan beras menunggu aturan konversi porsi
        nasi ke kilogram.
      </p>
    </SectionCard>
  );
}
