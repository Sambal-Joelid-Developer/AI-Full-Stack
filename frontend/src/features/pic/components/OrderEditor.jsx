import { X } from "lucide-react";
import { ORDER_TYPES, PAYMENT_METHODS, PRODUCTS } from "../../../data/closingData";
import { NumberInput } from "./ClosingFields";

export default function OrderEditor({ editor, onChange, onClose, onSave }) {
  return (
    <form className="pic-editor" onSubmit={onSave}>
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

      <div className="pic-form-grid">
        <label>
          Nama pelanggan

          <input
            className="pic-input"
            required
            value={editor.customer}
            onChange={(event) =>
              onChange(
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
              onChange("type", event.target.value)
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
                onChange(key, value)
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
              onChange(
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
              onChange("amount", value)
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
  );
}
