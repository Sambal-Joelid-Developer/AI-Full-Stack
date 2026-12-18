import { useState } from "react";
import { MenuDishIcon, PlusIcon } from "./LandingIcons";
import { BuddySpot, SectionHeading } from "./LandingParts";
import { emitBuddy } from "../../../components/mascot/buddyEvents";
import { runViewTransition } from "../../../utils/viewTransition";
import { menuPhoto } from "../../../data/menuPhotos";

const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

const categoryIcons = { Nasi: "🍚", Lauk: "🍗", Sayur: "🥬", Mie: "🍜", Minuman: "🥤" };
const INITIAL_ITEM_COUNT = 6;

// Data menu diambil sekali di LandingPage karena hero juga memakainya.
export default function MenuSection({ menu, showNotice }) {
  const { activeCategory, setActiveCategory, menuCategories, filteredMenu, selectedCount, addMenuItem, status, retry } = menu;
  const [expanded, setExpanded] = useState(false);
  const visibleMenu = expanded ? filteredMenu : filteredMenu.slice(0, INITIAL_ITEM_COUNT);

  function handleAddItem(item) {
    addMenuItem(item.id);
    showNotice(`${item.name} ditambahkan ke daftar pilihan.`);
    emitBuddy("cheer");
  }

  return (
    <section className="menu-section section-shell" id="menu">
      <div className="content-container">
        <div className="menu-section-top">
          <SectionHeading eyebrow="Menu" title="Menu Sambal Joelid" />
          <div className="menu-top-actions">
            {selectedCount > 0 && <span className="selected-count">{selectedCount} pilihan</span>}
          </div>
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

        <div className="menu-grid" id="menu-list">
          {visibleMenu.map((item) => (
            // nama transisi unik per kartu, supaya kartu yang sama meluncur ke posisi barunya
            <article className="menu-card" key={item.id} style={{ viewTransitionName: `menu-card-${item.id}` }}>
              <MenuDishIcon emoji={categoryIcons[item.category] ?? "🍽️"} photo={menuPhoto(item.name)} />
              <div className="menu-card-copy">
                <span className="menu-card-category">{item.category}</span>
                <h3>{item.name}</h3>
                <span className="menu-price">{rupiah.format(item.price)}</span>
              </div>
              <button
                className="menu-add-button"
                type="button"
                aria-label={`Tambah ${item.name} ke daftar pilihan`}
                onClick={() => handleAddItem(item)}
              >
                <PlusIcon />
              </button>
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
