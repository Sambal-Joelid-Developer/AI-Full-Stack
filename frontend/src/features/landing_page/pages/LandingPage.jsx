import LandingHero from "../components/LandingHero";
import MenuSection from "../components/MenuSection";
import BranchSection from "../components/BranchSection";
import FaqSection from "../components/FaqSection";
import LandingFooter from "../components/LandingFooter";
import { AboutSection, HelpSection, HistorySection } from "../components/LandingInfo";
import { Toast } from "../components";
import ScrollBuddy from "../components/ScrollBuddy";
import useLandingNotice from "../../../hooks/useLandingNotice";
import useBranches from "../../../hooks/useBranches";
import "./LandingPage.css";

export default function LandingPage() {
  const { notice, showNotice, dismissNotice } = useLandingNotice();
  const { branches, status, retry } = useBranches();

  return (
    <div className="joelid-site" id="beranda">
      <LandingHero branchCount={branches.length} />

      <main>
        <MenuSection showNotice={showNotice} />
        <HistorySection showNotice={showNotice} />
        <AboutSection branchCount={branches.length} />
        <BranchSection branches={branches} status={status} retry={retry} showNotice={showNotice} />
        <FaqSection />
        <HelpSection showNotice={showNotice} />
      </main>

      <LandingFooter />
      <ScrollBuddy />
      <Toast message={notice} onClose={dismissNotice} />
    </div>
  );
}
