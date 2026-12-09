import { useState } from "react";
import { ALL_MENU_CATEGORY, menuItems } from "../data/menuData";

export default function useMenu() {
  const [activeCategory, setActiveCategory] = useState(ALL_MENU_CATEGORY);
  const [quantities, setQuantities] = useState({});

  const filteredMenu = activeCategory === ALL_MENU_CATEGORY
    ? menuItems
    : menuItems.filter((item) => item.category === activeCategory);
  const selectedCount = Object.values(quantities).reduce((total, quantity) => total + quantity, 0);

  // Pilihan menu hanya disimpan selama halaman terbuka.
  function addMenuItem(id) {
    setQuantities((previous) => ({ ...previous, [id]: (previous[id] ?? 0) + 1 }));
  }

  return { activeCategory, setActiveCategory, filteredMenu, selectedCount, addMenuItem };
}
