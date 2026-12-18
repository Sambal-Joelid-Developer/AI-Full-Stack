import { formatNumber, isBlank, summarizeStocks } from "../../../utils/closingCalculations";
import { NumberInput, SectionCard } from "./ClosingFields";

export default function StockSection({ draft, onChange }) {
  const rows = summarizeStocks(draft);

  function updateStock(id, field, value) {
    onChange(
      draft.stocks.map((stock) =>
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
        <table className="pic-table pic-table--stack">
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
            {rows.map(({ incoming, used, expected, difference, ...stock }) => (
              <tr key={stock.id}>
                <td>
                  <strong>{stock.name}</strong>
                </td>

                <td data-label="Stok awal">{isBlank(stock.initial) ? "—" : formatNumber(stock.initial)}</td>
                <td data-label="+ Kiriman">+{formatNumber(incoming)}</td>

                <td data-label="− Terpakai">
                  {used === null
                    ? "—"
                    : formatNumber(used)}
                </td>

                <td data-label="Seharusnya sisa">
                  {expected === null
                    ? "—"
                    : `${formatNumber(expected)} ${stock.unit}`}
                </td>

                <td data-label="Stok akhir (hitung fisik)">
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

                <td data-label="Selisih">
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

      {rows.filter(({ difference }) => difference).map(({ difference, ...stock }) => (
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
        Selisih hanya dihitung untuk bahan yang tercatat di
        pesanan. Beras dan bahan tambahan cukup diisi stok
        akhirnya.
      </p>
    </SectionCard>
  );
}
