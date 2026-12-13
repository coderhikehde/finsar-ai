import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AccountsPage from "@/app/(app)/accounts/page";
import { renderWithProviders } from "../../../test/utils";

const routerMock = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  prefetch: vi.fn(),
  refresh: vi.fn(),
  back: vi.fn(),
  forward: vi.fn()
}));

vi.mock("next/navigation", () => ({
  useRouter: () => routerMock,
  usePathname: () => "/accounts"
}));

vi.mock("@/components/auth/auth-provider", () => ({
  useAuth: () => ({ hasRole: () => true })
}));

describe("AccountsPage", () => {
  it("renders the account feed from the mocked API and filters the table", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AccountsPage />);

    expect(await screen.findByText("Aarav Sharma")).toBeInTheDocument();
    expect(screen.getByText("Nexus Exports Pvt Ltd")).toBeInTheDocument();
    expect(screen.getByText("Priya Nair")).toBeInTheDocument();
    expect(screen.getByText("#10294")).toBeInTheDocument();

    await user.type(screen.getByLabelText("Filter accounts…"), "Nexus");

    expect(screen.getByText("Nexus Exports Pvt Ltd")).toBeInTheDocument();
    expect(screen.queryByText("Aarav Sharma")).not.toBeInTheDocument();
    expect(screen.queryByText("Priya Nair")).not.toBeInTheDocument();
  });
});
