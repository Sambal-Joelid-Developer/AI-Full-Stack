import { useState } from "react";
import { Link } from "react-router-dom";
import { clearSession, DASHBOARD_BY_ROLE, getSession } from "../../../utils/session";
import { ArrowRightIcon, PinIcon } from "./LandingIcons";
import { BrandMark } from "./LandingParts";
import HeroChili3D from "./HeroChili3D";

const NAV_LINKS = [
  { href: "#menu", label: "Menu" },
  { href: "#riwayat", label: "Riwayat" },
  { href: "#cabang", label: "Cabang" },
  { href: "#tentang", label: "Tentang" },
  { href: "#faq", label: "FAQ" },
];

function AccountButton() {
  const [role, setRole] = useState(() => getSession()?.user.role);

  if (DASHBOARD_BY_ROLE[role]) {
    return <Link className="button button--nav" to={DASHBOARD_BY_ROLE[role]}>Dashboard</Link>;
  }

  if (role) {
    const logout = () => {
      clearSession();
      setRole(undefined);
    };
    return <button className="button button--nav" type="button" onClick={logout}>Keluar</button>;
  }

  return <Link className="button button--nav" to="/login">Login</Link>;
}

export default function LandingHero({ branchCount }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  return (
    <header className="hero-section">
      <div className="hero-grid" aria-hidden="true" />
      <div className="hero-container">
        <nav className="site-nav" aria-label="Navigasi utama">
          <BrandMark />
          <button
            className="mobile-nav-toggle"
            type="button"
            aria-expanded={mobileNavOpen}
            aria-controls="landing-nav-links"
            aria-label={mobileNavOpen ? "Tutup navigasi" : "Buka navigasi"}
            onClick={() => setMobileNavOpen((open) => !open)}
          >
            <span />
            <span />
            <span />
          </button>
          <div id="landing-nav-links" className={`nav-links${mobileNavOpen ? " nav-links--open" : ""}`}>
            {NAV_LINKS.map(({ href, label }) => (
              <a key={href} href={href} onClick={() => setMobileNavOpen(false)}>{label}</a>
            ))}
          </div>
          <AccountButton />
        </nav>

        <div className="hero-content">
          <div className="hero-copy">
            <p className="hero-kicker"><span /> PECEL LELE DAN SAMBAL KHAS JOELID</p>
            <h1>
              Pesan makanan favoritmu, tanpa bingung, tanpa <em>antre lama.</em>
            </h1>
            <p className="hero-description">
              Makan di tempat, ambil sendiri, atau diantar dari cabang terdekat. Pilih caranya,
              pilih menunya, lalu pantau pesananmu sampai siap.
            </p>
            <div className="hero-actions">
              <a className="button button--yellow" href="#menu">
                Mulai Pesan <ArrowRightIcon />
              </a>
              <a className="button button--outline" href="#cabang">
                Lihat Cabang <PinIcon size={15} />
              </a>
            </div>
            <div className="hero-highlights">
              {branchCount > 0 && <><span>{branchCount} cabang</span><i /></>}
              <span>Ambil sendiri</span>
              <i />
              <span>Antar dari cabang</span>
            </div>
          </div>

          <div className="hero-art-wrap">
            <div className="hero-art-circle">
              <HeroChili3D />
              <div className="hero-art-caption">
                <strong>Pedasnya bikin balik lagi.</strong>
                <span>Sambal khas, teman makan favorit.</span>
              </div>
            </div>
            {branchCount > 0 && <div className="hero-art-note"><PinIcon size={14} /> {branchCount} cabang</div>}
          </div>
        </div>
      </div>
    </header>
  );
}
