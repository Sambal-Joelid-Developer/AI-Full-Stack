import { useState } from "react";
import LandingHero from "../components/LandingHero";
import MenuSection from "../components/MenuSection";
import BranchSection from "../components/BranchSection";
import StepsSection from "../components/StepsSection";
import FaqSection from "../components/FaqSection";
import LandingFooter from "../components/LandingFooter";
import { AboutSection, HelpSection } from "../components/LandingInfo";
import ScrollBuddy from "../components/ScrollBuddy";
import useBranches from "../../../hooks/useBranches";
import useMenu from "../../../hooks/useMenu";

export default function LandingPage() {
  const { branches, status, retry } = useBranches();
  const [menuStore, setMenuStore] = useState("");
  const menu = useMenu(menuStore);

  return (
    <div className="joelid-site">
      <LandingHero branchCount={branches.length} menuItems={menu.menuItems} />

      <main>
        <MenuSection menu={menu} branches={branches} onPickBranch={setMenuStore} />
        <AboutSection branchCount={branches.length} />
        <StepsSection />
        <BranchSection branches={branches} status={status} retry={retry} />
        <FaqSection />
        <HelpSection />
      </main>

      <LandingFooter />
      <ScrollBuddy />
    </div>
  );
}
