import { useEffect, useState } from "react";
import { fetchMenu } from "../services/api.service";

const ALL_MENU_CATEGORY = "Semua";

export default function useMenu() {
  const [activeCategory, setActiveCategory] = useState(ALL_MENU_CATEGORY);
  const [quantities, setQuantities] = useState({});
  const [menuItems, setMenuItems] = useState([]);
  const [status, setStatus] = useState("loading");
  const [attempt, setAttempt] = useState(0);
  const menuCategories = [ALL_MENU_CATEGORY, ...new Set(menuItems.map((item) => item.category))];

  useEffect(() => {
    const controller = new AbortController();
    fetchMenu({ signal: controller.signal })
      .then((items) => {
        if (controller.signal.aborted) return;
        setMenuItems(items);
        setStatus("ready");
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus("error");
      });
    return () => controller.abort();
  }, [attempt]);

  function retry() {
    setStatus("loading");
    setAttempt((previous) => previous + 1);
  }

  const filteredMenu = activeCategory === ALL_MENU_CATEGORY
    ? menuItems
    : menuItems.filter((item) => item.category === activeCategory);
  const selectedCount = Object.values(quantities).reduce((total, quantity) => total + quantity, 0);

  // Pilihan menu hanya disimpan selama halaman terbuka.
  function addMenuItem(id) {
    setQuantities((previous) => ({ ...previous, [id]: (previous[id] ?? 0) + 1 }));
  }

  return { menuItems, activeCategory, setActiveCategory, menuCategories, filteredMenu, selectedCount, addMenuItem, status, retry };
}
