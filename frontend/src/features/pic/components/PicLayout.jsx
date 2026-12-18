import { useState } from "react";
import { NavLink, Outlet, ScrollRestoration, useNavigate } from "react-router-dom";
import { History, LogOut } from "lucide-react";
import SidebarMascot from "../../../components/mascot/SidebarMascot";
import { clearSession, getSession } from "../../../utils/session";
import { REPORT_STEPS } from "../../../data/reportSteps";
import useClosingReport from "../../../hooks/useClosingReport";
import { PicReportContext } from "../../../hooks/usePicReport";
import { formatReportDate } from "../../../utils/reportDate";
import logoUrl from "../../../assets/icons/logo_main.png";

const SEND_STEP = 4;

function getStepStatus(id, isActive, { draft, loadError, status, stepProblems }) {
  if (!draft) return loadError ? "Gagal dimuat" : "Memuat...";
  if (status === "submitted") return "Terkirim";

  if (id === SEND_STEP) {
    const complete = Object.values(stepProblems).every((problems) => problems.length === 0);
    return complete ? "Siap dikirim" : "Belum dikirim";
  }

  if (stepProblems[id].length === 0) return "Selesai";
  return isActive ? "Sedang diisi" : "Belum lengkap";
}

// Induk semua halaman PIC. Isi laporan disimpan di sini supaya tidak terputus saat pindah langkah.
export default function PicLayout() {
  const navigate = useNavigate();
  const [user] = useState(() => getSession()?.user ?? {});
  const report = useClosingReport(user);

  async function handleLogout() {
    const saved = await report.saveDraft();
    if (!saved && !window.confirm("Isian terakhir belum tersimpan. Tetap keluar?")) return;

    clearSession();
    navigate("/login", { replace: true });
  }

  return (
    <div className="pic-layout">
      <aside className="pic-sidebar">
        {/* Identitas aplikasi */}
        <div className="pic-brand">
          <img src={logoUrl} alt="Sambal Joelid" />

          <div>
            <h2>Sambal Joelid</h2>
            <p>Halaman PIC Cabang</p>
          </div>
        </div>

        {/* Identitas PIC berdasarkan akun login */}
        <div className="pic-branch-info">
          <span>Cabang</span>
          <strong>{user.nama_cabang || user.id_store || "Cabang belum tersedia"}</strong>
          <small>PIC: {user.nama_lengkap || "PIC Cabang"}</small>
        </div>

        <p className="pic-sidebar-date">
          LAPORAN {formatReportDate(report.reportDate).toUpperCase()}
        </p>

        {/* Navigasi tahapan laporan */}
        <nav className="pic-step-list" aria-label="Tahapan laporan">
          {REPORT_STEPS.map(({ id, name, path }) => (
            <NavLink
              key={id}
              to={path}
              className={({ isActive }) => `pic-step ${isActive ? "pic-step-active" : ""}`}
            >
              {({ isActive }) => (
                <>
                  <span className="pic-step-number">{id}</span>

                  <div>
                    <strong>{name}</strong>
                    <small>{getStepStatus(id, isActive, report)}</small>
                  </div>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="pic-sidebar-footer relative">
          <SidebarMascot />

          {/* TODO: Integrasikan halaman riwayat laporan. */}
          <button type="button" disabled>
            <History size={17} />
            Riwayat laporan
          </button>

          <button type="button" onClick={handleLogout}>
            <LogOut size={17} />
            Keluar
          </button>
        </div>
      </aside>

      <main className="pic-main">
        <PicReportContext value={report}>
          <Outlet />
        </PicReportContext>
      </main>

      {/* Langkah baru selalu dibuka dari atas halaman. */}
      <ScrollRestoration />
    </div>
  );
}
