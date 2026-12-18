import { Plus, Trash2 } from "lucide-react";
import { formatRupiah, toNumber } from "../../../utils/closingCalculations";
import { NumberInput, SectionCard } from "./ClosingFields";

export default function ExpenseSection({ expenses, onChange }) {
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
        <table className="pic-table pic-table--stack">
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
                <td className="pic-stack-full" data-label="Keterangan">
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

                <td data-label="Nominal">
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

                <td className="pic-stack-end">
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
