import { useState } from "react";
import { Plus, Store, UserCheck, UserX, Users } from "lucide-react";
import Button from "../../../components/dashboard/Button";
import Card from "../../../components/dashboard/Card";
import { DataState, EmptyState } from "../../../components/dashboard/Feedback";
import { inputClass } from "../../../components/dashboard/Field";
import PageHeader from "../../../components/dashboard/PageHeader";
import SearchInput from "../../../components/dashboard/SearchInput";
import StatCard from "../../../components/dashboard/StatCard";
import Tabs from "../../../components/dashboard/Tabs";
import useApi from "../../../hooks/useApi";
import useToast from "../../../hooks/useToast";
import {
  createBranch, createPic, deleteBranch, deletePic, getBranches, getDashboard, getPics, resetPicPassword, updateBranch, updatePic,
  uploadPhoto,
} from "../../../services/adminApi";
import BranchCards from "../components/BranchCards";
import BranchFormModal from "../components/BranchFormModal";
import PicDetailModal from "../components/PicDetailModal";
import PicFormModal from "../components/PicFormModal";
import PicTable from "../components/PicTable";

const EMPTY_FILTERS = { search: "", branchId: "", status: "" };

export default function AdminAccountsPage() {
  const toast = useToast();
  const [tab, setTab] = useState("branches");
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [modal, setModal] = useState(null);
  const [savingId, setSavingId] = useState(null);
  const branches = useApi(getBranches);
  const pics = useApi(getPics);
  const today = useApi(({ signal }) => getDashboard({ signal }));

  const branchList = branches.data ?? [];
  const picList = pics.data ?? [];
  const statuses = today.data && Object.fromEntries(today.data.branches.map(({ id, status }) => [id, status]));
  const activeCount = picList.filter(({ status }) => status === "active").length;
  const search = filters.search.trim().toLocaleLowerCase("id-ID");
  const visiblePics = picList.filter((pic) => (
    (!filters.branchId || (filters.branchId === "none" ? !pic.id_store : pic.id_store === filters.branchId))
    && (!filters.status || pic.status === filters.status)
    && (!search || [pic.nama_lengkap, pic.email, pic.no_whatsapp].some((value) => value?.toLocaleLowerCase("id-ID").includes(search)))
  ));
  const openPic = modal?.type === "pic" && picList.find(({ id_user }) => id_user === modal.id);

  const replacePic = (updated) => pics.update((list) => list.map((pic) => (pic.id_user === updated.id_user ? updated : pic)));
  // Jumlah PIC aktif di kartu cabang ikut berubah kalau PIC dipindah atau dinonaktifkan.
  const refreshBranches = () => branches.reload();

  async function saveBranch({ file, photoRemoved, ...values }) {
    // foto cuma dikirim kalau diganti atau dihapus
    let idImage;
    if (file) idImage = await uploadPhoto(file);
    else if (photoRemoved) idImage = null;

    if (modal.branch) {
      const saved = await updateBranch(modal.branch.id_store, idImage === undefined ? values : { ...values, id_image: idImage });
      branches.update((list) => list.map((item) => (item.id_store === saved.id_store ? { ...item, ...saved } : item)));
      toast(`Cabang ${saved.nama_cabang} diperbarui.`);
    } else {
      const saved = await createBranch({ ...values, id_image: idImage ?? null });
      branches.update((list) => [...list, { jumlah_pic: 0, ...saved }]);
      toast(`Cabang ${saved.nama_cabang} ditambahkan.`);
    }
    setModal(null);
  }

  async function removeBranch() {
    const { id_store, nama_cabang } = modal.branch;
    const { hidden } = await deleteBranch(id_store);
    setModal(null);
    branches.update((list) => list.filter((item) => item.id_store !== id_store));
    toast(hidden ? `Cabang ${nama_cabang} disembunyikan. Laporan lamanya tetap tersimpan.` : `Cabang ${nama_cabang} dihapus.`);
  }

  async function savePic(values) {
    const saved = await createPic(values);
    pics.update((list) => [...list, saved]);
    refreshBranches();
    toast(`Akun ${saved.nama_lengkap} dibuat. Berikan kata sandi sementara ke PIC lewat chat pribadi.`);
    setModal(null);
  }

  async function movePic(id, idStore) {
    setSavingId(id);
    try {
      const saved = await updatePic(id, { id_store: idStore });
      replacePic(saved);
      refreshBranches();
      toast(`${saved.nama_lengkap} sekarang di ${saved.nama_cabang ?? "daftar tanpa cabang"}.`);
    } catch (error) {
      toast(error.message, "error");
    } finally {
      setSavingId(null);
    }
  }

  async function toggleStatus() {
    const saved = await updatePic(openPic.id_user, { status: openPic.status === "active" ? "inactive" : "active" });
    replacePic(saved);
    refreshBranches();
    toast(saved.status === "active"
      ? `Akun ${saved.nama_lengkap} aktif lagi.`
      : `Akun ${saved.nama_lengkap} dinonaktifkan dan tidak bisa masuk lagi.`);
  }

  async function removePic() {
    const { id_user, nama_lengkap } = openPic;
    await deletePic(id_user);
    setModal(null);
    pics.update((list) => list.filter((pic) => pic.id_user !== id_user));
    refreshBranches();
    toast(`Akun ${nama_lengkap} dihapus.`);
  }

  async function changePassword(password) {
    await resetPicPassword(openPic.id_user, password);
    toast(`Kata sandi ${openPic.nama_lengkap} diganti.`);
  }

  function showPics(branchId) {
    setFilters({ ...EMPTY_FILTERS, branchId });
    setTab("pics");
  }

  return (
    <>
      <PageHeader
        title="Cabang & Akun"
        description="Kelola cabang yang tampil di website dan akun PIC yang mengisi laporan."
        actions={tab === "branches"
          ? <Button variant="accent" icon={Plus} onClick={() => setModal({ type: "branch" })}>Tambah Cabang</Button>
          : <Button variant="accent" icon={Plus} onClick={() => setModal({ type: "newPic" })}>Tambah PIC</Button>}
      />

      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Users} tone="blue" label="Total PIC" value={pics.data ? picList.length : "—"} />
        <StatCard icon={UserCheck} tone="green" label="Aktif" value={pics.data ? activeCount : "—"} />
        <StatCard icon={UserX} tone="red" label="Nonaktif" value={pics.data ? picList.length - activeCount : "—"} />
        <StatCard icon={Store} tone="yellow" label="Cabang" value={branches.data ? branchList.length : "—"} />
      </div>

      <div className="mb-5">
        <Tabs
          label="Bagian halaman"
          value={tab}
          onChange={setTab}
          tabs={[
            { id: "branches", label: "Cabang", count: branches.data ? branchList.length : undefined },
            { id: "pics", label: "Akun PIC", count: pics.data ? picList.length : undefined },
          ]}
        />
      </div>

      {tab === "branches" ? (
        <DataState
          loading={branches.loading}
          error={branches.error}
          onRetry={branches.reload}
          empty={branches.data && !branchList.length && (
            <Card><EmptyState title="Belum ada cabang">Tambahkan cabang pertama supaya tampil di website.</EmptyState></Card>
          )}
        >
          <BranchCards branches={branchList} statuses={statuses} onEdit={(branch) => setModal({ type: "branch", branch })} onShowPics={showPics} />
        </DataState>
      ) : (
        <Card bodyClassName="grid gap-4 p-5">
          <div className="grid gap-3 sm:grid-cols-[minmax(14rem,1.5fr)_1fr_1fr]">
            <SearchInput label="Cari nama, email, atau nomor" value={filters.search} onChange={(event) => setFilters({ ...filters, search: event.target.value })} />
            <select aria-label="Saring cabang" value={filters.branchId} onChange={(event) => setFilters({ ...filters, branchId: event.target.value })} className={inputClass}>
              <option value="">Semua cabang</option>
              <option value="none">Belum ditentukan</option>
              {branchList.map(({ id_store, nama_cabang }) => <option key={id_store} value={id_store}>{nama_cabang}</option>)}
            </select>
            <select aria-label="Saring status" value={filters.status} onChange={(event) => setFilters({ ...filters, status: event.target.value })} className={inputClass}>
              <option value="">Semua status</option>
              <option value="active">Aktif</option>
              <option value="inactive">Nonaktif</option>
            </select>
          </div>
          <DataState
            loading={pics.loading}
            error={pics.error}
            onRetry={pics.reload}
            empty={pics.data && !visiblePics.length && (
              <EmptyState title={picList.length ? "Tidak ada PIC yang cocok" : "Belum ada akun PIC"}>
                {picList.length ? "Coba ubah saringan." : "Tambahkan akun PIC supaya cabang bisa mengirim laporan."}
              </EmptyState>
            )}
          >
            <PicTable pics={visiblePics} branches={branchList} savingId={savingId} onMove={movePic} onOpen={(id) => setModal({ type: "pic", id })} />
          </DataState>
        </Card>
      )}

      {modal?.type === "branch" && <BranchFormModal branch={modal.branch} onSave={saveBranch} onDelete={removeBranch} onClose={() => setModal(null)} />}
      {modal?.type === "newPic" && (
        <PicFormModal branches={branchList.filter(({ jumlah_pic }) => !jumlah_pic)} onSave={savePic} onClose={() => setModal(null)} />
      )}
      {openPic && (
        <PicDetailModal key={openPic.id_user} pic={openPic} onChangePassword={changePassword} onToggleStatus={toggleStatus} onDelete={removePic} onClose={() => setModal(null)} />
      )}
    </>
  );
}
