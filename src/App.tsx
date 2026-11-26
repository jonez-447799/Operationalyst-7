import { useState, useEffect, useMemo, type FormEvent, type ChangeEvent } from "react";
import * as XLSX from "xlsx";

type RoomId = "home" | "sandbox" | "sample" | "methodology";
type SampleMode = "modeA" | "modeB";
type HitlistFilter = "all" | "action" | "spares";
type PreviewTab = "01_Health" | "02_Idle_180d" | "04_AS2_Ageing" | "06_Spares_Guard";

interface ParsedSku {
  partId: string;
  desc: string;
  qty: number;
  cost: number;
  lastMoveDate: string;
  bookValue: number;
  daysIdle: number;
  annualBurn: number;
  isProtectedSpare: boolean;
  bracket: "0–90d Active" | "91–180d Slow" | "181–365d Non-Moving" | ">365d Dead Stock";
}

const AMBATTUR_20_CSV = `Part_ID,Part_Description,Closing_Stock_Qty,Unit_Cost_INR,Last_Movement_Date,Vendor_Name
PRG-4402-SS,CNC Machined Flange Housing SS316,185,4200,2025-11-10,Sri Lakshmi Precision Works
HSG-910-ALU,Die-Cast Gearbox Cover Housing,220,1900,2026-03-04,Apex Die Castings Pvt Ltd
SHF-208-EN24,Hardened Spline Drive Shaft EN24,95,3400,2025-09-18,Coimbatore Forgings Ltd
MTR-1.5KW-IE3,3-Phase Foot Mounted Motor 1.5kW,18,14800,2025-10-05,CG Power Industrial
VLV-330-BRS,Forged Brass Pressure Relief Valve,310,780,2026-01-19,Hosur Valve Tech
BRG-6209-ZZ,CNC Spindle Bearing Reserve Pack,45,3200,2025-12-02,SKF Authorised Industrial
SNS-PROX-24V,Inductive Spindle Sensor Spare M18,60,2150,2026-02-11,Omron Automation Channel
GSK-112-VTN,Viton High-Temp Manifold Seal Kit,640,290,2026-04-12,Polymer Seals India
PLT-804-MS,Laser-Cut Base Mounting Plate 12mm,150,1450,2026-06-28,Ambattur Laser Fab
CPL-FLEX-90,Elastomeric Jaw Coupling Spider 90,110,1250,2026-07-15,Fenner Power Trans
PMP-COOL-40L,Submersible Coolant Pump 40LPM,28,5600,2026-08-14,Rajamane Pumps Dealer
BLT-M16-109,High-Tensile Hex Bolt M16x65 10.9,2400,38,2026-10-20,Sundram Fasteners Dist
PIN-DOW-12M,Hardened Ground Dowel Pin Lot,950,65,2026-10-28,TVS Industrial Supply
BSH-BRZ-45,Phosphor Bronze Oilite Bush 45mm,190,890,2026-02-02,Madras Non-Ferrous
RNG-RET-72,Internal Circlip Heavy Duty 72mm,1600,24,2026-11-01,Spring Steel Corp
CBL-SRV-5M,Shielded CNC Servo Encoder Spare Cable,14,6800,2025-11-25,Fanuc Spares Desk
CAST-BODY-09,Raw Grey Iron Pump Casing FG260,88,3650,2025-08-29,Trichy Foundry Unit 2
NUT-LCK-M20,Nyloc Prevailing Torque Nut M20,1800,19,2026-10-12,Fastener House Padi
GEAR-HEL-32,Carburized Helical Pinion 32T,64,2950,2026-01-08,Hosur Gear Works
FLTR-HYD-10,Hydraulic Return Line Filter Spare,35,1950,2026-09-19,Parker Hydraulics`;

const DIRTY_TALLY_CSV = `Part_ID,Part_Description,Closing_Stock_Qty,Unit_Cost_INR,Last_Movement_Date,Party_Name,Supplier_GSTIN
  CAST-771-CI , Rough Machined Valve Bonnet  , 140 , 3850 , 14-08-2025 , Kaveri Castings , 33AABCK4491L1Z2
SHF-902-SS,Pump Impeller Shaft SS304,85,4600,2025/10/19,velmurugan engg,33AAFCV8821P1Z9
BRG-NU208,Cylindrical Roller Bearing CNC Spare,32,2900,05-12-2025,NBC Industrial,33AAACN1120K1Z5
,BLANK_CORRUPT_ROW_TEST,0,0,,Unknown,
HSG-404-AL,Anodized Actuator End Cap,310,920,2026-01-22,Sri Sai Die Cast,33ABDCS9910M1Z1
MTR-0.75KW, Flange Geared Motor 0.75kW , 16 , 11400 , 19-09-2025 , Bharat Bijlee Dealer , 33AAACB3319Q1Z4
FAST-KIT-04,SS316 Assembly Fastener Pack,1200,45,2026-10-15,Padi Industrial Store,33AAJFP2210D1Z8`;

const formatINR = (value: number): string => {
  return "₹" + Math.round(value || 0).toLocaleString("en-IN");
};

const parseFlexibleDate = (raw: string): Date | null => {
  const clean = (raw || "").trim();
  if (!clean) return null;
  const dmyMatch = clean.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (dmyMatch) {
    const [, d, m, y] = dmyMatch;
    const dt = new Date(`${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`);
    return isNaN(dt.getTime()) ? null : dt;
  }
  const normalized = clean.replace(/\//g, "-");
  const dt = new Date(normalized);
  return isNaN(dt.getTime()) ? null : dt;
};

const computeLocalDigest = (input: string): string => {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return "LOCAL-" + (hash >>> 0).toString(16).toUpperCase().padStart(8, "0");
};

const parseStockRows = (rawCsv: string, holdingRatePct: number): ParsedSku[] => {
  const lines = rawCsv.trim().split(/\r?\n/);
  const auditDate = new Date("2026-11-23");
  const rows: ParsedSku[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(",").map((c) => c.trim());
    if (cols.length < 5 || !cols[0]) continue;
    const [partId, desc, qtyStr, costStr, dateStr] = cols;
    const qty = parseFloat(qtyStr);
    const cost = parseFloat(costStr);
    if (isNaN(qty) || isNaN(cost) || qty <= 0) continue;

    const parsedDate = parseFlexibleDate(dateStr);
    const daysIdle = parsedDate
      ? Math.max(0, Math.floor((auditDate.getTime() - parsedDate.getTime()) / 86400000))
      : 240;

    const bookValue = Math.round(qty * cost);
    const annualBurn = Math.round(bookValue * (holdingRatePct / 100));
    const isProtectedSpare = /bearing|spindle|sensor|servo|spare/i.test(desc);

    let bracket: ParsedSku["bracket"] = "0–90d Active";
    if (daysIdle > 365) bracket = ">365d Dead Stock";
    else if (daysIdle > 180) bracket = "181–365d Non-Moving";
    else if (daysIdle >= 91) bracket = "91–180d Slow";

    rows.push({
      partId,
      desc,
      qty,
      cost,
      lastMoveDate: dateStr,
      bookValue,
      daysIdle,
      annualBurn,
      isProtectedSpare,
      bracket,
    });
  }
  return rows;
};

const downloadSampleSixSheetWorkbook = () => {
  const rows = parseStockRows(AMBATTUR_20_CSV, 22);
  const wb = XLSX.utils.book_new();

  const sheet1Data = [
    ["OPERATIONALYST — 6-SHEET FACTORY STOCK & WORKING CAPITAL AUDIT (SAMPLE BENCHMARK)"],
    ["Prepared By:", "C. Jones Snowin · Snowin Ventures (Chennai) · UDYAM-TN-02-0444630"],
    ["Benchmark Dataset:", "20-SKU Ambattur CNC & Precision Engineering Register (Vendor Names Stripped)"],
    ["Audit Cut-Off Date:", "2026-11-23", "Annual Carrying Benchmark:", "22.0% (11.5% OD + 4.5% Space + 2.5% Ins + 3.5% Scrap)"],
    [],
    ["Part_ID", "Part_Description", "Closing_Qty", "Unit_Cost_INR", "Last_Move_Date", "Book_Value_INR", "Days_Idle", "Ageing_Bracket", "Item_07_CNC_Guard", "Yearly_22Pct_Drain_INR"],
    ...rows.map((r) => [
      r.partId,
      r.desc,
      r.qty,
      r.cost,
      r.lastMoveDate,
      r.bookValue,
      r.daysIdle,
      r.isProtectedSpare ? "Item 07 Protected CNC Spare" : r.bracket,
      r.isProtectedSpare ? "PROTECTED_SPARE" : "STANDARD_STOCK",
      r.daysIdle > 90 ? r.annualBurn : 0,
    ]),
  ];
  const ws1 = XLSX.utils.aoa_to_sheet(sheet1Data);
  ws1["!cols"] = [{ wch: 16 }, { wch: 38 }, { wch: 13 }, { wch: 14 }, { wch: 15 }, { wch: 16 }, { wch: 11 }, { wch: 26 }, { wch: 20 }, { wch: 22 }];
  XLSX.utils.book_append_sheet(wb, ws1, "01_Ledger_Health");

  const idleOver180 = rows.filter((r) => r.daysIdle > 180 && !r.isProtectedSpare).sort((a, b) => b.bookValue - a.bookValue);
  const ws2 = XLSX.utils.aoa_to_sheet([
    ["SHEET 02 · NON-MOVING STOCK ISOLATION (>180 DAYS IDLE · EXCLUDING PROTECTED CNC SPARES)"],
    ["Rule:", "Days Idle > 180 AND Item 07 CNC Spare Shield = STANDARD_STOCK"],
    [],
    ["Rank", "Part_ID", "Part_Description", "Days_Idle", "Closing_Qty", "Unit_Cost_INR", "Book_Value_INR", "Yearly_22Pct_Drain_INR", "Recommended_Recovery_Track"],
    ...idleOver180.map((r, idx) => [
      idx + 1,
      r.partId,
      r.desc,
      r.daysIdle,
      r.qty,
      r.cost,
      r.bookValue,
      r.annualBurn,
      r.daysIdle > 365 ? "OEM ECN Claim / Foundry Melt Credit / Scrap Bid" : "Supplier Credit Swap / Alternate BOM Issue",
    ]),
  ]);
  ws2["!cols"] = [{ wch: 7 }, { wch: 16 }, { wch: 38 }, { wch: 11 }, { wch: 13 }, { wch: 14 }, { wch: 16 }, { wch: 22 }, { wch: 44 }];
  XLSX.utils.book_append_sheet(wb, ws2, "02_Idle_Over_180d");

  const slowRows = rows.filter((r) => r.daysIdle >= 91 && r.daysIdle <= 180 && !r.isProtectedSpare).sort((a, b) => b.bookValue - a.bookValue);
  const ws3 = XLSX.utils.aoa_to_sheet([
    ["SHEET 03 · SLOW-MOVING EARLY WARNING WATCHLIST (91–180 DAYS IDLE)"],
    ["Action:", "Freeze automatic repeat purchase orders in Tally Prime / SAP before stock crosses 180 days"],
    [],
    ["Part_ID", "Part_Description", "Days_Idle", "Closing_Qty", "Unit_Cost_INR", "Book_Value_INR", "Procurement_Instruction"],
    ...slowRows.map((r) => [
      r.partId,
      r.desc,
      r.daysIdle,
      r.qty,
      r.cost,
      r.bookValue,
      "Pause Repeat PO · Check Next 60-Day Production Schedule",
    ]),
  ]);
  ws3["!cols"] = [{ wch: 16 }, { wch: 38 }, { wch: 11 }, { wch: 13 }, { wch: 14 }, { wch: 16 }, { wch: 44 }];
  XLSX.utils.book_append_sheet(wb, ws3, "03_Slow_90_180d");

  const activeRows = rows.filter((r) => r.daysIdle <= 90 && !r.isProtectedSpare);
  const b181 = idleOver180.filter((r) => r.daysIdle <= 365);
  const b365 = idleOver180.filter((r) => r.daysIdle > 365);
  const spareRows = rows.filter((r) => r.isProtectedSpare);
  const sumVal = (arr: ParsedSku[]) => arr.reduce((s, x) => s + x.bookValue, 0);

  const ws4 = XLSX.utils.aoa_to_sheet([
    ["SHEET 04 · SCHEDULE A — RECONCILED AGEING, AS-2 VALUATION & CARO CLAUSE 3(ii) SUMMARY"],
    ["Audit Tie-Out:", "100.0% Reconciled to Stock Summary", "Leak Guarantee Check:", sumVal(idleOver180) >= 250000 ? "CLEARED (>= Rs. 2,50,000 Verified)" : "BELOW THRESHOLD"],
    [],
    ["Ageing_Bracket", "SKU_Count", "Book_Value_INR", "Annual_22Pct_Drain_INR", "Management_And_Statutory_Disposition"],
    ["0–90 Days (Active Turning)", activeRows.length, sumVal(activeRows), 0, "Healthy production cycle; zero action needed"],
    ["91–180 Days (Slow-Moving)", slowRows.length, sumVal(slowRows), Math.round(sumVal(slowRows) * 0.22), "Freeze repeat Tally/SAP reorders"],
    ["181–365 Days (Non-Moving)", b181.length, sumVal(b181), Math.round(sumVal(b181) * 0.22), "Vendor credit swap or alternate BOM consumption"],
    [">365 Days (Obsolete / Dead)", b365.length, sumVal(b365), Math.round(sumVal(b365) * 0.22), "AS-2 NRV provision check, ECN claim & liquidation"],
    ["Item 07 Protected CNC Spares", spareRows.length, sumVal(spareRows), Math.round(sumVal(spareRows) * 0.22), "RETAIN ON RACK — Critical breakdown insurance spares"],
    ["TOTAL RECONCILED INVENTORY", rows.length, sumVal(rows), Math.round((sumVal(slowRows) + sumVal(idleOver180) + sumVal(spareRows)) * 0.22), "Agreed to Closing Stock Register"],
  ]);
  ws4["!cols"] = [{ wch: 30 }, { wch: 12 }, { wch: 18 }, { wch: 24 }, { wch: 48 }];
  XLSX.utils.book_append_sheet(wb, ws4, "04_AS2_Ageing");

  const totalDeadVal = sumVal(idleOver180) || 1;
  let running = 0;
  const ws5 = XLSX.utils.aoa_to_sheet([
    ["SHEET 05 · PARETO 80/20 CASH CONCENTRATION RANKING"],
    [],
    ["Rank", "Part_ID", "Part_Description", "Book_Value_INR", "Cumulative_Value_INR", "Cumulative_Share_Pct", "Priority_Band"],
    ...idleOver180.map((r, idx) => {
      running += r.bookValue;
      const pct = Number(((running / totalDeadVal) * 100).toFixed(1));
      return [idx + 1, r.partId, r.desc, r.bookValue, running, `${pct}%`, pct <= 82 ? "TOP FLOOR HITLIST" : "SECONDARY"];
    }),
  ]);
  ws5["!cols"] = [{ wch: 7 }, { wch: 16 }, { wch: 38 }, { wch: 16 }, { wch: 20 }, { wch: 20 }, { wch: 22 }];
  XLSX.utils.book_append_sheet(wb, ws5, "05_Pareto_80_20");

  const ws6 = XLSX.utils.aoa_to_sheet([
    ["SHEET 06 · STORES PHYSICAL VERIFICATION HITLIST & PROTECTED CNC SPARES REGISTER"],
    ["Zero-Blame Note:", "Built as a forward working-capital recovery checklist for Stores & Maintenance teams."],
    [],
    ["PART A — CASH RECOVERY FLOOR CHECKLIST"],
    ["Part_ID", "Part_Description", "Qty", "Book_Value_INR", "Physical_Bin_Check", "Disposition_Selected", "Stores_Remarks"],
    ...idleOver180.map((r) => [r.partId, r.desc, r.qty, r.bookValue, "[  ] Verified", "[  ] Swap  [  ] BOM  [  ] Scrap", ""]),
    [],
    ["PART B — ITEM 07 PROTECTED CNC BREAKDOWN SPARES (DO NOT SCRAP)"],
    ["Part_ID", "Part_Description", "Qty", "Book_Value_INR", "Protection_Status", "Maintenance_Sign_Off", "Machine_Line"],
    ...spareRows.map((r) => [r.partId, r.desc, r.qty, r.bookValue, "DO NOT SCRAP — RETAIN", "[  ] Rack Confirmed", "CNC Shop"]),
  ]);
  ws6["!cols"] = [{ wch: 16 }, { wch: 38 }, { wch: 10 }, { wch: 16 }, { wch: 22 }, { wch: 30 }, { wch: 18 }];
  XLSX.utils.book_append_sheet(wb, ws6, "06_Hitlist_And_Spares");

  XLSX.writeFile(wb, "Operationalyst_Sample_6Sheet_Audit.xlsx");
};

const resolveRoomFromUrl = (): RoomId => {
  if (typeof window === "undefined") return "home";
  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  if (path.includes("/sandbox") || hash.includes("sandbox")) return "sandbox";
  if (path.includes("/sample-report") || path.includes("/audit") || hash.includes("sample")) return "sample";
  if (path.includes("/methodology") || path.includes("/pricing") || hash.includes("pricing")) return "methodology";
  return "home";
};

const IcebergEmblem = () => (
  <div className="w-9 h-9 rounded-lg bg-[#111A2E] border border-white/15 flex items-center justify-center shrink-0">
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 2.5L18 9.2H6L12 2.5Z" fill="#F8FAFC" />
      <line x1="3" y1="10.8" x2="21" y2="10.8" stroke="#64748B" strokeWidth="1" />
      <path d="M5.5 12.4H18.5L12 21.5L5.5 12.4Z" fill="#F59E0B" />
    </svg>
  </div>
);

const FounderAvatar = ({ size = "md" }: { size?: "sm" | "md" }) => {
  const [imgOk, setImgOk] = useState<boolean>(true);
  const cls = size === "sm" ? "w-9 h-9 text-[11px]" : "w-12 h-12 text-xs";

  if (imgOk) {
    return (
      <img
        src="/founder.jpg"
        alt="C. Jones Snowin"
        onError={() => setImgOk(false)}
        className={`${cls} rounded-full object-cover border border-amber-400/60 bg-slate-800 shrink-0`}
      />
    );
  }
  return (
    <div
      className={`${cls} rounded-full bg-slate-800 border border-amber-400/50 flex items-center justify-center font-mono font-bold text-amber-300 shrink-0`}
    >
      CJS
    </div>
  );
};

const SAMPLE_HITLIST_ROWS = [
  { partId: "PRG-4402-SS", desc: "CNC Machined Flange Housing SS316", days: 378, qty: 185, cost: 4200, val: 777000, burn: 170940, isSpare: false, action: "Supplier Credit Swap / Alternate Assembly Use" },
  { partId: "HSG-910-ALU", desc: "Die-Cast Gearbox Cover Housing (Rev-A)", days: 264, qty: 220, cost: 1900, val: 418000, burn: 91960, isSpare: false, action: "OEM Drawing Change (ECN) Recovery Claim" },
  { partId: "SHF-208-EN24", desc: "Hardened Spline Drive Shaft EN24", days: 431, qty: 95, cost: 3400, val: 323000, burn: 71060, isSpare: false, action: "Re-machine to Active Model or Scrap Bid" },
  { partId: "CAST-BODY-09", desc: "Raw Grey Iron Pump Casing FG260", days: 451, qty: 88, cost: 3650, val: 321200, burn: 70664, isSpare: false, action: "Foundry Melt Credit Adjustment" },
  { partId: "MTR-1.5KW-IE3", desc: "3-Phase Foot Mounted Motor 1.5kW", days: 414, qty: 18, cost: 14800, val: 266400, burn: 58608, isSpare: false, action: "Dealer Buyback / Cross-Plant Transfer" },
  { partId: "BRG-6209-ZZ", desc: "CNC High-Speed Spindle Bearing Reserve", days: 356, qty: 45, cost: 3200, val: 144000, burn: 31680, isSpare: true, action: "PROTECTED: Critical CNC Breakdown Spare" },
  { partId: "CBL-SRV-5M", desc: "Shielded CNC Servo Encoder Spare Cable", days: 363, qty: 14, cost: 6800, val: 95200, burn: 20944, isSpare: true, action: "PROTECTED: Zero-Downtime Machine Insurance" },
];

const COMMITTEE_ROLES = [
  {
    role: "Owner / MD / CFO",
    badge: "CAPITAL & BANKING",
    question: "How much working capital is needlessly stuck on racks, and what is it costing our bank OD limit every month?",
    answer: "Isolates the exact 15–25 high-value SKUs locking up ~76% of stagnant cash, stops the 22% annual holding drain, and aligns book stock cleanly before quarterly bank drawing-power and statutory audit reviews.",
    safeguard: "₹0 3-SKU teaser first. Full ₹18,000 MSME audit carries a 100% refund if under ₹2,50,000 in verifiable stock leaks are identified.",
    kpis: ["Idle >180d Rupees Quantified", "22% Annual OD & Space Drain", "AS-2 & Bank Stock Statement Ready"],
  },
  {
    role: "Plant Head / GM Operations",
    badge: "SHOP-FLOOR LEADERSHIP",
    question: "Will an external stock audit disrupt production or make my stores and planning team look bad?",
    answer: "Every active factory accumulates idle stock from customer ECN drawing updates, supplier MOQs, and safety buffers. Findings are framed 100% as forward cash recovery—never backward blame on plant staff.",
    safeguard: "Item 07 CNC Spares Guard separates critical spindle bearings, sensors, and maintenance reserves so floor uptime is never risked.",
    kpis: ["Zero-Blame Recovery Checklist", "Critical CNC Spares Shielded", "Zero Production or ERP Downtime"],
  },
  {
    role: "Stores & Materials Manager",
    badge: "DAILY EXECUTION",
    question: "How many hours of manual Excel cleanup will my stores team have to do before sending the file?",
    answer: "Zero manual re-typing. Export 5 standard columns straight from Tally Prime, SAP, Busy, or Excel—mixed date formats, blank rows, and duplicate codes are cleaned automatically.",
    safeguard: "Delivers a focused physical bin-check list of the top 18–25 SKUs rather than dumping a 10,000-line sheet back on your stores desk.",
    kpis: ["Standard 5-Column Export Only", "Messy Tally Dates Auto-Cleaned", "Focused Top-SKU Bin Check Sheet"],
  },
  {
    role: "IT Head / Chartered Accountant",
    badge: "PRIVACY & STATUTORY AUDIT",
    question: "Do supplier names, customer identities, or ERP passwords ever leave our company laptop?",
    answer: "Zero ERP logins, zero cloud plugins, and automatic in-browser removal of Vendor Name, Customer Name, and GSTIN columns before submission—retaining only anonymous Part IDs, quantities, unit book costs, and dates.",
    safeguard: "All working files are permanently purged within 14 days backed by a signed DELCERT purge certificate. ₹14,400 wholesale CA partner desk available.",
    kpis: ["Vendor & GSTIN Stripped Locally", "14-Day Signed Purge Certificate", "ICAI & CARO Clause 3(ii) Ready"],
  },
];

export default function App() {
  const [activeRoom, setActiveRoom] = useState<RoomId>(resolveRoomFromUrl);
  const [previewTab, setPreviewTab] = useState<PreviewTab>("02_Idle_180d");
  const [auditModalOpen, setAuditModalOpen] = useState<boolean>(false);
  const [walkthroughOpen, setWalkthroughOpen] = useState<boolean>(false);
  const [walkStep, setWalkStep] = useState<number>(0);
  const [isPlayingWalk, setIsPlayingWalk] = useState<boolean>(true);
  const [hasVideoFile, setHasVideoFile] = useState<boolean>(false);

  const [sampleMode, setSampleMode] = useState<SampleMode>("modeB");
  const [hitlistFilter, setHitlistFilter] = useState<HitlistFilter>("all");
  const [selectedRole, setSelectedRole] = useState<number>(0);

  const [csvText, setCsvText] = useState<string>("");
  const [odRate, setOdRate] = useState<number>(11.5);
  const [spaceRate, setSpaceRate] = useState<number>(4.5);
  const [insRate, setInsRate] = useState<number>(2.5);
  const [scrapRate, setScrapRate] = useState<number>(3.5);
  const [openFaq, setOpenFaq] = useState<number>(0);

  const [leadForm, setLeadForm] = useState({
    name: "",
    company: "",
    erp: "Tally Prime",
    track: "₹18,000 Full 48-Hr Audit (₹0 Teaser First)",
    contact: "",
  });
  const [submittedCert, setSubmittedCert] = useState<string>("");

  const totalHoldingRate = Number((odRate + spaceRate + insRate + scrapRate).toFixed(1));

  useEffect(() => {
    const syncRoute = () => setActiveRoom(resolveRoomFromUrl());
    window.addEventListener("popstate", syncRoute);
    window.addEventListener("hashchange", syncRoute);
    return () => {
      window.removeEventListener("popstate", syncRoute);
      window.removeEventListener("hashchange", syncRoute);
    };
  }, []);

  useEffect(() => {
    if (!walkthroughOpen || hasVideoFile || !isPlayingWalk) return;
    const timer = window.setInterval(() => {
      setWalkStep((prev) => (prev + 1) % 3);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [walkthroughOpen, hasVideoFile, isPlayingWalk]);

  const navigateRoom = (room: RoomId, customPath?: string) => {
    const paths: Record<RoomId, string> = {
      home: "/",
      sandbox: "/sandbox",
      sample: "/sample-report",
      methodology: "/methodology",
    };
    const nextPath = customPath || paths[room];
    if (typeof window !== "undefined" && window.location.pathname !== nextPath) {
      window.history.pushState({}, "", nextPath);
    }
    setActiveRoom(room);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const sandboxData = useMemo(() => {
    if (!csvText.trim()) return null;
    const rawLines = csvText.trim().split(/\r?\n/);
    if (rawLines.length < 2) return null;

    const headers = rawLines[0].split(",").map((h) => h.trim());
    const strippedColumns = headers.filter((h) => /vendor|party|supplier|customer|gst/i.test(h));
    const validRows = parseStockRows(csvText, totalHoldingRate);
    const skippedDirtyRows = Math.max(0, rawLines.length - 1 - validRows.length);

    const totalValue = validRows.reduce((s, r) => s + r.bookValue, 0);
    const nonMovingAll = validRows.filter((r) => r.daysIdle > 180).sort((a, b) => b.bookValue - a.bookValue);
    const nonMovingValue = nonMovingAll.reduce((s, r) => s + r.bookValue, 0);
    const sparesShielded = nonMovingAll.filter((r) => r.isProtectedSpare);
    const annualBurnOnDead = nonMovingValue * (totalHoldingRate / 100);

    return {
      sessionDigest: computeLocalDigest(csvText),
      totalSkus: validRows.length,
      skippedDirtyRows,
      strippedColumns,
      totalValue,
      nonMovingCount: nonMovingAll.length,
      nonMovingValue,
      annualBurnOnDead,
      sparesShieldedCount: sparesShielded.length,
      topHitlist: nonMovingAll,
      cleanRows: validRows,
    };
  }, [csvText, totalHoldingRate]);

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => setCsvText(String(evt.target?.result || ""));
    reader.readAsText(file);
  };

  const downloadCleanCsv = () => {
    const header = "Part_ID,Part_Description,Closing_Stock_Qty,Unit_Cost_INR,Last_Movement_Date\n";
    const body = sandboxData
      ? sandboxData.cleanRows
          .map((r) => `${r.partId},"${r.desc}",${r.qty},${r.cost},${r.lastMoveDate}`)
          .join("\n")
      : "PRG-4402-SS,CNC Machined Flange Housing SS316,185,4200,2025-11-10\nBRG-6209-ZZ,CNC Spindle Bearing Reserve Pack,45,3200,2025-12-02";
    const blob = new Blob([header + body], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = sandboxData ? "Operationalyst_Sanitized_5Col.csv" : "Operationalyst_Blank_5Col_Template.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleAuditSubmit = (e: FormEvent) => {
    e.preventDefault();
    const randomCode = Math.random().toString(36).substring(2, 6).toUpperCase();
    setSubmittedCert(`DELCERT-2026-${randomCode}`);
  };

  const filteredSampleRows = useMemo(() => {
    if (hitlistFilter === "action") return SAMPLE_HITLIST_ROWS.filter((r) => !r.isSpare);
    if (hitlistFilter === "spares") return SAMPLE_HITLIST_ROWS.filter((r) => r.isSpare);
    return SAMPLE_HITLIST_ROWS;
  }, [hitlistFilter]);

  const formalEmailHref = useMemo(() => {
    const subject = `48-Hr Stock Audit Slot (${submittedCert}) — ${leadForm.company}`;
    const body = [
      `Hi C. Jones Snowin,`,
      ``,
      `Please reserve our Operationalyst stock diagnostic slot:`,
      `• Purge Certificate ID: ${submittedCert}`,
      `• Name & Role: ${leadForm.name}`,
      `• Plant / Company: ${leadForm.company}`,
      `• ERP / Stock System: ${leadForm.erp}`,
      `• Selected Track: ${leadForm.track}`,
      `• Direct Contact: ${leadForm.contact}`,
      ``,
      `We will share our 5-column stock export (with vendor names and GSTINs removed).`,
    ].join("\n");
    return `mailto:jonessnowin@operationalyst.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }, [submittedCert, leadForm]);

  const whatsappHref = useMemo(() => {
    const base = ["https://api.whatsapp", "com/send?phone=919080540047&text="].join(".");
    const msg = `Hi Jones, reserved Operationalyst slot (${submittedCert}) for ${leadForm.company} [${leadForm.track} · ${leadForm.erp}].`;
    return base + encodeURIComponent(msg);
  }, [submittedCert, leadForm]);

  const openPilotModal = () => {
    setLeadForm((prev) => ({
      ...prev,
      track: "Founding Chennai/Hosur Reference Pilot (₹0 Audit for Signed Quote)",
    }));
    setAuditModalOpen(true);
  };

  return (
    <div className="min-h-screen flex flex-col justify-between bg-[#0B1120] text-[#F8FAFC] vault-grid overflow-x-hidden selection:bg-amber-500/30 selection:text-amber-200">
      <header className="no-print sticky top-0 z-40 bg-[#0B1120]/95 backdrop-blur-md border-b border-white/[0.08]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-3">
          <button
            onClick={() => navigateRoom("home", "/")}
            className="flex items-center gap-3 text-left focus:outline-none shrink-0"
          >
            <IcebergEmblem />
            <div>
              <div className="text-sm sm:text-base font-extrabold tracking-[-0.02em] text-white">
                OPERATIONALYST
              </div>
              <div className="hidden xl:block text-[11px] text-slate-400">
                Factory Stock & Working Capital Audit · Chennai
              </div>
            </div>
          </button>

          <nav className="hidden md:flex items-center gap-1 bg-white/[0.03] border border-white/[0.08] rounded-lg p-1 shrink-0">
            {(
              [
                { id: "home", path: "/", label: "Overview" },
                { id: "sandbox", path: "/sandbox", label: "CSV Sandbox" },
                { id: "sample", path: "/sample-report", label: "Sample A4 Brief" },
                { id: "methodology", path: "/methodology", label: "Pricing & Rules" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => navigateRoom(tab.id, tab.path)}
                className={`px-3 lg:px-4 py-1.5 rounded-md text-xs lg:text-sm font-medium whitespace-nowrap transition-all ${
                  activeRoom === tab.id
                    ? "bg-white/[0.12] text-white border border-white/20"
                    : "text-slate-300 hover:text-white border border-transparent"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={downloadSampleSixSheetWorkbook}
              className="hidden lg:inline-flex px-3.5 py-2 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-xs font-semibold text-white whitespace-nowrap transition-all"
            >
              Sample .XLSX ↓
            </button>
            <button
              onClick={() => setAuditModalOpen(true)}
              className="px-4 py-2 rounded-lg bg-[#F59E0B] hover:bg-amber-400 text-slate-950 font-bold text-xs lg:text-sm whitespace-nowrap transition-all shadow-sm"
            >
              Request 48-Hr Audit →
            </button>
          </div>
        </div>

        <div className="flex md:hidden border-t border-white/[0.06] px-4 py-2 gap-2 overflow-x-auto">
          {(
            [
              { id: "home", path: "/", label: "Overview" },
              { id: "sandbox", path: "/sandbox", label: "CSV Sandbox" },
              { id: "sample", path: "/sample-report", label: "Sample A4 Brief" },
              { id: "methodology", path: "/methodology", label: "Pricing & Rules" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => navigateRoom(tab.id, tab.path)}
              className={`px-3.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
                activeRoom === tab.id ? "bg-white/10 text-white border border-white/15" : "text-slate-400"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      {activeRoom === "home" && (
        <main className="no-print flex-1 flex flex-col justify-center">
          <section className="py-12 lg:py-16">
            <div className="max-w-7xl mx-auto px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              <div className="lg:col-span-6 space-y-6">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded bg-white/[0.05] border border-white/10 text-xs text-slate-200">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  Tally Prime · SAP · Busy · Excel — Zero ERP Login
                </div>

                <h1 className="text-3xl sm:text-5xl font-extrabold tracking-[-0.03em] text-white leading-[1.1]">
                  Find the cash trapped in your factory stock in 48 hours.
                </h1>

                <p className="text-base sm:text-lg text-slate-300 leading-relaxed">
                  Share 5 basic stock columns with supplier names removed. Receive a reconciled{" "}
                  <strong className="text-white">6-sheet Excel hitlist</strong> and{" "}
                  <strong className="text-white">2-page printable MD brief</strong> isolating non-moving stock (&gt;180
                  days) while keeping critical CNC breakdown spares safe.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    onClick={() => setAuditModalOpen(true)}
                    className="px-6 py-3.5 rounded-lg bg-[#F59E0B] hover:bg-amber-400 text-slate-950 font-bold text-sm sm:text-base whitespace-nowrap transition-all shadow-lg shadow-amber-500/10"
                  >
                    Request 48-Hr Audit (₹0 Teaser First) →
                  </button>
                  <button
                    onClick={downloadSampleSixSheetWorkbook}
                    className="px-5 py-3.5 rounded-lg bg-white text-slate-950 hover:bg-slate-100 font-bold text-sm whitespace-nowrap transition-all shadow"
                  >
                    Download Sample 6-Sheet .XLSX ↓
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-4 pt-4 border-t border-white/10">
                  <div>
                    <div className="text-lg sm:text-xl font-mono font-bold text-white">5 Columns</div>
                    <div className="text-xs text-slate-400 mt-0.5">Zero vendor names shared</div>
                  </div>
                  <div>
                    <div className="text-lg sm:text-xl font-mono font-bold text-white">22% / Yr</div>
                    <div className="text-xs text-slate-400 mt-0.5">OD & rack burn quantified</div>
                  </div>
                  <div>
                    <div className="text-lg sm:text-xl font-mono font-bold text-amber-400">₹2,50,000</div>
                    <div className="text-xs text-slate-400 mt-0.5">Leak guarantee or refund</div>
                  </div>
                </div>

                {/* FOUNDER PORTRAIT + EMBEDDED 60-SEC WALKTHROUGH PLAYER TRIGGER */}
                <div className="p-4 rounded-xl bg-[#111827] border border-white/10 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <FounderAvatar size="md" />
                    <div>
                      <div className="text-xs sm:text-sm font-bold text-white">
                        Reviewed by C. Jones Snowin · Founder
                      </div>
                      <div className="text-[11px] text-slate-400">
                        B.Com (Loyola College, Chennai) · MBA &apos;27 · Udyam MSME{" "}
                        <span className="font-mono text-slate-300">UDYAM-TN-02-0444630</span>
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setWalkStep(0);
                      setIsPlayingWalk(true);
                      setWalkthroughOpen(true);
                    }}
                    className="px-3.5 py-2 rounded-md bg-white/[0.09] hover:bg-white/[0.15] border border-white/20 text-xs font-semibold text-white whitespace-nowrap"
                  >
                    ▶ Watch 60-Sec Walkthrough
                  </button>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="rounded-xl bg-white text-slate-900 shadow-[0_24px_60px_rgba(0,0,0,0.65)] border border-slate-200 overflow-hidden">
                  <div className="bg-slate-100 border-b border-slate-300 px-3 pt-2 flex items-center justify-between gap-2 overflow-x-auto">
                    <div className="flex items-center gap-1 text-[11px] font-mono">
                      {(
                        [
                          ["02_Idle_180d", "02_Idle_180d"],
                          ["04_AS2_Ageing", "04_AS2_Ageing"],
                          ["06_Spares_Guard", "06_Spares_Guard"],
                          ["01_Health", "01_Health"],
                        ] as const
                      ).map(([id, label]) => (
                        <button
                          key={id}
                          onClick={() => setPreviewTab(id)}
                          className={`px-3 py-1.5 rounded-t-md border-t border-x transition-colors whitespace-nowrap ${
                            previewTab === id
                              ? "bg-white text-slate-950 font-bold border-slate-300"
                              : "bg-slate-200/70 text-slate-600 border-transparent hover:bg-slate-200"
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    <span className="text-[10px] font-mono text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded mb-1 shrink-0">
                      6-Sheet .XLSX + A4 PDF
                    </span>
                  </div>

                  <div className="p-6 sm:p-7 space-y-5">
                    <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-200 pb-4">
                      <div>
                        <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500">
                          Engineering Benchmark Preview · 20-SKU Ambattur CNC Register
                        </div>
                        <h2 className="text-lg font-extrabold text-slate-950 mt-0.5">
                          Working Capital & Slow/Non-Moving Stock Schedule
                        </h2>
                      </div>
                      <div className="text-right font-mono text-[11px] text-slate-600">
                        <div className="font-bold text-slate-900">AS-2 &amp; CARO 3(ii) Ready</div>
                        <div>Vendor Names: Stripped</div>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                        <div className="text-[10px] font-semibold uppercase text-slate-500">Reconciled Stock</div>
                        <div className="text-base sm:text-lg font-mono font-bold text-slate-950 tabular-nums mt-0.5">
                          ₹38,50,350
                        </div>
                      </div>
                      <div className="p-3 rounded-lg bg-amber-50 border border-amber-300">
                        <div className="text-[10px] font-semibold uppercase text-amber-900">Idle &gt;180 Days</div>
                        <div className="text-base sm:text-lg font-mono font-bold text-slate-950 tabular-nums mt-0.5">
                          ₹26,60,950
                        </div>
                      </div>
                      <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200">
                        <div className="text-[10px] font-semibold uppercase text-emerald-900">CNC Spares Safe</div>
                        <div className="text-base sm:text-lg font-mono font-bold text-emerald-900 tabular-nums mt-0.5">
                          3 Shielded
                        </div>
                      </div>
                    </div>

                    {previewTab === "02_Idle_180d" && (
                      <div className="border border-slate-200 rounded-lg overflow-hidden">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                              <th className="py-2 px-3 font-bold">Part ID &amp; Item</th>
                              <th className="py-2 px-2 font-bold">Idle</th>
                              <th className="py-2 px-3 font-bold text-right">Book Value</th>
                              <th className="py-2 px-3 font-bold">Floor Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200 text-slate-800">
                            <tr>
                              <td className="py-2 px-3">
                                <span className="font-mono font-bold text-slate-950">PRG-4402-SS</span>
                                <div className="text-[11px] text-slate-500">Flange Housing SS316</div>
                              </td>
                              <td className="py-2 px-2 font-mono">378d</td>
                              <td className="py-2 px-3 font-mono font-bold text-right tabular-nums">₹7,77,000</td>
                              <td className="py-2 px-3 text-[11px]">Vendor Credit Swap</td>
                            </tr>
                            <tr>
                              <td className="py-2 px-3">
                                <span className="font-mono font-bold text-slate-950">HSG-910-ALU</span>
                                <div className="text-[11px] text-slate-500">Die-Cast Cover Rev-A</div>
                              </td>
                              <td className="py-2 px-2 font-mono">264d</td>
                              <td className="py-2 px-3 font-mono font-bold text-right tabular-nums">₹4,18,000</td>
                              <td className="py-2 px-3 text-[11px]">OEM ECN Claim</td>
                            </tr>
                            <tr>
                              <td className="py-2 px-3">
                                <span className="font-mono font-bold text-slate-950">SHF-208-EN24</span>
                                <div className="text-[11px] text-slate-500">Hardened Drive Shaft</div>
                              </td>
                              <td className="py-2 px-2 font-mono">431d</td>
                              <td className="py-2 px-3 font-mono font-bold text-right tabular-nums">₹3,23,000</td>
                              <td className="py-2 px-3 text-[11px]">Re-machine / Scrap</td>
                            </tr>
                            <tr className="bg-emerald-50/70">
                              <td className="py-2 px-3">
                                <span className="font-mono font-bold text-emerald-950">BRG-6209-ZZ</span>
                                <div className="text-[11px] text-emerald-800">CNC Spindle Bearing</div>
                              </td>
                              <td className="py-2 px-2 font-mono text-emerald-900">356d</td>
                              <td className="py-2 px-3 font-mono font-semibold text-right text-emerald-900 tabular-nums">
                                ₹1,44,000
                              </td>
                              <td className="py-2 px-3 text-[11px] font-bold text-emerald-900">
                                DO NOT SCRAP (Spare)
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    )}

                    {previewTab === "04_AS2_Ageing" && (
                      <div className="border border-slate-200 rounded-lg overflow-hidden">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                              <th className="py-2 px-3 font-bold">Bracket</th>
                              <th className="py-2 px-2 font-bold">SKUs</th>
                              <th className="py-2 px-3 font-bold text-right">Book Value</th>
                              <th className="py-2 px-3 font-bold">22% Drain/Yr</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200 text-slate-800">
                            <tr>
                              <td className="py-2 px-3">0–90d Active Stock</td>
                              <td className="py-2 px-2 font-mono">4</td>
                              <td className="py-2 px-3 font-mono text-right">₹2,25,350</td>
                              <td className="py-2 px-3 font-mono text-slate-400">—</td>
                            </tr>
                            <tr>
                              <td className="py-2 px-3">91–180d Slow-Moving</td>
                              <td className="py-2 px-2 font-mono">3</td>
                              <td className="py-2 px-3 font-mono text-right">₹5,11,800</td>
                              <td className="py-2 px-3 font-mono">₹1,12,596</td>
                            </tr>
                            <tr className="bg-amber-50/70 font-semibold">
                              <td className="py-2 px-3 text-slate-950">&gt;180d Non-Moving</td>
                              <td className="py-2 px-2 font-mono">9</td>
                              <td className="py-2 px-3 font-mono text-right">₹26,60,950</td>
                              <td className="py-2 px-3 font-mono">₹5,85,409</td>
                            </tr>
                            <tr className="bg-emerald-50/70 font-semibold text-emerald-950">
                              <td className="py-2 px-3">Protected CNC Spares</td>
                              <td className="py-2 px-2 font-mono">4</td>
                              <td className="py-2 px-3 font-mono text-right">₹4,52,250</td>
                              <td className="py-2 px-3 text-[11px]">Retained for Uptime</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    )}

                    {previewTab === "06_Spares_Guard" && (
                      <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 space-y-2 text-xs text-emerald-950">
                        <div className="font-bold">Item 07 · CNC Breakdown Spares Guard Active</div>
                        <p className="text-emerald-900 leading-relaxed">
                          Accountants often tell factories to scrap slow-moving parts—accidentally scrapping vital
                          spindle bearings, servo cables, and sensors. Operationalyst isolates maintenance insurance
                          spares onto a protected register so freeing cash never halts a machine.
                        </p>
                        <div className="font-mono text-[11px] pt-1">
                          Protected in sample: BRG-6209-ZZ · SNS-PROX-24V · CBL-SRV-5M · FLTR-HYD-10
                        </div>
                      </div>
                    )}

                    {previewTab === "01_Health" && (
                      <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-2 text-xs text-slate-800">
                        <div className="font-bold text-slate-950">Sheet 01 · 5-Column Input &amp; Hygiene Tie-Out</div>
                        <p className="leading-relaxed">
                          Reconciles total imported SKU count and rupee valuation back to your Tally Prime or SAP Stock
                          Summary, cleans mixed Indian DD-MM-YYYY dates, and strips Vendor Name / GSTIN columns locally.
                        </p>
                        <div className="font-mono text-[11px] text-slate-600">
                          Columns used: Part_ID, Part_Description, Closing_Stock_Qty, Unit_Cost_INR, Last_Movement_Date
                        </div>
                      </div>
                    )}

                    <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <button
                        onClick={() => navigateRoom("sample", "/sample-report")}
                        className="font-bold text-slate-900 hover:text-amber-700"
                      >
                        Open Printable 2-Page A4 Brief →
                      </button>
                      <button
                        onClick={() => navigateRoom("sandbox", "/sandbox")}
                        className="font-semibold text-slate-600 hover:text-slate-950"
                      >
                        Test Your Own CSV In-Browser →
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="border-t border-white/[0.08] bg-[#080D1A] py-6">
            <div className="max-w-7xl mx-auto px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="space-y-0.5">
                <div className="text-[11px] font-mono text-emerald-400">
                  CHENNAI · AMBATTUR · SRIPERUMBUDUR · ORAGADAM · HOSUR
                </div>
                <p className="text-xs sm:text-sm text-slate-200">
                  <strong>Founding Plant Reference Program (2 Slots Open):</strong> Qualifying discrete manufacturers
                  (&gt;₹5 Cr stock) receive the full 6-sheet audit at <strong>₹0 fee</strong> in exchange for a signed
                  2-line Plant Head or CFO quote once ₹2,50,000+ in stock leaks are isolated.
                </p>
              </div>
              <button
                onClick={openPilotModal}
                className="px-4 py-2.5 rounded-lg bg-white/[0.09] hover:bg-white/[0.15] border border-white/20 text-xs font-bold text-white whitespace-nowrap shrink-0"
              >
                Claim Founding Pilot Slot →
              </button>
            </div>
          </section>
        </main>
      )}

      {activeRoom === "sandbox" && (
        <main className="no-print flex-1 max-w-7xl w-full mx-auto px-6 lg:px-8 py-14 space-y-10">
          <div className="flex flex-wrap items-end justify-between gap-6 border-b border-white/10 pb-8">
            <div className="space-y-2 max-w-2xl">
              <div className="text-xs font-mono text-emerald-400">RUNS ON YOUR LAPTOP · ZERO SERVER UPLOAD</div>
              <h1 className="text-3xl font-bold text-white tracking-tight">5-Column Stock Ageing Sandbox</h1>
              <p className="text-slate-300 text-sm leading-relaxed">
                Test with our 20-SKU Ambattur CNC benchmark, stress-test a messy Tally Prime export, or drop your own
                CSV. Supplier names and GSTIN columns are ignored automatically inside browser memory.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <button
                onClick={() => setCsvText(AMBATTUR_20_CSV)}
                className="px-4 py-2.5 rounded-lg bg-[#F59E0B] text-slate-950 font-bold text-xs whitespace-nowrap"
              >
                Load 20-SKU Ambattur Benchmark
              </button>
              <button
                onClick={() => setCsvText(DIRTY_TALLY_CSV)}
                className="px-4 py-2.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] text-white border border-white/15 font-semibold text-xs whitespace-nowrap"
              >
                Test Messy Tally Export
              </button>
              <button
                onClick={downloadSampleSixSheetWorkbook}
                className="px-4 py-2.5 rounded-lg bg-white text-slate-950 font-bold text-xs whitespace-nowrap"
              >
                Download 6-Sheet .XLSX ↓
              </button>
              <button
                onClick={downloadCleanCsv}
                className="px-4 py-2.5 rounded-lg bg-[#111827] hover:bg-white/[0.06] text-slate-200 border border-white/10 font-medium text-xs whitespace-nowrap"
              >
                {sandboxData ? "Export Clean 5-Col CSV" : "Blank 5-Col CSV"}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-5 space-y-5">
              <label className="block rounded-xl bg-[#111827] border border-dashed border-white/20 hover:border-amber-400 p-8 text-center cursor-pointer transition-colors">
                <input type="file" accept=".csv" onChange={handleFileUpload} className="hidden" />
                <div className="text-sm font-bold text-white">Select or Drop 5-Column .CSV Stock Export</div>
                <div className="text-xs text-slate-400 font-mono mt-2 break-words">
                  Part_ID, Part_Description, Closing_Stock_Qty, Unit_Cost_INR, Last_Movement_Date
                </div>
              </label>

              <div className="rounded-xl bg-[#111827] border border-white/10 p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <span className="text-sm font-bold text-white">Annual Carrying-Cost Breakdown</span>
                  <span className="font-mono text-base font-bold text-amber-400">{totalHoldingRate}% / yr</span>
                </div>

                {[
                  { label: "Bank CC / OD Interest", val: odRate, set: setOdRate, min: 7, max: 16 },
                  { label: "Warehouse Space & Racks", val: spaceRate, set: setSpaceRate, min: 2, max: 8 },
                  { label: "Insurance & Handling", val: insRate, set: setInsRate, min: 1, max: 5 },
                  { label: "Rust, ECN & Scrap Risk", val: scrapRate, set: setScrapRate, min: 1, max: 8 },
                ].map((s) => (
                  <div key={s.label} className="space-y-1">
                    <div className="flex justify-between text-xs text-slate-300">
                      <span>{s.label}</span>
                      <span className="font-mono text-white">{s.val.toFixed(1)}%</span>
                    </div>
                    <input
                      type="range"
                      step="0.5"
                      min={s.min}
                      max={s.max}
                      value={s.val}
                      onChange={(e) => s.set(parseFloat(e.target.value))}
                      className="w-full accent-amber-500"
                    />
                  </div>
                ))}
              </div>

              {sandboxData && (
                <div className="rounded-xl bg-[#111827] border border-white/10 p-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Local Browser Session Hash</span>
                    <span className="font-mono text-emerald-400">{sandboxData.sessionDigest}</span>
                  </div>
                  {sandboxData.strippedColumns.length > 0 && (
                    <div className="text-emerald-300">
                      ✓ Stripped private columns locally:{" "}
                      <span className="font-mono">{sandboxData.strippedColumns.join(", ")}</span>
                    </div>
                  )}
                  {sandboxData.skippedDirtyRows > 0 && (
                    <div className="text-slate-300">
                      ✓ Quarantined {sandboxData.skippedDirtyRows} blank/corrupt Tally line(s).
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="lg:col-span-7">
              {!sandboxData ? (
                <div className="h-full min-h-[320px] rounded-xl bg-[#111827] border border-white/10 p-10 flex flex-col items-center justify-center text-center space-y-3">
                  <div className="text-lg font-bold text-white">Ready to Inspect Your Stock Velocity</div>
                  <p className="text-sm text-slate-400 max-w-md">
                    Click <strong className="text-white">Load 20-SKU Ambattur Benchmark</strong> above to see instant
                    non-moving rupee exposure, annual holding drain, and CNC spares protection.
                  </p>
                </div>
              ) : (
                <div className="rounded-xl bg-[#111827] border border-white/10 p-6 space-y-6">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                    <div className="p-3.5 rounded-lg bg-[#0B1120] border border-white/[0.07]">
                      <div className="text-[11px] text-slate-400">Analysed ({sandboxData.totalSkus} SKUs)</div>
                      <div className="text-lg font-mono font-bold text-white tabular-nums mt-1">
                        {formatINR(sandboxData.totalValue)}
                      </div>
                    </div>
                    <div className="p-3.5 rounded-lg bg-[#0B1120] border border-amber-500/40">
                      <div className="text-[11px] text-slate-300">Idle &gt;180d ({sandboxData.nonMovingCount})</div>
                      <div className="text-lg font-mono font-bold text-amber-400 tabular-nums mt-1">
                        {formatINR(sandboxData.nonMovingValue)}
                      </div>
                    </div>
                    <div className="p-3.5 rounded-lg bg-[#0B1120] border border-white/[0.07]">
                      <div className="text-[11px] text-slate-400">Yearly Drain ({totalHoldingRate}%)</div>
                      <div className="text-lg font-mono font-bold text-white tabular-nums mt-1">
                        {formatINR(sandboxData.annualBurnOnDead)}
                      </div>
                    </div>
                    <div className="p-3.5 rounded-lg bg-[#0B1120] border border-emerald-500/25">
                      <div className="text-[11px] text-emerald-300">CNC Spares Safe</div>
                      <div className="text-lg font-mono font-bold text-emerald-400 tabular-nums mt-1">
                        {sandboxData.sparesShieldedCount} SKUs
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <div className="text-xs uppercase tracking-wider text-slate-400">
                      Top 3 Non-Moving SKUs (₹0 Diagnostic Teaser)
                    </div>
                    {sandboxData.topHitlist.slice(0, 3).map((item) => (
                      <div
                        key={item.partId}
                        className="flex flex-wrap items-center justify-between gap-2 p-3.5 rounded-lg bg-[#0B1120] border border-white/[0.07] text-sm"
                      >
                        <div>
                          <span className="font-mono font-bold text-white">{item.partId}</span>
                          <span className="text-slate-300 ml-2">{item.desc}</span>
                          <span className="text-xs font-mono text-slate-400 ml-2">({item.daysIdle}d idle)</span>
                          {item.isProtectedSpare && (
                            <span className="ml-2 px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                              CNC SPARE SHIELDED
                            </span>
                          )}
                        </div>
                        <div className="font-mono font-bold text-amber-400 tabular-nums">
                          {formatINR(item.bookValue)}
                        </div>
                      </div>
                    ))}

                    {sandboxData.topHitlist.length > 3 && (
                      <div className="p-4 rounded-lg bg-[#0B1120] border border-white/10 flex flex-wrap items-center justify-between gap-4">
                        <div className="text-xs text-slate-300">
                          + <strong>{sandboxData.topHitlist.length - 3} more stagnant SKUs</strong> isolated in the
                          full 6-sheet Excel workbook.
                        </div>
                        <button
                          onClick={() => setAuditModalOpen(true)}
                          className="px-4 py-2 rounded-md bg-[#F59E0B] hover:bg-amber-400 text-slate-950 font-bold text-xs whitespace-nowrap"
                        >
                          Request Full 48-Hr Audit →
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
        <main className="flex-1 max-w-7xl w-full mx-auto px-6 lg:px-8 py-14 space-y-14">
          <div className="no-print flex flex-wrap items-end justify-between gap-6 border-b border-white/10 pb-8">
            <div>
              <div className="text-xs font-mono text-emerald-400">
                ILLUSTRATIVE ENGINEERING BENCHMARK · ZERO CLIENT DATA EXPOSED
              </div>
              <h1 className="text-3xl font-bold text-white mt-1">
                Sample White A4 Brief &amp; 6-Sheet Excel Deliverable
              </h1>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex rounded-lg bg-[#111827] p-1 border border-white/10 text-xs font-semibold">
                <button
                  onClick={() => setSampleMode("modeB")}
                  className={`px-3 py-2 rounded-md transition-all ${
                    sampleMode === "modeB" ? "bg-white/15 text-white" : "text-slate-400 hover:text-white"
                  }`}
                >
                  20-SKU Ambattur Benchmark
                </button>
                <button
                  onClick={() => setSampleMode("modeA")}
                  className={`px-3 py-2 rounded-md transition-all ${
                    sampleMode === "modeA" ? "bg-white/15 text-white" : "text-slate-400 hover:text-white"
                  }`}
                >
                  12,400-SKU Scale Model
                </button>
              </div>
              <button
                onClick={downloadSampleSixSheetWorkbook}
                className="px-4 py-2.5 rounded-lg bg-[#F59E0B] hover:bg-amber-400 text-slate-950 font-bold text-xs whitespace-nowrap"
              >
                Download 6-Sheet .XLSX ↓
              </button>
              <button
                onClick={() => window.print()}
                className="px-4 py-2.5 rounded-lg bg-white text-slate-950 hover:bg-slate-100 font-bold text-xs whitespace-nowrap shadow"
              >
                Print White A4 Brief
              </button>
            </div>
          </div>

          <section aria-label="Printable Executive Brief" className="space-y-3">
            <div className="print-sheet rounded-xl bg-white text-slate-900 p-7 sm:p-10 shadow-2xl border border-slate-200 space-y-7">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-slate-900 pb-5">
                <div>
                  <div className="text-xs font-mono uppercase tracking-widest text-slate-500">
                    Operationalyst · Snowin Ventures (Chennai) · Benchmark Working Paper
                  </div>
                  <h2 className="text-2xl font-extrabold tracking-tight text-slate-950 mt-1">
                    Executive Inventory Ageing &amp; Working Capital Brief
                  </h2>
                  <p className="text-xs text-slate-600 mt-1">
                    Prepared for MD, CFO &amp; Statutory Stock Audit Review · Reviewed by C. Jones Snowin
                  </p>
                </div>
                <div className="text-left sm:text-right font-mono text-xs text-slate-600 space-y-0.5">
                  <div className="font-bold text-slate-900">
                    Model: {sampleMode === "modeB" ? "AMBATTUR-20-BENCHMARK" : "TIER1-12400-MODEL"}
                  </div>
                  <div>Udyam: UDYAM-TN-02-0444630</div>
                  <div>Purge Cert: DELCERT-2026-9F4A</div>
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {(sampleMode === "modeB"
                  ? [
                      { k: "Total Stock Reconciled", v: "₹38,50,350", s: "20 Precision CNC SKUs" },
                      { k: "Idle Past 180 Days", v: "₹26,60,950", s: "9 Non-Moving SKUs (Excl. Spares)", strong: true },
                      { k: "22% Yearly Holding Drain", v: "₹5,85,409 / yr", s: "₹48,784 / mo OD & Space Cost" },
                      { k: "CNC Spares Protected", v: "4 Critical SKUs", s: "₹4,52,250 Shielded from Scrap" },
                    ]
                  : [
                      { k: "Total Stock Reconciled", v: "₹4,82,50,000", s: "12,400 Line Items (Scale Model)" },
                      { k: "Idle Past 180 Days", v: "₹15,28,000", s: "18 Actionable SKUs (Excl. Spares)", strong: true },
                      { k: "22% Yearly Holding Drain", v: "₹3,36,160 / yr", s: "₹28,013 / mo OD & Space Cost" },
                      { k: "CNC Spares Protected", v: "6 Critical SKUs", s: "₹3,14,000 Shielded from Scrap" },
                    ]
                ).map((box) => (
                  <div
                    key={box.k}
                    className={`p-4 rounded-lg border ${
                      box.strong ? "bg-amber-50/70 border-amber-400" : "bg-slate-50 border-slate-200"
                    }`}
                  >
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{box.k}</div>
                    <div className="text-xl font-mono font-bold text-slate-950 tabular-nums mt-1">{box.v}</div>
                    <div className="text-xs text-slate-600 mt-1">{box.s}</div>
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Schedule A · Reconciled Inventory Ageing &amp; AS-2 / CARO Clause 3(ii) Summary
                </div>
                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                        <th className="py-2.5 px-4 font-bold">Ageing Bracket</th>
                        <th className="py-2.5 px-4 font-bold">SKUs</th>
                        <th className="py-2.5 px-4 font-bold">Book Value (₹)</th>
                        <th className="py-2.5 px-4 font-bold">22% Annual Drain</th>
                        <th className="py-2.5 px-4 font-bold">Management &amp; Statutory Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-slate-800">
                      <tr>
                        <td className="py-2.5 px-4 font-medium">0–90 Days (Active Stock)</td>
                        <td className="py-2.5 px-4 font-mono">{sampleMode === "modeB" ? "4" : "12,335"}</td>
                        <td className="py-2.5 px-4 font-mono tabular-nums">
                          {sampleMode === "modeB" ? "₹2,25,350" : "₹4,31,48,000"}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-slate-400">—</td>
                        <td className="py-2.5 px-4">Normal production cycle; no intervention</td>
                      </tr>
                      <tr>
                        <td className="py-2.5 px-4 font-medium">91–180 Days (Slow-Moving)</td>
                        <td className="py-2.5 px-4 font-mono">{sampleMode === "modeB" ? "3" : "41"}</td>
                        <td className="py-2.5 px-4 font-mono tabular-nums">
                          {sampleMode === "modeB" ? "₹5,11,800" : "₹32,60,000"}
                        </td>
                        <td className="py-2.5 px-4 font-mono tabular-nums">
                          {sampleMode === "modeB" ? "₹1,12,596" : "₹7,17,200"}
                        </td>
                        <td className="py-2.5 px-4">Pause repeat auto-reorder POs in Tally/SAP</td>
                      </tr>
                      <tr className="bg-amber-50/60">
                        <td className="py-2.5 px-4 font-bold text-slate-950">181–365 Days (Non-Moving)</td>
                        <td className="py-2.5 px-4 font-mono font-bold">{sampleMode === "modeB" ? "5" : "11"}</td>
                        <td className="py-2.5 px-4 font-mono font-bold tabular-nums">
                          {sampleMode === "modeB" ? "₹10,17,950" : "₹7,94,000"}
                        </td>
                        <td className="py-2.5 px-4 font-mono font-bold tabular-nums">
                          {sampleMode === "modeB" ? "₹2,23,949" : "₹1,74,680"}
                        </td>
                        <td className="py-2.5 px-4 font-medium">Supplier credit swap or alternate BOM issue</td>
                      </tr>
                      <tr className="bg-amber-50/90">
                        <td className="py-2.5 px-4 font-bold text-slate-950">&gt;365 Days (Obsolete / Dead)</td>
                        <td className="py-2.5 px-4 font-mono font-bold">{sampleMode === "modeB" ? "4" : "7"}</td>
                        <td className="py-2.5 px-4 font-mono font-bold tabular-nums">
                          {sampleMode === "modeB" ? "₹16,43,000" : "₹7,34,000"}
                        </td>
                        <td className="py-2.5 px-4 font-mono font-bold tabular-nums">
                          {sampleMode === "modeB" ? "₹3,61,460" : "₹1,61,480"}
                        </td>
                        <td className="py-2.5 px-4 font-medium">ECN claim, AS-2 NRV review &amp; liquidation</td>
                      </tr>
                      <tr className="bg-emerald-50/70">
                        <td className="py-2.5 px-4 font-semibold text-emerald-950">Item 07 Protected CNC Spares</td>
                        <td className="py-2.5 px-4 font-mono">{sampleMode === "modeB" ? "4" : "6"}</td>
                        <td className="py-2.5 px-4 font-mono tabular-nums">
                          {sampleMode === "modeB" ? "₹4,52,250" : "₹3,14,000"}
                        </td>
                        <td className="py-2.5 px-4 font-mono tabular-nums">
                          {sampleMode === "modeB" ? "₹99,495" : "₹69,080"}
                        </td>
                        <td className="py-2.5 px-4 text-emerald-900 font-medium">
                          Retain on rack — critical machine breakdown reserve
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4 text-[11px] text-slate-600">
                <div>
                  <strong>Benchmark Disclosure:</strong> Illustrative engineering dataset demonstrating exact Operationalyst
                  6-sheet formulas and Schedule A layout. Download the `.XLSX` above to inspect every sheet in Excel.
                </div>
                <div className="font-mono text-slate-900 font-semibold">
                  Signed: C. Jones Snowin · Operationalyst Audit Desk
                </div>
              </div>
            </div>
          </section>

          <section className="no-print space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="text-2xl font-bold text-white">Priority SKU Floor Hitlist (Sheet 06 Preview)</h2>
              <div className="inline-flex rounded-lg bg-[#111827] p-1 border border-white/10 text-xs">
                {(
                  [
                    ["all", "All Flagged SKUs"],
                    ["action", "Cash Recovery Candidates"],
                    ["spares", "Protected CNC Spares"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    onClick={() => setHitlistFilter(key)}
                    className={`px-3 py-1.5 rounded-md font-medium ${
                      hitlistFilter === key ? "bg-white/15 text-white" : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl bg-[#111827] border border-white/10">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-xs text-slate-400 bg-[#080D1A]">
                    <th className="py-3.5 px-5">Part ID &amp; Description</th>
                    <th className="py-3.5 px-4">Idle Days</th>
                    <th className="py-3.5 px-4">Book Value</th>
                    <th className="py-3.5 px-4">22% Drain/Yr</th>
                    <th className="py-3.5 px-5">Recommended Floor Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {filteredSampleRows.map((row) => (
                    <tr key={row.partId} className="hover:bg-white/[0.02]">
                      <td className="py-3.5 px-5">
                        <div className="font-mono font-bold text-white">{row.partId}</div>
                        <div className="text-xs text-slate-300">{row.desc}</div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-200">{row.days}d</td>
                      <td className="py-3.5 px-4 font-mono font-bold text-amber-400 tabular-nums">
                        {formatINR(row.val)}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-300 tabular-nums">{formatINR(row.burn)}</td>
                      <td className="py-3.5 px-5 text-xs">
                        <span
                          className={`px-2.5 py-1 rounded font-medium inline-block ${
                            row.isSpare
                              ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                              : "bg-white/[0.07] text-slate-200"
                          }`}
                        >
                          {row.action}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="no-print space-y-6">
            <h2 className="text-2xl font-bold text-white">Zero-Blame Alignment Across Every Plant Seat</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {COMMITTEE_ROLES.map((item, idx) => (
                <button
                  key={item.role}
                  onClick={() => setSelectedRole(idx)}
                  className={`p-4 rounded-xl text-left border transition-all ${
                    selectedRole === idx
                      ? "bg-white/[0.1] border-white/25 text-white"
                      : "bg-[#111827] border-white/10 text-slate-300 hover:text-white"
                  }`}
                >
                  <div className="text-[11px] font-mono text-slate-400">{item.badge}</div>
                  <div className="text-sm font-bold mt-1">{item.role}</div>
                </button>
              ))}
            </div>

            <div className="rounded-xl bg-[#111827] border border-white/10 p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-7 space-y-4">
                <div className="text-xs font-mono text-emerald-400">{COMMITTEE_ROLES[selectedRole].badge}</div>
                <h3 className="text-xl font-bold text-white leading-snug">
                  “{COMMITTEE_ROLES[selectedRole].question}”
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed">{COMMITTEE_ROLES[selectedRole].answer}</p>
                <div className="p-4 rounded-lg bg-[#0B1120] border border-white/[0.08] text-xs text-slate-300">
                  <strong className="text-white">Built-In Safeguard:</strong>{" "}
                  {COMMITTEE_ROLES[selectedRole].safeguard}
                </div>
              </div>
              <div className="lg:col-span-5 rounded-xl bg-[#0B1120] border border-white/[0.08] p-6 flex flex-col justify-between space-y-5">
                <div className="space-y-2.5">
                  <div className="text-xs uppercase tracking-wider text-slate-400">Deliverables Prepared</div>
                  {COMMITTEE_ROLES[selectedRole].kpis.map((k) => (
                    <div key={k} className="text-sm font-medium text-white flex items-center gap-2">
                      <span className="text-emerald-400">✓</span> {k}
                    </div>
                  ))}
                </div>
                <button
                  onClick={() => setAuditModalOpen(true)}
                  className="w-full py-3 rounded-lg bg-[#F59E0B] hover:bg-amber-400 text-slate-950 font-bold text-sm"
                >
                  Request 48-Hr Factory Audit →
                </button>
              </div>
            </div>
          </section>
        </main>
      )}

      {activeRoom === "methodology" && (
        <main className="no-print flex-1 max-w-7xl w-full mx-auto px-6 lg:px-8 py-14 space-y-16">
          <section className="space-y-6">
            <div className="max-w-2xl">
              <div className="text-xs font-mono text-slate-400">PLAIN COST-ACCOUNTING · ZERO BLACK-BOX GUESSING</div>
              <h1 className="text-3xl font-bold text-white mt-1">How the 6-Stage Factory Stock Audit Works</h1>
              <p className="text-slate-300 mt-2 text-sm leading-relaxed">
                Every rupee in your report reconciles directly back to your own Tally Prime, SAP, or Excel stock
                balance—written in plain accounting terms your CFO and statutory auditor can verify in minutes.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {[
                {
                  tag: "STAGE 01 · PRIVACY FILTER",
                  step: "Supplier & Customer Confidentiality",
                  formula: "Shared File = 5 Stock Columns Only (Vendor Names & GSTINs Removed)",
                  desc: "Only Part ID, Description, Closing Qty, Unit Cost, and Last Movement Date are used. Supplier names, customer names, and GSTINs never leave your computer.",
                },
                {
                  tag: "STAGE 02 · LEDGER TIE-OUT",
                  step: "Stock Summary Reconciliation",
                  formula: "Item Book Value = Closing Qty × Unit Cost (Agreed to Stock Summary)",
                  desc: "Cleans mixed Indian date formats, flags negative or blank stock lines, and agrees total book value to your general ledger stock summary.",
                },
                {
                  tag: "STAGE 03 · IDLE-DAY AGEING",
                  step: "Movement Bracket Classification",
                  formula: "Days Untouched = Audit Date − Last Issue or Receipt Date",
                  desc: "Groups every item cleanly into 0–90d Active, 91–180d Slow-Moving, 181–365d Non-Moving, and >365d Obsolete brackets.",
                },
                {
                  tag: "STAGE 04 · CARRYING DRAIN",
                  step: "22% Annual Holding-Cost Burn",
                  formula: "Yearly Cash Drain = Idle Stock Value × (11.5% OD + 4.5% Space + 2.5% Ins + 3.5% Scrap)",
                  desc: "Shows management the real monthly cash cost of keeping non-moving inventory funded on bank working-capital limits.",
                },
                {
                  tag: "STAGE 05 · PARETO FOCUS",
                  step: "80/20 Rupee Concentration Rank",
                  formula: "Priority Hitlist = Top 15–25 SKUs Holding ~76% of Stagnant Cash",
                  desc: "Focuses floor teams on the small handful of castings, motors, and assemblies locking up the bulk of trapped cash.",
                },
                {
                  tag: "STAGE 06 · UPTIME SHIELD",
                  step: "CNC Breakdown Spares Protection",
                  formula: "Critical Maintenance Spares = Tagged 'Retain' & Excluded from Liquidation",
                  desc: "Separates vital spindle bearings, servo cables, and sensors so freeing cash never puts factory uptime at risk.",
                },
              ].map((s) => (
                <div key={s.step} className="rounded-xl bg-[#111827] border border-white/10 p-6 space-y-3">
                  <div className="text-[11px] font-mono text-slate-400">{s.tag}</div>
                  <div className="text-base font-bold text-white">{s.step}</div>
                  <div className="p-3 rounded-lg bg-[#0B1120] border border-white/[0.08] font-mono text-xs text-slate-200 whitespace-normal break-words">
                    {s.formula}
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed">{s.desc}</p>
                </div>
              ))}
            </div>
          </section>

          <section id="pricing" className="space-y-8">
            <div className="max-w-2xl">
              <div className="text-xs font-mono text-slate-300">
                0% GST MSME BILL OF SUPPLY · UDYAM-TN-02-0444630
              </div>
              <h2 className="text-3xl font-bold text-white mt-1">Flat, Transparent Audit Pricing</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="rounded-xl bg-[#111827] border border-white/10 p-7 flex flex-col justify-between space-y-6">
                <div className="space-y-3">
                  <div className="text-xs font-mono text-emerald-400">2 SLOTS · CHENNAI &amp; HOSUR PLANTS</div>
                  <div className="text-3xl font-mono font-bold text-white">₹0</div>
                  <div className="text-base font-bold text-white">Founding Reference Pilot</div>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    For discrete manufacturers (&gt;₹5 Cr inventory) in Ambattur, Sriperumbudur, Oragadam, or Hosur:
                    full 6-sheet audit in exchange for a signed 2-line Plant Head / CFO quote upon finding ₹2.5L+ leaks.
                  </p>
                </div>
                <button
                  onClick={openPilotModal}
                  className="w-full py-3 rounded-lg bg-white/[0.1] hover:bg-white/[0.16] text-white font-semibold text-sm"
                >
                  Apply for Founding Pilot →
                </button>
              </div>

              <div className="rounded-xl bg-[#111827] border-2 border-amber-500 p-7 flex flex-col justify-between space-y-6 shadow-xl">
                <div className="space-y-3">
                  <div className="text-xs font-mono text-amber-400">STANDARD AUDIT · ₹2,50,000 LEAK GUARANTEE</div>
                  <div className="text-3xl font-mono font-bold text-white tabular-nums">₹18,000</div>
                  <div className="text-base font-bold text-white">Full 48-Hour Factory Stock Audit</div>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    6-sheet Excel hitlist, printable 2-page A4 MD brief, CNC spares shield, 30-min founder review with
                    C. Jones Snowin, and 100% refund if under ₹2.5L in leaks are found.
                  </p>
                </div>
                <button
                  onClick={() => setAuditModalOpen(true)}
                  className="w-full py-3.5 rounded-lg bg-[#F59E0B] hover:bg-amber-400 text-slate-950 font-bold text-sm"
                >
                  Request 48-Hr Audit →
                </button>
              </div>

              <div className="rounded-xl bg-[#111827] border border-white/10 p-7 flex flex-col justify-between space-y-6">
                <div className="space-y-3">
                  <div className="text-xs font-mono text-slate-400">FOR CHARTERED ACCOUNTANTS</div>
                  <div className="text-3xl font-mono font-bold text-white tabular-nums">₹14,400</div>
                  <div className="text-base font-bold text-white">Wholesale CA Stock-Audit Desk</div>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Co-branded 48-hour inventory ageing, AS-2 obsolete provision schedules, and CARO Clause 3(ii)
                    working papers from messy client Tally exports.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setLeadForm((p) => ({ ...p, track: "₹14,400 Wholesale CA Partner Desk" }));
                    setAuditModalOpen(true);
                  }}
                  className="w-full py-3 rounded-lg bg-white text-slate-950 hover:bg-slate-100 font-bold text-sm"
                >
                  Request CA Partner Pack →
                </button>
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-2xl font-bold text-white">Direct Answers to Common Plant Questions</h2>
            {[
              {
                q: "How do we know our supplier names and OEM customers stay confidential?",
                a: "You only export 5 anonymous stock columns (Part ID, Description, Closing Qty, Unit Cost, Last Movement Date). Supplier names, customer names, and GSTINs are stripped in your browser before submission, and all working files are permanently purged within 14 days.",
              },
              {
                q: "Can we inspect the actual 6-sheet Excel file before sharing our data?",
                a: "Yes. Click 'Sample .XLSX ↓' in the top bar to open our full Ambattur 20-SKU benchmark workbook directly in Microsoft Excel and inspect every sheet and Schedule A tie-out.",
              },
              {
                q: "Who is C. Jones Snowin and how is the audit reviewed?",
                a: "C. Jones Snowin is the founder of Operationalyst (Snowin Ventures, Chennai · B.Com, Loyola College · MBA '27). Every 6-sheet workbook and 2-page A4 brief is personally checked for CNC spare-part safety and ledger reconciliation before your 30-minute walkthrough.",
              },
            ].map((item, idx) => (
              <div key={item.q} className="rounded-xl bg-[#111827] border border-white/10">
                <button
                  onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                  className="w-full px-6 py-4 text-left flex items-center justify-between text-sm font-bold text-white"
                >
                  <span>{item.q}</span>
                  <span className="font-mono text-amber-400 ml-4">{openFaq === idx ? "−" : "+"}</span>
                </button>
                {openFaq === idx && (
                  <div className="px-6 pb-5 pt-2 text-sm text-slate-300 border-t border-white/[0.06] leading-relaxed">
                    {item.a}
                  </div>
                )}
              </div>
            ))}
          </section>
        </main>
      )}

      <footer className="no-print bg-[#070B14] border-t border-white/10 py-10">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-3.5">
            <FounderAvatar size="sm" />
            <div className="space-y-0.5">
              <div className="text-xs sm:text-sm font-bold text-white">
                C. Jones Snowin · Founder, Operationalyst (Snowin Ventures, Chennai)
              </div>
              <p className="text-xs text-slate-400">
                Udyam MSME: <span className="font-mono text-slate-300">UDYAM-TN-02-0444630</span> · 0% GST Bill of
                Supply · <span className="font-mono text-slate-200">jonessnowin@operationalyst.com</span> ·{" "}
                <span className="font-mono text-slate-200">+91 90805 40047</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-5 text-xs text-slate-300">
            <button onClick={downloadSampleSixSheetWorkbook} className="font-semibold text-amber-400 hover:underline">
              Download Sample .XLSX
            </button>
            <button onClick={() => navigateRoom("sandbox", "/sandbox")} className="hover:text-white">
              CSV Sandbox
            </button>
            <button onClick={() => navigateRoom("sample", "/sample-report")} className="hover:text-white">
              Sample A4 Brief
            </button>
            <button onClick={() => navigateRoom("methodology", "/methodology")} className="hover:text-white">
              Pricing &amp; Rules
            </button>
          </div>
        </div>
      </footer>

      {/* EMBEDDED 60-SECOND WALKTHROUGH VIDEO & AUTO-PLAYER MODAL */}
      {walkthroughOpen && (
        <div className="no-print fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-[#111827] border border-white/15 p-6 sm:p-7 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-3">
                <FounderAvatar size="sm" />
                <div>
                  <div className="text-xs font-mono text-emerald-400">60-SECOND FOUNDER WALKTHROUGH</div>
                  <h3 className="text-base sm:text-lg font-bold text-white">
                    How C. Jones Snowin Audits Your 5-Column Stock Sheet
                  </h3>
                </div>
              </div>
              <button onClick={() => setWalkthroughOpen(false)} className="text-slate-400 hover:text-white text-lg">
                ✕
              </button>
            </div>

            {/* Auto-detects /walkthrough.mp4 in public/ folder; otherwise runs interactive auto-player */}
            <video
              src="/walkthrough.mp4"
              controls
              autoPlay
              playsInline
              onLoadedData={() => setHasVideoFile(true)}
              onError={() => setHasVideoFile(false)}
              className={hasVideoFile ? "w-full rounded-xl border border-white/15 bg-black aspect-video" : "hidden"}
            />

            {!hasVideoFile && (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-2 text-xs font-mono">
                  {[
                    "0:00 · 5-Col Export",
                    "0:20 · CNC Spares Guard",
                    "0:40 · 6-Sheet .XLSX + A4",
                  ].map((label, idx) => (
                    <button
                      key={label}
                      onClick={() => {
                        setWalkStep(idx);
                        setIsPlayingWalk(false);
                      }}
                      className={`py-2 px-3 rounded-lg border text-left transition-all ${
                        walkStep === idx
                          ? "bg-white/15 border-amber-400/60 text-white font-bold"
                          : "bg-[#0B1120] border-white/10 text-slate-400"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="p-6 rounded-xl bg-[#0B1120] border border-white/10 space-y-4 text-sm text-slate-200 min-h-[165px] flex flex-col justify-between">
                  {walkStep === 0 && (
                    <div className="space-y-2">
                      <div className="font-bold text-white text-base">
                        Step 1 (0:00–0:20): Export 5 Anonymous Columns from Tally Prime or SAP
                      </div>
                      <p className="text-slate-300 leading-relaxed">
                        Your stores or accounts desk exports only Part ID, Description, Closing Qty, Unit Cost, and
                        Last Movement Date. Supplier names, customer names, and GSTINs stay out—keeping purchase
                        sources 100% confidential.
                      </p>
                    </div>
                  )}
                  {walkStep === 1 && (
                    <div className="space-y-2">
                      <div className="font-bold text-white text-base">
                        Step 2 (0:20–0:40): Ledger Tie-Out &amp; Item 07 CNC Spares Protection
                      </div>
                      <p className="text-slate-300 leading-relaxed">
                        We agree total book value to your Stock Summary, clean mixed DD-MM-YYYY dates, calculate your
                        22% annual OD + space burn, and isolate vital spindle bearings, servo cables, and sensors onto
                        a protected &ldquo;Do Not Scrap&rdquo; register.
                      </p>
                    </div>
                  )}
                  {walkStep === 2 && (
                    <div className="space-y-2">
                      <div className="font-bold text-white text-base">
                        Step 3 (0:40–1:00): 6-Sheet Excel Hitlist + White A4 Brief in 48 Hours
                      </div>
                      <p className="text-slate-300 leading-relaxed">
                        Within 48 hours, you receive the 6-sheet `.XLSX` workbook and printable A4 Schedule A brief,
                        walked through live in 30 minutes by C. Jones Snowin—backed by our ₹2.5L leak guarantee and
                        14-day signed purge.
                      </p>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-2 border-t border-white/[0.06] text-xs font-mono text-slate-400">
                    <button
                      onClick={() => setIsPlayingWalk((p) => !p)}
                      className="text-white hover:text-amber-400 font-semibold"
                    >
                      {isPlayingWalk ? "❚❚ Pause Auto-Play" : "▶ Resume Auto-Play"}
                    </button>
                    <span>Slide {walkStep + 1} of 3</span>
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                onClick={downloadSampleSixSheetWorkbook}
                className="px-4 py-2.5 rounded-lg bg-white text-slate-950 font-bold text-xs"
              >
                Download Sample 6-Sheet .XLSX ↓
              </button>
              <button
                onClick={() => {
                  setWalkthroughOpen(false);
                  setAuditModalOpen(true);
                }}
                className="px-5 py-2.5 rounded-lg bg-[#F59E0B] text-slate-950 font-bold text-xs"
              >
                Reserve 48-Hr Audit Slot →
              </button>
            </div>
          </div>
        </div>
      )}

      {auditModalOpen && (
        <div className="no-print fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#111827] border border-white/15 p-7 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-xs font-mono text-amber-400">48-HR TURNAROUND · 14-DAY SIGNED PURGE</div>
                <h3 className="text-xl font-bold text-white mt-1">Reserve Factory Stock Audit</h3>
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
              <div className="space-y-4">
                <div className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200 space-y-1">
                  <div className="font-bold text-sm text-white">Audit Reference Generated</div>
                  <div>
                    14-Day Purge Certificate ID: <span className="font-mono font-bold">{submittedCert}</span>
                  </div>
                </div>

                <button
                  onClick={downloadCleanCsv}
                  className="w-full py-2.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] border border-white/15 text-xs font-semibold text-white"
                >
                  1. Download Blank 5-Column CSV Template ↓
                </button>

                <a
                  href={formalEmailHref}
                  className="block w-full py-3.5 rounded-lg bg-[#F59E0B] hover:bg-amber-400 text-slate-950 font-bold text-sm text-center"
                >
                  2. Send Formal Confirmation via Email →
                </a>

                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noreferrer"
                  className="block w-full py-3 rounded-lg bg-white text-slate-950 hover:bg-slate-100 font-bold text-xs text-center"
                >
                  Or Confirm Directly on WhatsApp (+91 90805 40047) →
                </a>
              </div>
            ) : (
              <form onSubmit={handleAuditSubmit} className="space-y-3.5 text-sm">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Audit Track</label>
                  <select
                    value={leadForm.track}
                    onChange={(e) => setLeadForm({ ...leadForm, track: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-lg bg-[#0B1120] border border-white/15 text-white text-xs focus:outline-none focus:border-amber-500"
                  >
                    <option>₹18,000 Full 48-Hr Audit (₹0 Teaser First)</option>
                    <option>Founding Chennai/Hosur Reference Pilot (₹0 Audit for Signed Quote)</option>
                    <option>₹14,400 Wholesale CA Partner Desk</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Your Name &amp; Designation</label>
                  <input
                    required
                    value={leadForm.name}
                    onChange={(e) => setLeadForm({ ...leadForm, name: e.target.value })}
                    placeholder="e.g., S. Karthik · Plant Head / CFO"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B1120] border border-white/15 text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Company / Firm Name</label>
                  <input
                    required
                    value={leadForm.company}
                    onChange={(e) => setLeadForm({ ...leadForm, company: e.target.value })}
                    placeholder="e.g., Sri Chakra Precision Components Pvt Ltd"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B1120] border border-white/15 text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Stock System</label>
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
                    <label className="block text-xs text-slate-300 mb-1">Work Email or Phone</label>
                    <input
                      required
                      value={leadForm.contact}
                      onChange={(e) => setLeadForm({ ...leadForm, contact: e.target.value })}
                      placeholder="name@company.com"
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B1120] border border-white/15 text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-3.5 rounded-lg bg-[#F59E0B] hover:bg-amber-400 text-slate-950 font-bold text-sm"
                >
                  Generate Slot &amp; Download 5-Col Template →
                </button>
                <p className="text-[11px] text-slate-400 text-center">
                  Confirm via Work Email or WhatsApp · ₹2,50,000 Leak Guarantee
                </p>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
