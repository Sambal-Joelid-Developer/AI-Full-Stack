import { Link } from "react-router-dom";
import { BrandMark, BuddySpot } from "./LandingParts";

export default function LandingFooter() {
  return (
    <footer className="site-footer">
      <BuddySpot name="footer" />
      <div className="content-container">
        <div className="footer-main">
          <div className="footer-brand-column">
            <BrandMark light />
            <p>Pecel lele dan sambal khas Joelid. Nikmati di tempat, ambil sendiri, atau diantar dari cabang terdekat.</p>
            <strong>Pedasnya bikin balik lagi.</strong>
          </div>
          <div className="footer-column">
            <h3>Jelajahi</h3>
            <a href="#menu">Menu</a>
            <a href="#cabang">Cabang</a>
            <a href="#tentang">Tentang kami</a>
          </div>
          <div className="footer-column">
            <h3>Pelanggan</h3>
            <a href="#riwayat">Riwayat pesanan</a>
            <a href="#faq">FAQ</a>
            <a href="#bantuan">Bantuan &amp; keluhan</a>
          </div>
          <div className="footer-column">
            <h3>Tim Joelid</h3>
            <Link to="/login">Login PIC &amp; Admin</Link>
            <span>Akses khusus pengelola</span>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© 2026 Sambal Joelid</span>
          <span>Menu favorit, lebih dekat denganmu.</span>
        </div>
      </div>
    </footer>
  );
}
