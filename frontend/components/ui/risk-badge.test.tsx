import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { RiskBadge, StatusBadge } from "@/components/ui/risk-badge";

describe("RiskBadge", () => {
  it("renders the critical band with the score", () => {
    render(<RiskBadge score={92} />);
    expect(screen.getByText("Critical · 92")).toBeInTheDocument();
  });

  it("renders high, medium and low bands", () => {
    const { rerender } = render(<RiskBadge score={75} />);
    expect(screen.getByText("High · 75")).toBeInTheDocument();
    rerender(<RiskBadge score={50} />);
    expect(screen.getByText("Medium · 50")).toBeInTheDocument();
    rerender(<RiskBadge score={12} />);
    expect(screen.getByText("Low · 12")).toBeInTheDocument();
  });
});

describe("StatusBadge", () => {
  it("humanises underscore statuses", () => {
    render(<StatusBadge status="UNDER_INVESTIGATION" />);
    expect(screen.getByText("UNDER INVESTIGATION")).toBeInTheDocument();
  });

  it("renders filed and pending states", () => {
    const { rerender } = render(<StatusBadge status="FILED" />);
    expect(screen.getByText("FILED")).toBeInTheDocument();
    rerender(<StatusBadge status="PENDING" />);
    expect(screen.getByText("PENDING")).toBeInTheDocument();
  });
});
