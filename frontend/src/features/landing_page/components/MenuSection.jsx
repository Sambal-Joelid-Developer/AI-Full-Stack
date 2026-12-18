import { useId, useState } from "react";
import { MenuDishIcon } from "./LandingIcons";
import { BuddySpot, SectionHeading } from "./LandingParts";
import { emitBuddy } from "../../../components/mascot/buddyEvents";
import { runViewTransition } from "../../../utils/viewTransition";
import { CATEGORY_EMOJI, dishPhoto } from "../../../data/menuPhotos";

const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

const INITIAL_ITEM_COUNT = 6;

// Data menu diambil di LandingPage karena hero juga memakainya.
// Harga & menu yang habis beda tiap cabang, jadi pengunjung memilih cabangnya dulu.
export default function MenuSection({ menu, branches = [], onPickBranch }) {
  const { activeCategory, setActiveCategory, menuCategories, filteredMenu, store, status, switching, retry } = menu;
  const [expanded, setExpanded] = useState(false);
  const pickerId = useId();
  const visibleMenu = expanded ? filteredMenu : filteredMenu.slice(0, INITIAL_ITEM_COUNT);

  function pickBranch(event) {
    onPickBranch(event.target.value);
    emitBuddy("cheer");
  }

  return (
    <section className="menu-section section-shell" id="menu">
      <div className="content-container">
        <div className="menu-section-top">
          <SectionHeading eyebrow="Menu" title="Menu Sambal Joelid" />
          {branches.length > 1 && (
            <div className="menu-top-actions menu-branch-picker">
              <label htmlFor={pickerId}>Menu dan harga di cabang</label>
              <select id={pickerId} value={store} onChange={pickBranch}>
                {branches.map(({ id_store, nama_cabang }) => <option key={id_store} value={id_store}>{nama_cabang}</option>)}
              </select>
            </div>
          )}
          <BuddySpot name="menu" />
        </div>

        {menuCategories.length > 1 && <div className="category-tabs" role="group" aria-label="Filter kategori menu">
          {menuCategories.map((category) => (
            <button
              className={`category-tab${activeCategory === category ? " is-active" : ""}`}
              key={category}
              type="button"
              aria-pressed={activeCategory === category}
              onClick={() => runViewTransition(() => {
                setActiveCategory(category);
                setExpanded(false);
              })}
            >
              {category}
            </button>
          ))}
        </div>}

        {status === "loading" && <p className="section-footnote" role="status">Memuat menu…</p>}
        {status === "error" && (
          <p className="section-footnote" role="status">
            Menu gagal dimuat. <button className="text-link" type="button" onClick={retry}>Coba lagi</button>
          </p>
        )}
        {status === "ready" && filteredMenu.length === 0 && (
          <p className="section-footnote" role="status">Belum ada menu yang ditampilkan.</p>
        )}

        <div className="menu-grid" id="menu-list" aria-busy={switching || undefined}>
          {visibleMenu.map((item) => (
            // nama transisi unik per kartu, supaya kartu yang sama meluncur ke posisi barunya
            <article
              className={`menu-card${item.available === false ? " is-sold-out" : ""}`}
              key={item.id}
              style={{ viewTransitionName: `menu-card-${item.id}` }}
            >
              <MenuDishIcon emoji={CATEGORY_EMOJI[item.category] ?? "🍽️"} photo={dishPhoto(item)} />
              <div className="menu-card-copy">
                <span className="menu-card-category">{item.category}</span>
                <h3>{item.name}</h3>
                <span className="menu-price">{rupiah.format(item.price)}</span>
                {item.available === false && <span className="menu-sold-out">Sedang habis</span>}
              </div>
            </article>
          ))}
        </div>
        {filteredMenu.length > INITIAL_ITEM_COUNT && (
          <p className="section-footnote">
            <button
              className="text-link"
              type="button"
              aria-controls="menu-list"
              aria-expanded={expanded}
              onClick={() => runViewTransition(() => setExpanded((value) => !value))}
            >
              {expanded ? "Tampilkan lebih sedikit" : `Lihat semua (${filteredMenu.length})`}
            </button>
          </p>
        )}
      </div>
    </section>
  );
}
