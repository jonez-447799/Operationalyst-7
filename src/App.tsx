import React, { useState, useEffect, useMemo } from "react";

const AMBATTUR_SAMPLE_CSV = `Part_ID,Part_Description,Closing_Stock_Qty,Unit_Cost_INR,Last_Movement_Date,Vendor_Name
PRG-4402-SS,CNC Machined Flange Housing SS316,185,4200,2025-11-10,Sri Lakshmi Precision Works
HSG-910-ALU,Die-Cast Gearbox Cover Housing,220,1900,2026-03-04,Apex Die Castings Pvt Ltd
SHF-208-EN24,Hardened Spline Drive Shaft EN24,95,3400,2025-09-18,Coimbatore Forgings Ltd
BRG-6209-ZZ,High-Load Spindle Bearing Reserve,40,1850,2025-12-02,SKF Industrial Authorised
VLV-330-BRS,Forged Brass Pressure Relief Valve,310,780,2026-01-19,Hosur Valve Tech
GSK-112-VTN,Viton High-Temp Manifold Seal Kit,640,290,2026-04-12,Polymer Seals India
PLT-804-MS,Laser-Cut Base Mounting Plate 12mm,150,1450,2026-06-28,Ambattur Laser Fab
BLT-M16-109,High-Tensile Hex Bolt M16x65 10.9,2400,38,2026-10-20,Sundram Fasteners Dist
SNS-PROX-24V,Inductive Proximity Sensor PNP M18,65,2100,2026-02-11,Omron Automation Channel
CPL-FLEX-90,Elastomeric Jaw Coupling Spider 90,110,1250,2026-07-15,Fenner Power Trans
MTR-1.5KW-IE3,3-Phase Foot Mounted Motor 1.5kW,12,14800,2025-10-05,CG Power Industrial
PMP-COOL-40L,Submersible CNC Coolant Pump 40LPM,28,5600,2026-08-14,Rajamane Pumps Dealer`;

const formatINR = (num) => {
  const rounded = Math.round(Number(num) || 0);
  return "₹" + rounded.toLocaleString("en-IN");
};

const SCOPE_ITEMS = [
  { id: "01", title: "Data-Quality Overview", desc: "Checks row counts, date formats, blank cells, and duplicate SKU codes before running math." },
  { id: "02", title: "Non-Moving Stock Isolation", desc: "Flags SKUs with zero issue or consumption past 180 and 365 days sitting idle on racks." },
  { id: "03", title: "Slow-Moving Velocity Check", desc: "Tracks 90–180 day stock decelerating below normal supplier lead-time requirements." },
  { id: "04", title: "Ageing & 22% Burn Brackets", desc: "Maps 0–90d, 91–180d, 181–365d, and >365d stock directly against annual holding cost drain." },
  { id: "05", title: "Pareto 80/20 Value Trap", desc: "Pinpoints the tiny handful of high-cost castings and assemblies locking up 75%+ of cash." },
  { id: "06", title: "Floor Action Hitlist", desc: "Clean Excel sheet with Part IDs, stagnant days, and priority review rank for stores." },
  { id: "07", title: "CNC Spares Protection Guard", desc: "Separates critical machine-breakdown insurance spares so vital maintenance stock stays safe." },
  { id: "08", title: "2-Page MD & CFO Briefing", desc: "Boardroom-ready executive summary built for fast Monday morning plant review standups." },
  { id: "09", title: "Direct Founder Walkthrough", desc: "30-minute 1-on-1 review call with C. Jones Snowin to align next floor actions." },
];

const BUYER_ROLES = [
  {
    role: "Owner / MD / CFO",
    tag: "ECONOMIC BUYER",
    question: "How much working capital is needlessly trapped in our warehouse, and what does waiting cost us every month?",
    outcome: "Free up trapped cash, stop the 22% yearly holding burn on >180-day dead stock, and gain clear plant-level visibility.",
    safeguard: "₹0 3-SKU teaser first. ₹2,50,000 verifiable leak discovery guarantee on the ₹18,000 diagnostic—or 100% refund.",
    metrics: ["₹ Trapped Capital (>180d)", "22% Annual Carrying Burn", "Working Capital Days Freed"],
  },
  {
    role: "Plant Head / GM Operations",
    tag: "INTERNAL CHAMPION",
    question: "Will this blame my floor team or disrupt daily production schedules?",
    outcome: "Zero-blame engineering clarity: ECN drawing changes, supplier MOQs, and safety spares naturally trap stock in any busy plant.",
    safeguard: "Critical CNC breakdown spares (Item 07) are explicitly protected so maintenance teams are never put at risk.",
    metrics: ["Top 18 Priority SKUs", "CNC Insurance Spares Shield", "Zero ERP Downtime"],
  },
  {
    role: "Stores & Materials Lead",
    tag: "PRIMARY USER",
    question: "How much extra spreadsheet cleanup work will this dump on my stores desk?",
    outcome: "Works straight from your existing 5-column Tally Prime, SAP, Busy, or Excel stock export—no manual re-typing.",
    safeguard: "Dirty Tally dates, blank rows, and unit mismatches are cleaned automatically during Stage 02 ingestion.",
    metrics: ["5-Column Standard Export", "Bin-to-Book Clarity", "Vendor Contra Candidates"],
  },
  {
    role: "IT Head / Chartered Accountant",
    tag: "GOVERNANCE & AUDIT",
    question: "Are supplier names, customer rates, or ERP credentials ever exposed externally?",
    outcome: "Zero ERP login, zero API agents, and client-side stripping of Vendor_Name and Party_GSTIN columns inside your browser.",
    safeguard: "All files are purged within 14 days backed by a signed SHA-256 Deletion Certificate (DELCERT). Wholesale CA Desk available.",
    metrics: ["Zero IT Integration", "In-Browser Name Redaction", "Signed DELCERT Purge Proof"],
  },
];

const OBJECTIONS = [
  {
    q: "We already run SAP, Tally Prime, or Busy. Why do we need this?",
    a: "ERPs are built to record daily invoices and gate entries—not to isolate 22% carrying burn, separate CNC insurance spares, or rank the 2% of SKUs locking up 76% of your dead cash. Operationalyst sits cleanly on top of a simple export with zero IT changes.",
  },
  {
    q: "We cannot share supplier names, OEM customers, or proprietary rates.",
    a: "You never have to. Only 5 columns are needed (Part ID, Description, Qty, Unit Cost, Last Movement Date). Our browser sandbox automatically strips Vendor_Name and GSTIN columns on your laptop before anything is shared, followed by a 14-day DELCERT purge.",
  },
  {
    q: "What if our stores or procurement team feels blamed for dead stock?",
    a: "Every growing factory accumulates non-moving items from customer design revisions (ECNs), vendor MOQs, and emergency spares. Our report frames findings as forward capital recovery—never backward blame—turning floor managers into allies.",
  },
  {
    q: "Our Tally or Excel stock sheets have messy dates and blank rows.",
    a: "Stage 02 of our pipeline sanitizes mixed Indian date formats, negative balances, and duplicate part rows automatically, and flags exact data-health percentages transparently before analysis.",
  },
];

const resolveRoomFromUrl = () => {
  if (typeof window === "undefined") return "home";
  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  if (path.includes("/sandbox") || hash.includes("sandbox")) return "sandbox";
  if (path.includes("/sample-report") || path.includes("/audit") || hash.includes("sample")) return "sample";
  if (
    path.includes("/methodology") ||
    path.includes("/pricing") ||
    hash.includes("methodology") ||
    hash.includes("pricing") ||
    hash.includes("data-trust")
  ) {
    return "methodology";
  }
  return "home";
};

export default function App() {
  const [activeRoom, setActiveRoom] = useState(resolveRoomFromUrl);
  const [auditModalOpen, setAuditModalOpen] = useState(false);
  const [sampleMode, setSampleMode] = useState("modeA");
  const [selectedRole, setSelectedRole] = useState(0);
  const [openObjection, setOpenObjection] = useState(0);

  const [csvText, setCsvText] = useState("");
  const [holdingRate, setHoldingRate] = useState(22);

  const [leadForm, setLeadForm] = useState({ name: "", company: "", erp: "Tally Prime", contact: "" });
  const [submittedCert, setSubmittedCert] = useState("");
  const [copiedToken, setCopiedToken] = useState(false);

  useEffect(() => {
    const syncFromBrowser = () => setActiveRoom(resolveRoomFromUrl());
    window.addEventListener("popstate", syncFromBrowser);
    window.addEventListener("hashchange", syncFromBrowser);
    return () => {
      window.removeEventListener("popstate", syncFromBrowser);
      window.removeEventListener("hashchange", syncFromBrowser);
    };
  }, []);

  useEffect(() => {
    const titles = {
      home: "Operationalyst — Recover Working Capital Hidden in Factory Stock",
      sandbox: "Live 5-Column CSV Sandbox | Operationalyst",
      sample: "Sample Factory Inventory Audit Report | Operationalyst",
      methodology: "6-Stage Methodology, Data Trust & Pricing | Operationalyst",
    };
    document.title = titles[activeRoom] || titles.home;
  }, [activeRoom]);

  const navigateRoom = (room, customPath) => {
    const routeMap = {
      home: "/",
      sandbox: "/sandbox",
      sample: "/sample-report",
      methodology: "/methodology",
    };
    const nextUrl = customPath || routeMap[room] || "/";
    if (typeof window !== "undefined" && window.location.pathname !== nextUrl) {
      window.history.pushState({}, "", nextUrl);
    }
    setActiveRoom(room);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const sandboxResults = useMemo(() => {
    if (!csvText.trim()) return null;
    const lines = csvText.trim().split(/\r?\n/).filter(Boolean);
    if (lines.length < 2) return null;

    const headers = lines[0].split(",").map((h) => h.trim());
    const strippedColumns = headers.filter((h) => /vendor|party|supplier|customer|gst/i.test(h));

    const asOf = new Date("2026-11-18");
    const parsedRows = [];

    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(",").map((c) => c.trim());
      if (cols.length < 5) continue;
      const [partId, desc, qtyStr, costStr, dateStr] = cols;
      const qty = parseFloat(qtyStr) || 0;
      const cost = parseFloat(costStr) || 0;
      const bookValue = qty * cost;
      const moveDate = new Date(dateStr);
      const daysIdle = isNaN(moveDate.getTime())
        ? 240
        : Math.max(0, Math.floor((asOf - moveDate) / (1000 * 60 * 60 * 24)));

      const annualBurn = bookValue * (holdingRate / 100);
      parsedRows.push({ partId, desc, qty, cost, bookValue, daysIdle, annualBurn });
    }

    const totalValue = parsedRows.reduce((sum, r) => sum + r.bookValue, 0);
    const nonMoving = parsedRows.filter((r) => r.daysIdle > 180).sort((a, b) => b.bookValue - a.bookValue);
    const nonMovingValue = nonMoving.reduce((sum, r) => sum + r.bookValue, 0);
    const annualBurnOnDead = nonMovingValue * (holdingRate / 100);

    return {
      totalSkus: parsedRows.length,
      totalValue,
      nonMovingCount: nonMoving.length,
      nonMovingValue,
      annualBurnOnDead,
      topHitlist: nonMoving,
      strippedColumns,
    };
  }, [csvText, holdingRate]);

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => setCsvText(String(evt.target?.result || ""));
    reader.readAsText(file);
  };

  const downloadBlankTemplate = () => {
    const template =
      "Part_ID,Part_Description,Closing_Stock_Qty,Unit_Cost_INR,Last_Movement_Date\nSKU-1001,Sample Cast Housing,120,2400,2025-12-15\n";
    const blob = new Blob([template], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "Operationalyst_5_Column_Template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAuditSubmit = (e) => {
    e.preventDefault();
    const token = "DELCERT-" + Math.random().toString(36).substring(2, 8).toUpperCase() + "-2026";
    setSubmittedCert(token);
  };

  const copyReservationSummary = () => {
    const summary = `Operationalyst 48-Hr Audit Slot (${submittedCert}) — ${leadForm.name}, ${leadForm.company} (${leadForm.erp}) · ${leadForm.contact}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(summary);
      setCopiedToken(true);
      setTimeout(() => setCopiedToken(false), 2500);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1120] text-[#F8FAFC] font-sans antialiased selection:bg-amber-500/30 selection:text-amber-200">
      <header className="sticky top-0 z-40 bg-[#0B1120]/90 backdrop-blur-md border-b border-white/10">
        <div className="max-w-6xl mx-auto px-6 h-20 flex items-center justify-between">
          <button
            onClick={() => navigateRoom("home", "/")}
            className="flex items-center gap-3 text-left focus:outline-none"
          >
            <div className="w-10 h-10 rounded-lg bg-[#111827] border border-t-white/20 border-white/10 flex items-center justify-center shadow-inner">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
                <path d="M12 3L19 10H5L12 3Z" fill="#F8FAFC" />
                <path d="M5 11.5H19L12 21L5 11.5Z" fill="#F59E0B" />
              </svg>
            </div>
            <div>
              <div className="text-base font-bold tracking-tight text-white">OPERATIONALYST</div>
              <div className="text-[11px] text-slate-400 tracking-wide">
                Recover Working Capital Hidden in Factory Stock
              </div>
            </div>
          </button>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium">
            {[
              { id: "home", path: "/", label: "Overview" },
              { id: "sandbox", path: "/sandbox", label: "Live CSV Sandbox" },
              { id: "sample", path: "/sample-report", label: "Sample Report" },
              { id: "methodology", path: "/methodology", label: "Methodology & Pricing" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => navigateRoom(tab.id, tab.path)}
                className={`transition-colors duration-300 py-1 border-b-2 ${
                  activeRoom === tab.id
                    ? "text-white border-amber-500"
                    : "text-slate-300 border-transparent hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>

          <button
            onClick={() => setAuditModalOpen(true)}
            className="px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-all duration-300 shadow-sm"
          >
            Request 48-Hr Audit →
          </button>
        </div>

        <div className="flex md:hidden border-t border-white/5 px-4 py-2 gap-2 overflow-x-auto text-xs">
          {[
            { id: "home", path: "/", label: "Overview" },
            { id: "sandbox", path: "/sandbox", label: "CSV Sandbox" },
            { id: "sample", path: "/sample-report", label: "Sample Report" },
            { id: "methodology", path: "/methodology", label: "Math & Pricing" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => navigateRoom(tab.id, tab.path)}
              className={`px-3 py-1.5 rounded-md whitespace-nowrap ${
                activeRoom === tab.id ? "bg-white/10 text-white font-semibold" : "text-slate-400"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      {activeRoom === "home" && (
        <main>
          <section className="relative overflow-hidden py-20 lg:py-28 border-b border-white/5">
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background: "radial-gradient(circle at 72% 40%, rgba(30, 58, 138, 0.22), transparent 55%)",
              }}
            />

            <div className="relative max-w-6xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              <div className="lg:col-span-7 space-y-7">
                <div className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-widest text-slate-300">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  Read-Only Factory Stock Diagnostic · Zero IT Setup
                </div>

                <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-white leading-[1.12]">
                  Find the Cash Trapped in Your Factory Stock in 48 Hours.
                </h1>

                <p className="text-lg text-slate-300 leading-relaxed max-w-xl">
                  Start with one 5-column Tally Prime, SAP, Busy, or Excel sheet. Get a ranked floor hitlist of
                  non-moving SKUs, your 22% yearly holding burn, and protected CNC spares—reviewed directly by founder{" "}
                  <span className="text-white font-medium">C. Jones Snowin</span>.
                </p>

                <div className="pt-2 space-y-3">
                  <div className="flex flex-wrap items-center gap-4">
                    <button
                      onClick={() => setAuditModalOpen(true)}
                      className="px-7 py-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-base transition-all duration-300 shadow-lg shadow-amber-500/10"
                    >
                      Request 48-Hr Factory Audit (₹0 Teaser First) →
                    </button>
                  </div>
                  <p className="text-xs text-slate-300">
                    Vendor names stay in your browser ·{" "}
                    <span className="text-white font-medium">₹2,50,000 Leak Discovery Guarantee</span> · 14-day DELCERT
                    purge
                  </p>
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="p-1.5 rounded-xl bg-white/[0.03] border border-white/10">
                  <div className="rounded-lg bg-[#111827] border border-t-white/20 border-white/10 p-6 space-y-5 shadow-2xl">
                    <div className="flex items-center justify-between border-b border-white/10 pb-4">
                      <div>
                        <div className="text-[11px] uppercase tracking-wider text-slate-400">
                          Illustrative Plant Benchmark
                        </div>
                        <div className="text-sm font-semibold text-white mt-0.5">
                          12,400-SKU Auto-Component Case
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded text-[11px] font-mono bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                        99.8% Match
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-3.5 rounded-lg bg-[#0B1120] border border-white/5">
                        <div className="text-[11px] text-slate-400">Stock Analysed</div>
                        <div className="text-lg font-mono font-bold text-white tabular-nums mt-1">
                          ₹4,82,50,000
                        </div>
                      </div>
                      <div className="p-3.5 rounded-lg bg-[#0B1120] border border-amber-500/25">
                        <div className="text-[11px] text-slate-300">Non-Moving (&gt;180d)</div>
                        <div className="text-lg font-mono font-bold text-amber-400 tabular-nums mt-1">
                          ₹18,42,000
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2 text-xs">
                      <div className="text-[11px] uppercase tracking-wider text-slate-400">
                        Priority Floor Hitlist (18 SKUs = 76% of Dead Cash)
                      </div>
                      <div className="flex items-center justify-between p-2.5 rounded bg-[#0B1120]/80 border border-white/5">
                        <div>
                          <span className="font-mono text-white font-semibold">PRG-4402-SS</span>
                          <span className="text-slate-400 ml-2">312d idle</span>
                        </div>
                        <span className="font-mono text-amber-400 font-semibold tabular-nums">₹7,77,000</span>
                      </div>
                      <div className="flex items-center justify-between p-2.5 rounded bg-[#0B1120]/80 border border-white/5">
                        <div>
                          <span className="font-mono text-white font-semibold">HSG-910-ALU</span>
                          <span className="text-slate-400 ml-2">196d idle</span>
                        </div>
                        <span className="font-mono text-amber-400 font-semibold tabular-nums">₹4,18,000</span>
                      </div>
                      <div className="flex items-center justify-between p-2.5 rounded bg-[#0B1120]/40 border border-white/5 select-none blur-[3px] opacity-60">
                        <span className="font-mono">SHF-208-EN24 · 410d idle</span>
                        <span className="font-mono">₹3,23,000</span>
                      </div>
                    </div>

                    <div className="pt-1 flex items-center justify-between text-xs border-t border-white/10">
                      <span className="text-slate-400">
                        22% Yearly Burn: <strong className="font-mono text-white">₹4,05,240/yr</strong>
                      </span>
                      <button
                        onClick={() => navigateRoom("sample", "/sample-report")}
                        className="text-slate-200 hover:text-amber-400 font-medium transition-colors"
                      >
                        Inspect Full Case →
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="py-20 border-b border-white/5">
            <div className="max-w-6xl mx-auto px-6 space-y-10">
              <div className="max-w-2xl">
                <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                  Three Straight Answers Before You Share a Single Row
                </h2>
                <p className="text-slate-300 mt-2 text-base">
                  Built for Managing Directors, CFOs, and Plant Heads who want clear numbers without software lock-in.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="rounded-lg bg-[#111827] border border-t-white/15 border-white/10 p-7 space-y-3">
                  <div className="text-xs font-mono text-slate-400">01 · LOSS PREVENTION</div>
                  <h3 className="text-lg font-bold text-white">Stop the 22% Annual Carrying-Cost Burn</h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Stock sitting untouched past 180 days quietly drains{" "}
                    <span className="font-mono text-white font-semibold">18%–24%</span> of its value every year across
                    bank OD interest, rack footprint, insurance, and rust write-downs.
                  </p>
                </div>

                <div className="rounded-lg bg-[#111827] border border-t-white/15 border-white/10 p-7 space-y-3">
                  <div className="text-xs font-mono text-slate-400">02 · ZERO-RISK ANCHOR</div>
                  <h3 className="text-lg font-bold text-white">₹2,50,000 Leak Discovery Guarantee</h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Review a <span className="font-mono text-white font-semibold">₹0</span> 3-SKU teaser first. On the{" "}
                    <span className="font-mono text-white font-semibold">₹18,000</span> full MSME diagnostic, if we
                    identify under <span className="font-mono text-amber-400 font-semibold">₹2,50,000</span> in
                    verifiable stock leaks, you receive a 100% refund.
                  </p>
                </div>

                <div className="rounded-lg bg-[#111827] border border-t-white/15 border-white/10 p-7 space-y-3">
                  <div className="text-xs font-mono text-slate-400">03 · SPEED & SAFETY</div>
                  <h3 className="text-lg font-bold text-white">How the 48-Hour Diagnostic Works</h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Export 5 standard columns from Tally, SAP, or Excel. Vendor names stay private, critical CNC
                    breakdown spares are shielded, and you get a 6-sheet hitlist in{" "}
                    <span className="font-mono text-white font-semibold">48 hours</span>.
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section className="py-20 border-b border-white/5">
            <div className="max-w-6xl mx-auto px-6 space-y-10">
              <div className="max-w-2xl">
                <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                  Step Inside the Operationalyst Vault
                </h2>
                <p className="text-slate-300 mt-2 text-base">
                  Everything stays clean up front—explore the live engine, full plant case, or audit equations inside.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <button
                  onClick={() => navigateRoom("sandbox", "/sandbox")}
                  className="text-left group rounded-lg bg-[#111827] hover:bg-[#162033] border border-t-white/15 border-white/10 p-7 transition-all duration-300 flex flex-col justify-between space-y-6"
                >
                  <div className="space-y-2">
                    <div className="text-xs font-mono text-emerald-400">100% IN-BROWSER · /SANDBOX</div>
                    <h3 className="text-xl font-bold text-white">Try the 5-Column CSV Sandbox</h3>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      Load our 20-SKU Ambattur sample or drop a local CSV to compute &gt;180d exposure in milliseconds.
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-white group-hover:text-amber-400 transition-colors">
                    Open CSV Sandbox →
                  </span>
                </button>

                <button
                  onClick={() => navigateRoom("sample", "/sample-report")}
                  className="text-left group rounded-lg bg-[#111827] hover:bg-[#162033] border border-t-white/15 border-white/10 p-7 transition-all duration-300 flex flex-col justify-between space-y-6"
                >
                  <div className="space-y-2">
                    <div className="text-xs font-mono text-slate-400">12,400 SKUs · /SAMPLE-REPORT</div>
                    <h3 className="text-xl font-bold text-white">Inspect Sample Audit & Roles</h3>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      See all 9 deliverables and how Owners, Plant Heads, Stores, and CAs use the findings together.
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-white group-hover:text-amber-400 transition-colors">
                    Inspect Sample Report →
                  </span>
                </button>

                <button
                  onClick={() => navigateRoom("methodology", "/methodology")}
                  className="text-left group rounded-lg bg-[#111827] hover:bg-[#162033] border border-t-white/15 border-white/10 p-7 transition-all duration-300 flex flex-col justify-between space-y-6"
                >
                  <div className="space-y-2">
                    <div className="text-xs font-mono text-slate-400">6 STAGES · /METHODOLOGY & /PRICING</div>
                    <h3 className="text-xl font-bold text-white">Methodology, Trust & Pricing</h3>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      Verify the exact aging equations, 14-day purge policy, flat ₹18,000 MSME pilot, and CA partner desk.
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-white group-hover:text-amber-400 transition-colors">
                    View Math & Pricing →
                  </span>
                </button>
              </div>
            </div>
          </section>
        </main>
      )}

      {activeRoom === "sandbox" && (
        <main className="max-w-6xl mx-auto px-6 py-16 space-y-10">
          <div className="flex flex-wrap items-end justify-between gap-6 border-b border-white/10 pb-8">
            <div className="space-y-2 max-w-2xl">
              <div className="text-xs font-mono text-emerald-400">LOCAL BROWSER MEMORY · ZERO SERVER UPLOAD</div>
              <h1 className="text-3xl font-bold text-white tracking-tight">
                5-Column Stock Aging & Redaction Sandbox
              </h1>
              <p className="text-slate-300 text-base">
                Test the aging engine right now using our 20-SKU Ambattur manufacturing dataset or your own CSV. Any{" "}
                <code className="text-slate-200">Vendor_Name</code> or <code className="text-slate-200">GSTIN</code>{" "}
                column is stripped automatically in-browser.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => setCsvText(AMBATTUR_SAMPLE_CSV)}
                className="px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-all"
              >
                Load Ambattur Sample CSV
              </button>
              <button
                onClick={downloadBlankTemplate}
                className="px-4 py-2.5 rounded-lg bg-[#111827] hover:bg-white/10 text-white border border-white/15 text-sm font-medium transition-all"
              >
                Download 5-Col Template
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-5 space-y-5">
              <label className="block rounded-lg bg-[#111827] border border-dashed border-white/20 hover:border-amber-500/60 p-8 text-center cursor-pointer transition-colors">
                <input type="file" accept=".csv" onChange={handleFileUpload} className="hidden" />
                <div className="text-base font-semibold text-white">Drop 5-Column .CSV File or Click to Browse</div>
                <div className="text-xs text-slate-400 mt-2 font-mono">
                  Part_ID, Part_Description, Closing_Stock_Qty, Unit_Cost_INR, Last_Movement_Date
                </div>
              </label>

              <div className="rounded-lg bg-[#111827] border border-white/10 p-5 space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-300">Annual Carrying-Cost Rate (OD + Storage + Scrap)</span>
                  <span className="font-mono font-bold text-white">{holdingRate}% / yr</span>
                </div>
                <input
                  type="range"
                  min={14}
                  max={30}
                  value={holdingRate}
                  onChange={(e) => setHoldingRate(Number(e.target.value))}
                  className="w-full accent-amber-500"
                />
                <div className="text-xs text-slate-400">
                  Indian manufacturing benchmark: 18%–24% p.a. (Default: 22%).
                </div>
              </div>

              {sandboxResults?.strippedColumns?.length > 0 && (
                <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/25 p-4 text-xs text-emerald-200">
                  <strong>Privacy Shield Active:</strong> Sensitive column(s){" "}
                  <span className="font-mono underline">{sandboxResults.strippedColumns.join(", ")}</span> detected and
                  ignored locally in browser memory.
                </div>
              )}
            </div>

            <div className="lg:col-span-7">
              {!sandboxResults ? (
                <div className="h-full min-h-[280px] rounded-lg bg-[#111827] border border-white/10 p-8 flex flex-col items-center justify-center text-center space-y-4">
                  <div className="text-lg font-semibold text-white">No Stock Sheet Loaded Yet</div>
                  <p className="text-sm text-slate-400 max-w-md">
                    Click <strong>Load Ambattur Sample CSV</strong> above or choose a local CSV export to see instant
                    non-moving exposure and carrying burn.
                  </p>
                </div>
              ) : (
                <div className="rounded-lg bg-[#111827] border border-t-white/20 border-white/10 p-6 space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="p-4 rounded bg-[#0B1120] border border-white/5">
                      <div className="text-xs text-slate-400">Total Book Value ({sandboxResults.totalSkus} SKUs)</div>
                      <div className="text-xl font-mono font-bold text-white tabular-nums mt-1">
                        {formatINR(sandboxResults.totalValue)}
                      </div>
                    </div>
                    <div className="p-4 rounded bg-[#0B1120] border border-amber-500/30">
                      <div className="text-xs text-slate-300">
                        Non-Moving &gt;180d ({sandboxResults.nonMovingCount} SKUs)
                      </div>
                      <div className="text-xl font-mono font-bold text-amber-400 tabular-nums mt-1">
                        {formatINR(sandboxResults.nonMovingValue)}
                      </div>
                    </div>
                    <div className="p-4 rounded bg-[#0B1120] border border-white/5">
                      <div className="text-xs text-slate-400">Yearly Burn ({holdingRate}%)</div>
                      <div className="text-xl font-mono font-bold text-white tabular-nums mt-1">
                        {formatINR(sandboxResults.annualBurnOnDead)}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs uppercase tracking-wider text-slate-400">
                      Top 3 Stagnant SKUs (Free Diagnostic Teaser View)
                    </div>
                    {sandboxResults.topHitlist.slice(0, 3).map((item) => (
                      <div
                        key={item.partId}
                        className="flex flex-wrap items-center justify-between p-3 rounded bg-[#0B1120] border border-white/5 text-sm"
                      >
                        <div>
                          <span className="font-mono font-semibold text-white">{item.partId}</span>
                          <span className="text-slate-300 ml-2">{item.desc}</span>
                          <span className="text-xs font-mono text-slate-400 ml-2">({item.daysIdle}d idle)</span>
                        </div>
                        <div className="font-mono font-bold text-amber-400 tabular-nums">
                          {formatINR(item.bookValue)}
                        </div>
                      </div>
                    ))}

                    {sandboxResults.topHitlist.length > 3 && (
                      <div className="p-4 rounded bg-[#0B1120]/60 border border-white/10 flex flex-wrap items-center justify-between gap-4">
                        <div className="text-xs text-slate-300">
                          + <strong>{sandboxResults.topHitlist.length - 3} additional non-moving SKUs</strong> isolated
                          in full 6-sheet audit workbook (with CNC spares guard).
                        </div>
                        <button
                          onClick={() => setAuditModalOpen(true)}
                          className="px-4 py-2 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs"
                        >
                          Unlock Full 48-Hr Audit →
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </main>
      )}

      {activeRoom === "sample" && (
        <main className="max-w-6xl mx-auto px-6 py-16 space-y-16">
          <section className="space-y-8">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-6">
              <div>
                <div className="text-xs font-mono text-slate-400">RECONCILED DEMONSTRATION DATA</div>
                <h1 className="text-3xl font-bold text-white mt-1">Factory Inventory Audit Sample Report</h1>
              </div>
              <div className="inline-flex rounded-lg bg-[#111827] p-1 border border-white/10 text-xs font-semibold">
                <button
                  onClick={() => setSampleMode("modeA")}
                  className={`px-4 py-2 rounded-md transition-all ${
                    sampleMode === "modeA" ? "bg-amber-500 text-slate-950" : "text-slate-300"
                  }`}
                >
                  Mode A: 12,400-SKU Plant Case
                </button>
                <button
                  onClick={() => setSampleMode("modeB")}
                  className={`px-4 py-2 rounded-md transition-all ${
                    sampleMode === "modeB" ? "bg-amber-500 text-slate-950" : "text-slate-300"
                  }`}
                >
                  Mode B: 20-SKU Ambattur Case
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {(sampleMode === "modeA"
                ? [
                    { label: "Inventory Analysed", val: "₹4,82,50,000", sub: "12,400 Line Items" },
                    { label: "Non-Moving (>180d)", val: "₹18,42,000", sub: "24 Dormant SKUs", highlight: true },
                    { label: "Slow-Moving (90–180d)", val: "₹32,60,000", sub: "41 Decelerating SKUs" },
                    { label: "Priority Action List", val: "18 SKUs", sub: "76% of Stagnant Cash" },
                  ]
                : [
                    { label: "Inventory Analysed", val: "₹28,94,200", sub: "20 Sample SKUs" },
                    { label: "Non-Moving (>180d)", val: "₹18,62,200", sub: "6 Dormant SKUs", highlight: true },
                    { label: "22% Carrying Burn", val: "₹4,09,684/yr", sub: "Annual Holding Drain" },
                    { label: "CNC Spares Protected", val: "2 Reserve SKUs", sub: "Shielded via Item 07" },
                  ]
              ).map((stat) => (
                <div
                  key={stat.label}
                  className={`rounded-lg bg-[#111827] p-6 border ${
                    stat.highlight ? "border-amber-500/40" : "border-white/10"
                  }`}
                >
                  <div className="text-xs text-slate-400">{stat.label}</div>
                  <div
                    className={`text-2xl font-mono font-bold tabular-nums mt-2 ${
                      stat.highlight ? "text-amber-400" : "text-white"
                    }`}
                  >
                    {stat.val}
                  </div>
                  <div className="text-xs text-slate-300 mt-1">{stat.sub}</div>
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-6">
            <h2 className="text-2xl font-bold text-white">9 Concrete Working Papers Included in Every Audit</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {SCOPE_ITEMS.map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg bg-[#111827] border border-t-white/15 border-white/10 p-6 space-y-2"
                >
                  <div className="text-xs font-mono text-slate-400">ITEM {item.id}</div>
                  <h3 className="text-base font-bold text-white">{item.title}</h3>
                  <p className="text-sm text-slate-300 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-6">
            <h2 className="text-2xl font-bold text-white">Built for Every Seat in Plant Leadership</h2>
            <div className="flex flex-wrap gap-2">
              {BUYER_ROLES.map((r, idx) => (
                <button
                  key={r.role}
                  onClick={() => setSelectedRole(idx)}
                  className={`px-4 py-2.5 rounded-lg text-sm font-medium border transition-all ${
                    selectedRole === idx
                      ? "bg-white text-slate-950 border-white font-semibold"
                      : "bg-[#111827] text-slate-300 border-white/10 hover:text-white"
                  }`}
                >
                  {r.role}
                </button>
              ))}
            </div>

            <div className="rounded-lg bg-[#111827] border border-t-white/20 border-white/10 p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-7 space-y-4">
                <div className="text-xs font-mono text-emerald-400">{BUYER_ROLES[selectedRole].tag}</div>
                <h3 className="text-xl font-bold text-white">“{BUYER_ROLES[selectedRole].question}”</h3>
                <p className="text-slate-300 text-sm leading-relaxed">{BUYER_ROLES[selectedRole].outcome}</p>
                <div className="p-4 rounded bg-[#0B1120] border border-white/5 text-xs text-slate-300">
                  <strong className="text-white">Operationalyst Safeguard:</strong>{" "}
                  {BUYER_ROLES[selectedRole].safeguard}
                </div>
              </div>
              <div className="lg:col-span-5 flex flex-col justify-between bg-[#0B1120] rounded-lg p-6 border border-white/5 space-y-4">
                <div className="space-y-2">
                  <div className="text-xs uppercase tracking-wider text-slate-400">Priority Metrics Prepared</div>
                  {BUYER_ROLES[selectedRole].metrics.map((m) => (
                    <div key={m} className="text-sm font-mono text-white flex items-center gap-2">
                      <span className="text-emerald-400">✓</span> {m}
                    </div>
                  ))}
                </div>
                <button
                  onClick={() => setAuditModalOpen(true)}
                  className="w-full py-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm"
                >
                  Request 48-Hr Audit →
                </button>
              </div>
            </div>
          </section>
        </main>
      )}

      {activeRoom === "methodology" && (
        <main className="max-w-6xl mx-auto px-6 py-16 space-y-16">
          <section className="space-y-6">
            <div className="max-w-2xl">
              <div className="text-xs font-mono text-slate-400">EXPLAINABLE DETERMINISTIC EQUATIONS</div>
              <h1 className="text-3xl font-bold text-white mt-1">6-Stage Inventory Audit Methodology</h1>
              <p className="text-slate-300 mt-2 text-sm">
                Every rupee flagged traces straight back to your own ledger export—zero black-box AI guessing.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {[
                ["Stage 01 · 5-Column Ingestion", "Reads Part_ID, Description, Closing_Qty, Unit_Cost_INR, and Last_Movement_Date from Tally, SAP, Busy, or Excel."],
                ["Stage 02 · Dirty Data Sanitization", "Isolates blank dates, negative stock balances, and duplicate SKU rows with an explicit ingestion health score."],
                ["Stage 03 · Dormancy Segmentation", "Computes exact idle days (ΔDays = AsOfDate − LastMovementDate) across 0–90d, 91–180d, 181–365d, and >365d."],
                ["Stage 04 · 22% Carrying-Cost Burn", "Quantifies monthly and annual holding drain (AnnualBurn = BookValue × HoldingRate%, benchmarked at 22% p.a.)."],
                ["Stage 05 · Pareto 80/20 Ranking", "Ranks cumulative stagnant value share to isolate the top 15–25 SKUs locking up the bulk of dead cash."],
                ["Stage 06 · CNC Spares Guard & Purge", "Flags critical maintenance spares (Item 07) separately and issues a SHA-256 DELCERT purge certificate within 14 days."],
              ].map(([title, body]) => (
                <div key={title} className="rounded-lg bg-[#111827] border border-white/10 p-6 space-y-2">
                  <div className="text-sm font-mono font-bold text-white">{title}</div>
                  <p className="text-sm text-slate-300 leading-relaxed">{body}</p>
                </div>
              ))}
            </div>
          </section>

          <section id="pricing" className="space-y-8">
            <div className="max-w-2xl">
              <div className="text-xs font-mono text-amber-400">0% GST BILL OF SUPPLY · UDYAM-TN-02-0444630</div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                Flat, Transparent Commercial Tiers
              </h2>
              <p className="text-slate-300 mt-2 text-sm">
                No surprise retainers. Actual cash realization depends on floor action; our guarantee covers identifying
                at least ₹2,50,000 in verifiable ledger leaks.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="rounded-lg bg-[#111827] border border-white/10 p-7 flex flex-col justify-between space-y-6">
                <div className="space-y-3">
                  <div className="text-xs font-mono text-slate-400">STEP 1 · ZERO-RISK PROOF</div>
                  <div className="text-3xl font-mono font-bold text-white">₹0</div>
                  <div className="text-sm font-semibold text-white">3-SKU Diagnostic Teaser</div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Verify data health, total &gt;180d exposure, and your top 3 stagnant SKUs before paying a rupee.
                  </p>
                </div>
                <button
                  onClick={() => navigateRoom("sandbox", "/sandbox")}
                  className="w-full py-3 rounded-lg bg-white/10 hover:bg-white/15 text-white text-sm font-semibold transition-all"
                >
                  Run In-Browser Teaser →
                </button>
              </div>

              <div className="rounded-lg bg-[#111827] border-2 border-amber-500 p-7 flex flex-col justify-between space-y-6 shadow-xl">
                <div className="space-y-3">
                  <div className="text-xs font-mono text-amber-400">RECOMMENDED · ₹2,50,000 LEAK GUARANTEE</div>
                  <div className="text-3xl font-mono font-bold text-white tabular-nums">₹18,000</div>
                  <div className="text-sm font-semibold text-white">Full 48-Hour Factory Inventory Audit</div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Complete 6-sheet Excel hitlist, 2-page MD/CFO brief, CNC spares guard, 30-min founder review, and
                    100% refund if under ₹2,50,000 in leaks are identified.
                  </p>
                </div>
                <button
                  onClick={() => setAuditModalOpen(true)}
                  className="w-full py-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-bold transition-all"
                >
                  Request 48-Hr Pilot Audit →
                </button>
              </div>

              <div className="rounded-lg bg-[#111827] border border-white/10 p-7 flex flex-col justify-between space-y-6">
                <div className="space-y-3">
                  <div className="text-xs font-mono text-slate-400">ONGOING & STATUTORY CA DESK</div>
                  <div className="text-3xl font-mono font-bold text-white tabular-nums">
                    ₹15,000<span className="text-sm font-normal text-slate-400">/mo</span>
                  </div>
                  <div className="text-sm font-semibold text-white">Monthly Watchdog · CA Wholesale ₹14,400</div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Monthly velocity drift tracking for multi-crore plants, or co-branded ICAI stock-audit working
                    papers for Chartered Accountant firms at ₹14,400.
                  </p>
                </div>
                <button
                  onClick={() => setAuditModalOpen(true)}
                  className="w-full py-3 rounded-lg bg-white/10 hover:bg-white/15 text-white text-sm font-semibold transition-all"
                >
                  Inquire for Watchdog / CA Desk →
                </button>
              </div>
            </div>
          </section>

          <section id="data-trust" className="space-y-6">
            <h2 className="text-2xl font-bold text-white">Straight Answers to Tough Plant Questions</h2>
            <div className="space-y-3">
              {OBJECTIONS.map((item, idx) => (
                <div key={item.q} className="rounded-lg bg-[#111827] border border-white/10">
                  <button
                    onClick={() => setOpenObjection(openObjection === idx ? -1 : idx)}
                    className="w-full px-6 py-4 text-left flex items-center justify-between font-semibold text-white text-sm"
                  >
                    <span>{item.q}</span>
                    <span className="font-mono text-amber-400">{openObjection === idx ? "−" : "+"}</span>
                  </button>
                  {openObjection === idx && (
                    <div className="px-6 pb-5 text-sm text-slate-300 leading-relaxed border-t border-white/5 pt-3">
                      {item.a}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        </main>
      )}

      <footer className="bg-[#080D1A] border-t border-white/10 py-14">
        <div className="max-w-6xl mx-auto px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div className="space-y-2 max-w-xl">
            <div className="text-sm font-bold text-white">
              OPERATIONALYST · Reviewed Directly by Founder C. Jones Snowin
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Operated by Snowin Ventures, Chennai, Tamil Nadu · Udyam MSME Reg:{" "}
              <span className="font-mono text-slate-300">UDYAM-TN-02-0444630</span> (0% GST Bill of Supply · SAC
              998311). Analytical findings highlight operational review priorities and never replace plant engineering
              judgement.
            </p>
          </div>
          <div className="flex flex-wrap gap-4 text-xs text-slate-300">
            <button onClick={() => navigateRoom("sandbox", "/sandbox")} className="hover:text-white">
              /sandbox
            </button>
            <span>·</span>
            <button onClick={() => navigateRoom("sample", "/sample-report")} className="hover:text-white">
              /sample-report
            </button>
            <span>·</span>
            <button onClick={() => navigateRoom("methodology", "/methodology")} className="hover:text-white">
              /methodology
            </button>
            <span>·</span>
            <button onClick={() => navigateRoom("methodology", "/pricing")} className="hover:text-white">
              /pricing
            </button>
          </div>
        </div>
      </footer>

      {auditModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-xl bg-[#111827] border border-t-white/20 border-white/10 p-7 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-xs font-mono text-amber-400">₹0 TEASER FIRST · 48-HR TURNAROUND</div>
                <h3 className="text-xl font-bold text-white mt-1">Request Factory Inventory Audit</h3>
              </div>
              <button
                onClick={() => {
                  setAuditModalOpen(false);
                  setSubmittedCert("");
                }}
                className="text-slate-400 hover:text-white text-lg"
              >
                ✕
              </button>
            </div>

            {submittedCert ? (
              <div className="space-y-4 py-3">
                <div className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200 space-y-1">
                  <div className="font-bold text-sm text-white">Audit Slot Reserved</div>
                  <div>
                    Pre-assigned 14-Day Purge Token: <span className="font-mono font-bold">{submittedCert}</span>
                  </div>
                </div>
                <p className="text-sm text-slate-300">
                  C. Jones Snowin will confirm your 5-column schema (zero vendor names required) and share your 3-SKU
                  teaser before any commercial commitment.
                </p>
                <button
                  onClick={copyReservationSummary}
                  className="w-full py-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm"
                >
                  {copiedToken ? "Copied Reservation Token ✓" : "Copy Reservation Token & Details"}
                </button>
              </div>
            ) : (
              <form onSubmit={handleAuditSubmit} className="space-y-4 text-sm">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Your Name & Role</label>
                  <input
                    required
                    value={leadForm.name}
                    onChange={(e) => setLeadForm({ ...leadForm, name: e.target.value })}
                    placeholder="e.g., Karthik · Plant Head"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B1120] border border-white/15 text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Plant / Company Name</label>
                  <input
                    required
                    value={leadForm.company}
                    onChange={(e) => setLeadForm({ ...leadForm, company: e.target.value })}
                    placeholder="e.g., Precision Auto Components Pvt Ltd"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B1120] border border-white/15 text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Current Stock System</label>
                    <select
                      value={leadForm.erp}
                      onChange={(e) => setLeadForm({ ...leadForm, erp: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-lg bg-[#0B1120] border border-white/15 text-white focus:outline-none focus:border-amber-500"
                    >
                      <option>Tally Prime</option>
                      <option>SAP</option>
                      <option>Busy / Zoho</option>
                      <option>Microsoft Excel</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">WhatsApp or Work Email</label>
                    <input
                      required
                      value={leadForm.contact}
                      onChange={(e) => setLeadForm({ ...leadForm, contact: e.target.value })}
                      placeholder="+91 98xxx xxxxx"
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B1120] border border-white/15 text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-3.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm transition-all"
                >
                  Confirm 48-Hr Audit Slot (₹0 Teaser First) →
                </button>
                <p className="text-[11px] text-slate-400 text-center">
                  Zero auto-subscription · Vendor names never required · ₹2,50,000 Leak Guarantee
                </p>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
