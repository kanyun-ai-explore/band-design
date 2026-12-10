// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DataTable } from "./DataTable";

afterEach(cleanup);

interface Row {
  id: string;
  name: string;
  runs: number;
  owner?: string;
}

const ROWS: Row[] = [
  { id: "a", name: "代码审校", runs: 48, owner: "王敏" },
  { id: "b", name: "文档写作", runs: 19 },
];

describe("DataTable", () => {
  it("sorts columns, selects rows, and renders EmptyValue for missing cells", () => {
    const onSelect = vi.fn();
    render(
      <DataTable
        rows={ROWS}
        getRowKey={(r) => r.id}
        selectedKeys={[]}
        onSelectedKeysChange={onSelect}
        columns={[
          { key: "name", header: "工坊", cell: (r) => r.name },
          { key: "owner", header: "负责人", cell: (r) => r.owner },
          {
            key: "runs",
            header: "本周回合",
            align: "end",
            mono: true,
            sortValue: (r) => r.runs,
            cell: (r) => r.runs,
          },
        ]}
      />,
    );

    expect(screen.getByText("—")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "本周回合" }));
    const cells = screen.getAllByRole("row").slice(1);
    expect(cells[0]?.textContent).toContain("文档写作");

    fireEvent.click(screen.getByRole("checkbox", { name: "选择行 a" }));
    expect(onSelect).toHaveBeenCalledWith(["a"]);
  });
});
