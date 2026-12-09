import LandingHero from "../components/LandingHero";
import MenuSection from "../components/MenuSection";
import BranchSection from "../components/BranchSection";
import FaqSection from "../components/FaqSection";
import LandingFooter from "../components/LandingFooter";
import { AboutSection, HelpSection, HistorySection } from "../components/LandingInfo";
import { Toast } from "../components";
import useLandingNotice from "../hooks/useLandingNotice";
import "./LandingPage.css";

export default function LandingPage() {
  const { notice, showNotice, dismissNotice } = useLandingNotice();

  return (
    <div className="joelid-site" id="beranda">
      <LandingHero />

      <main>
        <MenuSection showNotice={showNotice} />
        <HistorySection showNotice={showNotice} />
        <AboutSection />
        <BranchSection showNotice={showNotice} />
        <FaqSection />
        <HelpSection showNotice={showNotice} />
      </main>

      <LandingFooter />
      <Toast message={notice} onClose={dismissNotice} />
    </div>
  );
}
