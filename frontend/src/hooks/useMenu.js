import { useEffect, useState } from "react";
import { fetchMenu } from "../services/api.service";

const ALL_MENU_CATEGORY = "Semua";

// Menu & harga satu cabang. storeId kosong = cabang bawaan dari server (cabang pertama di website).
export default function useMenu(storeId = "") {
  const [activeCategory, setActiveCategory] = useState(ALL_MENU_CATEGORY);
  const [menu, setMenu] = useState({ items: [], store: "" });
  const [status, setStatus] = useState("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetchMenu({ signal: controller.signal, store: storeId })
      .then((result) => {
        if (controller.signal.aborted) return;
        setMenu(result);
        setStatus("ready");
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus("error");
      });
    return () => controller.abort();
  }, [attempt, storeId]);

  function retry() {
    setStatus("loading");
    setAttempt((previous) => previous + 1);
  }

  const menuItems = menu.items;
  const menuCategories = [ALL_MENU_CATEGORY, ...new Set(menuItems.map((item) => item.category))];
  // cabang lain bisa tidak punya kategori yang sedang dipilih
  const shownCategory = menuCategories.includes(activeCategory) ? activeCategory : ALL_MENU_CATEGORY;
  const filteredMenu = shownCategory === ALL_MENU_CATEGORY
    ? menuItems
    : menuItems.filter((item) => item.category === shownCategory);
  // menu cabang lama masih tampil selama menu cabang baru dimuat
  const switching = Boolean(storeId) && status === "ready" && menu.store !== storeId;

  return {
    menuItems, store: menu.store, activeCategory: shownCategory, setActiveCategory, menuCategories, filteredMenu, status, switching, retry,
  };
}
