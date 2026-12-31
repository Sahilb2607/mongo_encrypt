import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Eye, EyeOff, RotateCcw } from "lucide-react";

import { AgGridReact } from "ag-grid-react";
import {
  AllCommunityModule,
  ModuleRegistry,
  themeQuartz,
} from "ag-grid-community";

ModuleRegistry.registerModules([AllCommunityModule]);

const demoGridTheme = themeQuartz.withParams({
  backgroundColor: "#101013",
  borderColor: "#28282d",
  browserColorScheme: "dark",
  foregroundColor: "#f3f2f6",
  headerBackgroundColor: "#18181c",
});

const FIELDS = ["name", "email", "phone", "city"];


const DEMO_PEOPLE = [
  ["Avery Bennett", "Portland"],
  ["Jordan Ellis", "Seattle"],
  ["Morgan Patel", "Austin"],
  ["Riley Chen", "Denver"],
  ["Casey Brooks", "Boston"],
  ["Taylor Rivera", "San Diego"],
  ["Quinn Foster", "Chicago"],
  ["Cameron Price", "Atlanta"],
  ["Drew Sullivan", "Phoenix"],
  ["Jamie Park", "Minneapolis"],
  ["Emerson Cole", "Nashville"],
  ["Parker Shah", "Raleigh"],
  ["Rowan Mitchell", "Miami"],
  ["Reese Nguyen", "San Jose"],
  ["Kendall Hayes", "Columbus"],
  ["Skyler Diaz", "Tampa"],
  ["Dakota Morgan", "Madison"],
  ["Finley Ross", "Sacramento"],
  ["Harper Kim", "Pittsburgh"],
  ["Logan Turner", "Orlando"],
  ["Payton Clarke", "Detroit"],
  ["Sage Walker", "Charlotte"],
  ["Blake Murphy", "Boulder"],
  ["Arden James", "Providence"],
  ["Remy Torres", "Tucson"],
  ["Ellis Grant", "Cleveland"],
  ["Charlie Reed", "Newark"],
  ["Micah Bell", "Richmond"],
  ["Ari Campbell", "Boise"],
  ["Noel Bennett", "Cincinnati"],
];
const DEMO_RECORDS = DEMO_PEOPLE.map(([name, city], index) => {
  const sequence = String(index + 1).padStart(2, "0");
  const emailName = name.toLowerCase().replace(/\s+/g, ".");

  return {
    _id: `demo-${sequence}`,
    name,
    email: `${emailName}.${sequence}@example.test`,
    phone: `+1 (202) 555-${String(index + 101).padStart(4, "0")}`,
    city,
  };
});
const maskValue = (value) => {
  if (!value) return "";

  return "•".repeat(Math.max(8, Math.min(String(value).length, 14)));
};

function Demo() {
  const [visibleFields, setVisibleFields] = useState({});
  const [gridApi, setGridApi] = useState(null);
  const [displayedCount, setDisplayedCount] = useState(DEMO_RECORDS.length);

  const toggleField = (recordId, field) => {
    const key = `${recordId}-${field}`;

    setVisibleFields((previous) => ({
      ...previous,
      [key]: !previous[key],
    }));
  };

  const columnDefs = useMemo(
    () =>
      FIELDS.map((field) => ({
        field,
        headerName: field.toUpperCase(),

        sortable: true,
        filter: "agTextColumnFilter",
        floatingFilter: true,

        filterParams: {
          debounceMs: 300,
          buttons: ["reset", "apply"],
          closeOnApply: true,
        },

        cellRenderer: (params) => {
          const recordId = params.data._id;
          const key = `${recordId}-${field}`;
          const isVisible = visibleFields[key];

          return (
            <div className="flex items-center justify-between gap-2 h-full">
              <span className="truncate text-sm text-[#dedbe5]">
                {isVisible ? params.value : maskValue(params.value)}
              </span>

              <button
                type="button"
                onClick={() => toggleField(recordId, field)}
                className="shrink-0 rounded-md p-1.5 text-[#aaa6b1] transition hover:bg-white/[0.08] hover:text-[#d1baff]"
                title={isVisible ? "Hide value" : "Reveal value"}
              >
                {isVisible ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          );
        },
      })),
    [visibleFields],
  );

  const defaultColDef = useMemo(
    () => ({
      sortable: true,
      filter: true,
      resizable: true,
      minWidth: 180,
      flex: 1,
    }),
    [],
  );

  const onGridReady = (params) => {
    setGridApi(params.api);
    setDisplayedCount(params.api.getDisplayedRowCount());
  };

  const onFilterChanged = (params) => {
    setDisplayedCount(params.api.getDisplayedRowCount());
  };

  const clearAllFilters = () => {
    if (!gridApi) return;

    gridApi.setFilterModel(null);

    gridApi.applyColumnState({
      defaultState: {
        sort: null,
      },
    });
  };

  return (
    <div className="min-h-screen bg-[#0a0a0c] text-[#f3f2f6]">
      {/* Header */}
    <header className="border-b border-white/[0.07] bg-[#121214]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        <h1 className="text-xl font-bold text-[#f7f5fa]">CipherVault</h1>

          <nav className="flex items-center gap-6 text-sm">
          <Link to="/" className="text-[#aaa8b1] hover:text-white">
              Home
            </Link>
          <Link to="/demo" className="font-medium text-[#cbb2ff]">
              Demo
            </Link>
          </nav>
        </div>
      </header>

      {/* Main content */}
      <main className="mx-auto max-w-7xl px-6 py-10">
        <section className="mb-8">
          <h2 className="text-3xl font-bold text-[#f5f3f8]">
            Data Protection Demo
          </h2>

          <p className="mt-2 text-[#929099]">
            Explore how sensitive user information is masked and revealed
            securely.
          </p>
        </section>

        {/* Records section */}
        <section className="rounded-xl border border-[#28282d] bg-[#121214] p-5 shadow-[0_18px_50px_rgba(0,0,0,0.14)]">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-semibold text-[#f0eef3]">
                User Records
              </h3>

              <p className="mt-1 text-sm text-[#898991]">
                Showing {displayedCount} of {DEMO_RECORDS.length} records
              </p>
            </div>

            <button
              type="button"
              onClick={clearAllFilters}
              className="inline-flex items-center gap-2 rounded-lg border border-[#303036] px-4 py-2 text-sm font-medium text-[#c8c6ce] transition hover:bg-[#18181c]"
            >
              <RotateCcw size={16} />
              Clear All Filters
            </button>
          </div>

          <p className="mb-4 text-sm text-[#898991]">
            Use the filter below each column to filter records. Click column
            headings to sort. Hold Ctrl while sorting another column to apply
            multi-column sorting.
          </p>

          {/* AG Grid */}
          <div className="h-[560px] w-full overflow-hidden rounded-lg border border-[#28282d]">
            <AgGridReact
              theme={demoGridTheme}
              rowData={DEMO_RECORDS}
              columnDefs={columnDefs}
              defaultColDef={defaultColDef}
              getRowId={(params) => params.data._id}
              onGridReady={onGridReady}
              onFilterChanged={onFilterChanged}
              multiSortKey="ctrl"
              pagination={true}
              paginationPageSize={10}
              paginationPageSizeSelector={[10, 20, 30]}
              rowHeight={58}
              headerHeight={48}
            />
          </div>

          <p className="mt-4 text-xs text-[#77747e]">
            Note: This is demonstration data. Revealing a value only changes its
            display in this demo.
          </p>
        </section>
      </main>

      {/* Footer */}
      <footer className="mt-10 border-t border-white/[0.07] bg-[#121214]">
        <div className="mx-auto max-w-7xl px-6 py-5 text-center text-sm text-[#77747e]">
          © CipherVault. All rights reserved.
        </div>
      </footer>
    </div>
  );
}

export default Demo;
