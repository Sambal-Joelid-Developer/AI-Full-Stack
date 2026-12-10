
import { Link, useNavigate } from "react-router-dom";
import { History, LogOut } from "lucide-react";
import SidebarMascot from "../../../components/mascot/SidebarMascot";

// Konfigurasi tahapan laporan harian PIC.
// TODO: Sesuaikan route dengan halaman anggota tim lainnya.
const REPORT_STEPS = [
  { id: 1, name: "Buka Toko", path: "/pic/laporan" },
  { id: 2, name: "Kiriman", path: null },
  { id: 3, name: "Closing", path: "/pic/laporan/closing" },
  { id: 4, name: "Kirim Laporan", path: null },
];

// Reusable layout untuk halaman PIC Cabang.
export default function PicLayout({
  children,
  activeStep = 3,
  user,
  reportDate,
  stepStatuses = {},
}) {
  const navigate = useNavigate();

  function handleLogout() {
    localStorage.removeItem("sj_token");
    localStorage.removeItem("sj_user");

    navigate("/login", { replace: true });
  }

  return (
    <div className="pic-layout">
      <aside className="pic-sidebar">
        {/* Identitas aplikasi */}
        <div className="pic-brand">
          <img src="/logo_main.png" alt="Sambal Joelid" />

          <div>
            <h2>Sambal Joelid</h2>
            <p>Halaman PIC Cabang</p>
          </div>
        </div>

        {/* Identitas PIC berdasarkan akun login */}
        <div className="pic-branch-info">
          <span>Cabang</span>

          <strong>
            {user?.nama_cabang ||
              user?.id_store ||
              "Cabang belum tersedia"}
          </strong>

          <small>
            PIC: {user?.nama_lengkap || "PIC Cabang"}
          </small>
        </div>

        <p className="pic-sidebar-date">
          LAPORAN {reportDate?.toUpperCase()}
        </p>

        {/* Navigasi tahapan laporan */}
        <nav
          className="pic-step-list"
          aria-label="Tahapan laporan"
        >
          {REPORT_STEPS.map((step) => {
            const isActive = step.id === activeStep;

            const className = `pic-step ${
              isActive ? "pic-step-active" : ""
            }`;

            const content = (
              <>
                <span className="pic-step-number">
                  {step.id}
                </span>

                <div>
                  <strong>{step.name}</strong>

                  <small>
                    {stepStatuses[step.id] ||
                      (isActive
                        ? "Sedang diisi"
                        : "Belum terhubung")}
                  </small>
                </div>
              </>
            );

            // Halaman aktif tidak perlu membuka route lain.
            // Route anggota tim yang belum tersedia dinonaktifkan.
            return step.path && !isActive ? (
              <Link
                key={step.id}
                to={step.path}
                className={className}
              >
                {content}
              </Link>
            ) : (
              <div
                key={step.id}
                className={className}
                aria-current={isActive ? "step" : undefined}
              >
                {content}
              </div>
            );
          })}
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
        {children}
      </main>
    </div>
  );
}
