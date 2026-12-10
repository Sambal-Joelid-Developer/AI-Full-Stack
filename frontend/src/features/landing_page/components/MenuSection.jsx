import { ArrowRightIcon, BuddySpot, MenuDishIcon, PlusIcon, SectionHeading } from "./index";
import { menuCategories } from "../data/menuData";
import useMenu from "../hooks/useMenu";
import { emitBuddy } from "../../../components/mascot/buddyEvents";

const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

function formatMenuPrice(price) {
  return price == null ? "Harga segera diperbarui" : rupiah.format(price);
}

export default function MenuSection({ showNotice }) {
  const { activeCategory, setActiveCategory, filteredMenu, selectedCount, addMenuItem } = useMenu();

  function handleAddItem(item) {
    addMenuItem(item.id);
    showNotice(`${item.name} ditambahkan ke daftar pilihan.`);
    emitBuddy("cheer");
  }

  return (
    <section className="menu-section section-shell" id="menu">
      <div className="content-container">
        <div className="menu-section-top">
          <SectionHeading eyebrow="MENU" title="Yang paling sering dipesan" />
          <div className="menu-top-actions">
            {selectedCount > 0 && <span className="selected-count">{selectedCount} pilihan</span>}
            <a className="text-link" href="#menu-list">
              Lihat semua menu <ArrowRightIcon size={14} />
            </a>
          </div>
          <BuddySpot name="menu" />
        </div>

        <div className="category-tabs" role="group" aria-label="Filter kategori menu">
          {menuCategories.map((category) => (
            <button
              className={`category-tab${activeCategory === category ? " is-active" : ""}`}
              key={category}
              type="button"
              aria-pressed={activeCategory === category}
              onClick={() => setActiveCategory(category)}
            >
              {category}
            </button>
          ))}
        </div>

        <div className="menu-grid" id="menu-list">
          {filteredMenu.map((item) => (
            <article className="menu-card" key={item.id}>
              <MenuDishIcon emoji={item.emoji} />
              <div className="menu-card-copy">
                <span className="menu-card-category">{item.category}</span>
                <h3>{item.name}</h3>
                <p>{item.description}</p>
                <span className="menu-price">{formatMenuPrice(item.price)}</span>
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
        <p className="section-footnote">Harga dan ketersediaan menu mengikuti masing-masing cabang.</p>
      </div>
    </section>
  );
}
