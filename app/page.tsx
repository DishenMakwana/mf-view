import { Suspense } from "react";

import { SuspenseLoader } from "@/components/SuspenseLoader/SuspenseLoader";
import { PortfolioExplorer } from "@/features/portfolio";
import { emptyPortfolioData } from "@/features/portfolio/data/empty-portfolio-data";

export default function HomePage() {
  return (
    <Suspense fallback={<SuspenseLoader />}>
      <PortfolioExplorer data={emptyPortfolioData} />
    </Suspense>
  );
}
