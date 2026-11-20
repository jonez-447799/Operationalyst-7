// testimport { useState, useMemo, type ChangeEvent } from "react";

type RoomId = "home" | "sandbox" | "methodology";
type HitlistFilter = "all" | "action" | "spares";

interface ParsedSku {
  partId: string;
  desc: string;
  qty: number;
  cost: number;
  bookValue: number;
  daysIdle: number;
  annualBurn: number;
  isProtectedSpare: boolean;
  bracket: "0-90d Active" | "91-180d Slow" | "181-365d Non-Moving" | ">365d Dead Stock";
}

export function App() {
  const [room, setRoom] = useState<RoomId>("home");
  const [csvText, setCsvText] = useState<string>("");
  const [hitlistFilter, setHitlistFilter] = useState<HitlistFilter>("all");

  const parsedSkus = useMemo<ParsedSku[]>(() => {
    if (!csvText.trim()) return [];
    const lines = csvText.trim().split("\n");
    if (lines.length <= 1) return [];

    const result: ParsedSku[] = [];
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      const cols = line.split(",").map((c) => c.trim());
      if (cols.length < 5) continue;

      const partId = cols[0] || `SKU-${i}`;
      const desc = cols[1] || "Unspecified Component";
      const qty = parseFloat(cols[2]) || 0;
      const cost = parseFloat(cols[3]) || 0;
      const bookValue = qty * cost;

      let daysIdle = 0;
      if (cols[4]) {
        const dateVal = new Date(cols[4]).getTime();
        if (!isNaN(dateVal)) {
          const now = new Date("2026-11-20").getTime();
          daysIdle = Math.max(0, Math.floor((now - dateVal) / (1000 * 60 * 60 * 24)));
        } else {
          daysIdle = parseFloat(cols[4]) || 0;
        }
      }

      const annualBurn = parseFloat(cols[5]) || 0;
      const isProtectedSpare = desc.toLowerCase().includes("reserve") || desc.toLowerCase().includes("spare") || desc.toLowerCase().includes("critical");

      let bracket: ParsedSku["bracket"] = "0-90d Active";
      if (daysIdle > 365) bracket = ">365d Dead Stock";
      else if (daysIdle > 180) bracket = "181-365d Non-Moving";
      else if (daysIdle > 90) bracket = "91-180d Slow";

      result.push({
        partId,
        desc,
        qty,
        cost,
        bookValue,
        daysIdle,
        annualBurn,
        isProtectedSpare,
        bracket,
      });
    }
    return result;
  }, [csvText]);

  const stats = useMemo(() => {
    const totalSkus = parsedSkus.length;
    const totalCapital = parsedSkus.reduce((sum, s) => sum + s.bookValue, 0);
    const deadStock = parsedSkus.filter((s) => s.bracket === ">365d Dead Stock");
    const deadStockCapital = deadStock.reduce((sum, s) => sum + s.bookValue, 0);
    const deadStockActionable = deadStock.filter((s) => !s.isProtectedSpare);
    const deadStockActionableCapital = deadStockActionable.reduce((sum, s) => sum + s.bookValue, 0);

    return {
      totalSkus,
      totalCapital,
      deadStockCount: deadStock.length,
      deadStockCapital,
      deadStockActionableCount: deadStockActionable.length,
      deadStockActionableCapital,
    };
  }, [parsedSkus]);

  const filteredSkus = useMemo(() => {
    if (hitlistFilter === "action") {
      return parsedSkus.filter((s) => s.bracket === ">365d Dead Stock" && !s.isProtectedSpare);
    }
    if (hitlistFilter === "spares") {
      return parsedSkus.filter((s) => s.isProtectedSpare);
    }
    return parsedSkus;
  }, [parsedSkus, hitlistFilter]);

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) setCsvText(content);
    };
    reader.readAsText(file);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans">
      <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded bg-amber-500 flex items-center justify-center font-bold text-slate-950">
              O7
            </div>
            <span className="font-semibold text-lg tracking-tight">Operationalyst-7</span>
          </div>
          <nav className="flex items-center gap-1 bg-slate-800/60 p-1 rounded-lg border border-slate-700/50">
            <button
              onClick={() => setRoom("home")}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${
                room === "home" ? "bg-amber-500 text-slate-950 shadow" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Home
            </button>
            <button
              onClick={() => setRoom("sandbox")}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${
                room === "sandbox" ? "bg-amber-500 text-slate-950 shadow" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Sandbox
            </button>
            <button
              onClick={() => setRoom("methodology")}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${
                room === "methodology" ? "bg-amber-500 text-slate-950 shadow" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Methodology
            </button>
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {room === "home" && (
          <div className="space-y-8">
            <div className="bg-gradient-to-r from-amber-500/10 via-slate-900 to-slate-900 border border-amber-500/20 rounded-2xl p-8">
              <h1 className="text-3xl font-bold tracking-tight text-white mb-3">
                Deterministic Inventory Capital Audit &amp; Dead Stock Action Desk
              </h1>
              <p className="text-slate-400 max-w-3xl text-lg leading-relaxed mb-6">
                Operationalyst-7 provides deterministic, zero-hallucination inventory audit analytics. Upload raw ERP/WMS CSV inventory movement records to instantly identify dead stock capital, isolate critical strategic spares, and generate executive print briefs.
              </p>
              <div className="flex gap-4">
                <button
                  onClick={() => setRoom("sandbox")}
                  className="px-6 py-3 rounded-xl bg-amber-500 text-slate-950 font-semibold hover:bg-amber-400 transition-all shadow-lg shadow-amber-500/20"
                >
                  Open Audit Sandbox
                </button>
                <button
                  onClick={() => setRoom("methodology")}
                  className="px-6 py-3 rounded-xl bg-slate-800 text-slate-200 font-semibold hover:bg-slate-700 transition-all border border-slate-700"
                >
                  View Deterministic Rules
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-6">
                <h3 className="font-semibold text-amber-400 mb-2">Clean Sandbox Start</h3>
                <p className="text-slate-400 text-sm">
                  Upload custom inventory CSV data without pre-populated sample or mock figures.
                </p>
              </div>
              <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-6">
                <h3 className="font-semibold text-amber-400 mb-2">Deterministic Age Brackets</h3>
                <p className="text-slate-400 text-sm">
                  Classify items into 0-90d Active, 91-180d Slow, 181-365d Non-Moving, and &gt;365d Dead Stock.
                </p>
              </div>
              <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-6">
                <h3 className="font-semibold text-amber-400 mb-2">Executive Briefing</h3>
                <p className="text-slate-400 text-sm">
                  Generate print-ready A4 capital audit briefs directly from parsed upload datasets.
                </p>
              </div>
            </div>
          </div>
        )}

        {room === "sandbox" && (
          <div className="space-y-6">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-white mb-1">Inventory Audit Sandbox</h2>
                <p className="text-sm text-slate-400">
                  Upload a CSV file with columns: <code className="text-amber-400">Part_ID, Part_Description, Closing_Stock_Qty, Unit_Cost_INR, Last_Movement_Date</code>
                </p>
              </div>
              <div className="flex items-center gap-3">
                <label className="cursor-pointer px-4 py-2 rounded-lg bg-amber-500 text-slate-950 font-semibold hover:bg-amber-400 transition-all text-sm">
                  Upload CSV File
                  <input type="file" accept=".csv" onChange={handleFileUpload} className="hidden" />
                </label>
              </div>
            </div>

            {parsedSkus.length === 0 ? (
              <div className="bg-slate-900/40 border border-dashed border-slate-800 rounded-2xl p-12 text-center">
                <div className="w-12 h-12 rounded-full bg-slate-800 text-amber-400 flex items-center justify-center mx-auto mb-4 font-bold text-xl">
                  ↑
                </div>
                <h3 className="text-lg font-semibold text-slate-200 mb-2">No CSV Data Loaded</h3>
                <p className="text-slate-400 max-w-md mx-auto text-sm">
                  Please upload your plant inventory CSV dataset above to run deterministic audit calculations.
                </p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
                    <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Total SKUs</span>
                    <div className="text-2xl font-bold text-white mt-1">{stats.totalSkus}</div>
                  </div>
                  <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
                    <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Total Capital (INR)</span>
                    <div className="text-2xl font-bold text-white mt-1">₹{stats.totalCapital.toLocaleString()}</div>
                  </div>
                  <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
                    <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Dead Stock Capital</span>
                    <div className="text-2xl font-bold text-rose-400 mt-1">₹{stats.deadStockCapital.toLocaleString()}</div>
                    <span className="text-xs text-slate-500 mt-1 block">{stats.deadStockCount} SKUs</span>
                  </div>
                  <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
                    <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Actionable Dead Capital</span>
                    <div className="text-2xl font-bold text-amber-400 mt-1">₹{stats.deadStockActionableCapital.toLocaleString()}</div>
                    <span className="text-xs text-slate-500 mt-1 block">{stats.deadStockActionableCount} Non-Spare SKUs</span>
                  </div>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
                  <div className="p-4 border-b border-slate-800 flex items-center justify-between flex-wrap gap-4">
                    <h3 className="font-semibold text-slate-200">Inventory Hitlist</h3>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setHitlistFilter("all")}
                        className={`px-3 py-1 rounded-md text-xs font-medium transition-all ${
                          hitlistFilter === "all" ? "bg-slate-700 text-white" : "text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        All ({parsedSkus.length})
                      </button>
                      <button
                        onClick={() => setHitlistFilter("action")}
                        className={`px-3 py-1 rounded-md text-xs font-medium transition-all ${
                          hitlistFilter === "action" ? "bg-amber-500/20 text-amber-400 border border-amber-500/30" : "text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        Actionable Dead ({stats.deadStockActionableCount})
                      </button>
                      <button
                        onClick={() => setHitlistFilter("spares")}
                        className={`px-3 py-1 rounded-md text-xs font-medium transition-all ${
                          hitlistFilter === "spares" ? "bg-slate-700 text-white" : "text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        Protected Spares
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm text-slate-300">
                      <thead className="bg-slate-950 text-xs text-slate-400 uppercase tracking-wider border-b border-slate-800">
                        <tr>
                          <th className="py-3 px-4">Part ID</th>
                          <th className="py-3 px-4">Description</th>
                          <th className="py-3 px-4">Qty</th>
                          <th className="py-3 px-4">Unit Cost</th>
                          <th className="py-3 px-4">Book Value</th>
                          <th className="py-3 px-4">Idle Days</th>
                          <th className="py-3 px-4">Bracket</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800">
                        {filteredSkus.map((sku) => (
                          <tr key={sku.partId} className="hover:bg-slate-800/40">
                            <td className="py-3 px-4 font-mono text-xs text-amber-400">{sku.partId}</td>
                            <td className="py-3 px-4 font-medium text-white">{sku.desc}</td>
                            <td className="py-3 px-4">{sku.qty}</td>
                            <td className="py-3 px-4">₹{sku.cost.toLocaleString()}</td>
                            <td className="py-3 px-4 font-semibold text-white">₹{sku.bookValue.toLocaleString()}</td>
                            <td className="py-3 px-4">{sku.daysIdle}d</td>
                            <td className="py-3 px-4">
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                                  sku.bracket === ">365d Dead Stock"
                                    ? "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                                    : sku.bracket === "181-365d Non-Moving"
                                    ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                                    : "bg-slate-800 text-slate-300"
                                }`}
                              >
                                {sku.bracket}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {room === "methodology" && (
          <div className="max-w-4xl mx-auto space-y-6">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
              <h2 className="text-xl font-bold text-white mb-4">Audit Calculation Methodology</h2>
              <div className="space-y-4 text-slate-300 text-sm leading-relaxed">
                <p>
                  Operationalyst-7 enforces strict deterministic mathematical rules for capital auditing without heuristic or probabilistic estimation.
                </p>
                <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 space-y-2 font-mono text-xs">
                  <div>Book Value = Qty × Unit_Cost_INR</div>
                  <div>Idle Days = max(0, Current_Date - Last_Movement_Date)</div>
                  <div>Dead Stock Bracket = Idle Days &gt; 365</div>
                </div>
                <h3 className="font-semibold text-white text-base pt-2">Protected Spares Definition</h3>
                <p>
                  Any item labeled with terms like "Reserve", "Spare", or "Critical" is designated as a Protected Reserve Spare, shielding it from automated liquidation hitlists even if idle days exceed 365 days.
                </p>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
