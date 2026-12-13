"use client";

import { PageHeader } from "@/components/ui/page-header";
import { AccountNetwork } from "@/components/network/account-network";

export default function NetworkPage() {
  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Intelligence"
        title="Network graph"
        description="Explore money-flow topology around an account: counterparties, mule rings, cycles and fan-in/fan-out hubs."
      />
      <AccountNetwork />
      <p className="text-xs text-muted-foreground">
        Powered by <code className="rounded bg-muted px-1 font-mono">GET /api/v1/graph/account/&#123;id&#125;?depth=3</code>.
        Drag nodes to explore, scroll to zoom, and select a node for account details.
      </p>
    </div>
  );
}
