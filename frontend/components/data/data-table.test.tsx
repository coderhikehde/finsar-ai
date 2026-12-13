import { describe, expect, it } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ColumnDef } from "@tanstack/react-table";
import { DataTable } from "@/components/data/data-table";
import { formatInr } from "@/lib/format";
import { renderWithProviders } from "../../test/utils";

interface Row {
  id: string;
  name: string;
  amount: number;
}

const rows: Row[] = [
  { id: "1", name: "Alpha Holdings", amount: 120000 },
  { id: "2", name: "Beta Traders", amount: 49500 },
  { id: "3", name: "Gamma Exports", amount: 250000 }
];

const columns: ColumnDef<Row, unknown>[] = [
  { accessorKey: "name", header: "Name" },
  {
    accessorKey: "amount",
    header: "Amount",
    cell: ({ row }) => <span data-testid="amount">{formatInr(row.original.amount)}</span>
  }
];

describe("DataTable", () => {
  it("renders rows, filters and paginates", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <DataTable columns={columns} data={rows} caption="Test accounts" filterPlaceholder="Filter rows" pageSize={2} />
    );

    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.getByText("Alpha Holdings")).toBeInTheDocument();
    expect(screen.getByText("Beta Traders")).toBeInTheDocument();
    expect(screen.queryByText("Gamma Exports")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByText("Gamma Exports")).toBeInTheDocument();

    await user.type(screen.getByLabelText("Filter rows"), "Beta");
    expect(screen.getByText("Beta Traders")).toBeInTheDocument();
    expect(screen.queryByText("Alpha Holdings")).not.toBeInTheDocument();
    expect(screen.queryByText("Gamma Exports")).not.toBeInTheDocument();
  });

  it("sorts by a column when its header is activated", async () => {
    const user = userEvent.setup();
    renderWithProviders(<DataTable columns={columns} data={rows} caption="Sorted accounts" pageSize={10} />);

    await user.click(screen.getByRole("button", { name: /Amount/ }));
    let firstDataRow = within(screen.getAllByRole("row")[1]);
    expect(firstDataRow.getByText("₹2,50,000")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Amount/ }));
    firstDataRow = within(screen.getAllByRole("row")[1]);
    expect(firstDataRow.getByText("₹49,500")).toBeInTheDocument();
  });

  it("shows the empty state when no data is supplied", () => {
    renderWithProviders(
      <DataTable columns={columns} data={[]} caption="Empty accounts" emptyState={<p>Nothing here</p>} />
    );
    expect(screen.getByText("Nothing here")).toBeInTheDocument();
  });
});
