import ClosingSectionLinks from "../components/ClosingSectionLinks";
import { ReportFields } from "../components/ClosingFields";
import { ExpenseSection, IncomeSection, OrdersSection, StockSection } from "../components/ClosingSections";
import ReportStep from "../components/ReportStep";
import usePicReport from "../../../hooks/usePicReport";

function ClosingForm() {
  const { draft, updateSection } = usePicReport();

  return (
    <ReportFields>
      <OrdersSection
        orders={draft.orders}
        onChange={(value) => updateSection("orders", value)}
      />
      <StockSection
        draft={draft}
        onChange={(value) => updateSection("stocks", value)}
      />
      <IncomeSection
        orders={draft.orders}
        deliveries={draft.deliveries}
        onChange={(value) => updateSection("deliveries", value)}
      />
      <ExpenseSection
        expenses={draft.expenses}
        onChange={(value) => updateSection("expenses", value)}
      />
    </ReportFields>
  );
}

export default function ClosingPage() {
  return (
    <ReportStep step={3} bannerExtra={<ClosingSectionLinks />}>
      <ClosingForm />
    </ReportStep>
  );
}
