import { useState } from "react";
import { Copy, Plus, UtensilsCrossed } from "lucide-react";
import Button from "../../../components/dashboard/Button";
import Card from "../../../components/dashboard/Card";
import DataTable from "../../../components/dashboard/DataTable";
import { DataState, EmptyState } from "../../../components/dashboard/Feedback";
import { compactInputClass } from "../../../components/dashboard/Field";
import PageHeader from "../../../components/dashboard/PageHeader";
import StatusPill from "../../../components/dashboard/StatusPill";
import Tabs from "../../../components/dashboard/Tabs";
import useApi from "../../../hooks/useApi";
import useToast from "../../../hooks/useToast";
import {
  copyMenu, createMenu, deleteMenu, getAdminMenu, getBranches, removeMenuFromStore, setMenuPrice, updateMenu, uploadImage,
} from "../../../services/adminApi";
import { MENU_CATEGORIES } from "../../../data/menuPhotos";
import { shrinkImage } from "../../../utils/imageUpload";
import { formatRupiah } from "../../../utils/reportFormatters";
import MenuEditModal from "../components/MenuEditModal";
import MenuFormModal from "../components/MenuFormModal";
import MenuThumb from "../components/MenuThumb";

// Foto dikecilkan dulu di browser, baru diunggah. Hasilnya id foto untuk disimpan di menu.
async function sendPhoto(file) {
  if (!file) return undefined;
  const { id_image: idImage } = await uploadImage(await shrinkImage(file));
  return idImage;
}

function CopyMenu({ branches, store, onCopy }) {
  const [from, setFrom] = useState("");
  const [busy, setBusy] = useState(false);
  const sources = branches.filter(({ id_store }) => id_store !== store);

  async function copy() {
    setBusy(true);
    await onCopy(from);
    setBusy(false);
  }

  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      <select aria-label="Salin dari cabang" value={from} onChange={(event) => setFrom(event.target.value)} className={compactInputClass}>
        <option value="">Salin dari cabang…</option>
        {sources.map(({ id_store, nama_cabang }) => <option key={id_store} value={id_store}>{nama_cabang}</option>)}
      </select>
      <Button variant="primary" icon={Copy} disabled={!from || busy} onClick={copy}>Salin menu</Button>
    </div>
  );
}

export default function AdminMenuPage() {
  const toast = useToast();
  const branches = useApi(getBranches);
  const branchList = branches.data ?? [];
  const [picked, setPicked] = useState("");
  const store = picked || branchList[0]?.id_store || "";
  const branchName = branchList.find(({ id_store }) => id_store === store)?.nama_cabang ?? "";
  const menu = useApi(({ signal }) => getAdminMenu({ signal, store }), { key: store, enabled: Boolean(store), keepPrevious: true });
  const items = menu.data?.items ?? [];
  const others = menu.data?.others ?? [];
  // { type: "add" } | { type: "edit", item } | { type: "attach", item }
  const [modal, setModal] = useState(null);
  // Kalau cabang yang baru dipilih tidak punya kategori ini, kembali ke Semua.
  const [category, setCategory] = useState("Semua");
  const categoryTabs = [
    { id: "Semua", label: "Semua", count: items.length },
    ...MENU_CATEGORIES.map((id) => ({ id, label: id, count: items.filter((item) => item.category === id).length })).filter(({ count }) => count),
  ];
  const activeCategory = categoryTabs.some(({ id }) => id === category) ? category : "Semua";
  const shownItems = activeCategory === "Semua" ? items : items.filter((item) => item.category === activeCategory);

  function done(message) {
    setModal(null);
    toast(message);
    menu.reload();
  }

  async function addItem({ file, ...values }) {
    const idImage = await sendPhoto(file);
    await createMenu({ ...values, id_image: idImage ?? null });
    done(`${values.name} ditambahkan.`);
  }

  async function editItem(item, { file, photoRemoved, name, category, price, available }) {
    const changes = {};
    if (name !== item.name) changes.name = name;
    if (category !== item.category) changes.category = category;
    if (file) changes.id_image = await sendPhoto(file);
    else if (photoRemoved) changes.id_image = null;
    if (Object.keys(changes).length) await updateMenu(item.id, changes);
    if (price !== item.price || available !== item.available) await setMenuPrice(item.id, store, { price, available });
    done(`${name} di ${branchName} tersimpan.`);
  }

  async function attachItem(item, { price }) {
    await setMenuPrice(item.id, store, { price, available: true });
    done(`${item.name} sekarang dijual di ${branchName}.`);
  }

  async function unlistItem(item) {
    await removeMenuFromStore(item.id, store);
    done(`${item.name} dilepas dari ${branchName}.`);
  }

  async function removeItem(item) {
    await deleteMenu(item.id);
    done(`${item.name} dihapus dari semua cabang.`);
  }

  async function copyFrom(from) {
    try {
      const { added } = await copyMenu(from, store);
      const fromName = branchList.find(({ id_store }) => id_store === from)?.nama_cabang;
      done(`${added} menu disalin dari ${fromName}.`);
    } catch (copyError) {
      toast(copyError.message, "error");
    }
  }

  const columns = [
    {
      key: "name",
      header: "Menu",
      render: (item) => (
        <div className="flex items-center gap-3">
          <MenuThumb item={item} />
          <div className="min-w-0">
            <p className="font-bold">{item.name}</p>
            <p className="text-[13px] text-dash-muted">{item.category}</p>
          </div>
        </div>
      ),
    },
    { key: "price", header: "Harga", align: "right", className: "font-semibold tabular-nums", render: (item) => formatRupiah(item.price) },
    { key: "available", header: "Status", render: (item) => <StatusPill tone={item.available ? "green" : "red"}>{item.available ? "Tersedia" : "Habis"}</StatusPill> },
    {
      key: "action",
      header: "Aksi",
      srOnly: true,
      align: "right",
      render: (item) => <Button size="sm" aria-label={`Ubah ${item.name}`} onClick={() => setModal({ type: "edit", item })}>Ubah</Button>,
    },
  ];

  return (
    <>
      <PageHeader
        title="Menu Cabang"
        description="Harga dan menu yang habis bisa beda di tiap cabang. Perubahan langsung tampil di website."
        actions={branchList.length > 0 && (
          <>
            <select aria-label="Pilih cabang" value={store} onChange={(event) => setPicked(event.target.value)} className={`${compactInputClass} text-dash-ink`}>
              {branchList.map(({ id_store, nama_cabang }) => <option key={id_store} value={id_store}>{nama_cabang}</option>)}
            </select>
            <Button variant="accent" icon={Plus} onClick={() => setModal({ type: "add" })}>Tambah Menu</Button>
          </>
        )}
      />

      <DataState
        loading={branches.loading || (menu.loading && !menu.data)}
        error={branches.error || menu.error}
        onRetry={branches.error ? branches.reload : menu.reload}
        empty={branchList.length === 0 && (
          <Card><EmptyState icon={UtensilsCrossed} title="Belum ada cabang">Tambah cabang dulu di halaman Cabang & Akun.</EmptyState></Card>
        )}
      >
        <div className="grid gap-6">
          <Card title={`Menu ${branchName}`} description={items.length ? `${items.length} menu tampil di website cabang ini.` : undefined}>
            {items.length ? (
              <div className="grid gap-4">
                <Tabs label="Kategori menu" tabs={categoryTabs} value={activeCategory} onChange={setCategory} compact />
                <DataTable label={`Menu ${branchName}`} columns={columns} rows={shownItems} rowKey="id" minWidth="34rem" />
              </div>
            ) : (
              <EmptyState icon={UtensilsCrossed} title={`${branchName} belum punya menu`} action={<CopyMenu branches={branchList} store={store} onCopy={copyFrom} />}>
                Salin semua menu dari cabang lain lalu sesuaikan harganya, atau pasang satu per satu dari daftar di bawah.
              </EmptyState>
            )}
          </Card>

          {others.length > 0 && (
            <Card title={`Belum dijual di ${branchName}`} description="Menu dari cabang lain. Pasang untuk menjualnya di cabang ini dengan harga sendiri.">
              <ul className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
                {others.map((item) => (
                  <li key={item.id} className="flex items-center gap-3 rounded-xl border border-dash-line px-3.5 py-2.5">
                    <MenuThumb item={item} className="size-9" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold">{item.name}</p>
                      <p className="text-xs text-dash-muted">{item.category}</p>
                    </div>
                    <Button size="sm" variant="green" icon={Plus} aria-label={`Pasang ${item.name}`} onClick={() => setModal({ type: "attach", item })}>Pasang</Button>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </DataState>

      {modal?.type === "add" && (
        <MenuFormModal branches={branchList} currentStore={store} onSave={addItem} onClose={() => setModal(null)} />
      )}
      {modal?.type === "edit" && (
        <MenuEditModal
          item={modal.item}
          branchName={branchName}
          onSave={(values) => editItem(modal.item, values)}
          onUnlist={() => unlistItem(modal.item)}
          onDelete={() => removeItem(modal.item)}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.type === "attach" && (
        <MenuEditModal attach item={modal.item} branchName={branchName} onSave={(values) => attachItem(modal.item, values)} onClose={() => setModal(null)} />
      )}
    </>
  );
}
