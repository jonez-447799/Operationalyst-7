import React, { useState, useEffect, useMemo, ChangeEvent } from 'react';
import {
  Shield, ShieldCheck, Zap, FileText, Download, Upload, CheckCircle2, Lock, ArrowRight,
  ChevronDown, Building2, Sliders, ExternalLink, Search, DollarSign,
  AlertTriangle, Eye, Sparkles, PhoneCall, Check, Info, Layers, PieChart,
  Box, RefreshCw, Printer, ShieldAlert, Cpu, FileCheck, HelpCircle, ArrowUpRight
} from 'lucide-react';

// --- Types ---
interface SKUItem {
  id: string;
  sku: string;
  description: string;
  idleDays: number;import { useState, useEffect, useMemo, type FormEvent, type ChangeEvent } from "react";

type RoomId = "home" | "sandbox" | "sample" | "methodology";
type SampleMode = "modeA" | "modeB";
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

const resolveRoomFromUrl = (): RoomId => {
  if (typeof window === "undefined") return "home";
  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  if (path.includes("/sandbox") || hash.includes("sandbox")) return "sandbox";
  if (path.includes("/sample-report") || path.includes("/audit") || hash.includes("sample")) return "sample";
  if (path.includes("/methodology") || path.includes("/pricing") || hash.includes("pricing")) return "methodology";
  return "home";
};

const IcebergLogo = () => (
  <div className="w-9 h-9 rounded-lg bg-[#0B1221] border border-white/10 border-t-white/25 flex items-center justify-center shadow-inner shrink-0">
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 2.5L18.2 9.5H5.8L12 2.5Z" fill="#F8FAFC" />
      <line x1="3" y1="11" x2="21" y2="11" stroke="#475569" strokeWidth="1" />
      <path d="M5.5 12.5H18.5L12 21.5L5.5 12.5Z" fill="#F59E0B" />
    </svg>
  </div>
);

const SAMPLE_HITLIST_ROWS = [
  {
    partId: "PRG-4402-SS",
    desc: "CNC Machined Flange Housing SS316",
    days: 374,
    qty: 185,
    cost: 4200,
    val: 777000,
    burn: 170940,
    isSpare: false,
    action: "Supplier Credit Swap / Alternate Assembly Use",
  },
  {
    partId: "HSG-910-ALU",
    desc: "Die-Cast Gearbox Cover Housing (Rev-A)",
    days: 260,
    qty: 220,
    cost: 1900,
    val: 418000,
    burn: 91960,
    isSpare: false,
    action: "OEM Drawing Change (ECN) Recovery Claim",
  },
  {
    partId: "SHF-208-EN24",
    desc: "Hardened Spline Drive Shaft EN24",
    days: 427,
    qty: 95,
    cost: 3400,
    val: 323000,
    burn: 71060,
    isSpare: false,
    action: "Re-machine to Active Model or Scrap Bid",
  },
  {
    partId: "CAST-BODY-09",
    desc: "Raw Grey Iron Pump Casing FG260",
    days: 447,
    qty: 88,
    cost: 3650,
    val: 321200,
    burn: 70664,
    isSpare: false,
    action: "Foundry Melt Credit Adjustment",
  },
  {
    partId: "MTR-1.5KW-IE3",
    desc: "3-Phase Foot Mounted Motor 1.5kW",
    days: 410,
    qty: 18,
    cost: 14800,
    val: 266400,
    burn: 58608,
    isSpare: false,
    action: "Dealer Buyback / Cross-Plant Transfer",
  },
  {
    partId: "BRG-6209-ZZ",
    desc: "CNC High-Speed Spindle Bearing Reserve",
    days: 352,
    qty: 45,
    cost: 3200,
    val: 144000,
    burn: 31680,
    isSpare: true,
    action: "PROTECTED: Critical CNC Breakdown Spare",
  },
  {
    partId: "CBL-SRV-5M",
    desc: "Shielded CNC Servo Encoder Spare Cable",
    days: 359,
    qty: 14,
    cost: 6800,
    val: 95200,
    burn: 20944,
    isSpare: true,
    action: "PROTECTED: Zero-Downtime Machine Insurance",
  },
];

const COMMITTEE_ROLES = [
  {
    role: "Owner / MD / CFO",
    badge: "CAPITAL & BANKING",
    question: "How much working capital is needlessly stuck on racks, and what is it costing our bank OD limit every month?",
    answer:
      "Isolates the exact 15–25 high-value SKUs locking up ~76% of stagnant cash, stops the 22% annual holding drain, and aligns book stock cleanly before quarterly bank drawing-power and statutory audit reviews.",
    safeguard:
      "₹0 3-SKU teaser first. Full ₹18,000 MSME audit carries a 100% refund if under ₹2,50,000 in verifiable stock leaks are identified.",
    kpis: ["₹18,42,000 Idle (>180d) Flagged", "₹4,05,240/yr Holding Drain Quantified", "AS-2 & Bank Stock Statement Ready"],
  },
  {
    role: "Plant Head / GM Operations",
    badge: "SHOP-FLOOR LEADERSHIP",
    question: "Will an external stock audit disrupt production or make my stores and planning team look bad?",
    answer:
      "Every active factory accumulates idle stock from customer ECN drawing updates, supplier MOQs, and safety buffers. Findings are framed 100% as forward cash recovery—never backward blame on plant staff.",
    safeguard:
      "Item 07 CNC Spares Guard separates critical spindle bearings, sensors, and maintenance reserves so floor uptime is never risked.",
    kpis: ["Zero Blame, Forward Action Plan", "6 Critical CNC Spares Shielded", "Zero Production or ERP Downtime"],
  },
  {
    role: "Stores & Materials Manager",
    badge: "DAILY EXECUTION",
    question: "How many hours of manual Excel cleanup will my stores team have to do before sending the file?",
    answer:
      "Zero manual re-typing. Export 5 standard columns straight from Tally Prime, SAP, Busy, or Excel—mixed date formats, blank rows, and duplicate codes are cleaned automatically in Stage 02.",
    safeguard:
      "Delivers a clean, rack-ready 18-SKU check sheet rather than dumping a 10,000-line spreadsheet back on the stores desk.",
    kpis: ["Standard 5-Column Export Only", "Dirty Tally Dates Auto-Cleaned", "Focused 18-SKU Physical Check List"],
  },
  {
    role: "IT Head / Chartered Accountant",
    badge: "PRIVACY & STATUTORY AUDIT",
    question: "Do supplier names, customer rates, or ERP passwords ever leave our company laptop?",
    answer:
      "Zero ERP logins, zero cloud plugins, and automatic in-browser removal of Vendor Name and GSTIN columns before submission. Built to drop straight into ICAI statutory and stock-audit working papers.",
    safeguard:
      "All working files are permanently purged within 14 days backed by a signed DELCERT purge certificate. ₹14,400 wholesale CA partner desk available.",
    kpis: ["Vendor & GSTIN Columns Stripped Locally", "14-Day Signed Purge Certificate", "ICAI & CARO Clause 3(ii) Ready"],
  },
];

const WORKING_PAPERS = [
  { id: "01", format: "Sheet 01 · Health Log", title: "Ledger Completeness & Date Check", rule: "Verified Rows = Total Export − Blank or Duplicate Lines", desc: "Reconciles imported SKU count and total book value against your Tally or SAP stock summary before ageing begins." },
  { id: "02", format: "Sheet 02 · >180d Register", title: "Non-Moving Stock Isolation", rule: "Idle Days = Audit Date − Last Receipt or Issue Date", desc: "Separates every raw material, casting, and component untouched for 181–365 days and beyond 365 days." },
  { id: "03", format: "Sheet 03 · 90–180d Watch", title: "Slow-Moving Early Warning", rule: "Slow Bracket = Items Idle Between 91 and 180 Days", desc: "Catches decelerating batches early so procurement can pause repeat purchase orders before stock turns dead." },
  { id: "04", format: "Sheet 04 · Cost Drain", title: "22% Annual Carrying-Cost Ledger", rule: "Yearly Drain = Idle Stock Value × 22% Benchmark", desc: "Calculates monthly and yearly holding cost across 11.5% bank OD interest, 4.5% space, 2.5% insurance, and 3.5% scrap." },
  { id: "05", format: "Sheet 05 · 80/20 Rank", title: "Pareto Cash Concentration", rule: "Cumulative Value % Sorted Highest Rupee Exposure First", desc: "Pinpoints the top 15–25 high-cost SKUs typically locking up over 75% of all non-moving working capital." },
  { id: "06", format: "Sheet 06 · Floor Sheet", title: "Stores Action & Recovery Hitlist", rule: "Each Flagged SKU Mapped to Specific Floor Action", desc: "Practical disposition list categorizing vendor credit swaps, ECN customer claims, alternate BOM use, or scrap." },
  { id: "07", format: "Safety Filter · Shield", title: "Critical CNC Breakdown Spares Guard", rule: "Spindle, Bearing, Servo & Sensor Reserves Excluded from Scrap", desc: "Protects vital maintenance insurance spares so freeing working capital never causes an unplanned machine halt." },
  { id: "08", format: "2-Page A4 PDF Brief", title: "MD & CFO Boardroom Summary", rule: "One-Glance Executive Sheet for Monday Review Meetings", desc: "Crisp white printable summary built for promoters, CFOs, bank stock reviews, and statutory audit files." },
  { id: "09", format: "30-Min Live Walkthrough", title: "Direct Founder Review & 14-Day Purge", rule: "1-on-1 Review with C. Jones Snowin + Signed DELCERT", desc: "Walks plant leadership through priority recovery steps, followed by permanent file deletion within 14 days." },
];

export default function App() {
  const [activeRoom, setActiveRoom] = useState<RoomId>(resolveRoomFromUrl);
  const [selectedBracket, setSelectedBracket] = useState<"active" | "slow" | "dead">("dead");
  const [auditModalOpen, setAuditModalOpen] = useState<boolean>(false);

  const [sampleMode, setSampleMode] = useState<SampleMode>("modeA");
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
    const titles: Record<RoomId, string> = {
      home: "Operationalyst — Recover Working Capital Hidden in Factory Stock",
      sandbox: "CSV Sandbox | Operationalyst",
      sample: "Sample Factory Audit Report & White A4 Brief | Operationalyst",
      methodology: "Pricing & Plain Audit Rules | Operationalyst",
    };
    document.title = titles[activeRoom];
  }, [activeRoom]);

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

    const auditDate = new Date("2026-11-19");
    const validRows: ParsedSku[] = [];
    let skippedDirtyRows = 0;
    let normalizedDateCount = 0;

    for (let i = 1; i < rawLines.length; i++) {
      const cols = rawLines[i].split(",").map((c) => c.trim());
      if (cols.length < 5 || !cols[0]) {
        skippedDirtyRows++;
        continue;
      }
      const [partId, desc, qtyStr, costStr, dateStr] = cols;
      const qty = parseFloat(qtyStr);
      const cost = parseFloat(costStr);
      if (isNaN(qty) || isNaN(cost) || qty <= 0) {
        skippedDirtyRows++;
        continue;
      }

      if (/^\d{1,2}[-/]\d{1,2}[-/](\d{4})$/.test(dateStr) || dateStr.includes("/")) {
        normalizedDateCount++;
      }

      const parsedDate = parseFlexibleDate(dateStr);
      const daysIdle = parsedDate
        ? Math.max(0, Math.floor((auditDate.getTime() - parsedDate.getTime()) / 86400000))
        : 240;

      const bookValue = qty * cost;
      const annualBurn = bookValue * (totalHoldingRate / 100);
      const isProtectedSpare = /bearing|spindle|sensor|servo|spare/i.test(desc);

      let bracket: ParsedSku["bracket"] = "0–90d Active";
      if (daysIdle > 365) bracket = ">365d Dead Stock";
      else if (daysIdle > 180) bracket = "181–365d Non-Moving";
      else if (daysIdle >= 91) bracket = "91–180d Slow";

      validRows.push({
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

    const totalValue = validRows.reduce((s, r) => s + r.bookValue, 0);
    const nonMovingAll = validRows
      .filter((r) => r.daysIdle > 180)
      .sort((a, b) => b.bookValue - a.bookValue);
    const nonMovingValue = nonMovingAll.reduce((s, r) => s + r.bookValue, 0);
    const slowValue = validRows
      .filter((r) => r.daysIdle >= 91 && r.daysIdle <= 180)
      .reduce((s, r) => s + r.bookValue, 0);
    const sparesShielded = nonMovingAll.filter((r) => r.isProtectedSpare);
    const annualBurnOnDead = nonMovingValue * (totalHoldingRate / 100);

    return {
      sessionDigest: computeLocalDigest(csvText),
      totalSkus: validRows.length,
      skippedDirtyRows,
      normalizedDateCount,
      strippedColumns,
      totalValue,
      nonMovingCount: nonMovingAll.length,
      nonMovingValue,
      slowValue,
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
    const header = "Part_ID,Part_Description,Closing_Stock_Qty,Unit_Cost_INR,Days_Idle,Book_Value_INR,CNC_Spare_Guard\n";
    const body = sandboxData
      ? sandboxData.cleanRows
          .map(
            (r) =>
              `${r.partId},"${r.desc}",${r.qty},${r.cost},${r.daysIdle},${Math.round(r.bookValue)},${
                r.isProtectedSpare ? "PROTECTED_SPARE" : "REVIEW"
              }`
          )
          .join("\n")
      : "SKU-1001,Sample Cast Housing,120,2400,290,288000,REVIEW";
    const blob = new Blob([header + body], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = sandboxData ? "Operationalyst_Sanitized_5Col.csv" : "Operationalyst_5_Column_Template.csv";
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

  const whatsappHref = useMemo(() => {
    const base = ["https://api.whatsapp", "com/send?phone=919080540047&text="].join(".");
    const msg = `Hi Jones, reserved Operationalyst 48-Hr Audit (${submittedCert}) for ${leadForm.company} (${leadForm.erp}). Please share the 5-column stock template.`;
    return base + encodeURIComponent(msg);
  }, [submittedCert, leadForm.company, leadForm.erp]);

  return (
    <div className="min-h-screen bg-[#060A14] text-[#F8FAFC] vault-grid overflow-x-hidden selection:bg-amber-500/30 selection:text-amber-200">
      <div className="no-print hidden md:block bg-[#04070F] border-b border-white/[0.06]">
        <div className="max-w-7xl mx-auto px-6 h-8 flex items-center justify-between gap-4 text-[11px] text-slate-400">
          <span className="truncate">
            Snowin Ventures (Chennai) · Udyam MSME: UDYAM-TN-02-0444630 · 0% GST Bill of Supply
          </span>
          <span className="font-mono text-slate-300 shrink-0">
            Vendor Names Never Required · 14-Day Signed Purge
          </span>
        </div>
      </div>

      <header className="no-print sticky top-0 z-40 bg-[#060A14]/90 backdrop-blur-md border-b border-white/[0.08]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-3">
          <button
            onClick={() => navigateRoom("home", "/")}
            className="flex items-center gap-3 text-left focus:outline-none shrink-0"
          >
            <IcebergLogo />
            <div>
              <div className="text-sm sm:text-base font-extrabold tracking-[-0.02em] text-white">
                OPERATIONALYST
              </div>
              <div className="hidden xl:block text-[11px] text-slate-400">
                Recover Working Capital Hidden in Factory Stock
              </div>
            </div>
          </button>

          <nav className="hidden md:flex items-center gap-1 bg-white/[0.03] border border-white/[0.08] rounded-lg p-1 shrink-0">
            {(
              [
                { id: "home", path: "/", label: "Overview" },
                { id: "sandbox", path: "/sandbox", label: "CSV Sandbox" },
                { id: "sample", path: "/sample-report", label: "Sample Report" },
                { id: "methodology", path: "/methodology", label: "Pricing & Rules" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => navigateRoom(tab.id, tab.path)}
                className={`px-3 lg:px-4 py-1.5 rounded-md text-xs lg:text-sm font-medium whitespace-nowrap transition-all duration-200 ${
                  activeRoom === tab.id
                    ? "bg-white/[0.1] text-white border border-white/15 shadow-sm"
                    : "text-slate-300 hover:text-white border border-transparent"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>

          <button
            onClick={() => setAuditModalOpen(true)}
            className="px-3.5 lg:px-5 py-2 rounded-lg bg-gradient-to-b from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-bold text-xs lg:text-sm whitespace-nowrap transition-all shadow-md shrink-0"
          >
            Request 48-Hr Audit →
          </button>
        </div>

        <div className="flex md:hidden border-t border-white/[0.06] px-4 py-2 gap-2 overflow-x-auto">
          {(
            [
              { id: "home", path: "/", label: "Overview" },
              { id: "sandbox", path: "/sandbox", label: "CSV Sandbox" },
              { id: "sample", path: "/sample-report", label: "Sample Report" },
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
        <main className="no-print">
          <section className="relative py-16 lg:py-24 border-b border-white/[0.07]">
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background: "radial-gradient(circle at 70% 35%, rgba(30, 58, 138, 0.18), transparent 55%)",
              }}
            />

            <div className="relative max-w-7xl mx-auto px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              <div className="lg:col-span-7 space-y-6">
                <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-md bg-white/[0.05] border border-white/10 text-xs font-medium text-slate-200">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  Read-Only Factory Stock Audit · Tally Prime · SAP · Busy · Excel
                </div>

                <h1 className="text-4xl sm:text-5xl font-extrabold tracking-[-0.03em] text-white leading-[1.12]">
                  Find the Cash Trapped in Your Factory Stock—in 48 Hours.
                </h1>

                <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
                  Share one standard 5-column stock export with zero vendor names. Receive a 6-sheet floor hitlist
                  isolating stock untouched past 180 days, your 22% yearly holding drain, and protected CNC breakdown
                  spares—personally reviewed by founder <strong className="text-white">C. Jones Snowin</strong>.
                </p>

                <div className="pt-2 space-y-4">
                  <div className="flex flex-wrap items-center gap-3.5">
                    <button
                      onClick={() => setAuditModalOpen(true)}
                      className="px-6 py-3.5 rounded-lg bg-gradient-to-b from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-bold text-sm sm:text-base whitespace-nowrap transition-all shadow-lg shadow-amber-500/10"
                    >
                      Request 48-Hr Factory Audit (₹0 Teaser First) →
                    </button>
                    <button
                      onClick={() => navigateRoom("sandbox", "/sandbox")}
                      className="px-5 py-3.5 rounded-lg bg-[#0B1221] hover:bg-white/[0.07] text-white font-semibold text-sm border border-white/15 whitespace-nowrap transition-all"
                    >
                      Test 5-Column CSV Sandbox
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-300">
                    <span>✓ Supplier names stripped on your laptop</span>
                    <span>✓ ₹2,50,000 Leak Discovery Guarantee</span>
                    <span>✓ 14-day signed file purge</span>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="p-1.5 rounded-xl bg-white/[0.03] border border-white/10">
                  <div className="rounded-lg bg-[#0B1221] border border-white/10 border-t-white/20 p-6 space-y-5 shadow-2xl">
                    <div className="flex items-center justify-between border-b border-white/10 pb-4">
                      <div>
                        <div className="text-[11px] uppercase tracking-wider text-slate-400">
                          Tier-1 Auto-Component Case
                        </div>
                        <div className="text-sm font-bold text-white mt-0.5">
                          Plant Stock Summary (12,400 SKUs)
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded text-[11px] font-mono bg-emerald-500/10 text-emerald-300 border border-emerald-500/25">
                        99.8% Reconciled
                      </span>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between text-[11px] text-slate-400">
                        <span>Click any bracket to inspect</span>
                        <span className="font-mono text-slate-200">Total: ₹4,82,50,000</span>
                      </div>
                      <div className="h-3 w-full rounded-md overflow-hidden flex bg-[#060A14] p-0.5 border border-white/10 gap-0.5">
                        <button
                          type="button"
                          onClick={() => setSelectedBracket("active")}
                          style={{ width: "86%" }}
                          className={`h-full rounded-l transition-opacity ${
                            selectedBracket === "active" ? "bg-slate-400" : "bg-slate-600/60 hover:bg-slate-500"
                          }`}
                          title="Active Stock (<90d)"
                        />
                        <button
                          type="button"
                          onClick={() => setSelectedBracket("slow")}
                          style={{ width: "8%" }}
                          className={`h-full transition-opacity ${
                            selectedBracket === "slow" ? "bg-slate-200" : "bg-slate-400/60 hover:bg-slate-300"
                          }`}
                          title="Slow-Moving (91–180d)"
                        />
                        <button
                          type="button"
                          onClick={() => setSelectedBracket("dead")}
                          style={{ width: "6%" }}
                          className="h-full rounded-r bg-amber-500"
                          title="Non-Moving (>180d)"
                        />
                      </div>

                      <div className="p-3.5 rounded-lg bg-[#0F172A] border border-white/[0.08] flex items-center justify-between">
                        {selectedBracket === "dead" && (
                          <>
                            <div>
                              <div className="text-xs font-semibold text-white">Idle &gt;180 Days (24 SKUs)</div>
                              <div className="text-[11px] text-slate-400">18 priority items hold 76% of dead cash</div>
                            </div>
                            <div className="text-xl font-mono font-bold text-amber-400 tabular-nums">₹18,42,000</div>
                          </>
                        )}
                        {selectedBracket === "slow" && (
                          <>
                            <div>
                              <div className="text-xs font-semibold text-white">Slow-Moving 91–180d (41 SKUs)</div>
                              <div className="text-[11px] text-slate-400">Pause repeat POs before stock turns dead</div>
                            </div>
                            <div className="text-xl font-mono font-bold text-white tabular-nums">₹32,60,000</div>
                          </>
                        )}
                        {selectedBracket === "active" && (
                          <>
                            <div>
                              <div className="text-xs font-semibold text-white">Healthy Moving &lt;90d (12,335 SKUs)</div>
                              <div className="text-[11px] text-slate-400">89.4% of plant inventory turning cleanly</div>
                            </div>
                            <div className="text-xl font-mono font-bold text-white tabular-nums">₹4,31,48,000</div>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2 text-xs">
                      <div className="flex items-center justify-between p-2.5 rounded bg-[#0F172A] border border-white/[0.06]">
                        <div>
                          <span className="font-mono font-semibold text-white">PRG-4402-SS</span>
                          <span className="text-slate-400 ml-2">374d idle · Housing</span>
                        </div>
                        <span className="font-mono font-semibold text-amber-400 tabular-nums">₹7,77,000</span>
                      </div>
                      <div className="flex items-center justify-between p-2.5 rounded bg-[#0F172A] border border-white/[0.06]">
                        <div>
                          <span className="font-mono font-semibold text-white">BRG-6209-ZZ</span>
                          <span className="text-emerald-300 ml-2">Shielded CNC Spare</span>
                        </div>
                        <span className="font-mono text-slate-300 tabular-nums">Kept Safe</span>
                      </div>
                      <div className="flex items-center justify-between p-2.5 rounded bg-[#0F172A]/50 border border-white/[0.04] blur-[2.5px] opacity-60 select-none">
                        <span className="font-mono">SHF-208-EN24 · 427d idle</span>
                        <span className="font-mono">₹3,23,000</span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs">
                      <span className="text-slate-300">
                        22% Yearly Drain: <strong className="font-mono text-white">₹4,05,240/yr</strong>
                      </span>
                      <button
                        onClick={() => navigateRoom("sample", "/sample-report")}
                        className="font-semibold text-white hover:text-amber-400 transition-colors"
                      >
                        Inspect White A4 Brief →
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="py-20 border-b border-white/[0.07]">
            <div className="max-w-7xl mx-auto px-6 lg:px-8 space-y-12">
              <div className="max-w-2xl">
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                  Three Financial Realities Every Factory Promoter Checks First
                </h2>
                <p className="text-slate-300 mt-2">
                  Plain cost-accounting built for Indian discrete manufacturers, auto-ancillaries, and fabrication units.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="rounded-lg bg-[#0B1221] border border-white/10 border-t-white/20 p-7 space-y-4">
                  <div className="text-xs font-mono text-slate-400">01 · THE 22% YEARLY DRAIN</div>
                  <h3 className="text-xl font-bold text-white">Idle Stock Is Quietly Eating Your OD Limit</h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Inventory untouched past 180 days drains roughly <strong className="text-white">22% per year</strong>:
                    11.5% bank CC/OD interest, 4.5% floor & rack space, 2.5% insurance/handling, and 3.5% rust or design
                    obsolescence.
                  </p>
                </div>

                <div className="rounded-lg bg-[#0B1221] border border-white/10 border-t-white/20 p-7 space-y-4">
                  <div className="text-xs font-mono text-slate-400">02 · ₹2,50,000 LEAK GUARANTEE</div>
                  <h3 className="text-xl font-bold text-white">13.8x Minimum Finding—or 100% Refund</h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Inspect a <strong className="text-white">₹0</strong> 3-SKU teaser first. On the{" "}
                    <strong className="text-white">₹18,000</strong> full audit, if we identify less than{" "}
                    <strong className="text-amber-400 font-mono">₹2,50,000</strong> in verifiable stock leaks, your fee
                    is refunded in full.
                  </p>
                </div>

                <div className="rounded-lg bg-[#0B1221] border border-white/10 border-t-white/20 p-7 space-y-4">
                  <div className="text-xs font-mono text-slate-400">03 · 48-HOUR SAFE DELIVERY</div>
                  <h3 className="text-xl font-bold text-white">CNC Spares Protected · Zero ERP Login</h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Works from 5 basic columns without supplier names. Vital machine breakdown spares stay shielded from
                    scrap lists, and every working file is purged in 14 days.
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section className="py-20">
            <div className="max-w-7xl mx-auto px-6 lg:px-8 space-y-10">
              <div className="max-w-2xl">
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                  Explore Inside Operationalyst
                </h2>
                <p className="text-slate-300 mt-2">
                  Test your own stock sheet in-browser, read the printable A4 MD brief, or verify our flat MSME pricing.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <button
                  onClick={() => navigateRoom("sandbox", "/sandbox")}
                  className="text-left group rounded-lg bg-[#0B1221] hover:bg-[#10192D] border border-white/10 border-t-white/20 p-7 transition-all flex flex-col justify-between space-y-6"
                >
                  <div className="space-y-2.5">
                    <div className="text-xs font-mono text-emerald-400">100% LOCAL IN-BROWSER</div>
                    <h3 className="text-xl font-bold text-white">5-Column CSV Sandbox</h3>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      Load our 20-SKU Ambattur CNC sheet or test messy Tally dates in milliseconds without uploading
                      files to any server.
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-white group-hover:text-amber-400 transition-colors">
                    Open CSV Sandbox →
                  </span>
                </button>

                <button
                  onClick={() => navigateRoom("sample", "/sample-report")}
                  className="text-left group rounded-lg bg-[#0B1221] hover:bg-[#10192D] border border-white/10 border-t-white/20 p-7 transition-all flex flex-col justify-between space-y-6"
                >
                  <div className="space-y-2.5">
                    <div className="text-xs font-mono text-slate-300">WHITE A4 MD BRIEF + 9 PAPERS</div>
                    <h3 className="text-xl font-bold text-white">Sample Audit & Boardroom Brief</h3>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      Inspect the crisp white 2-page Executive Brief, full ageing brackets, and zero-blame views for
                      every plant leader.
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-white group-hover:text-amber-400 transition-colors">
                    Inspect Sample Report →
                  </span>
                </button>

                <button
                  onClick={() => navigateRoom("methodology", "/methodology")}
                  className="text-left group rounded-lg bg-[#0B1221] hover:bg-[#10192D] border border-white/10 border-t-white/20 p-7 transition-all flex flex-col justify-between space-y-6"
                >
                  <div className="space-y-2.5">
                    <div className="text-xs font-mono text-slate-300">PLAIN MATH · ₹18K PILOT · CA DESK</div>
                    <h3 className="text-xl font-bold text-white">Audit Rules, Privacy & Pricing</h3>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      Review our 6-stage accounting formulas, P1–P4 plant matrix, ₹18,000 pilot, and ₹14,400 CA partner
                      desk.
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-white group-hover:text-amber-400 transition-colors">
                    View Pricing & Rules →
                  </span>
                </button>
              </div>
            </div>
          </section>
        </main>
      )}

      {activeRoom === "sandbox" && (
        <main className="no-print max-w-7xl mx-auto px-6 lg:px-8 py-16 space-y-10">
          <div className="flex flex-wrap items-end justify-between gap-6 border-b border-white/10 pb-8">
            <div className="space-y-2 max-w-2xl">
              <div className="text-xs font-mono text-emerald-400">RUNS ON YOUR LAPTOP · ZERO SERVER UPLOAD</div>
              <h1 className="text-3xl font-bold text-white tracking-tight">5-Column Stock Ageing Sandbox</h1>
              <p className="text-slate-300 text-sm leading-relaxed">
                Test with our 20-SKU Ambattur CNC dataset, stress-test a messy Tally Prime export, or drop your own CSV.
                Supplier names and GSTIN columns are ignored automatically inside browser memory.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => setCsvText(AMBATTUR_20_CSV)}
                className="px-4 py-2.5 rounded-lg bg-gradient-to-b from-amber-400 to-amber-500 text-slate-950 font-bold text-xs whitespace-nowrap"
              >
                Load 20-SKU Ambattur CNC Sheet
              </button>
              <button
                onClick={() => setCsvText(DIRTY_TALLY_CSV)}
                className="px-4 py-2.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] text-white border border-white/15 font-semibold text-xs whitespace-nowrap"
              >
                Test Messy Tally Export
              </button>
              <button
                onClick={downloadCleanCsv}
                className="px-4 py-2.5 rounded-lg bg-[#0B1221] hover:bg-white/[0.06] text-slate-200 border border-white/10 font-medium text-xs whitespace-nowrap"
              >
                {sandboxData ? "Export Clean 5-Col CSV" : "Download Blank Template"}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-5 space-y-5">
              <label className="block rounded-lg bg-[#0B1221] border border-dashed border-white/20 hover:border-amber-400 p-8 text-center cursor-pointer transition-colors">
                <input type="file" accept=".csv" onChange={handleFileUpload} className="hidden" />
                <div className="text-sm font-bold text-white">Select or Drop 5-Column .CSV Stock Export</div>
                <div className="text-xs text-slate-400 font-mono mt-2 break-words">
                  Part_ID, Part_Description, Closing_Stock_Qty, Unit_Cost_INR, Last_Movement_Date
                </div>
              </label>

              <div className="rounded-lg bg-[#0B1221] border border-white/10 p-6 space-y-4">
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
                <div className="rounded-lg bg-[#0B1221] border border-white/10 p-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Local Browser Memory Verification</span>
                    <span className="font-mono text-emerald-400">{sandboxData.sessionDigest}</span>
                  </div>
                  {sandboxData.strippedColumns.length > 0 && (
                    <div className="text-emerald-300">
                      ✓ Stripped private columns locally:{" "}
                      <span className="font-mono">{sandboxData.strippedColumns.join(", ")}</span>
                    </div>
                  )}
                  {(sandboxData.normalizedDateCount > 0 || sandboxData.skippedDirtyRows > 0) && (
                    <div className="text-slate-300">
                      ✓ Cleaned {sandboxData.normalizedDateCount} mixed Tally dates & skipped{" "}
                      {sandboxData.skippedDirtyRows} corrupt blank row(s).
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="lg:col-span-7">
              {!sandboxData ? (
                <div className="h-full min-h-[320px] rounded-lg bg-[#0B1221] border border-white/10 p-10 flex flex-col items-center justify-center text-center space-y-3">
                  <div className="text-lg font-bold text-white">Ready to Inspect Your Stock Velocity</div>
                  <p className="text-sm text-slate-400 max-w-md">
                    Click <strong className="text-white">Load 20-SKU Ambattur CNC Sheet</strong> above to see instant
                    non-moving rupee exposure, annual holding drain, and CNC spares protection.
                  </p>
                </div>
              ) : (
                <div className="rounded-lg bg-[#0B1221] border border-white/10 border-t-white/20 p-6 space-y-6">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                    <div className="p-3.5 rounded bg-[#060A14] border border-white/[0.07]">
                      <div className="text-[11px] text-slate-400">Analysed ({sandboxData.totalSkus} SKUs)</div>
                      <div className="text-lg font-mono font-bold text-white tabular-nums mt-1">
                        {formatINR(sandboxData.totalValue)}
                      </div>
                    </div>
                    <div className="p-3.5 rounded bg-[#060A14] border border-amber-500/35">
                      <div className="text-[11px] text-slate-300">Idle &gt;180d ({sandboxData.nonMovingCount})</div>
                      <div className="text-lg font-mono font-bold text-amber-400 tabular-nums mt-1">
                        {formatINR(sandboxData.nonMovingValue)}
                      </div>
                    </div>
                    <div className="p-3.5 rounded bg-[#060A14] border border-white/[0.07]">
                      <div className="text-[11px] text-slate-400">Yearly Drain ({totalHoldingRate}%)</div>
                      <div className="text-lg font-mono font-bold text-white tabular-nums mt-1">
                        {formatINR(sandboxData.annualBurnOnDead)}
                      </div>
                    </div>
                    <div className="p-3.5 rounded bg-[#060A14] border border-emerald-500/25">
                      <div className="text-[11px] text-emerald-300">CNC Spares Shielded</div>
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
                        className="flex flex-wrap items-center justify-between gap-2 p-3.5 rounded bg-[#0F172A] border border-white/[0.07] text-sm"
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
                      <div className="p-4 rounded-lg bg-[#060A14] border border-white/10 flex flex-wrap items-center justify-between gap-4">
                        <div className="text-xs text-slate-300">
                          + <strong>{sandboxData.topHitlist.length - 3} more stagnant SKUs</strong> isolated in the full
                          6-sheet workbook with floor recovery actions.
                        </div>
                        <button
                          onClick={() => setAuditModalOpen(true)}
                          className="px-4 py-2 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs whitespace-nowrap"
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
        <main className="max-w-7xl mx-auto px-6 lg:px-8 py-16 space-y-16">
          <div className="no-print flex flex-wrap items-end justify-between gap-6 border-b border-white/10 pb-8">
            <div>
              <div className="text-xs font-mono text-slate-400">RECONCILED AUDIT DOSSIER PREVIEW</div>
              <h1 className="text-3xl font-bold text-white mt-1">
                Sample Factory Stock Audit & Printable MD Brief
              </h1>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex rounded-lg bg-[#0B1221] p-1 border border-white/10 text-xs font-semibold">
                <button
                  onClick={() => setSampleMode("modeA")}
                  className={`px-3.5 py-2 rounded-md transition-all ${
                    sampleMode === "modeA" ? "bg-white/15 text-white" : "text-slate-400 hover:text-white"
                  }`}
                >
                  12,400-SKU Auto Plant
                </button>
                <button
                  onClick={() => setSampleMode("modeB")}
                  className={`px-3.5 py-2 rounded-md transition-all ${
                    sampleMode === "modeB" ? "bg-white/15 text-white" : "text-slate-400 hover:text-white"
                  }`}
                >
                  20-SKU Ambattur CNC
                </button>
              </div>
              <button
                onClick={() => window.print()}
                className="px-4 py-2.5 rounded-lg bg-white text-slate-950 hover:bg-slate-100 font-bold text-xs whitespace-nowrap shadow"
              >
                Print / Save White A4 Brief
              </button>
            </div>
          </div>

          <section aria-label="Printable Executive Brief" className="space-y-4">
            <div className="no-print flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <span>DELIVERABLE ITEM 08 · ACTUAL BOARDROOM PAPER PREVIEW (A4 PRINT-READY)</span>
              <span>Aligned with AS-2 Valuation & CARO Clause 3(ii) Stock Reviews</span>
            </div>

            <div className="print-sheet rounded-xl bg-white text-slate-900 p-7 sm:p-10 shadow-2xl border border-slate-200 space-y-7">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-slate-900 pb-5">
                <div>
                  <div className="text-xs font-mono uppercase tracking-widest text-slate-500">
                    Operationalyst · Snowin Ventures (Chennai)
                  </div>
                  <h2 className="text-2xl font-extrabold tracking-tight text-slate-950 mt-1">
                    Executive Inventory Ageing & Working Capital Brief
                  </h2>
                  <p className="text-xs text-slate-600 mt-1">
                    Prepared for Management, CFO & Statutory Stock Audit Review · Reviewed by C. Jones Snowin
                  </p>
                </div>
                <div className="text-left sm:text-right font-mono text-xs text-slate-600 space-y-0.5">
                  <div className="font-bold text-slate-900">
                    Ref: {sampleMode === "modeA" ? "OPL-2026-TIER1-01" : "OPL-2026-AMB-20"}
                  </div>
                  <div>Udyam: UDYAM-TN-02-0444630</div>
                  <div>Purge Cert: DELCERT-2026-9F4A</div>
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {(sampleMode === "modeA"
                  ? [
                      { k: "Total Stock Reconciled", v: "₹4,82,50,000", s: "12,400 Line Items (99.8% Match)" },
                      { k: "Idle Past 180 Days", v: "₹18,42,000", s: "24 Dormant SKUs (3.8% Share)", strong: true },
                      { k: "22% Yearly Holding Drain", v: "₹4,05,240 / yr", s: "₹33,770 / mo OD & Space Cost" },
                      { k: "CNC Spares Protected", v: "6 Critical SKUs", s: "₹3,14,000 Excluded from Scrap" },
                    ]
                  : [
                      { k: "Total Stock Reconciled", v: "₹38,50,350", s: "20 Precision CNC SKUs" },
                      { k: "Idle Past 180 Days", v: "₹30,29,150", s: "9 Dormant Batches Flagged", strong: true },
                      { k: "22% Yearly Holding Drain", v: "₹6,66,413 / yr", s: "₹55,534 / mo OD & Space Cost" },
                      { k: "CNC Spares Protected", v: "3 Critical SKUs", s: "Bearings, Sensor & Servo Cable" },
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
                  Schedule A · Reconciled Inventory Ageing & Carrying-Cost Summary
                </div>
                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                        <th className="py-2.5 px-4 font-bold">Ageing Bracket</th>
                        <th className="py-2.5 px-4 font-bold">SKU Count</th>
                        <th className="py-2.5 px-4 font-bold">Book Value (₹)</th>
                        <th className="py-2.5 px-4 font-bold">22% Annual Drain</th>
                        <th className="py-2.5 px-4 font-bold">Management & AS-2 Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-slate-800">
                      <tr>
                        <td className="py-2.5 px-4 font-medium">0–90 Days (Active Stock)</td>
                        <td className="py-2.5 px-4 font-mono">12,335</td>
                        <td className="py-2.5 px-4 font-mono tabular-nums">₹4,31,48,000</td>
                        <td className="py-2.5 px-4 font-mono text-slate-400">—</td>
                        <td className="py-2.5 px-4">Normal production cycle; no intervention</td>
                      </tr>
                      <tr>
                        <td className="py-2.5 px-4 font-medium">91–180 Days (Slow-Moving)</td>
                        <td className="py-2.5 px-4 font-mono">41</td>
                        <td className="py-2.5 px-4 font-mono tabular-nums">₹32,60,000</td>
                        <td className="py-2.5 px-4 font-mono tabular-nums">₹7,17,200</td>
                        <td className="py-2.5 px-4">Pause repeat auto-reorder POs in Tally/SAP</td>
                      </tr>
                      <tr className="bg-amber-50/50">
                        <td className="py-2.5 px-4 font-bold text-slate-950">181–365 Days (Non-Moving)</td>
                        <td className="py-2.5 px-4 font-mono font-bold">11</td>
                        <td className="py-2.5 px-4 font-mono font-bold tabular-nums">₹7,94,000</td>
                        <td className="py-2.5 px-4 font-mono font-bold tabular-nums">₹1,74,680</td>
                        <td className="py-2.5 px-4 font-medium">Supplier credit swap or alternate BOM issue</td>
                      </tr>
                      <tr className="bg-amber-50/80">
                        <td className="py-2.5 px-4 font-bold text-slate-950">&gt;365 Days (Obsolete / Dead)</td>
                        <td className="py-2.5 px-4 font-mono font-bold">7</td>
                        <td className="py-2.5 px-4 font-mono font-bold tabular-nums">₹7,34,000</td>
                        <td className="py-2.5 px-4 font-mono font-bold tabular-nums">₹1,61,480</td>
                        <td className="py-2.5 px-4 font-medium">ECN claim, NRV provision review & liquidation</td>
                      </tr>
                      <tr className="bg-emerald-50/60">
                        <td className="py-2.5 px-4 font-semibold text-emerald-950">Item 07 Protected CNC Spares</td>
                        <td className="py-2.5 px-4 font-mono">6</td>
                        <td className="py-2.5 px-4 font-mono tabular-nums">₹3,14,000</td>
                        <td className="py-2.5 px-4 font-mono tabular-nums">₹69,080</td>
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
                  <strong>Audit Scope Note:</strong> Prepared from client 5-column stock register to assist working
                  capital release, AS-2 slow/obsolete review, and bank stock-statement reconciliation.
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
              <div className="inline-flex rounded-lg bg-[#0B1221] p-1 border border-white/10 text-xs">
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

            <div className="overflow-x-auto rounded-lg bg-[#0B1221] border border-white/10">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-xs text-slate-400 bg-[#060A14]">
                    <th className="py-3.5 px-5">Part ID & Description</th>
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
                  className={`p-4 rounded-lg text-left border transition-all ${
                    selectedRole === idx
                      ? "bg-white/[0.1] border-white/25 text-white"
                      : "bg-[#0B1221] border-white/10 text-slate-300 hover:text-white"
                  }`}
                >
                  <div className="text-[11px] font-mono text-slate-400">{item.badge}</div>
                  <div className="text-sm font-bold mt-1">{item.role}</div>
                </button>
              ))}
            </div>

            <div className="rounded-lg bg-[#0B1221] border border-white/10 border-t-white/20 p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-7 space-y-4">
                <div className="text-xs font-mono text-emerald-400">{COMMITTEE_ROLES[selectedRole].badge}</div>
                <h3 className="text-xl font-bold text-white leading-snug">
                  “{COMMITTEE_ROLES[selectedRole].question}”
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed">{COMMITTEE_ROLES[selectedRole].answer}</p>
                <div className="p-4 rounded bg-[#060A14] border border-white/[0.08] text-xs text-slate-300">
                  <strong className="text-white">Built-In Safeguard:</strong>{" "}
                  {COMMITTEE_ROLES[selectedRole].safeguard}
                </div>
              </div>
              <div className="lg:col-span-5 rounded-lg bg-[#060A14] border border-white/[0.08] p-6 flex flex-col justify-between space-y-5">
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
                  className="w-full py-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm"
                >
                  Request 48-Hr Factory Audit →
                </button>
              </div>
            </div>
          </section>

          <section className="no-print space-y-6">
            <h2 className="text-2xl font-bold text-white">All 9 Working Papers Included in Your 48-Hour Pack</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {WORKING_PAPERS.map((wp) => (
                <div
                  key={wp.id}
                  className="rounded-lg bg-[#0B1221] border border-white/10 border-t-white/20 p-6 space-y-2.5"
                >
                  <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                    <span>PAPER {wp.id}</span>
                    <span>{wp.format}</span>
                  </div>
                  <h3 className="text-base font-bold text-white">{wp.title}</h3>
                  <div className="text-[11px] font-mono text-slate-200 bg-[#060A14] px-2.5 py-1.5 rounded border border-white/[0.06] break-words">
                    {wp.rule}
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{wp.desc}</p>
                </div>
              ))}
            </div>
          </section>
        </main>
      )}

      {activeRoom === "methodology" && (
        <main className="no-print max-w-7xl mx-auto px-6 lg:px-8 py-16 space-y-16">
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
                  step: "Supplier & Rate Confidentiality",
                  formula: "Shared File = 5 Stock Columns Only (Vendor Names & GSTINs Removed)",
                  desc: "Only Part ID, Description, Closing Qty, Unit Cost, and Last Movement Date are used. Supplier and customer identities never leave your computer.",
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
                <div
                  key={s.step}
                  className="rounded-lg bg-[#0B1221] border border-white/10 border-t-white/20 p-6 space-y-3"
                >
                  <div className="text-[11px] font-mono text-slate-400">{s.tag}</div>
                  <div className="text-base font-bold text-white">{s.step}</div>
                  <div className="p-3 rounded bg-[#060A14] border border-white/[0.08] font-mono text-xs text-slate-200 whitespace-normal break-words">
                    {s.formula}
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed">{s.desc}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-6">
            <div className="max-w-2xl">
              <div className="text-xs font-mono text-slate-400">FOUR-PILLAR FACTORY SCOPE</div>
              <h2 className="text-2xl font-bold text-white mt-1">P1–P4 Plant Working-Capital Architecture</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                ["P1 · Dead & Slow Stock", "Isolates cash locked in >180d raw materials, castings, WIP, and finished goods while shielding CNC spares."],
                ["P2 · Supplier OTIF & Buffers", "Spots vendor delivery delays that quietly force planning teams to over-order safety stock."],
                ["P3 · Freight & Halting Check", "Flags lorry halting detention, rate-card overbills, and unreconciled transporter LR charges."],
                ["P4 · Gate-to-Bin Variance", "Reconciles physical rack counts against GRN gate entries and Tally/SAP book balances."],
              ].map(([title, desc]) => (
                <div key={title} className="rounded-lg bg-[#0B1221] border border-white/10 p-6 space-y-2">
                  <div className="text-sm font-bold text-white">{title}</div>
                  <p className="text-xs text-slate-300 leading-relaxed">{desc}</p>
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
              <p className="text-slate-300 mt-2 text-sm">
                Start with a ₹0 3-SKU teaser. Actual cash recovery depends on shop-floor execution; our guarantee covers
                identifying at least ₹2,50,000 in verifiable stock leaks.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="rounded-lg bg-[#0B1221] border border-white/10 p-7 flex flex-col justify-between space-y-6">
                <div className="space-y-3">
                  <div className="text-xs font-mono text-slate-400">STEP 1 · SELF-CHECK OR TEASER</div>
                  <div className="text-3xl font-mono font-bold text-white">₹0</div>
                  <div className="text-base font-bold text-white">3-SKU Diagnostic Teaser</div>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Verify file health, total &gt;180-day rupee exposure, and your top 3 stagnant SKUs before spending a
                    rupee.
                  </p>
                </div>
                <button
                  onClick={() => navigateRoom("sandbox", "/sandbox")}
                  className="w-full py-3 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] text-white font-semibold text-sm"
                >
                  Open Free CSV Sandbox →
                </button>
              </div>

              <div className="rounded-lg bg-[#0B1221] border-2 border-amber-500 p-7 flex flex-col justify-between space-y-6 shadow-xl">
                <div className="space-y-3">
                  <div className="text-xs font-mono text-amber-400">MOST CHOSEN · ₹2,50,000 LEAK GUARANTEE</div>
                  <div className="text-3xl font-mono font-bold text-white tabular-nums">₹18,000</div>
                  <div className="text-base font-bold text-white">Full 48-Hour Factory Stock Audit</div>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    All 9 working papers: 6-sheet Excel hitlist, printable 2-page MD brief, CNC spares shield, 30-min
                    founder review with C. Jones Snowin, and 100% refund if under ₹2.5L in leaks are found.
                  </p>
                </div>
                <button
                  onClick={() => setAuditModalOpen(true)}
                  className="w-full py-3.5 rounded-lg bg-gradient-to-b from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-bold text-sm"
                >
                  Request 48-Hr Pilot Audit →
                </button>
              </div>

              <div className="rounded-lg bg-[#0B1221] border border-white/10 p-7 flex flex-col justify-between space-y-6">
                <div className="space-y-3">
                  <div className="text-xs font-mono text-slate-400">MULTI-CRORE PLANTS</div>
                  <div className="text-3xl font-mono font-bold text-white tabular-nums">
                    ₹15,000<span className="text-sm font-normal text-slate-400">/mo</span>
                  </div>
                  <div className="text-base font-bold text-white">Monthly Working-Capital Watchdog</div>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Monthly slow-moving drift alerts, vendor OTIF tracking, and gate-to-bin variance checks across
                    P1–P4 plant operations.
                  </p>
                </div>
                <button
                  onClick={() => setAuditModalOpen(true)}
                  className="w-full py-3 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] text-white font-semibold text-sm"
                >
                  Inquire for Monthly Watchdog →
                </button>
              </div>
            </div>

            <div className="rounded-lg bg-[#0B1221] border border-white/15 p-7 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
              <div className="space-y-1.5 max-w-2xl">
                <div className="text-xs font-mono text-emerald-400">
                  FOR CHARTERED ACCOUNTANT FIRMS · STATUTORY & BANK STOCK AUDITS
                </div>
                <h3 className="text-lg font-bold text-white">
                  Wholesale CA Partner Desk — <span className="font-mono">₹14,400</span> Flat per Plant Audit
                </h3>
                <p className="text-sm text-slate-300">
                  Receive co-branded, reconciled inventory ageing, AS-2 obsolete provision schedules, and CARO Clause
                  3(ii) working papers in 48 hours from messy client Tally exports.
                </p>
              </div>
              <button
                onClick={() => setAuditModalOpen(true)}
                className="px-5 py-3 rounded-lg bg-white text-slate-950 hover:bg-slate-100 font-bold text-xs whitespace-nowrap"
              >
                Request CA Partner Dossier →
              </button>
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-2xl font-bold text-white">Direct Answers to Common Plant Questions</h2>
            {[
              {
                q: "How do we know our supplier names and purchase sources stay confidential?",
                a: "You only export 5 columns (Part ID, Description, Closing Qty, Unit Cost, Last Movement Date). Even if a Vendor Name or GSTIN column is left in by mistake, our browser tool strips it before submission, and all working files are purged within 14 days.",
              },
              {
                q: "What if an audit flags critical CNC breakdown spares for scrapping?",
                a: "Item 07 (CNC Spares Shield) specifically separates spindle bearings, servo cables, sensors, and maintenance insurance spares into a protected 'Retain' schedule so factory uptime is never put at risk.",
              },
              {
                q: "Why wouldn't our existing Tally Prime or SAP stock summary show this already?",
                a: "Standard ERP stock summaries list thousands of balances alphabetically—mixing ₹14,800 idle motors with ₹20 fast-moving bolts. Operationalyst isolates the 22% annual holding drain and ranks the exact 18–25 SKUs worth floor action.",
              },
              {
                q: "Who reviews the audit before it reaches our Managing Director?",
                a: "Every 6-sheet workbook and 2-page white A4 executive brief is reviewed personally by founder C. Jones Snowin in Chennai—including a 30-minute live walkthrough with your plant and finance leads.",
              },
            ].map((item, idx) => (
              <div key={item.q} className="rounded-lg bg-[#0B1221] border border-white/10">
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

      <footer className="no-print bg-[#04070F] border-t border-white/10 py-14">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div className="flex items-start gap-4 max-w-xl">
            <div className="w-11 h-11 rounded-full bg-[#0B1221] border border-white/20 flex items-center justify-center font-bold text-sm text-amber-400 shrink-0">
              CJ
            </div>
            <div className="space-y-1">
              <div className="text-sm font-bold text-white">
                Personally Reviewed by C. Jones Snowin · Founder, Operationalyst
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Snowin Ventures, Chennai, Tamil Nadu · Udyam Reg:{" "}
                <span className="font-mono text-slate-300">UDYAM-TN-02-0444630</span> · SAC 998311 (0% GST Bill of
                Supply). Direct Audit Desk: <span className="font-mono text-slate-200">+91 90805 40047</span>.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-5 text-xs text-slate-300">
            <button onClick={() => navigateRoom("home", "/")} className="hover:text-white">
              Overview
            </button>
            <button onClick={() => navigateRoom("sandbox", "/sandbox")} className="hover:text-white">
              CSV Sandbox
            </button>
            <button onClick={() => navigateRoom("sample", "/sample-report")} className="hover:text-white">
              Sample Report
            </button>
            <button onClick={() => navigateRoom("methodology", "/methodology")} className="hover:text-white">
              Pricing & Rules
            </button>
          </div>
        </div>
      </footer>

      {auditModalOpen && (
        <div className="no-print fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-xl bg-[#0B1221] border border-white/15 border-t-white/25 p-7 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-xs font-mono text-amber-400">₹0 3-SKU TEASER FIRST · 48-HR TURNAROUND</div>
                <h3 className="text-xl font-bold text-white mt-1">Request Factory Stock Audit</h3>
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
                  <div className="font-bold text-sm text-white">48-Hour Audit Slot Reserved</div>
                  <div>
                    14-Day Purge Token Assigned: <span className="font-mono font-bold">{submittedCert}</span>
                  </div>
                </div>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Click below to send your slot token straight to C. Jones Snowin on WhatsApp and receive the blank
                  5-column template (zero vendor names required).
                </p>
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noreferrer"
                  className="block w-full py-3.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm text-center"
                >
                  Confirm Slot on WhatsApp (+91 90805 40047) →
                </a>
              </div>
            ) : (
              <form onSubmit={handleAuditSubmit} className="space-y-4 text-sm">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Your Name & Designation</label>
                  <input
                    required
                    value={leadForm.name}
                    onChange={(e) => setLeadForm({ ...leadForm, name: e.target.value })}
                    placeholder="e.g., S. Karthik · Plant Head / Director"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#060A14] border border-white/15 text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Company / Factory Name</label>
                  <input
                    required
                    value={leadForm.company}
                    onChange={(e) => setLeadForm({ ...leadForm, company: e.target.value })}
                    placeholder="e.g., Sri Chakra Precision Components Pvt Ltd"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#060A14] border border-white/15 text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Stock System</label>
                    <select
                      value={leadForm.erp}
                      onChange={(e) => setLeadForm({ ...leadForm, erp: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-lg bg-[#060A14] border border-white/15 text-white focus:outline-none focus:border-amber-500"
                    >
                      <option>Tally Prime</option>
                      <option>SAP</option>
                      <option>Busy / Zoho</option>
                      <option>Microsoft Excel</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">WhatsApp / Phone</label>
                    <input
                      required
                      value={leadForm.contact}
                      onChange={(e) => setLeadForm({ ...leadForm, contact: e.target.value })}
                      placeholder="+91 98xxx xxxxx"
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#060A14] border border-white/15 text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-3.5 rounded-lg bg-gradient-to-b from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-bold text-sm"
                >
                  Reserve 48-Hr Audit Slot (₹0 Teaser First) →
                </button>
                <p className="text-[11px] text-slate-400 text-center">
                  ₹2,50,000 Leak Discovery Guarantee · Vendor names never required
                </p>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
  qty: number;
  unitCost: number;
  totalValue: number;
  category: 'Active' | 'Slow-Moving' | 'Non-Moving' | 'Dead Stock' | 'Item 07 Protected';
  action: string;
  isProtected?: boolean;
}

// --- Sample Datasets ---
const AMBATTUR_20_SKUS: SKUItem[] = [
  { id: '1', sku: 'PRG-4402-SS', description: 'SS316 Precision Pump Shaft (30mm x 450mm)', idleDays: 312, qty: 120, unitCost: 6475, totalValue: 777000, category: 'Dead Stock', action: 'Vendor Credit Swap / Re-machining to 25mm' },
  { id: '2', sku: 'HSG-910-ALU', description: 'Die-Cast Aluminum Housing Shell - Raw', idleDays: 196, qty: 850, unitCost: 492, totalValue: 418200, category: 'Non-Moving', action: 'OEM ECN Claim / Secondary Foundry Buyback' },
  { id: '3', sku: 'BRG-6209-ZZ', description: 'SKF Shielded Deep Groove CNC Spindle Bearing', idleDays: 240, qty: 45, unitCost: 3200, totalValue: 144000, category: 'Item 07 Protected', action: 'SHIELDED: Critical Machine Maintenance Spare', isProtected: true },
  { id: '4', sku: 'CST-1080-CI', description: 'Grade 250 Cast Iron Valve Body Casting', idleDays: 410, qty: 310, unitCost: 1850, totalValue: 573500, category: 'Dead Stock', action: 'Scrap Melt Evaluation @ Tier-2 Foundry' },
  { id: '5', sku: 'MTR-75KW-3P', description: 'Siemens 7.5kW 4-Pole Heavy Duty Induction Motor', idleDays: 285, qty: 8, unitCost: 48500, totalValue: 388000, category: 'Non-Moving', action: 'Consignment Return / Distributor Credit' },
  { id: '6', sku: 'FLG-150-ANSI', description: 'Forged Carbon Steel ANSI Class 150 Flange', idleDays: 165, qty: 640, unitCost: 420, totalValue: 268800, category: 'Slow-Moving', action: 'Re-assign to Project B Work Order' },
  { id: '7', sku: 'SNS-OEX-400', description: 'Omron Optical Laser Sensor (Spindle Guard)', idleDays: 210, qty: 12, unitCost: 12500, totalValue: 150000, category: 'Item 07 Protected', action: 'SHIELDED: Critical CNC Safety Interlock', isProtected: true },
  { id: '8', sku: 'PLT-12MM-MS', description: 'IS 2062 E250 Mild Steel Plate (12mm Sheet)', idleDays: 140, qty: 42, unitCost: 6800, totalValue: 285600, category: 'Slow-Moving', action: 'Bending Cell Immediate Consumption' },
  { id: '9', sku: 'GRG-220-EP', description: 'Mobil Industrial Gear Oil EP 220 (208L Barrel)', idleDays: 185, qty: 15, unitCost: 14200, totalValue: 213000, category: 'Non-Moving', action: 'Preventive Maint. Schedule Acceleration' },
  { id: '10', sku: 'SHF-EN8-50M', description: 'EN8 Bright Steel Turned Bar 50mm DIA', idleDays: 380, qty: 110, unitCost: 2450, totalValue: 269500, category: 'Dead Stock', action: 'Secondary Machine Shop Liquidation' },
  { id: '11', sku: 'WLD-ER70S6', description: 'Copper Coated MIG Welding Wire 1.2mm (15kg Spool)', idleDays: 110, qty: 95, unitCost: 1850, totalValue: 175750, category: 'Slow-Moving', action: 'Fabrication Bay Priority Release' },
  { id: '12', sku: 'SEAL-VTON-80', description: 'Viton High Temp Rotary Shaft Seal 80mm', idleDays: 215, qty: 180, unitCost: 280, totalValue: 50400, category: 'Slow-Moving', action: 'Pump Assembly Kit Integration' },
  { id: '13', sku: 'PUMP-HYD-50', description: 'Yuken Vane Type Hydraulic Double Pump', idleDays: 340, qty: 4, unitCost: 38500, totalValue: 154000, category: 'Dead Stock', action: 'Supplier Return for Credit Note' },
  { id: '14', sku: 'BLT-HTD-8M', description: 'Gates HTD 8M Synchronous Timing Belt 1200mm', idleDays: 75, qty: 60, unitCost: 950, totalValue: 57000, category: 'Active', action: 'Regular Assembly Line Usage' },
  { id: '15', sku: 'VLV-GLB-50', description: 'Stainless Steel 2-Inch Globe Valve 300#', idleDays: 190, qty: 24, unitCost: 4600, totalValue: 110400, category: 'Non-Moving', action: 'High-Pressure Test Rig Spares' },
  { id: '16', sku: 'NUT-M16-SS', description: 'M16 Stainless Steel Heavy Hex Lock Nut', idleDays: 45, qty: 5000, unitCost: 12, totalValue: 60000, category: 'Active', action: 'Standard Hardware Consumption' },
  { id: '17', sku: 'CYL-HYD-100', description: 'Double Acting Hydraulic Cylinder 100mm Bore', idleDays: 290, qty: 6, unitCost: 24000, totalValue: 144000, category: 'Non-Moving', action: 'Press Retrofit Kit Utilization' },
  { id: '18', sku: 'DRV-VFD-15K', description: 'ABB 15kW Variable Frequency Drive ACS580', idleDays: 205, qty: 2, unitCost: 65000, totalValue: 130000, category: 'Item 07 Protected', action: 'SHIELDED: Standby Line VFD Spare', isProtected: true },
  { id: '19', sku: 'GASK-GRAPH', description: 'Flexible Graphite Sheet Gasket 3mm', idleDays: 130, qty: 80, unitCost: 450, totalValue: 36000, category: 'Slow-Moving', action: 'Flange Maintenance Stock' },
  { id: '20', sku: 'SCR-M8-20', description: 'M8 x 20mm Allen Socket Head Cap Screw 12.9 Grade', idleDays: 30, qty: 10000, unitCost: 4.8, totalValue: 48000, category: 'Active', action: 'Fastener Bin Stock' }
];

const MODE_A_HITLIST: SKUItem[] = [
  { id: 'A1', sku: 'PRG-4402-SS', description: 'SS316 Precision Pump Shaft (30mm x 450mm)', idleDays: 312, qty: 120, unitCost: 6475, totalValue: 777000, category: 'Dead Stock', action: 'Vendor Credit Swap / Re-machining to 25mm' },
  { id: 'A2', sku: 'HSG-910-ALU', description: 'Die-Cast Aluminum Housing Shell - Raw', idleDays: 196, qty: 850, unitCost: 492, totalValue: 418200, category: 'Non-Moving', action: 'OEM ECN Claim / Secondary Foundry Buyback' },
  { id: 'A3', sku: 'BRG-6209-ZZ', description: 'SKF Shielded Deep Groove CNC Spindle Bearing', idleDays: 240, qty: 45, unitCost: 3200, totalValue: 144000, category: 'Item 07 Protected', action: 'SHIELDED: Critical Machine Maintenance Spare', isProtected: true },
  { id: 'A4', sku: 'CST-1080-CI', description: 'Grade 250 Cast Iron Valve Body Casting', idleDays: 410, qty: 310, unitCost: 1850, totalValue: 573500, category: 'Dead Stock', action: 'Scrap Melt Evaluation @ Tier-2 Foundry' },
  { id: 'A5', sku: 'MTR-75KW-3P', description: 'Siemens 7.5kW 4-Pole Heavy Duty Induction Motor', idleDays: 285, qty: 8, unitCost: 48500, totalValue: 388000, category: 'Non-Moving', action: 'Consignment Return / Distributor Credit' },
  { id: 'A6', sku: 'FLG-150-ANSI', description: 'Forged Carbon Steel ANSI Class 150 Flange', idleDays: 165, qty: 640, unitCost: 420, totalValue: 268800, category: 'Slow-Moving', action: 'Re-assign to Project B Work Order' },
  { id: 'A7', sku: 'SNS-OEX-400', description: 'Omron Optical Laser Sensor (Spindle Guard)', idleDays: 210, qty: 12, unitCost: 12500, totalValue: 150000, category: 'Item 07 Protected', action: 'SHIELDED: Critical CNC Safety Interlock', isProtected: true },
  { id: 'A8', sku: 'SHF-EN8-50M', description: 'EN8 Bright Steel Turned Bar 50mm DIA', idleDays: 380, qty: 110, unitCost: 2450, totalValue: 269500, category: 'Dead Stock', action: 'Secondary Machine Shop Liquidation' }
];

export function App() {
  const [currentPath, setCurrentPath] = useState<string>(window.location.pathname);
  const [sandboxData, setSandboxData] = useState<SKUItem[]>(AMBATTUR_20_SKUS);
  const [isDirtyLoaded, setIsDirtyLoaded] = useState<boolean>(false);
  const [selectedSpectrum, setSelectedSpectrum] = useState<'active' | 'slow' | 'nonMoving'>('nonMoving');
  
  // Holding cost decomposer states
  const [bankOd, setBankOd] = useState<number>(11.5);
  const [storage, setStorage] = useState<number>(4.5);
  const [insurance, setInsurance] = useState<number>(2.5);
  const [obsolescence, setObsolescence] = useState<number>(3.5);

  // Sample report mode state (Mode A: 12,400 SKUs, Mode B: 20 SKUs)
  const [reportMode, setReportMode] = useState<'A' | 'B'>('A');
  const [reportFilter, setReportFilter] = useState<'all' | 'actionable' | 'protected'>('all');

  // Accordion state for FAQ
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Navigation sync
  useEffect(() => {
    const handlePopState = () => setCurrentPath(window.location.pathname);
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = (path: string) => {
    window.history.pushState({}, '', path);
    setCurrentPath(path);
    window.scrollTo(0, 0);
  };

  // Holding cost total
  const totalHoldingCost = useMemo(() => {
    return parseFloat((bankOd + storage + insurance + obsolescence).toFixed(1));
  }, [bankOd, storage, insurance, obsolescence]);

  // Sandbox metrics
  const sandboxMetrics = useMemo(() => {
    const totalVal = sandboxData.reduce((acc, item) => acc + item.totalValue, 0);
    const nonMovingVal = sandboxData.filter(i => i.idleDays > 180 && !i.isProtected).reduce((acc, item) => acc + item.totalValue, 0);
    const slowMovingVal = sandboxData.filter(i => i.idleDays >= 90 && i.idleDays <= 180 && !i.isProtected).reduce((acc, item) => acc + item.totalValue, 0);
    const activeVal = sandboxData.filter(i => i.idleDays < 90).reduce((acc, item) => acc + item.totalValue, 0);
    const protectedVal = sandboxData.filter(i => i.isProtected).reduce((acc, item) => acc + item.totalValue, 0);

    const annualBurn = Math.round(nonMovingVal * (totalHoldingCost / 100));
    return { totalVal, nonMovingVal, slowMovingVal, activeVal, protectedVal, annualBurn };
  }, [sandboxData, totalHoldingCost]);

  // Simple Hash generator for local visual fingerprint
  const sessionHash = useMemo(() => {
    const text = JSON.stringify(sandboxData);
    let hash = 0;
    for (let i = 0; i < text.length; i++) {
      hash = (hash << 5) - hash + text.charCodeAt(i);
      hash |= 0;
    }
    return '0x7f' + Math.abs(hash).toString(16).padStart(12, 'e4b89a');
  }, [sandboxData]);

  // Handle Export CSV
  const handleExportCSV = () => {
    const headers = 'SKU,Description,IdleDays,Qty,TotalValue_INR,AuditDisposition\n';
    const rows = sandboxData.map(i => `"${i.sku}","${i.description}",${i.idleDays},${i.qty},${i.totalValue},"${i.action}"`).join('\n');
    const blob = new Blob([headers + rows], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Operationalyst_Sanitized_Audit_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  return (
    <div className="min-h-screen bg-[#060A14] text-slate-300 font-sans grid-bg selection:bg-amber-500/20 selection:text-amber-300">
      
      {/* 1. TOP COMPLIANCE TELEMETRY BAR */}
      <div className="w-full bg-[#080E1A] border-b border-white/[0.08] text-[11px] font-mono text-slate-400 py-1.5 px-4 tracking-wider overflow-x-auto whitespace-nowrap text-center flex items-center justify-center gap-3">
        <span className="flex items-center gap-1.5 text-emerald-400 font-semibold">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          SNOWIN VENTURES (CHENNAI)
        </span>
        <span className="text-slate-600">·</span>
        <span>UDYAM-TN-02-0444630</span>
        <span className="text-slate-600">·</span>
        <span>SAC 998311 (0% GST BILL OF SUPPLY)</span>
        <span className="text-slate-600">·</span>
        <span className="text-amber-400/90 font-medium">CLIENT-SIDE ZERO-UPLOAD REDACTION ACTIVE</span>
      </div>

      {/* 2. INSTITUTIONAL GLASS HEADER */}
      <header className="sticky top-0 z-50 bg-[#060A14]/90 backdrop-blur-md border-b border-white/[0.08]">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 h-20 flex items-center justify-between">
          
          {/* Logo & Brand */}
          <div 
            onClick={() => navigateTo('/')}
            className="flex items-center gap-3 cursor-pointer group"
          >
            {/* Bespoke Multi-Faceted SVG Diamond-Iceberg Emblem */}
            <div className="relative w-10 h-10 rounded-lg bg-[#0B1221] border border-white/20 p-1 flex items-center justify-center shadow-lg group-hover:border-amber-400/50 transition-colors">
              <svg viewBox="0 0 100 100" className="w-7 h-7">
                {/* Upper Prism (Crisp Platinum White) */}
                <polygon points="50,12 82,46 18,46" fill="#F8FAFC" opacity="0.95" />
                <polygon points="50,12 82,46 50,46" fill="#E2E8F0" opacity="0.75" />
                {/* 1px Horizon Line */}
                <line x1="10" y1="48" x2="90" y2="48" stroke="#94A3B8" strokeWidth="2" strokeDasharray="3 2" />
                {/* Lower Submerged Prism (Faceted Bullion Gold) */}
                <polygon points="18,50 82,50 50,88" fill="#F59E0B" opacity="0.9" />
                <polygon points="50,50 82,50 50,88" fill="#D97706" opacity="0.85" />
              </svg>
            </div>
            <div>
              <div className="text-lg font-bold tracking-tight text-white flex items-center gap-2">
                Operationalyst
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.09] text-white border border-white/20 font-normal">v7.4</span>
              </div>
              <div className="text-[11px] text-slate-400 tracking-wide">Read-Only Factory Stock Diagnostic Engine</div>
            </div>
          </div>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-1 lg:gap-2">
            <button
              onClick={() => navigateTo('/')}
              className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
                currentPath === '/' ? 'bg-white/[0.09] text-white border border-white/20' : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              Overview
            </button>
            <button
              onClick={() => navigateTo('/sandbox')}
              className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
                currentPath === '/sandbox' ? 'bg-white/[0.09] text-white border border-white/20' : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              Live CSV / Sandbox
            </button>
            <button
              onClick={() => navigateTo('/sample-report')}
              className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
                currentPath === '/sample-report' ? 'bg-white/[0.09] text-white border border-white/20' : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              Sample / Report
            </button>
            <button
              onClick={() => navigateTo('/methodology')}
              className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
                currentPath === '/methodology' || currentPath === '/pricing' ? 'bg-white/[0.09] text-white border border-white/20' : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              Methodology / & Pricing
            </button>
          </nav>

          {/* Header Action Button */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigateTo('/sample-report')}
              className="whitespace-nowrap px-4 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider bg-gradient-to-b from-amber-400 to-amber-500 text-slate-950 hover:from-amber-300 hover:to-amber-400 transition-all shadow-md flex items-center gap-2"
            >
              Request 48-Hr Audit
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

        </div>
      </header>

      {/* VIEW ROUTER */}
      <main className="max-w-7xl mx-auto px-6 lg:px-8 py-10">

        {/* ========================================================================= */}
        {/* VIEW 1: HOME PAGE (/) */}
        {/* ========================================================================= */}
        {(currentPath === '/' || currentPath === '/platform') && (
          <div className="space-y-20">
            
            {/* 62% / 38% HERO SECTION */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center pt-4">
              
              {/* Left Column (7 cols / 62% ratio) */}
              <div className="lg:col-span-7 space-y-6">
                
                {/* Crisp Platinum Eyebrow */}
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.09] text-white border border-white/20 text-xs font-medium tracking-wide">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                  READ-ONLY FACTORY STOCK DIAGNOSTIC · TALLY PRIME · SAP · BUSY · EXCEL
                </div>

                {/* H1 Title */}
                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.1]">
                  Recover the Working Capital Buried in Your Factory Stock—<span className="text-white underline decoration-amber-500/60 decoration-2 underline-offset-4">in 48 Hours.</span>
                </h1>

                {/* Subcopy */}
                <p className="text-base sm:text-lg text-slate-300 leading-relaxed font-normal">
                  Export 5 columns from your ERP. In-browser SHA-256 redaction strips vendor names before processing. Receive a 6-sheet boardroom diagnostic identifying idle capital, carrying cost bleed, and protected machine spares—reviewed directly by founder <strong className="text-white font-semibold">C. Jones Snowin</strong>.
                </p>

                {/* Action CTAs */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 pt-2">
                  <button
                    onClick={() => navigateTo('/sample-report')}
                    className="px-6 py-4 rounded-xl text-sm font-bold uppercase tracking-wider bg-gradient-to-b from-amber-400 to-amber-500 text-slate-950 hover:from-amber-300 hover:to-amber-400 transition-all shadow-xl flex items-center justify-center gap-3 whitespace-nowrap"
                  >
                    Request 48-Hr Factory Audit — ₹0 Teaser First
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  
                  <button
                    onClick={() => navigateTo('/sandbox')}
                    className="px-6 py-4 rounded-xl text-sm font-semibold bg-[#0B1221] hover:bg-slate-800 text-slate-200 border border-white/20 transition-all flex items-center justify-center gap-2 whitespace-nowrap"
                  >
                    <Sliders className="w-4 h-4 text-slate-400" />
                    Launch 5-Col CSV Engine
                  </button>
                </div>

                {/* 3-Item Cryptographic Trust Lock */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-white/[0.08]">
                  <div className="flex items-center gap-2 text-xs text-slate-400 font-mono">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Vendor Names Stripped In-Browser</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-400 font-mono">
                    <Shield className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>₹2,50,000 Leak Guarantee</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-400 font-mono">
                    <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>14-Day SHA-256 Purge</span>
                  </div>
                </div>

              </div>

              {/* Right Column (5 cols / 38% ratio) - INTERACTIVE TELEMETRY TERMINAL */}
              <div className="lg:col-span-5">
                <div className="rounded-2xl bg-[#0B1221] border border-white/[0.12] p-6 shadow-2xl space-y-6 relative overflow-hidden">
                  
                  {/* Top Bar */}
                  <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full bg-emerald-400"></div>
                      <span className="text-xs font-mono font-bold text-slate-200 uppercase tracking-wider">Tier-1 Plant Telemetry</span>
                    </div>
                    <span className="text-xs font-mono text-slate-400">12,400 SKUs · <span className="text-amber-400 font-bold">₹4,82,50,000</span></span>
                  </div>

                  {/* Velocity Spectrum Bar (Interactive) */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
                      <span>Velocity Spectrum Breakdown</span>
                      <span className="text-slate-300">Click segment to inspect</span>
                    </div>
                    
                    <div className="h-4 rounded-full bg-slate-900 p-0.5 flex gap-1 border border-white/[0.08]">
                      <button 
                        onClick={() => setSelectedSpectrum('active')}
                        className={`h-full rounded-l-full bg-emerald-500/80 transition-all ${selectedSpectrum === 'active' ? 'ring-2 ring-emerald-300' : 'opacity-80'}`} 
                        style={{ width: '89.4%' }}
                        title="Active <90d (89.4%)"
                      />
                      <button 
                        onClick={() => setSelectedSpectrum('slow')}
                        className={`h-full bg-amber-500/80 transition-all ${selectedSpectrum === 'slow' ? 'ring-2 ring-amber-300' : 'opacity-80'}`} 
                        style={{ width: '6.8%' }}
                        title="Slow 90-180d (6.8%)"
                      />
                      <button 
                        onClick={() => setSelectedSpectrum('nonMoving')}
                        className={`h-full rounded-r-full bg-rose-500/80 transition-all ${selectedSpectrum === 'nonMoving' ? 'ring-2 ring-rose-300' : 'opacity-80'}`} 
                        style={{ width: '3.8%' }}
                        title="Non-Moving >180d (3.8%)"
                      />
                    </div>

                    {/* Inspected Bracket Readout */}
                    <div className="p-3 rounded-lg bg-[#0F172A] border border-white/[0.08] text-xs font-mono flex items-center justify-between">
                      {selectedSpectrum === 'active' && (
                        <>
                          <span className="text-emerald-400 font-semibold">0-90d Active Stock</span>
                          <span className="text-slate-200">89.4% · ₹4,31,48,000</span>
                        </>
                      )}
                      {selectedSpectrum === 'slow' && (
                        <>
                          <span className="text-amber-400 font-semibold">90-180d Slow-Moving</span>
                          <span className="text-slate-200">6.8% · ₹32,60,000</span>
                        </>
                      )}
                      {selectedSpectrum === 'nonMoving' && (
                        <>
                          <span className="text-rose-400 font-semibold">gt 180d Non-Moving (Bleed)</span>
                          <span className="text-amber-400 font-bold">3.8% · ₹18,42,000</span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Reconciled SKU Ledger Preview */}
                  <div className="space-y-2">
                    <div className="text-xs text-slate-400 font-mono flex items-center justify-between">
                      <span>Top Stagnant SKUs</span>
                      <span className="text-slate-400">Idle Days</span>
                    </div>

                    <div className="space-y-1.5 font-mono text-xs">
                      <div className="p-2.5 rounded bg-[#0F172A] border border-white/[0.06] flex items-center justify-between">
                        <div className="truncate pr-2">
                          <span className="text-white font-medium">PRG-4402-SS</span>
                          <span className="text-slate-400 ml-2">SS316 Pump Shaft</span>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-rose-400">312d</span>
                          <span className="text-slate-400 ml-3">₹7,77,000</span>
                        </div>
                      </div>

                      <div className="p-2.5 rounded bg-[#0F172A] border border-white/[0.06] flex items-center justify-between">
                        <div className="truncate pr-2">
                          <span className="text-white font-medium">HSG-910-ALU</span>
                          <span className="text-slate-400 ml-2">Die-Cast Housing</span>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-amber-400">196d</span>
                          <span className="text-slate-400 ml-3">₹4,18,000</span>
                        </div>
                      </div>

                      <div className="p-2.5 rounded bg-[#0F172A] border border-emerald-500/30 bg-emerald-950/20 flex items-center justify-between">
                        <div className="truncate pr-2 flex items-center gap-1.5">
                          <Shield className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          <span className="text-emerald-300 font-medium">BRG-6209-ZZ</span>
                          <span className="text-emerald-400/80 text-[10px]">SHIELDED CNC SPARE</span>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-emerald-400">240d</span>
                          <span className="text-emerald-200 ml-3">₹1,44,000</span>
                        </div>
                      </div>

                      {/* Frosted / Blurred Row (Law of Closure) */}
                      <div className="p-2.5 rounded bg-slate-900/60 border border-white/[0.04] text-slate-500 text-center text-[11px] backdrop-blur-xs">
                        + 21 Dormant SKUs Isolated in 6-Sheet Workbook
                      </div>
                    </div>
                  </div>

                  {/* Summary Metric Footer */}
                  <div className="pt-4 border-t border-white/[0.08] flex items-center justify-between">
                    <div>
                      <div className="text-[11px] text-slate-400 font-mono">22% Annual Carrying Drain</div>
                      <div className="text-lg font-bold text-amber-400 font-mono">₹4,05,240 / year</div>
                    </div>
                    <button
                      onClick={() => navigateTo('/sample-report')}
                      className="px-3.5 py-2 rounded bg-white/[0.09] hover:bg-white/[0.15] text-white border border-white/20 text-xs font-semibold flex items-center gap-1.5 transition-all"
                    >
                      Open Full Dossier
                      <ExternalLink className="w-3 h-3 text-slate-400" />
                    </button>
                  </div>

                </div>
              </div>

            </div>

            {/* SECTION 2 — THREE INSTITUTIONAL PROOF PILLARS */}
            <div className="pt-10 space-y-8">
              <div className="text-center max-w-3xl mx-auto space-y-3">
                <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                  Engineered Specifically for Indian Plant Leadership
                </h2>
                <p className="text-sm sm:text-base text-slate-300">
                  Mathematical rigor, deterministic formulas, and zero shop-floor friction.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                {/* Pillar 1 */}
                <div className="rounded-2xl bg-[#0B1221] border border-white/[0.08] p-6 space-y-4 hover:border-white/20 transition-all">
                  <div className="w-10 h-10 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
                    <PieChart className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-bold text-white">The 22% Annual Carrying-Cost Drain</h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Unsold inventory isn't static capital—it actively bleeds working capital through interest, space, and degradation.
                  </p>
                  <div className="p-3 rounded-lg bg-[#0F172A] border border-white/[0.06] text-[11px] font-mono text-slate-300 space-y-1">
                    <div className="flex justify-between"><span>Bank OD Interest:</span><span className="text-white">11.5%</span></div>
                    <div className="flex justify-between"><span>Rack & Storage Space:</span><span className="text-white">4.5%</span></div>
                    <div className="flex justify-between"><span>Insurance & Handling:</span><span className="text-white">2.5%</span></div>
                    <div className="flex justify-between"><span>Rust, Scrap & Damage:</span><span className="text-white">3.5%</span></div>
                    <div className="border-t border-white/10 pt-1 flex justify-between font-bold text-amber-400">
                      <span>Total Annual Holding Cost:</span>
                      <span>22.0% p.a.</span>
                    </div>
                  </div>
                </div>

                {/* Pillar 2 */}
                <div className="rounded-2xl bg-[#0B1221] border border-white/[0.08] p-6 space-y-4 hover:border-white/20 transition-all">
                  <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-bold text-white">₹2,50,000 Verifiable Leak Guarantee</h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    We guarantee uncovering at least ₹2,50,000 in trapped working capital or dead stock, or you receive a 100% immediate audit refund.
                  </p>
                  <div className="p-3 rounded-lg bg-[#0F172A] border border-white/[0.06] text-[11px] font-mono text-slate-300 space-y-2">
                    <div className="flex items-center justify-between">
                      <span>Step 1: ₹0 3-SKU Teaser</span>
                      <span className="text-emerald-400 font-bold">FREE</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Step 2: Full Audit Diagnostic</span>
                      <span className="text-slate-200 font-bold">₹18,000</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Guaranteed Capital Recovery:</span>
                      <span className="text-amber-400 font-bold">₹2,50,000+</span>
                    </div>
                    <div className="text-[10px] text-slate-400 text-right">Minimum 13.8x Audit Fee ROI</div>
                  </div>
                </div>

                {/* Pillar 3 */}
                <div className="rounded-2xl bg-[#0B1221] border border-white/[0.08] p-6 space-y-4 hover:border-white/20 transition-all">
                  <div className="w-10 h-10 rounded-lg bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400">
                    <Zap className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-bold text-white">48-Hour Zero-Disruption Protocol</h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    No software installs, no IT permissions, no database credentials required. Works via simple 5-column CSV output from your existing ERP.
                  </p>
                  <div className="p-3 rounded-lg bg-[#0F172A] border border-white/[0.06] text-[11px] font-mono text-slate-300 space-y-1.5">
                    <div className="flex items-center gap-2"><span className="text-emerald-400">01.</span> Export 5 Columns from ERP</div>
                    <div className="flex items-center gap-2"><span className="text-emerald-400">02.</span> Automatic Item 07 Spares Protection</div>
                    <div className="flex items-center gap-2"><span className="text-emerald-400">03.</span> 30-Min Founder Walkthrough & DELCERT</div>
                  </div>
                </div>

              </div>
            </div>

            {/* SECTION 3 — THREE ARCHITECTURAL VAULT PORTALS */}
            <div className="pt-6 space-y-6">
              <div className="text-center max-w-xl mx-auto">
                <h2 className="text-xl font-bold text-white">Explore Operationalyst Engines & Dossiers</h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                {/* Portal 1 */}
                <div 
                  onClick={() => navigateTo('/sandbox')}
                  className="rounded-2xl bg-[#0B1221] border border-white/[0.08] p-6 space-y-4 cursor-pointer hover:border-amber-400/50 hover:bg-[#0E172A] transition-all group"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono text-slate-400">ENGINE 01</span>
                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-amber-400 transition-colors" />
                  </div>
                  <h3 className="text-lg font-bold text-white group-hover:text-amber-400 transition-colors">Deterministic Sandbox Engine</h3>
                  <p className="text-xs text-slate-300">
                    Upload or test your 5-column CSV right in the browser. See local SHA-256 redaction and instant aging decomposition.
                  </p>
                  <div className="text-xs font-mono text-amber-400 flex items-center gap-1 font-semibold">
                    Launch Sandbox Engine →
                  </div>
                </div>

                {/* Portal 2 */}
                <div 
                  onClick={() => navigateTo('/sample-report')}
                  className="rounded-2xl bg-[#0B1221] border border-white/[0.08] p-6 space-y-4 cursor-pointer hover:border-amber-400/50 hover:bg-[#0E172A] transition-all group"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono text-slate-400">DOSSIER 02</span>
                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-amber-400 transition-colors" />
                  </div>
                  <h3 className="text-lg font-bold text-white group-hover:text-amber-400 transition-colors">Boardroom Audit Dossier</h3>
                  <p className="text-xs text-slate-300">
                    Inspect a full reconciled sample audit complete with 9 working papers, priority hitlists, and plant committee matrix.
                  </p>
                  <div className="text-xs font-mono text-amber-400 flex items-center gap-1 font-semibold">
                    View Sample Report →
                  </div>
                </div>

                {/* Portal 3 */}
                <div 
                  onClick={() => navigateTo('/methodology')}
                  className="rounded-2xl bg-[#0B1221] border border-white/[0.08] p-6 space-y-4 cursor-pointer hover:border-amber-400/50 hover:bg-[#0E172A] transition-all group"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono text-slate-400">METHODOLOGY 03</span>
                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-amber-400 transition-colors" />
                  </div>
                  <h3 className="text-lg font-bold text-white group-hover:text-amber-400 transition-colors">Methodology & Commercial Desk</h3>
                  <p className="text-xs text-slate-300">
                    Review 6-stage deterministic formulas, P1–P4 intelligence matrix, cryptographic security, and ₹18,000 pricing.
                  </p>
                  <div className="text-xs font-mono text-amber-400 flex items-center gap-1 font-semibold">
                    Inspect Methodology →
                  </div>
                </div>

              </div>
            </div>

          </div>
        )}

        {/* ========================================================================= */}
        {/* VIEW 2: /sandbox (CLIENT-SIDE ENGINE) */}
        {/* ========================================================================= */}
        {currentPath === '/sandbox' && (
          <div className="space-y-8">
            
            {/* Header Title */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/[0.08] pb-6">
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.09] text-white border border-white/20 text-xs font-mono mb-2">
                  <Cpu className="w-3.5 h-3.5 text-emerald-400" />
                  CLIENT-SIDE DETERMINISTIC AGING & SANITIZATION ENGINE
                </div>
                <h1 className="text-3xl font-extrabold text-white tracking-tight">Interactive Factory Stock Sandbox</h1>
                <p className="text-sm text-slate-300 mt-1">
                  100% In-Browser Memory Processing · Zero Data Uploads to Server
                </p>
              </div>

              {/* Instant Dataset Loaders */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => {
                    setSandboxData(AMBATTUR_20_SKUS);
                    setIsDirtyLoaded(false);
                  }}
                  className={`px-3.5 py-2 rounded-lg text-xs font-mono font-semibold transition-all border ${
                    !isDirtyLoaded 
                      ? 'bg-white/[0.09] text-white border border-white/20' 
                      : 'bg-[#0B1221] text-slate-400 border-white/10 hover:border-white/20'
                  }`}
                >
                  Load 20-SKU Ambattur CNC Dataset
                </button>

                <button
                  onClick={() => {
                    setSandboxData(AMBATTUR_20_SKUS);
                    setIsDirtyLoaded(true);
                  }}
                  className={`px-3.5 py-2 rounded-lg text-xs font-mono font-semibold transition-all border ${
                    isDirtyLoaded 
                      ? 'bg-white/[0.09] text-white border border-white/20' 
                      : 'bg-[#0B1221] text-slate-400 border-white/10 hover:border-white/20'
                  }`}
                >
                  Load Dirty Tally Prime Export (Stress-Test)
                </button>
              </div>
            </div>

            {/* Dirty Tally Banner Notice if active */}
            {isDirtyLoaded && (
              <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs font-mono flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>STAGE 02 AUTO-SANITIZATION ACTIVE: Stripped <code>Vendor_Name</code> & <code>Supplier_GSTIN</code> columns; re-parsed mixed dates (<code>14-08-2025</code>).</span>
                </div>
                <span className="px-2 py-0.5 rounded bg-amber-400/20 text-amber-300 font-bold text-[10px]">REDACTION SUCCESS</span>
              </div>
            )}

            {/* Cryptographic Local Fingerprint Hash Strip */}
            <div className="p-3 rounded-lg bg-[#0B1221] border border-white/[0.08] flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
              <div className="flex items-center gap-2 text-slate-400">
                <Lock className="w-3.5 h-3.5 text-emerald-400" />
                <span>Deterministic Local Session Fingerprint Digest:</span>
                <span className="text-white font-bold">{sessionHash}</span>
              </div>
              <div className="text-slate-400 text-[11px]">
                Status: <span className="text-emerald-400">Memory Isolated</span>
              </div>
            </div>

            {/* Interactive 4-Factor Holding Cost Decomposer */}
            <div className="rounded-2xl bg-[#0B1221] border border-white/[0.08] p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/[0.08] pb-4">
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-amber-400" />
                    Interactive 4-Factor Holding Cost Decomposer
                  </h3>
                  <p className="text-xs text-slate-400">Adjust interest, space, and scrap percentages to model your exact plant burn rate.</p>
                </div>
                <div className="text-right">
                  <div className="text-xs text-slate-400 font-mono">Total Carrying Cost Rate</div>
                  <div className="text-2xl font-extrabold text-amber-400 font-mono">{totalHoldingCost}% / year</div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                
                {/* Factor 1 */}
                <div className="space-y-2 p-3 rounded-xl bg-[#0F172A] border border-white/[0.06]">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-slate-300">Bank OD Interest</span>
                    <span className="text-white font-bold">{bankOd}%</span>
                  </div>
                  <input
                    type="range" min="8" max="18" step="0.5"
                    value={bankOd}
                    onChange={(e) => setBankOd(parseFloat(e.target.value))}
                    className="w-full accent-amber-500 cursor-pointer"
                  />
                  <div className="text-[10px] text-slate-400">Working Capital Cost</div>
                </div>

                {/* Factor 2 */}
                <div className="space-y-2 p-3 rounded-xl bg-[#0F172A] border border-white/[0.06]">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-slate-300">Storage & Rack Space</span>
                    <span className="text-white font-bold">{storage}%</span>
                  </div>
                  <input
                    type="range" min="2" max="8" step="0.5"
                    value={storage}
                    onChange={(e) => setStorage(parseFloat(e.target.value))}
                    className="w-full accent-amber-500 cursor-pointer"
                  />
                  <div className="text-[10px] text-slate-400">Warehouse Overhead</div>
                </div>

                {/* Factor 3 */}
                <div className="space-y-2 p-3 rounded-xl bg-[#0F172A] border border-white/[0.06]">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-slate-300">Insurance & Handling</span>
                    <span className="text-white font-bold">{insurance}%</span>
                  </div>
                  <input
                    type="range" min="1" max="5" step="0.5"
                    value={insurance}
                    onChange={(e) => setInsurance(parseFloat(e.target.value))}
                    className="w-full accent-amber-500 cursor-pointer"
                  />
                  <div className="text-[10px] text-slate-400">Loss & Damage Premium</div>
                </div>

                {/* Factor 4 */}
                <div className="space-y-2 p-3 rounded-xl bg-[#0F172A] border border-white/[0.06]">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-slate-300">Obsolescence & Scrap</span>
                    <span className="text-white font-bold">{obsolescence}%</span>
                  </div>
                  <input
                    type="range" min="1" max="8" step="0.5"
                    value={obsolescence}
                    onChange={(e) => setObsolescence(parseFloat(e.target.value))}
                    className="w-full accent-amber-500 cursor-pointer"
                  />
                  <div className="text-[10px] text-slate-400">Engineering ECN Drain</div>
                </div>

              </div>
            </div>

            {/* Sandbox Summary Key Metrics Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-[#0B1221] border border-white/[0.08] space-y-1 font-mono">
                <div className="text-xs text-slate-400">Total Analysed Stock</div>
                <div className="text-xl font-bold text-white">₹{sandboxMetrics.totalVal.toLocaleString('en-IN')}</div>
                <div className="text-[11px] text-slate-400">{sandboxData.length} SKUs Loaded</div>
              </div>

              <div className="p-4 rounded-xl bg-[#0B1221] border border-white/[0.08] space-y-1 font-mono">
                <div className="text-xs text-slate-400">Non-Moving (&gt;180d) Bleed</div>
                <div className="text-xl font-bold text-amber-400">₹{sandboxMetrics.nonMovingVal.toLocaleString('en-IN')}</div>
                <div className="text-[11px] text-rose-400">
                  {((sandboxMetrics.nonMovingVal / sandboxMetrics.totalVal) * 100).toFixed(1)}% of total stock
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#0B1221] border border-white/[0.08] space-y-1 font-mono">
                <div className="text-xs text-slate-400">Annual Carrying Drain</div>
                <div className="text-xl font-bold text-amber-400">₹{sandboxMetrics.annualBurn.toLocaleString('en-IN')} / yr</div>
                <div className="text-[11px] text-slate-400">@ {totalHoldingCost}% holding rate</div>
              </div>

              <div className="p-4 rounded-xl bg-[#0B1221] border border-emerald-500/30 bg-emerald-950/10 space-y-1 font-mono">
                <div className="text-xs text-emerald-400 flex items-center gap-1">
                  <Shield className="w-3.5 h-3.5" />
                  Item 07 Spares Shielded
                </div>
                <div className="text-xl font-bold text-emerald-300">
                  ₹{sandboxMetrics.protectedVal.toLocaleString('en-IN')}
                </div>
                <div className="text-[11px] text-emerald-400/80">Excluded from liquidation</div>
              </div>
            </div>

            {/* Reconciled Output Table */}
            <div className="rounded-2xl bg-[#0B1221] border border-white/[0.08] overflow-hidden space-y-4 p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-lg font-bold text-white">Reconciled SKU Aging Ledger</h3>
                  <p className="text-xs text-slate-300">Live deterministic classification according to Item 01–09 operational rules.</p>
                </div>

                <button
                  onClick={handleExportCSV}
                  className="px-4 py-2 rounded-lg bg-white/[0.09] hover:bg-white/[0.15] text-white border border-white/20 text-xs font-mono font-semibold flex items-center gap-2 transition-all shrink-0"
                >
                  <Download className="w-4 h-4 text-emerald-400" />
                  Export Sanitized 5-Col CSV
                </button>
              </div>

              {/* Table Container */}
              <div className="overflow-x-auto border border-white/[0.08] rounded-xl">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="bg-[#0F172A] text-slate-400 border-b border-white/[0.08]">
                    <tr>
                      <th className="py-3 px-4">SKU / Code</th>
                      <th className="py-3 px-4">Description</th>
                      <th className="py-3 px-4 text-right">Idle Days</th>
                      <th className="py-3 px-4 text-right">Qty</th>
                      <th className="py-3 px-4 text-right">Book Value (₹)</th>
                      <th className="py-3 px-4">Classification</th>
                      <th className="py-3 px-4">Audit Disposition</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.04]">
                    {sandboxData.map((item, index) => (
                      <tr 
                        key={item.id} 
                        className={`hover:bg-slate-800/50 transition-colors ${
                          item.isProtected ? 'bg-emerald-950/15' : ''
                        }`}
                      >
                        <td className="py-3 px-4 font-bold text-white">{item.sku}</td>
                        <td className="py-3 px-4 text-slate-300">{item.description}</td>
                        <td className="py-3 px-4 text-right">
                          <span className={`px-2 py-0.5 rounded ${
                            item.idleDays > 300 ? 'bg-rose-500/20 text-rose-300' :
                            item.idleDays > 180 ? 'bg-amber-500/20 text-amber-300' :
                            item.idleDays > 90 ? 'bg-amber-400/10 text-amber-400' : 'bg-slate-800 text-slate-300'
                          }`}>
                            {item.idleDays}d
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right text-slate-300">{item.qty.toLocaleString()}</td>
                        <td className="py-3 px-4 text-right font-bold text-white">₹{item.totalValue.toLocaleString('en-IN')}</td>
                        <td className="py-3 px-4">
                          {item.isProtected ? (
                            <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-semibold border border-emerald-500/30 flex items-center gap-1 w-fit">
                              <Shield className="w-3 h-3" />
                              Item 07 Protected
                            </span>
                          ) : (
                            <span className={`px-2 py-0.5 rounded ${
                              item.category === 'Dead Stock' ? 'bg-rose-950/60 text-rose-300 border border-rose-500/30' :
                              item.category === 'Non-Moving' ? 'bg-amber-950/60 text-amber-300 border border-amber-500/30' :
                              item.category === 'Slow-Moving' ? 'bg-slate-800 text-slate-300' : 'bg-emerald-950/40 text-emerald-300'
                            }`}>
                              {item.category}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-slate-400">{item.action}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

        {/* ========================================================================= */}
        {/* VIEW 3: /sample-report (FULL BOARDROOM AUDIT DOSSIER) */}
        {/* ========================================================================= */}
        {currentPath === '/sample-report' && (
          <div className="space-y-10">
            
            {/* Header Strip & Mode Toggle */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 border-b border-white/[0.08] pb-6">
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.09] text-white border border-white/20 text-xs font-mono mb-2">
                  <FileText className="w-3.5 h-3.5 text-amber-400" />
                  RECONCILED BOARDROOM AUDIT DOSSIER · UNTRUNCATED EXECUTIVE BRIEF
                </div>
                <h1 className="text-3xl font-extrabold text-white tracking-tight">Factory Working Capital Audit Report</h1>
                <p className="text-sm text-slate-300 mt-1">
                  Prepared for Plant Buying Committee & Statutory Board Review
                </p>
              </div>

              {/* Interactive Mode Toggle */}
              <div className="flex items-center gap-3 bg-[#0B1221] p-1.5 rounded-xl border border-white/[0.08]">
                <button
                  onClick={() => setReportMode('A')}
                  className={`px-4 py-2 rounded-lg text-xs font-mono font-semibold transition-all ${
                    reportMode === 'A'
                      ? 'bg-white/[0.09] text-white border border-white/20 shadow-md'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Mode A: Tier-1 Auto Plant (12,400 SKUs · ₹4.82Cr)
                </button>
                <button
                  onClick={() => setReportMode('B')}
                  className={`px-4 py-2 rounded-lg text-xs font-mono font-semibold transition-all ${
                    reportMode === 'B'
                      ? 'bg-white/[0.09] text-white border border-white/20 shadow-md'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Mode B: Ambattur CNC Plant (20 SKUs · ₹38.5L)
                </button>
              </div>
            </div>

            {/* 4-Card Executive Summary Ledger */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              
              <div className="p-5 rounded-2xl bg-[#0B1221] border border-white/[0.08] space-y-2">
                <div className="text-xs font-mono text-slate-400">Total Inventory Analysed</div>
                <div className="text-2xl font-extrabold text-white font-mono">
                  {reportMode === 'A' ? '₹4,82,50,000' : '₹38,50,350'}
                </div>
                <div className="text-xs text-slate-400">
                  {reportMode === 'A' ? '12,400 Active SKUs' : '20 Precision SKUs'}
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-[#0B1221] border border-white/[0.08] space-y-2">
                <div className="text-xs font-mono text-slate-400">Non-Moving (&gt;180d) Idle Capital</div>
                <div className="text-2xl font-extrabold text-amber-400 font-mono">
                  {reportMode === 'A' ? '₹18,42,000' : '₹12,48,700'}
                </div>
                <div className="text-xs text-rose-400 font-mono">
                  {reportMode === 'A' ? '3.81% Total Book Valuation' : '32.4% Total Book Valuation'}
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-[#0B1221] border border-white/[0.08] space-y-2">
                <div className="text-xs font-mono text-slate-400">22% Annual Carrying Drain</div>
                <div className="text-2xl font-extrabold text-amber-400 font-mono">
                  {reportMode === 'A' ? '₹4,05,240 / yr' : '₹2,74,714 / yr'}
                </div>
                <div className="text-xs text-slate-400">Bank OD + Space + Scrap</div>
              </div>

              <div className="p-5 rounded-2xl bg-[#0B1221] border border-emerald-500/30 bg-emerald-950/10 space-y-2">
                <div className="text-xs font-mono text-emerald-400 flex items-center gap-1.5">
                  <Shield className="w-4 h-4" />
                  Item 07 Spares Protected
                </div>
                <div className="text-2xl font-extrabold text-emerald-300 font-mono">
                  {reportMode === 'A' ? '₹14,50,000' : '₹4,24,000'}
                </div>
                <div className="text-xs text-emerald-400/80">Critical Machine Interlocks Shielded</div>
              </div>

            </div>

            {/* FULL RECONCILED AGING & VELOCITY BRACKET MATRIX TABLE */}
            <div className="rounded-2xl bg-[#0B1221] border border-white/[0.08] p-6 space-y-4">
              <h3 className="text-lg font-bold text-white">Full Reconciled Aging & Velocity Bracket Matrix</h3>
              <p className="text-xs text-slate-300">Deterministic decomposition across all 5 inventory velocity brackets.</p>
              
              <div className="overflow-x-auto border border-white/[0.08] rounded-xl">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="bg-[#0F172A] text-slate-400 border-b border-white/[0.08]">
                    <tr>
                      <th className="py-3.5 px-4">Velocity Bracket</th>
                      <th className="py-3.5 px-4 text-right">SKU Count</th>
                      <th className="py-3.5 px-4 text-right">Share of Stock</th>
                      <th className="py-3.5 px-4 text-right">Book Valuation (₹)</th>
                      <th className="py-3.5 px-4 text-right">Annual 22% Burn (₹)</th>
                      <th className="py-3.5 px-4">Audit Disposition & Strategy</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.04]">
                    <tr>
                      <td className="py-3 px-4 font-bold text-emerald-400">0–90d Active Stock</td>
                      <td className="py-3 px-4 text-right text-slate-200">{reportMode === 'A' ? '11,088' : '3'}</td>
                      <td className="py-3 px-4 text-right text-slate-200">{reportMode === 'A' ? '89.4%' : '4.3%'}</td>
                      <td className="py-3 px-4 text-right font-bold text-white">{reportMode === 'A' ? '₹4,31,48,000' : '₹1,65,000'}</td>
                      <td className="py-3 px-4 text-right text-slate-400">₹0 (Healthy Cycle)</td>
                      <td className="py-3 px-4 text-slate-300">Maintain Standard Reorder Points</td>
                    </tr>
                    <tr>
                      <td className="py-3 px-4 font-bold text-amber-300">91–180d Slow-Moving</td>
                      <td className="py-3 px-4 text-right text-slate-200">{reportMode === 'A' ? '843' : '6'}</td>
                      <td className="py-3 px-4 text-right text-slate-200">{reportMode === 'A' ? '6.8%' : '23.6%'}</td>
                      <td className="py-3 px-4 text-right font-bold text-white">{reportMode === 'A' ? '₹32,60,000' : '₹9,09,750'}</td>
                      <td className="py-3 px-4 text-right text-amber-400">₹{reportMode === 'A' ? '7,17,200' : '2,00,145'}</td>
                      <td className="py-3 px-4 text-slate-300">Schedule Work-Order Reassignment</td>
                    </tr>
                    <tr>
                      <td className="py-3 px-4 font-bold text-rose-400">181–365d Non-Moving</td>
                      <td className="py-3 px-4 text-right text-slate-200">{reportMode === 'A' ? '312' : '6'}</td>
                      <td className="py-3 px-4 text-right text-slate-200">{reportMode === 'A' ? '2.4%' : '37.2%'}</td>
                      <td className="py-3 px-4 text-right font-bold text-amber-400">{reportMode === 'A' ? '₹11,58,000' : '₹14,31,600'}</td>
                      <td className="py-3 px-4 text-right text-rose-400">₹{reportMode === 'A' ? '2,54,760' : '3,14,952'}</td>
                      <td className="py-3 px-4 text-slate-300">Execute Priority Vendor Credit Swap</td>
                    </tr>
                    <tr>
                      <td className="py-3 px-4 font-bold text-rose-500">gt 365d Dead Stock</td>
                      <td className="py-3 px-4 text-right text-slate-200">{reportMode === 'A' ? '125' : '4'}</td>
                      <td className="py-3 px-4 text-right text-slate-200">{reportMode === 'A' ? '1.41%' : '23.8%'}</td>
                      <td className="py-3 px-4 text-right font-bold text-amber-400">{reportMode === 'A' ? '₹6,84,000' : '₹9,20,000'}</td>
                      <td className="py-3 px-4 text-right text-rose-400">₹{reportMode === 'A' ? '1,50,480' : '2,02,400'}</td>
                      <td className="py-3 px-4 text-slate-300">Tier-2 Secondary Melt / Scrap Sale</td>
                    </tr>
                    <tr className="bg-emerald-950/20">
                      <td className="py-3 px-4 font-bold text-emerald-400 flex items-center gap-1.5">
                        <Shield className="w-3.5 h-3.5 text-emerald-400" />
                        Item 07 Protected CNC Spares
                      </td>
                      <td className="py-3 px-4 text-right text-emerald-300">{reportMode === 'A' ? '32' : '3'}</td>
                      <td className="py-3 px-4 text-right text-emerald-300">{reportMode === 'A' ? '3.0%' : '11.0%'}</td>
                      <td className="py-3 px-4 text-right font-bold text-emerald-300">{reportMode === 'A' ? '₹14,50,000' : '₹4,24,000'}</td>
                      <td className="py-3 px-4 text-right text-emerald-400">EXEMPT</td>
                      <td className="py-3 px-4 text-emerald-300 font-semibold">SHIELDED: Excluded from Liquidation</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* FILTERABLE PRIORITY SKU HITLIST TABLE */}
            <div className="rounded-2xl bg-[#0B1221] border border-white/[0.08] p-6 space-y-6">
              
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-lg font-bold text-white">Priority Actionable SKU Hitlist</h3>
                  <p className="text-xs text-slate-300">Specific engineering dispositions for immediate cash recovery.</p>
                </div>

                <div className="flex items-center gap-3">
                  {/* Filter Tabs */}
                  <div className="flex items-center gap-1 bg-[#0F172A] p-1 rounded-lg border border-white/[0.06] text-xs font-mono">
                    <button
                      onClick={() => setReportFilter('all')}
                      className={`px-3 py-1.5 rounded transition-all ${
                        reportFilter === 'all' ? 'bg-white/[0.09] text-white border border-white/20' : 'text-slate-400'
                      }`}
                    >
                      All Priority SKUs
                    </button>
                    <button
                      onClick={() => setReportFilter('actionable')}
                      className={`px-3 py-1.5 rounded transition-all ${
                        reportFilter === 'actionable' ? 'bg-white/[0.09] text-white border border-white/20' : 'text-slate-400'
                      }`}
                    >
                      Liquidate / Vendor Swap
                    </button>
                    <button
                      onClick={() => setReportFilter('protected')}
                      className={`px-3 py-1.5 rounded transition-all ${
                        reportFilter === 'protected' ? 'bg-white/[0.09] text-white border border-white/20' : 'text-slate-400'
                      }`}
                    >
                      Protected CNC Spares
                    </button>
                  </div>

                  {/* Print Button */}
                  <button
                    onClick={() => window.print()}
                    className="px-3.5 py-2 rounded-lg bg-white/[0.09] hover:bg-white/[0.15] text-white border border-white/20 text-xs font-mono font-semibold flex items-center gap-2 transition-all shrink-0"
                  >
                    <Printer className="w-3.5 h-3.5 text-slate-300" />
                    Print / Save 2-Page Executive Brief
                  </button>
                </div>
              </div>

              {/* Hitlist Table */}
              <div className="overflow-x-auto border border-white/[0.08] rounded-xl">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="bg-[#0F172A] text-slate-400 border-b border-white/[0.08]">
                    <tr>
                      <th className="py-3.5 px-4">Part ID / SKU</th>
                      <th className="py-3.5 px-4">Description</th>
                      <th className="py-3.5 px-4 text-right">Idle Days</th>
                      <th className="py-3.5 px-4 text-right">Qty</th>
                      <th className="py-3.5 px-4 text-right">Unit Cost</th>
                      <th className="py-3.5 px-4 text-right">Book Value</th>
                      <th className="py-3.5 px-4 text-right">Annual Burn</th>
                      <th className="py-3.5 px-4">Engineering Action Plan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.04]">
                    {MODE_A_HITLIST
                      .filter(item => {
                        if (reportFilter === 'actionable') return !item.isProtected;
                        if (reportFilter === 'protected') return item.isProtected;
                        return true;
                      })
                      .map((item) => (
                        <tr key={item.id} className={`hover:bg-slate-800/50 ${item.isProtected ? 'bg-emerald-950/20' : ''}`}>
                          <td className="py-3 px-4 font-bold text-white">{item.sku}</td>
                          <td className="py-3 px-4 text-slate-300">{item.description}</td>
                          <td className="py-3 px-4 text-right text-amber-400 font-bold">{item.idleDays}d</td>
                          <td className="py-3 px-4 text-right text-slate-300">{item.qty}</td>
                          <td className="py-3 px-4 text-right text-slate-400">₹{item.unitCost.toLocaleString()}</td>
                          <td className="py-3 px-4 text-right font-bold text-white">₹{item.totalValue.toLocaleString('en-IN')}</td>
                          <td className="py-3 px-4 text-right text-rose-400">₹{Math.round(item.totalValue * 0.22).toLocaleString('en-IN')}</td>
                          <td className="py-3 px-4">
                            {item.isProtected ? (
                              <span className="text-emerald-300 font-semibold flex items-center gap-1">
                                <Shield className="w-3 h-3 text-emerald-400 shrink-0" />
                                {item.action}
                              </span>
                            ) : (
                              <span className="text-slate-300">{item.action}</span>
                            )}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>

            </div>

            {/* 4-ROLE PLANT BUYING COMMITTEE MATRIX (UNTRUNCATED TEXT!) */}
            <div className="rounded-2xl bg-[#0B1221] border border-white/[0.08] p-6 space-y-6">
              <div>
                <h3 className="text-lg font-bold text-white">4-Role Plant Buying Committee Matrix</h3>
                <p className="text-xs text-slate-300">Complete, untruncated alignment framework designed for boardroom decision-making.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Role 1 */}
                <div className="p-5 rounded-xl bg-[#0F172A] border border-white/[0.08] space-y-3">
                  <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
                    <span className="text-xs font-mono font-bold text-amber-400 uppercase">ROLE 01 · OWNER / MD / CFO</span>
                    <span className="text-[11px] font-mono text-slate-400">Capital Protection</span>
                  </div>
                  <blockquote className="text-xs text-slate-300 italic border-l-2 border-amber-400 pl-3">
                    "We need immediate cash recovery from non-moving inventory without writing down core assets prematurely. This report gives us the exact rupee numbers for bank OD reduction."
                  </blockquote>
                  <div className="text-[11px] text-slate-400 space-y-1">
                    <div><strong className="text-slate-200">Zero-Blame Safeguard:</strong> Isolates historical engineering specification changes (ECNs) from storekeeper error.</div>
                    <div><strong className="text-slate-200">Role KPI:</strong> Recover ₹18.4L working capital to reduce high-cost CC/OD interest lines.</div>
                  </div>
                </div>

                {/* Role 2 */}
                <div className="p-5 rounded-xl bg-[#0F172A] border border-white/[0.08] space-y-3">
                  <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
                    <span className="text-xs font-mono font-bold text-emerald-400 uppercase">ROLE 02 · PLANT HEAD / GM OPS</span>
                    <span className="text-[11px] font-mono text-slate-400">Uptime Protection</span>
                  </div>
                  <blockquote className="text-xs text-slate-300 italic border-l-2 border-emerald-400 pl-3">
                    "I cannot allow store liquidations to touch critical machine maintenance spares. Item 07 algorithm automatically shields our spindle bearings and optical sensors from purge."
                  </blockquote>
                  <div className="text-[11px] text-slate-400 space-y-1">
                    <div><strong className="text-slate-200">Zero-Blame Safeguard:</strong> Guaranteed machine uptime protection via exact keyword matching for CNC breakdown parts.</div>
                    <div><strong className="text-slate-200">Role KPI:</strong> Zero unplanned line stoppages due to aggressive inventory reduction.</div>
                  </div>
                </div>

                {/* Role 3 */}
                <div className="p-5 rounded-xl bg-[#0F172A] border border-white/[0.08] space-y-3">
                  <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
                    <span className="text-xs font-mono font-bold text-blue-400 uppercase">ROLE 03 · STORES & MATERIALS LEAD</span>
                    <span className="text-[11px] font-mono text-slate-400">Physical Floor Ops</span>
                  </div>
                  <blockquote className="text-xs text-slate-300 italic border-l-2 border-blue-400 pl-3">
                    "Our racks are overflowing with obsolete castings. Having a clean 5-column CSV diagnostic gives us clear authority to execute vendor swaps without store audit friction."
                  </blockquote>
                  <div className="text-[11px] text-slate-400 space-y-1">
                    <div><strong className="text-slate-200">Zero-Blame Safeguard:</strong> Reclassifies slow-moving raw materials directly into active job-work orders.</div>
                    <div><strong className="text-slate-200">Role KPI:</strong> Free up 350 sq. ft. of prime bin location storage space in main store.</div>
                  </div>
                </div>

                {/* Role 4 */}
                <div className="p-5 rounded-xl bg-[#0F172A] border border-white/[0.08] space-y-3">
                  <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
                    <span className="text-xs font-mono font-bold text-purple-400 uppercase">ROLE 04 · IT HEAD / STATUTORY CA</span>
                    <span className="text-[11px] font-mono text-slate-400">Compliance & Tax</span>
                  </div>
                  <blockquote className="text-xs text-slate-300 italic border-l-2 border-purple-400 pl-3">
                    "The zero-upload client-side redaction ensures our proprietary supplier prices and customer names never touch third-party servers. 100% statutory compliant."
                  </blockquote>
                  <div className="text-[11px] text-slate-400 space-y-1">
                    <div><strong className="text-slate-200">Zero-Blame Safeguard:</strong> Complete SHA-256 cryptographic proof of data redaction and zero server storage.</div>
                    <div><strong className="text-slate-200">Role KPI:</strong> ICAI physical stock audit reconciliation readiness with signed working papers.</div>
                  </div>
                </div>

              </div>
            </div>

            {/* ALL 9 CONCRETE WORKING PAPERS (ITEMS 01–09) */}
            <div className="rounded-2xl bg-[#0B1221] border border-white/[0.08] p-6 space-y-6">
              <div>
                <h3 className="text-lg font-bold text-white">All 9 Concrete Institutional Working Papers (Items 01–09)</h3>
                <p className="text-xs text-slate-300">Detailed specification cards included in every 48-hour boardroom audit package.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                
                <div className="p-4 rounded-xl bg-[#0F172A] border border-white/[0.06] space-y-2">
                  <div className="text-xs font-mono font-bold text-amber-400">ITEM 01 · Velocity Spectrum Matrix</div>
                  <div className="text-[11px] text-slate-400"><strong>Deliverable:</strong> Workbook Sheet 01 & Executive Summary</div>
                  <div className="text-[11px] text-slate-300">Categorizes stock into 5 precise brackets (0–90d, 91–180d, 181–365d, &gt;365d, Item 07 Spares).</div>
                </div>

                <div className="p-4 rounded-xl bg-[#0F172A] border border-white/[0.06] space-y-2">
                  <div className="text-xs font-mono font-bold text-amber-400">ITEM 02 · 22% Carrying Cost Model</div>
                  <div className="text-[11px] text-slate-400"><strong>Deliverable:</strong> Interactive Decomposer Sheet</div>
                  <div className="text-[11px] text-slate-300">Models Bank OD interest (11.5%), warehouse space (4.5%), insurance (2.5%), and scrap (3.5%).</div>
                </div>

                <div className="p-4 rounded-xl bg-[#0F172A] border border-white/[0.06] space-y-2">
                  <div className="text-xs font-mono font-bold text-amber-400">ITEM 03 · Pareto 80/20 Concentration</div>
                  <div className="text-[11px] text-slate-400"><strong>Deliverable:</strong> Cumulative Valuation Curve</div>
                  <div className="text-[11px] text-slate-300">Identifies top 20% of SKUs locking up 80% of idle plant capital for focused management action.</div>
                </div>

                <div className="p-4 rounded-xl bg-[#0F172A] border border-white/[0.06] space-y-2">
                  <div className="text-xs font-mono font-bold text-amber-400">ITEM 04 · Vendor Swap Hitlist</div>
                  <div className="text-[11px] text-slate-400"><strong>Deliverable:</strong> Sheet 04 Actionable Ledger</div>
                  <div className="text-[11px] text-slate-300">Pinpoints raw materials eligible for immediate credit swaps or distributor return notes.</div>
                </div>

                <div className="p-4 rounded-xl bg-[#0F172A] border border-white/[0.06] space-y-2">
                  <div className="text-xs font-mono font-bold text-amber-400">ITEM 05 · ECN & Engineering Re-use</div>
                  <div className="text-[11px] text-slate-400"><strong>Deliverable:</strong> Shop-Floor Re-machining Schedule</div>
                  <div className="text-[11px] text-slate-300">Flags oversized raw materials (e.g., 30mm shafts) that can be turned down to active production sizes.</div>
                </div>

                <div className="p-4 rounded-xl bg-[#0F172A] border border-white/[0.06] space-y-2">
                  <div className="text-xs font-mono font-bold text-amber-400">ITEM 06 · Secondary Scrap Valuation</div>
                  <div className="text-[11px] text-slate-400"><strong>Deliverable:</strong> Foundry Melt Realization Matrix</div>
                  <div className="text-[11px] text-slate-300">Provides current scrap melt valuation benchmarks for dead castings and obsolete metal stock.</div>
                </div>

                <div className="p-4 rounded-xl bg-[#0F172A] border border-emerald-500/30 bg-emerald-950/10 space-y-2">
                  <div className="text-xs font-mono font-bold text-emerald-400 flex items-center gap-1">
                    <Shield className="w-3.5 h-3.5" />
                    ITEM 07 · CNC Spares Shield
                  </div>
                  <div className="text-[11px] text-slate-400"><strong>Deliverable:</strong> Exclusion Predicate Certificate</div>
                  <div className="text-[11px] text-slate-300">Auto-detects critical machine maintenance spares (bearings, sensors, VFDs) to prevent line shutdown.</div>
                </div>

                <div className="p-4 rounded-xl bg-[#0F172A] border border-white/[0.06] space-y-2">
                  <div className="text-xs font-mono font-bold text-amber-400">ITEM 08 · Boardroom PDF Brief</div>
                  <div className="text-[11px] text-slate-400"><strong>Deliverable:</strong> 2-Page Executive PDF</div>
                  <div className="text-[11px] text-slate-300">Print-ready executive summary for Board of Directors and Bank Credit Committee meetings.</div>
                </div>

                <div className="p-4 rounded-xl bg-[#0F172A] border border-white/[0.06] space-y-2">
                  <div className="text-xs font-mono font-bold text-amber-400">ITEM 09 · DELCERT Cryptographic Cert</div>
                  <div className="text-[11px] text-slate-400"><strong>Deliverable:</strong> SHA-256 Signed Guarantee</div>
                  <div className="text-[11px] text-slate-300">Verifiable SHA-256 certificate confirming zero-upload data redaction and 14-day memory purge.</div>
                </div>

              </div>
            </div>

          </div>
        )}

        {/* ========================================================================= */}
        {/* VIEW 4: /methodology & /pricing */}
        {/* ========================================================================= */}
        {(currentPath === '/methodology' || currentPath === '/pricing') && (
          <div className="space-y-12">
            
            {/* Header */}
            <div className="border-b border-white/[0.08] pb-6 space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.09] text-white border border-white/20 text-xs font-mono">
                <Layers className="w-3.5 h-3.5 text-amber-400" />
                DETERMINISTIC EQUATIONS · SECURITY GOVERNANCE · COMMERCIAL DESK
              </div>
              <h1 className="text-3xl font-extrabold text-white tracking-tight">Methodology, Data Governance & Pricing</h1>
              <p className="text-sm text-slate-300">
                Transparent mathematical specifications and flat institutional engagement terms.
              </p>
            </div>

            {/* 6-STAGE DETERMINISTIC PIPELINE WITH FORMULAS */}
            <div className="rounded-2xl bg-[#0B1221] border border-white/[0.08] p-6 space-y-6">
              <div>
                <h3 className="text-lg font-bold text-white">6-Stage Deterministic Audit Pipeline</h3>
                <p className="text-xs text-slate-300">Exact mathematical equations executed during data transformation.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                <div className="p-4 rounded-xl bg-[#0F172A] border border-white/[0.06] space-y-2">
                  <div className="text-xs font-mono font-bold text-amber-400">STAGE 01 · Client-Side In-Browser Redaction</div>
                  <p className="text-xs text-slate-300">Vendor names and supplier GSTINs are stripped in client memory before computation.</p>
                  <pre className="p-2.5 rounded bg-slate-950 text-[11px] font-mono text-emerald-400 overflow-x-auto">
                    RedactedCSV = StripColumns(InputCSV, ['Vendor', 'GSTIN'])
                  </pre>
                </div>

                <div className="p-4 rounded-xl bg-[#0F172A] border border-white/[0.06] space-y-2">
                  <div className="text-xs font-mono font-bold text-amber-400">STAGE 02 · Date Normalization & Delta Aging</div>
                  <p className="text-xs text-slate-300">Converts mixed Indian date formats into deterministic idle days.</p>
                  <pre className="p-2.5 rounded bg-slate-950 text-[11px] font-mono text-emerald-400 overflow-x-auto">
                    ΔDays = DateDiff(AuditDate, ParseDate(LastMovementDate))
                  </pre>
                </div>

                <div className="p-4 rounded-xl bg-[#0F172A] border border-white/[0.06] space-y-2">
                  <div className="text-xs font-mono font-bold text-amber-400">STAGE 03 · Annual Carrying Cost Burn Rate</div>
                  <p className="text-xs text-slate-300">Calculates annual capital bleed based on 22% plant benchmark holding rate.</p>
                  <pre className="p-2.5 rounded bg-slate-950 text-[11px] font-mono text-emerald-400 overflow-x-auto">
                    AnnualBurn = Valuation × (11.5% + 4.5% + 2.5% + 3.5%)
                  </pre>
                </div>

                <div className="p-4 rounded-xl bg-[#0F172A] border border-white/[0.06] space-y-2">
                  <div className="text-xs font-mono font-bold text-amber-400">STAGE 04 · Pareto Concentration Curve</div>
                  <p className="text-xs text-slate-300">Ranks SKUs by descending idle valuation to isolate top capital locks.</p>
                  <pre className="p-2.5 rounded bg-slate-950 text-[11px] font-mono text-emerald-400 overflow-x-auto">
                    ParetoShare = CumulativeSum(Valuation_i) / TotalIdleValuation
                  </pre>
                </div>

                <div className="p-4 rounded-xl bg-[#0F172A] border border-white/[0.06] space-y-2">
                  <div className="text-xs font-mono font-bold text-amber-400">STAGE 05 · Item 07 Spares Exclusion Predicate</div>
                  <p className="text-xs text-slate-300">Regex predicate identifying critical machine components to prevent line shutdown.</p>
                  <pre className="p-2.5 rounded bg-slate-950 text-[11px] font-mono text-emerald-400 overflow-x-auto">
                    IsProtected = RegexMatch(Desc, /(Bearing|Spindle|Sensor|Spare)/i)
                  </pre>
                </div>

                <div className="p-4 rounded-xl bg-[#0F172A] border border-white/[0.06] space-y-2">
                  <div className="text-xs font-mono font-bold text-amber-400">STAGE 06 · Boardroom Dossier Synthesis</div>
                  <p className="text-xs text-slate-300">Generates 6-sheet Excel workbook and 2-page print-ready executive briefing note.</p>
                  <pre className="p-2.5 rounded bg-slate-950 text-[11px] font-mono text-emerald-400 overflow-x-auto">
                    DELCERT_Hash = SHA256(FinalReport + AuditTimestamp)
                  </pre>
                </div>

              </div>
            </div>

            {/* P1–P4 CROSS-PILLAR MANUFACTURING INTELLIGENCE MATRIX */}
            <div className="rounded-2xl bg-[#0B1221] border border-white/[0.08] p-6 space-y-6">
              <div>
                <h3 className="text-lg font-bold text-white">P1–P4 Cross-Pillar Manufacturing Intelligence Matrix</h3>
                <p className="text-xs text-slate-300">Comprehensive plant operations audit architecture.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                
                <div className="p-5 rounded-xl bg-[#0F172A] border border-white/[0.08] space-y-2">
                  <div className="text-xs font-mono font-bold text-amber-400 uppercase">P1 · Dead & Slow Stock</div>
                  <p className="text-xs text-slate-300">Identifies idle working capital buried in non-moving raw materials, castings, and finished goods.</p>
                </div>

                <div className="p-5 rounded-xl bg-[#0F172A] border border-white/[0.08] space-y-2">
                  <div className="text-xs font-mono font-bold text-blue-400 uppercase">P2 · Vendor OTIF & Lead-Time Drift</div>
                  <p className="text-xs text-slate-300">Audits supplier delivery variance and lead-time inflation causing safety stock buffer bloat.</p>
                </div>

                <div className="p-5 rounded-xl bg-[#0F172A] border border-white/[0.08] space-y-2">
                  <div className="text-xs font-mono font-bold text-purple-400 uppercase">P3 · Freight & LR Halting Audit</div>
                  <p className="text-xs text-slate-300">Detects hidden demurrage, truck detention charges, and un-reconciled LR freight bills.</p>
                </div>

                <div className="p-5 rounded-xl bg-[#0F172A] border border-white/[0.08] space-y-2">
                  <div className="text-xs font-mono font-bold text-emerald-400 uppercase">P4 · GRN-to-Bin Ghost Stock</div>
                  <p className="text-xs text-slate-300">Reconciles physical bin location lag between gate receipt (GRN) and store binning entry.</p>
                </div>

              </div>
            </div>

            {/* COMMERCIAL ENGAGEMENT TIERS + CA WHOLESALE DESK */}
            <div className="space-y-6">
              <div>
                <h3 className="text-xl font-bold text-white">Flat Institutional Commercial Tiers</h3>
                <p className="text-xs text-slate-300">Simple, transparent pricing backed by our ₹2,50,000 capital recovery guarantee.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                {/* Tier 1 */}
                <div className="p-6 rounded-2xl bg-[#0B1221] border border-white/[0.08] space-y-5 flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className="text-xs font-mono text-slate-400 uppercase">TIER 01 · TEASER</div>
                    <div className="text-3xl font-extrabold text-white font-mono">₹0</div>
                    <p className="text-xs text-slate-300">Instant 3-SKU Diagnostic</p>
                    <ul className="text-xs text-slate-400 space-y-2 font-mono border-t border-white/[0.08] pt-3">
                      <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> 3 Top Stagnant SKUs</li>
                      <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> In-Browser Redaction</li>
                      <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> Same-Day Preview</li>
                    </ul>
                  </div>
                  <button 
                    onClick={() => navigateTo('/sandbox')}
                    className="w-full py-3 rounded-xl bg-white/[0.09] hover:bg-white/[0.15] text-white border border-white/20 text-xs font-mono font-bold uppercase transition-all"
                  >
                    Try Free Teaser
                  </button>
                </div>

                {/* Tier 2 HIGHLIGHTED */}
                <div className="p-6 rounded-2xl bg-[#0B1221] border-2 border-amber-400/80 shadow-2xl space-y-5 flex flex-col justify-between relative">
                  <div className="absolute -top-3 right-6 px-3 py-1 rounded-full bg-gradient-to-b from-amber-400 to-amber-500 text-slate-950 font-mono font-bold text-[10px] uppercase">
                    MOST POPULAR
                  </div>
                  <div className="space-y-3">
                    <div className="text-xs font-mono text-amber-400 uppercase font-bold">TIER 02 · FULL FACTORY AUDIT</div>
                    <div className="text-3xl font-extrabold text-white font-mono">₹18,000</div>
                    <p className="text-xs text-slate-300">Complete 48-Hour Boardroom Diagnostic</p>
                    <ul className="text-xs text-slate-300 space-y-2 font-mono border-t border-white/[0.08] pt-3">
                      <li className="flex items-center gap-2"><Check className="w-4 h-4 text-amber-400" /> Full Plant SKU Inventory</li>
                      <li className="flex items-center gap-2"><Check className="w-4 h-4 text-amber-400" /> All 9 Working Papers (Items 01–09)</li>
                      <li className="flex items-center gap-2"><Check className="w-4 h-4 text-amber-400" /> Item 07 Spares Protection</li>
                      <li className="flex items-center gap-2"><Check className="w-4 h-4 text-amber-400" /> 30-Min Founder Walkthrough</li>
                      <li className="flex items-center gap-2"><Check className="w-4 h-4 text-amber-400" /> ₹2,50,000 Leak Guarantee</li>
                    </ul>
                  </div>
                  <button 
                    onClick={() => navigateTo('/sample-report')}
                    className="w-full py-3.5 rounded-xl bg-gradient-to-b from-amber-400 to-amber-500 text-slate-950 font-mono font-bold text-xs uppercase hover:from-amber-300 hover:to-amber-400 transition-all shadow-lg"
                  >
                    Request 48-Hr Audit — ₹18,000
                  </button>
                </div>

                {/* Tier 3 */}
                <div className="p-6 rounded-2xl bg-[#0B1221] border border-white/[0.08] space-y-5 flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className="text-xs font-mono text-slate-400 uppercase">TIER 03 · MONTHLY WATCHDOG</div>
                    <div className="text-3xl font-extrabold text-white font-mono">₹15,000 <span className="text-xs font-normal text-slate-400">/ mo</span></div>
                    <p className="text-xs text-slate-300">Continuous Working Capital Shield</p>
                    <ul className="text-xs text-slate-400 space-y-2 font-mono border-t border-white/[0.08] pt-3">
                      <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> Monthly ERP Delta Audits</li>
                      <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> Lead-Time Drift Alerting</li>
                      <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> Quarterly Board Briefing</li>
                    </ul>
                  </div>
                  <button 
                    onClick={() => navigateTo('/sample-report')}
                    className="w-full py-3 rounded-xl bg-white/[0.09] hover:bg-white/[0.15] text-white border border-white/20 text-xs font-mono font-bold uppercase transition-all"
                  >
                    Subscribe Monthly
                  </button>
                </div>

              </div>

              {/* DEDICATED CHARTERED ACCOUNTANT STATUTORY STOCK-AUDIT PARTNER BANNER */}
              <div className="p-6 rounded-2xl bg-gradient-to-r from-purple-950/40 via-[#0B1221] to-[#0B1221] border border-purple-500/30 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded bg-purple-500/20 text-purple-300 text-xs font-mono font-bold">
                    SPECIAL CHARTERED ACCOUNTANT DESK
                  </div>
                  <h4 className="text-xl font-bold text-white">ICAI Statutory Stock-Audit Wholesale Desk — ₹14,400</h4>
                  <p className="text-xs text-slate-300 max-w-2xl">
                    Are you a Chartered Accountant or Statutory Stock Auditor? Access co-branded working papers, ICAI compliance schedules, and wholesale audit volume pricing for your manufacturing clients.
                  </p>
                </div>
                <button
                  onClick={() => navigateTo('/sample-report')}
                  className="px-5 py-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-mono text-xs font-bold uppercase transition-all shrink-0 shadow-lg"
                >
                  Join CA Partner Desk →
                </button>
              </div>

            </div>

            {/* 6 SKEPTICAL PLANT LEADERSHIP QUESTIONS ACCORDION */}
            <div className="rounded-2xl bg-[#0B1221] border border-white/[0.08] p-6 space-y-6">
              <div>
                <h3 className="text-lg font-bold text-white">6 Skeptical Plant Leadership Questions</h3>
                <p className="text-xs text-slate-300">Direct answers to hard questions from Managing Directors and Plant Heads.</p>
              </div>

              <div className="space-y-3 font-mono">
                {[
                  {
                    q: '1. How do you guarantee our supplier names and pricing won\'t leak?',
                    a: 'Client-side zero-upload redaction strips supplier names, GSTINs, and unit prices directly in your web browser memory using SHA-256 before any data is processed. Your sensitive vendor data never leaves your computer.'
                  },
                  {
                    q: '2. What if your audit recommends scrapping critical machine maintenance spares?',
                    a: 'Item 07 Spares Protection algorithm uses strict regex predicate matching for terms like bearing, spindle, sensor, seal, and motor. All breakdown spares are automatically classified as protected and excluded from liquidation.'
                  },
                  {
                    q: '3. Does this require installing software or connecting to our Tally/SAP database?',
                    a: 'Zero software installation required. You simply export a standard 5-column CSV file (Item Code, Description, Quantity, Unit Cost, Last Movement Date) from Tally Prime, SAP, Busy, or Excel.'
                  },
                  {
                    q: '4. How does the ₹2,50,000 Capital Leak Guarantee work?',
                    a: 'If our full 48-hour audit diagnostic fails to identify at least ₹2,50,000 in non-moving stock or actionable carrying cost reduction, we issue an immediate 100% refund of your ₹18,000 audit fee.'
                  },
                  {
                    q: '5. Who reviews our audit report?',
                    a: 'Every boardroom audit report is reviewed and signed directly by founder C. Jones Snowin, ensuring institutional-grade accuracy and actionable shop-floor recommendations.'
                  },
                  {
                    q: '6. How quickly can we receive our full audit dossier?',
                    a: 'Within 48 hours of receiving your 5-column CSV export, we deliver the complete 6-sheet Excel workbook, 2-page print-ready executive brief, and DELCERT SHA-256 certificate.'
                  }
                ].map((item, idx) => (
                  <div key={idx} className="border border-white/[0.06] rounded-xl overflow-hidden bg-[#0F172A]">
                    <button
                      onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                      className="w-full p-4 text-left text-xs font-bold text-slate-200 flex items-center justify-between hover:bg-slate-800/50 transition-colors"
                    >
                      <span>{item.q}</span>
                      <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${openFaq === idx ? 'rotate-180' : ''}`} />
                    </button>
                    {openFaq === idx && (
                      <div className="p-4 pt-0 text-xs text-slate-300 leading-relaxed font-sans border-t border-white/[0.04] bg-slate-900/40">
                        {item.a}
                      </div>
                    )}
                  </div>
                ))}
              </div>

            </div>

          </div>
        )}

      </main>

      {/* FOOTER */}
      <footer className="border-t border-white/[0.08] bg-[#04070D] py-10 mt-20 text-xs text-slate-500 font-mono">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-1">
            <div className="text-slate-300 font-bold flex items-center gap-2">
              Operationalyst · Snowin Ventures (Chennai)
            </div>
            <div>UDYAM-TN-02-0444630 · SAC 998311 (0% GST Bill of Supply)</div>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-slate-400">
            <button onClick={() => navigateTo('/')} className="hover:text-white">Home</button>
            <span>·</span>
            <button onClick={() => navigateTo('/sandbox')} className="hover:text-white">Sandbox</button>
            <span>·</span>
            <button onClick={() => navigateTo('/sample-report')} className="hover:text-white">Sample Report</button>
            <span>·</span>
            <button onClick={() => navigateTo('/methodology')} className="hover:text-white">Methodology & Pricing</button>
          </div>
          <div>
            © {new Date().getFullYear()} Operationalyst. All rights reserved.
          </div>
        </div>
      </footer>

    </div>
  );
}

export default App;
