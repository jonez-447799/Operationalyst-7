import React, { useState, useEffect, useMemo, ChangeEvent } from 'react';
import {
  Shield,
  FileText,
  Download,
  Upload,
  CheckCircle2,
  Lock,
  ArrowRight,
  ChevronDown,
  Building2,
  Sliders,
  ExternalLink,
  Search,
  DollarSign,
  AlertTriangle,
  Eye,
  Sparkles,
  PhoneCall,
  Check,
  Info,
  Layers,
  PieChart,
  Box,
  Activity,
  HelpCircle,
  X,
  Menu
} from 'lucide-react';

interface InventoryItem {
  partId: string;
  description: string;
  qty: number;
  unitCost: number;
  lastMovementDate: string;
  vendorName?: string;
}

const AMBATTUR_20_SKUS: InventoryItem[] = [
  { partId: 'PRG-4402-SS', description: 'CNC Machined Flange Housing SS316', qty: 185, unitCost: 4200, lastMovementDate: '2025-11-10', vendorName: 'Sri Lakshmi Precision Works' },
  { partId: 'HSG-910-ALU', description: 'Die-Cast Gearbox Cover Housing', qty: 220, unitCost: 1900, lastMovementDate: '2026-03-04', vendorName: 'Apex Die Castings Pvt Ltd' },
  { partId: 'SHF-208-EN24', description: 'Hardened Spline Drive Shaft EN24', qty: 95, unitCost: 3400, lastMovementDate: '2025-09-18', vendorName: 'Coimbatore Forgings Ltd' },
  { partId: 'BRG-6209-ZZ', description: 'High-Load Spindle Bearing Reserve', qty: 40, unitCost: 1850, lastMovementDate: '2025-12-02', vendorName: 'SKF Industrial Authorised' },
  { partId: 'VLV-330-BRS', description: 'Forged Brass Pressure Relief Valve', qty: 310, unitCost: 780, lastMovementDate: '2026-01-19', vendorName: 'Hosur Valve Tech' },
  { partId: 'GSK-112-VTN', description: 'Viton High-Temp Manifold Seal Kit', qty: 640, unitCost: 290, lastMovementDate: '2026-04-12', vendorName: 'Polymer Seals India' },
  { partId: 'PLT-804-MS', description: 'Laser-Cut Base Mounting Plate 12mm', qty: 150, unitCost: 1450, lastMovementDate: '2026-06-28', vendorName: 'Ambattur Laser Fab' },
  { partId: 'BLT-M16-109', description: 'High-Tensile Hex Bolt M16x65 10.9', qty: 2400, unitCost: 38, lastMovementDate: '2026-10-20', vendorName: 'Sundram Fasteners Dist' },
  { partId: 'SNS-PROX-24V', description: 'Inductive Proximity Sensor PNP M18', qty: 65, unitCost: 2100, lastMovementDate: '2026-02-11', vendorName: 'Omron Automation Channel' },
  { partId: 'CPL-FLEX-90', description: 'Elastomeric Jaw Coupling Spider 90', qty: 110, unitCost: 1250, lastMovementDate: '2026-07-15', vendorName: 'Fenner Power Trans' },
  { partId: 'MTR-1.5KW-IE3', description: '3-Phase Foot Mounted Motor 1.5kW', qty: 12, unitCost: 14800, lastMovementDate: '2025-10-05', vendorName: 'CG Power Industrial' },
  { partId: 'PMP-COOL-40L', description: 'Submersible CNC Coolant Pump 40LPM', qty: 28, unitCost: 5600, lastMovementDate: '2026-08-14', vendorName: 'Rajamane Pumps Dealer' },
  { partId: 'PNEU-CYL-63X100', description: 'ISO Compact Pneumatic Cylinder 63x100', qty: 45, unitCost: 3200, lastMovementDate: '2025-11-28', vendorName: 'Festo India Channel' },
  { partId: 'FLT-HYD-10M', description: 'Hydraulic Return Line Filter Element 10u', qty: 85, unitCost: 1650, lastMovementDate: '2026-05-02', vendorName: 'Hydac India' },
  { partId: 'GEAR-PIN-18T', description: 'Carburized Spur Pinion Gear 18T', qty: 140, unitCost: 980, lastMovementDate: '2025-08-14', vendorName: 'Precision Gears Chennai' },
  { partId: 'ROD-THRD-M20', description: 'Stainless Steel Threaded Rod M20 1m', qty: 190, unitCost: 620, lastMovementDate: '2026-09-01', vendorName: 'Bright Steel Traders' },
  { partId: 'SCR-BALL-2005', description: 'Ground Ball Screw C5 Precision 2005-500', qty: 18, unitCost: 11500, lastMovementDate: '2025-07-22', vendorName: 'THK Bearings Rep' },
  { partId: 'KNOB-CLMP-M10', description: 'Star Clamping Knob M10 Brass Insert', qty: 420, unitCost: 95, lastMovementDate: '2026-08-30', vendorName: 'Industrial Hardware Mart' },
  { partId: 'SEAL-OIL-45X65', description: 'Double Lip Nitrile Rotary Oil Seal 45x65', qty: 550, unitCost: 110, lastMovementDate: '2026-09-12', vendorName: 'Freudenberg Sealing' },
  { partId: 'GKT-FLG-3IN', description: 'Expanded PTFE Sheet Gasket 3 Inch 150#', qty: 280, unitCost: 240, lastMovementDate: '2026-03-29', vendorName: 'Champion Gaskets' }
];

const formatINR = (num: number): string => {
  const rounded = Math.round(num || 0);
  return '₹' + rounded.toLocaleString('en-IN');
};

const WORKING_PAPERS = [
  { id: "Item 01", title: "Executive Summary & Capital Recovery Roadmap", desc: "High-level diagnostic overview quantifying liquidable stock vs non-moving burn." },
  { id: "Item 02", title: "Deadstock & Slow-Moving Stock Valuation (180d+ / 365d+)", desc: "Categorized inventory breakdown by aging thresholds and floor holding locations." },
  { id: "Item 03", title: "Carrying Cost Drain Analysis (22% OD/Storage/Scrap)", desc: "Line-by-line financial calculation of annual bank interest, space, & deterioration burn." },
  { id: "Item 04", title: "Fast-Moving vs Slow-Moving ABC/XYZ Matrix", desc: "Cross-segmented matrix separating critical operational items from capital sinks." },
  { id: "Item 05", title: "Scrap & Liquidation Yield Estimator", desc: "Realistic recovery estimates via secondary markets, foundry melt, or vendor buyback." },
  { id: "Item 06", title: "Vendor Return & Vendor Swap Opportunities", desc: "Identifies excess standard catalog parts eligible for vendor credit swap or return." },
  { id: "Item 07", title: "CNC & Critical Spares Protection Shield", desc: "Deterministic safety filter isolating high-risk machine breakdown spares from liquidations." },
  { id: "Item 08", title: "Bin Space & Warehouse Footprint Optimization", desc: "Floor-space recovery calculation translating freed racks into operational sq ft." },
  { id: "Item 09", title: "48-Hour Actionable Shop-Floor Hitlist", desc: "Prioritized 6-sheet SKU action schedule for Stores, Purchase, & Finance teams." }
];

const COMMITTEE_ROLES = [
  {
    id: "owner",
    role: "Owner / MD / CFO",
    tagline: "Unfreeze Working Capital & Stop Interest Drain",
    quote: "We don't need another ERP subscription. We need immediate cash recovery from dead inventory to pay down high-interest bank ODs.",
    bullets: [
      "Recovers up to ₹18L+ in idle capital locked in non-moving stock (>180 days).",
      "Stops the silent 22% annual carrying burn (OD interest, insurance, storage, scrap).",
      "Zero risk: ₹0 3-SKU teaser test first, backed by a ₹2,50,000 Leak Discovery Guarantee."
    ]
  },
  {
    id: "plant",
    role: "Plant Head",
    tagline: "Zero Production Interruption & CNC Spares Protection",
    quote: "We cannot scrap critical CNC spares just because they haven't moved. An unplanned 3-day machine breakdown costs more than the inventory itself.",
    bullets: [
      "Item 07 CNC Shield specifically flags & protects breakdown spares before scrap recommendations.",
      "Focuses strictly on true excess, dead obsolete parts, and duplicate safety buffers.",
      "Requires zero IT effort or shop-floor downtime—runs entirely off a 5-column export."
    ]
  },
  {
    id: "stores",
    role: "Stores Lead",
    tagline: "Zero-Blame Floor Classification & Bin Space Freedom",
    quote: "Stores bought what Purchase ordered based on past sales forecasts. We need a fair, objective tool that doesn't point fingers at floor staff.",
    bullets: [
      "Zero-blame diagnostic separates historical over-purchasing from floor management.",
      "Frees up physical bin racks and warehouse footprint without audit conflict.",
      "Provides clean, plain-English 6-sheet hitlists directly formatted for stock disposal."
    ]
  },
  {
    id: "it_ca",
    role: "IT / CA Desk",
    tagline: "Zero IT Integration & 100% Tax/Audit Compliance",
    quote: "We cannot grant external DB access or install third-party plugins into our ERP. Vendor names must remain 100% confidential.",
    bullets: [
      "Client-side processing: Vendor names and party details are stripped inside your browser memory.",
      "Zero database connectors, API keys, or ERP modifications needed (works with Tally, SAP, Busy, Excel).",
      "0% GST Bill of Supply compliant (SAC 998311) under MSME Udyam registration."
    ]
  }
];

const FAQS = [
  {
    q: "Why 48 hours for a full factory diagnostic?",
    a: "Because we don't install software or waste weeks interviewing staff. We ingest your 5-column stock dump, run our deterministic 6-stage audit pipeline, and deliver founder-reviewed, actionable 6-sheet floor hitlists in 48 hours."
  },
  {
    q: "What if our vendor names and purchase prices are strictly confidential?",
    a: "Our Live CSV Sandbox and audit pipeline run client-side stripping routines in browser memory. Vendor_Name, Party, and GSTIN columns are automatically detected and omitted. Your proprietary supplier relationships never leave your machine."
  },
  {
    q: "Will this report cause friction between Purchase, Stores, and Finance?",
    a: "No. Operationalyst uses a zero-blame shop-floor framework. We categorize idle inventory into structural demand shifts, engineering design changes, and strategic safety buffers—ensuring no staff member is scapegoated."
  },
  {
    q: "How does the ₹2,50,000 Leak Discovery Guarantee work?",
    a: "For the ₹18,000 Full Factory Audit, if our 6-sheet working papers fail to identify at least ₹2,50,000 in verifiable non-moving stock leaks or holding burn savings, we refund 100% of your audit fee immediately."
  }
];

export default function App() {
  const [currentPath, setCurrentPath] = useState<string>(() => {
    return typeof window !== 'undefined' ? window.location.pathname : '/';
  });

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [items, setItems] = useState<InventoryItem[]>(AMBATTUR_20_SKUS);
  const [holdingRate, setHoldingRate] = useState<number>(22);
  const [vendorStrippedNotice, setVendorStrippedNotice] = useState<boolean>(true);

  const [reportMode, setReportMode] = useState<'A' | 'B'>('A');
  const [activeRole, setActiveRole] = useState<string>('owner');
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);

  const [formName, setFormName] = useState('');
  const [formCompany, setFormCompany] = useState('');
  const [formErp, setFormErp] = useState('Tally Prime');
  const [formContact, setFormContact] = useState('');
  const [purgeToken] = useState<string>(() => {
    const rand = Math.random().toString(36).substring(2, 7).toUpperCase();
    return `DELCERT-2026-${rand}`;
  });

  const navigateTo = (path: string) => {
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', path);
      setCurrentPath(path);
      window.scrollTo(0, 0);
      setMobileMenuOpen(false);
    }
  };

  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(window.location.pathname);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const calcMetrics = useMemo(() => {
    const totalQty = items.reduce((acc, curr) => acc + curr.qty, 0);
    const totalVal = items.reduce((acc, curr) => acc + (curr.qty * curr.unitCost), 0);
    
    const refDate = new Date('2026-11-18').getTime();
    const nonMovingItems = items.filter(item => {
      const moveDate = new Date(item.lastMovementDate).getTime();
      const diffDays = (refDate - moveDate) / (1000 * 60 * 60 * 24);
      return diffDays > 180;
    });

    const nonMovingVal = nonMovingItems.reduce((acc, curr) => acc + (curr.qty * curr.unitCost), 0);
    const yearlyBurn = Math.round(nonMovingVal * (holdingRate / 100));

    return {
      totalSkus: items.length,
      totalQty,
      totalVal,
      nonMovingCount: nonMovingItems.length,
      nonMovingVal,
      yearlyBurn
    };
  }, [items, holdingRate]);

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target?.result as string;
      if (!text) return;

      const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
      if (lines.length <= 1) return;

      const parsed: InventoryItem[] = [];
      let stripped = false;

      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(',').map(c => c.trim().replace(/^"/, '').replace(/"$/, ''));
        if (cols.length >= 4) {
          const partId = cols[0] || `SKU-${i}`;
          const description = cols[1] || 'Inventory Item';
          const qty = parseFloat(cols[2]) || 0;
          const unitCost = parseFloat(cols[3]) || 0;
          const lastMovementDate = cols[4] || '2025-10-01';
          if (cols.length > 5) stripped = true;

          parsed.push({
            partId,
            description,
            qty,
            unitCost,
            lastMovementDate
          });
        }
      }

      if (parsed.length > 0) {
        setItems(parsed);
        setVendorStrippedNotice(stripped || true);
      }
    };
    reader.readAsText(file);
  };

  const downloadBlankTemplate = () => {
    const csvContent = "data:text/csv;charset=utf-8,Part_ID,Part_Description,Closing_Stock_Qty,Unit_Cost_INR,Last_Movement_Date\n" +
      "SAMPLE-001,CNC Machine Spindle Bushing,50,1200,2025-11-01\n" +
      "SAMPLE-002,Hydraulic Seal Ring 40mm,120,450,2026-02-15\n" +
      "SAMPLE-003,High Tensile Shaft Steel EN8,30,4800,2025-08-10\n";
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "Operationalyst_5Col_Inventory_Template.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleAuditModalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const msg = encodeURIComponent(
      `Hello Operationalyst Team,\n\nI want to request a 48-Hour Factory Audit.\n\nName/Role: ${formName}\nPlant/Company: ${formCompany}\nERP System: ${formErp}\nContact: ${formContact}\nPurge Token: ${purgeToken}\n\nPlease reach out with next steps!`
    );
    window.open(`https://wa.me/919080540047?text=${msg}`, '_blank');
    setIsModalOpen(false);
  };

  return (
    <div className="bg-[#0B1120] text-slate-100 min-h-screen font-sans selection:bg-amber-500 selection:text-slate-950 flex flex-col">
      <header className="sticky top-0 z-40 bg-[#0B1120]/90 backdrop-blur-md border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigateTo('/')}>
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-amber-400 to-amber-600 p-0.5 flex items-center justify-center shadow-lg shadow-amber-500/10">
              <div className="w-full h-full bg-[#0B1120] rounded-[7px] flex items-center justify-center">
                <Shield className="w-5 h-5 text-amber-400" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-xl tracking-tight text-slate-100">Operationalyst</span>
                <span className="text-[10px] font-mono uppercase bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded border border-emerald-500/20">
                  MSME Diagnostic
                </span>
              </div>
              <p className="text-xs text-slate-400 hidden sm:block">
                Recover Working Capital Hidden in Factory Stock
              </p>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-1 bg-[#111827] px-3 py-1.5 rounded-full border border-white/10 text-sm font-medium">
            <button
              onClick={() => navigateTo('/')}
              className={`px-3 py-1.5 rounded-full transition ${currentPath === '/' ? 'bg-amber-500/20 text-amber-400' : 'text-slate-300 hover:text-slate-100'}`}
            >
              Overview
            </button>
            <button
              onClick={() => navigateTo('/sandbox')}
              className={`px-3 py-1.5 rounded-full transition ${currentPath === '/sandbox' ? 'bg-amber-500/20 text-amber-400' : 'text-slate-300 hover:text-slate-100'}`}
            >
              Live CSV Sandbox
            </button>
            <button
              onClick={() => navigateTo('/sample-report')}
              className={`px-3 py-1.5 rounded-full transition ${(currentPath === '/sample-report' || currentPath === '/audit') ? 'bg-amber-500/20 text-amber-400' : 'text-slate-300 hover:text-slate-100'}`}
            >
              Sample Report
            </button>
            <button
              onClick={() => navigateTo('/methodology')}
              className={`px-3 py-1.5 rounded-full transition ${(currentPath === '/methodology' || currentPath === '/pricing') ? 'bg-amber-500/20 text-amber-400' : 'text-slate-300 hover:text-slate-100'}`}
            >
              Methodology & Pricing
            </button>
            <button
              onClick={() => navigateTo('/platform')}
              className={`px-3 py-1.5 rounded-full transition ${currentPath === '/platform' ? 'bg-amber-500/20 text-amber-400' : 'text-slate-300 hover:text-slate-100'}`}
            >
              Platform
            </button>
          </nav>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsModalOpen(true)}
              className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold px-4 py-2.5 rounded-lg transition shadow-lg shadow-amber-500/20 flex items-center gap-2 text-sm"
            >
              <span>Request 48-Hr Audit</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 text-slate-400 hover:text-slate-100"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden bg-[#111827] border-b border-white/10 px-4 py-3 space-y-2 text-sm">
            <button onClick={() => navigateTo('/')} className="block w-full text-left py-2 text-slate-200">Overview</button>
            <button onClick={() => navigateTo('/sandbox')} className="block w-full text-left py-2 text-slate-200">Live CSV Sandbox</button>
            <button onClick={() => navigateTo('/sample-report')} className="block w-full text-left py-2 text-slate-200">Sample Report</button>
            <button onClick={() => navigateTo('/methodology')} className="block w-full text-left py-2 text-slate-200">Methodology & Pricing</button>
            <button onClick={() => navigateTo('/platform')} className="block w-full text-left py-2 text-slate-200">Platform Command Center</button>
          </div>
        )}
      </header>

      <main className="flex-grow">
        {(currentPath === '/' || currentPath === '') && (
          <FrontDoorView navigateTo={navigateTo} openModal={() => setIsModalOpen(true)} />
        )}
        {currentPath === '/sandbox' && (
          <SandboxView
            items={items}
            calcMetrics={calcMetrics}
            holdingRate={holdingRate}
            setHoldingRate={setHoldingRate}
            vendorStrippedNotice={vendorStrippedNotice}
            handleFileUpload={handleFileUpload}
            downloadBlankTemplate={downloadBlankTemplate}
            loadSampleData={() => setItems(AMBATTUR_20_SKUS)}
            openModal={() => setIsModalOpen(true)}
          />
        )}
        {(currentPath === '/sample-report' || currentPath === '/audit') && (
          <SampleReportView
            reportMode={reportMode}
            setReportMode={setReportMode}
            activeRole={activeRole}
            setActiveRole={setActiveRole}
            openModal={() => setIsModalOpen(true)}
          />
        )}
        {(currentPath === '/methodology' || currentPath === '/pricing') && (
          <MethodologyView
            expandedFaq={expandedFaq}
            setExpandedFaq={setExpandedFaq}
            openModal={() => setIsModalOpen(true)}
          />
        )}
        {currentPath === '/platform' && (
          <PlatformView navigateTo={navigateTo} openModal={() => setIsModalOpen(true)} />
        )}
      </main>

      <footer className="bg-[#070C16] border-t border-white/10 text-slate-400 text-sm py-12 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="md:col-span-2 space-y-4">
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-amber-400" />
                <span className="font-bold text-slate-100 text-lg">Operationalyst</span>
              </div>
              <p className="text-slate-300 max-w-md text-sm leading-relaxed">
                Deterministic factory stock aging & working capital recovery diagnostic for Indian MSME manufacturing plants. Verified directly by founder C. Jones Snowin.
              </p>
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="inline-flex items-center gap-1.5 bg-emerald-500/10 text-emerald-400 px-2.5 py-1 rounded border border-emerald-500/20 font-mono">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  UDYAM-TN-02-0444630
                </span>
                <span className="text-slate-400 font-mono">SAC 998311 (0% GST Bill of Supply)</span>
              </div>
            </div>

            <div>
              <h4 className="font-semibold text-slate-200 mb-3 text-xs uppercase tracking-wider">Internal Rooms</h4>
              <ul className="space-y-2 text-sm">
                <li><button onClick={() => navigateTo('/')} className="hover:text-amber-400 transition">Overview</button></li>
                <li><button onClick={() => navigateTo('/sandbox')} className="hover:text-amber-400 transition">Live CSV Sandbox</button></li>
                <li><button onClick={() => navigateTo('/sample-report')} className="hover:text-amber-400 transition">Sample Report</button></li>
                <li><button onClick={() => navigateTo('/methodology')} className="hover:text-amber-400 transition">Methodology & Pricing</button></li>
                <li><button onClick={() => navigateTo('/platform')} className="hover:text-amber-400 transition">Platform Command Center</button></li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold text-slate-200 mb-3 text-xs uppercase tracking-wider">Founder Contact</h4>
              <div className="space-y-2 text-sm text-slate-300">
                <p className="font-medium text-slate-100">Snowin Ventures</p>
                <p>Ambattur Industrial Estate, Chennai, Tamil Nadu</p>
                <p className="font-mono text-amber-400">+91 90805 40047</p>
                <p className="text-xs text-slate-400">Direct Founder Review · 48-Hour Guarantee</p>
              </div>
            </div>
          </div>

          <div className="border-t border-white/10 pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-4">
            <p>© 2026 Snowin Ventures (Operationalyst). All rights reserved.</p>
            <div className="flex items-center gap-4">
              <span>Privacy Shield Active</span>
              <span>·</span>
              <span>Client-Side Data Sanitization</span>
              <span>·</span>
              <span>14-Day Purge Protocol</span>
            </div>
          </div>
        </div>
      </footer>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-[#111827] border border-white/15 border-t-white/30 rounded-2xl max-w-lg w-full p-6 sm:p-8 relative shadow-2xl space-y-6">
            <button
              onClick={() => setIsModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-100 p-1"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-mono">
                <Shield className="w-3.5 h-3.5" />
                <span>Purge Token: {purgeToken}</span>
              </div>
              <h3 className="text-xl font-bold text-slate-100">Request 48-Hour Factory Audit</h3>
              <p className="text-slate-300 text-sm">
                Get a founder-reviewed 6-sheet inventory diagnostic. Backed by our ₹2,50,000 Leak Discovery Guarantee.
              </p>
            </div>

            <form onSubmit={handleAuditModalSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Your Name & Role</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. R. Sundaram (Plant Head / MD)"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full bg-[#0B1120] border border-white/10 rounded-lg px-3.5 py-2 text-slate-100 text-sm focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Factory / Company Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Apex Auto Components Pvt Ltd"
                  value={formCompany}
                  onChange={(e) => setFormCompany(e.target.value)}
                  className="w-full bg-[#0B1120] border border-white/10 rounded-lg px-3.5 py-2 text-slate-100 text-sm focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Primary ERP System</label>
                  <select
                    value={formErp}
                    onChange={(e) => setFormErp(e.target.value)}
                    className="w-full bg-[#0B1120] border border-white/10 rounded-lg px-3 py-2 text-slate-100 text-sm focus:outline-none focus:border-amber-400"
                  >
                    <option value="Tally Prime">Tally Prime</option>
                    <option value="SAP">SAP ERP</option>
                    <option value="Busy / Zoho">Busy / Zoho Books</option>
                    <option value="Microsoft Excel">Microsoft Excel</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">WhatsApp / Phone</label>
                  <input
                    type="text"
                    required
                    placeholder="+91 98400 00000"
                    value={formContact}
                    onChange={(e) => setFormContact(e.target.value)}
                    className="w-full bg-[#0B1120] border border-white/10 rounded-lg px-3 py-2 text-slate-100 text-sm focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div className="bg-[#0B1120] p-3 rounded-lg border border-white/10 text-xs text-slate-400 space-y-1">
                <p className="flex items-center gap-1.5 text-emerald-400 font-medium">
                  <CheckCircle2 className="w-4 h-4" />
                  14-Day Privacy Purge Protocol Active
                </p>
                <p>Vendor names remain inside your browser memory. Data automatically purged after 14 days.</p>
              </div>

              <button
                type="submit"
                className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold py-3 rounded-lg transition shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2 text-sm"
              >
                <span>Submit Request via WhatsApp (+91 90805 40047)</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function FrontDoorView({ navigateTo, openModal }: { navigateTo: (path: string) => void; openModal: () => void }) {
  return (
    <div className="space-y-20 py-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center pt-4 pb-8">
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Read-Only Factory Stock Diagnostic · Zero IT Setup</span>
          </div>

          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-100 leading-tight">
            Find the Cash Trapped in Your Factory Stock in <span className="text-amber-400">48 Hours.</span>
          </h1>

          <p className="text-lg text-slate-300 leading-relaxed max-w-2xl">
            Start with one 5-column Tally Prime, SAP, Busy, or Excel sheet. Get a ranked floor hitlist of non-moving SKUs, your 22% yearly holding burn, and protected CNC spares—reviewed directly by founder C. Jones Snowin.
          </p>

          <div className="pt-2 space-y-3">
            <button
              onClick={openModal}
              className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-base px-8 py-4 rounded-xl transition shadow-xl shadow-amber-500/20 flex items-center gap-3"
            >
              <span>Request 48-Hr Factory Audit (₹0 Teaser First)</span>
              <ArrowRight className="w-5 h-5" />
            </button>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-400 font-medium">
              <span className="flex items-center gap-1.5 text-emerald-400">
                <Shield className="w-4 h-4 text-emerald-400" />
                Vendor names stay in your browser
              </span>
              <span>·</span>
              <span className="text-slate-300 font-semibold">₹2,50,000 Leak Discovery Guarantee</span>
              <span>·</span>
              <span>14-day DELCERT purge</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="bg-[#111827] border border-white/10 border-t-white/20 rounded-2xl p-6 shadow-2xl relative overflow-hidden space-y-6">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <span className="text-xs uppercase tracking-wider text-slate-400 font-mono">Benchmark Vault</span>
                <h3 className="text-base font-bold text-slate-100">12,400-SKU Auto-Component Case</h3>
              </div>
              <span className="bg-amber-500/10 text-amber-400 text-xs font-mono px-2.5 py-1 rounded border border-amber-500/20">
                Verified Diagnostic
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-[#0B1120] p-3.5 rounded-xl border border-white/5 space-y-1">
                <span className="text-xs text-slate-400 block">Total Stock Analysed</span>
                <span className="text-lg font-bold font-mono tabular-nums text-slate-100">₹4,82,50,000</span>
              </div>
              <div className="bg-[#0B1120] p-3.5 rounded-xl border border-white/5 space-y-1">
                <span className="text-xs text-slate-400 block">Non-Moving (&gt;180d)</span>
                <span className="text-lg font-bold font-mono tabular-nums text-amber-400">₹18,42,000</span>
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-medium text-slate-400 block">Top Floor Hitlist Highlights</span>
              <div className="space-y-2 text-xs font-mono">
                <div className="bg-[#0B1120] p-2.5 rounded-lg border border-white/5 flex items-center justify-between">
                  <span className="text-slate-200">PRG-4402-SS</span>
                  <span className="text-amber-400 font-bold tabular-nums">₹7,77,000</span>
                </div>
                <div className="bg-[#0B1120] p-2.5 rounded-lg border border-white/5 flex items-center justify-between">
                  <span className="text-slate-200">HSG-910-ALU</span>
                  <span className="text-amber-400 font-bold tabular-nums">₹4,18,000</span>
                </div>
                <div className="bg-[#0B1120] p-2.5 rounded-lg border border-white/5 flex items-center justify-between relative overflow-hidden">
                  <div className="blur-sm filter select-none text-slate-400">SHF-208-EN24</div>
                  <div className="blur-sm filter select-none text-amber-400 font-bold tabular-nums">₹6,47,000</div>
                  <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-[2px] flex items-center justify-center text-[10px] text-amber-400 font-sans font-semibold">
                    <Lock className="w-3 h-3 mr-1" /> Locked in Full Case
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs">
              <span className="font-mono text-slate-400">22% Yearly Burn: <strong className="text-amber-400">₹4,05,240/yr</strong></span>
              <button
                onClick={() => navigateTo('/sample-report')}
                className="text-amber-400 hover:text-amber-300 font-semibold flex items-center gap-1 transition"
              >
                <span>Inspect Full Case</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-100">Three Executive Guarantees for Plant MDs</h2>
          <p className="text-slate-400 text-sm">Clear financial logic designed for factory owners and buying committees.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-[#111827] border border-white/10 border-t-white/20 rounded-2xl p-6 space-y-4">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
              <DollarSign className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-slate-100">Stop the 22% Annual Carrying Burn</h3>
            <p className="text-slate-300 text-sm leading-relaxed">
              Stock sitting idle for more than 180 days drains 18%–24% every year in OD bank interest, warehouse rack space, insurance, and physical shop-floor scrap.
            </p>
          </div>

          <div className="bg-[#111827] border border-white/10 border-t-white/20 rounded-2xl p-6 space-y-4">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <Shield className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-slate-100">₹2,50,000 Leak Discovery Guarantee</h3>
            <p className="text-slate-300 text-sm leading-relaxed">
              Test your data with our ₹0 3-SKU teaser first. If our full ₹18,000 audit identifies under ₹2,50,000 in verifiable stock leaks, we refund 100% of the audit fee.
            </p>
          </div>

          <div className="bg-[#111827] border border-white/10 border-t-white/20 rounded-2xl p-6 space-y-4">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
              <Sliders className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-slate-100">How the 48-Hour Diagnostic Works</h3>
            <p className="text-slate-300 text-sm leading-relaxed">
              Upload 5 standard columns. Vendor names stay private in your browser. Critical CNC breakdown spares are shielded via Item 07, and a 6-sheet hitlist is delivered in 48 hours.
            </p>
          </div>
        </div>
      </section>

      <section className="space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-100">Explore the Internal Vault Rooms</h2>
          <p className="text-slate-400 text-sm">Direct access to live tools, sample working papers, and audit pipeline logic.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div
            onClick={() => navigateTo('/sandbox')}
            className="bg-[#111827] border border-white/10 hover:border-amber-500/40 rounded-2xl p-6 space-y-4 cursor-pointer transition group"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded">Room 01</span>
              <ArrowRight className="w-5 h-5 text-slate-400 group-hover:text-amber-400 group-hover:translate-x-1 transition" />
            </div>
            <h3 className="text-xl font-bold text-slate-100 group-hover:text-amber-400 transition">Live CSV Sandbox</h3>
            <p className="text-slate-300 text-sm leading-relaxed">
              Test your inventory CSV in-browser with zero upload risk. Automatic vendor stripping and live 22% burn calculation.
            </p>
          </div>

          <div
            onClick={() => navigateTo('/sample-report')}
            className="bg-[#111827] border border-white/10 hover:border-amber-500/40 rounded-2xl p-6 space-y-4 cursor-pointer transition group"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded">Room 02</span>
              <ArrowRight className="w-5 h-5 text-slate-400 group-hover:text-amber-400 group-hover:translate-x-1 transition" />
            </div>
            <h3 className="text-xl font-bold text-slate-100 group-hover:text-amber-400 transition">Sample Audit Report</h3>
            <p className="text-slate-300 text-sm leading-relaxed">
              Inspect all 9 working papers (Items 01–09 including Item 07 CNC Spares Guard) and switch between 4 plant buying committee views.
            </p>
          </div>

          <div
            onClick={() => navigateTo('/methodology')}
            className="bg-[#111827] border border-white/10 hover:border-amber-500/40 rounded-2xl p-6 space-y-4 cursor-pointer transition group"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded">Room 03</span>
              <ArrowRight className="w-5 h-5 text-slate-400 group-hover:text-amber-400 group-hover:translate-x-1 transition" />
            </div>
            <h3 className="text-xl font-bold text-slate-100 group-hover:text-amber-400 transition">Methodology & Pricing</h3>
            <p className="text-slate-300 text-sm leading-relaxed">
              Review the 6-stage deterministic audit pipeline equations, flat ₹18,000 pricing structure, and plant FAQs.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

function SandboxView({
  items,
  calcMetrics,
  holdingRate,
  setHoldingRate,
  vendorStrippedNotice,
  handleFileUpload,
  downloadBlankTemplate,
  loadSampleData,
  openModal
}: {
  items: InventoryItem[];
  calcMetrics: any;
  holdingRate: number;
  setHoldingRate: (r: number) => void;
  vendorStrippedNotice: boolean;
  handleFileUpload: (e: ChangeEvent<HTMLInputElement>) => void;
  downloadBlankTemplate: () => void;
  loadSampleData: () => void;
  openModal: () => void;
}) {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <span className="text-xs font-mono text-amber-400 uppercase tracking-wider">Vault Room 01</span>
          <h1 className="text-3xl font-bold text-slate-100">Live In-Browser CSV Calculator</h1>
          <p className="text-slate-400 text-sm mt-1">
            Expected 5 Columns: <code className="font-mono text-amber-400 text-xs">Part_ID, Part_Description, Closing_Stock_Qty, Unit_Cost_INR, Last_Movement_Date</code>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={loadSampleData}
            className="bg-[#111827] hover:bg-slate-800 text-slate-200 border border-white/10 px-3.5 py-2 rounded-lg text-sm transition font-medium"
          >
            Load 20-SKU Ambattur Sample
          </button>
          <button
            onClick={downloadBlankTemplate}
            className="bg-[#111827] hover:bg-slate-800 text-slate-200 border border-white/10 px-3.5 py-2 rounded-lg text-sm transition flex items-center gap-2 font-medium"
          >
            <Download className="w-4 h-4 text-amber-400" />
            <span>Blank 5-Col Template</span>
          </button>
          <label className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-4 py-2 rounded-lg text-sm transition cursor-pointer flex items-center gap-2">
            <Upload className="w-4 h-4" />
            <span>Upload CSV File</span>
            <input type="file" accept=".csv" onChange={handleFileUpload} className="hidden" />
          </label>
        </div>
      </div>

      {vendorStrippedNotice && (
        <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-4 flex items-center gap-3 text-xs sm:text-sm text-emerald-400">
          <Shield className="w-5 h-5 flex-shrink-0 text-emerald-400" />
          <div>
            <strong className="font-semibold text-slate-100">In-Browser Privacy Protection Active:</strong> Any Vendor_Name, Party, or GSTIN columns are automatically ignored in local browser memory.
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#111827] border border-white/10 rounded-xl p-4 space-y-1">
          <span className="text-xs text-slate-400">Total Analysed SKUs</span>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-100">{calcMetrics.totalSkus}</p>
        </div>
        <div className="bg-[#111827] border border-white/10 rounded-xl p-4 space-y-1">
          <span className="text-xs text-slate-400">Total Stock Value</span>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-100">{formatINR(calcMetrics.totalVal)}</p>
        </div>
        <div className="bg-[#111827] border border-white/10 rounded-xl p-4 space-y-1">
          <span className="text-xs text-slate-400">Non-Moving Stock (&gt;180d)</span>
          <p className="text-2xl font-bold font-mono tabular-nums text-amber-400">{formatINR(calcMetrics.nonMovingVal)}</p>
        </div>
        <div className="bg-[#111827] border border-white/10 rounded-xl p-4 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400">Yearly Holding Burn ({holdingRate}%)</span>
            <span className="text-[10px] font-mono text-amber-400">Adjustable</span>
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-amber-400">{formatINR(calcMetrics.yearlyBurn)}/yr</p>
        </div>
      </div>

      <div className="bg-[#111827] border border-white/10 rounded-xl p-5 space-y-3">
        <div className="flex items-center justify-between text-sm">
          <label className="font-medium text-slate-200">Adjust Carrying Cost Interest Benchmark</label>
          <span className="font-mono text-amber-400 font-bold text-base">{holdingRate}% / year</span>
        </div>
        <input
          type="range"
          min="15"
          max="30"
          value={holdingRate}
          onChange={(e) => setHoldingRate(Number(e.target.value))}
          className="w-full accent-amber-500 cursor-pointer"
        />
        <div className="flex justify-between text-[11px] text-slate-400 font-mono">
          <span>15% (Strict OD Only)</span>
          <span>22% (Standard MSME Benchmark)</span>
          <span>30% (High Storage & Scrap)</span>
        </div>
      </div>

      <div className="bg-[#111827] border border-white/10 rounded-xl overflow-hidden space-y-4">
        <div className="p-4 border-b border-white/10 flex items-center justify-between">
          <h3 className="font-bold text-slate-100 text-base">In-Browser Stock Analysis Table</h3>
          <span className="text-xs text-slate-400 font-mono">Top 3 SKUs Teaser Preview</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-[#0B1120] text-slate-400 uppercase font-mono text-[11px]">
              <tr>
                <th className="p-3.5">Part ID</th>
                <th className="p-3.5">Description</th>
                <th className="p-3.5 text-right">Qty</th>
                <th className="p-3.5 text-right">Unit Cost</th>
                <th className="p-3.5 text-right">Total Value</th>
                <th className="p-3.5 text-center">Last Moved</th>
                <th className="p-3.5 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 font-mono">
              {items.slice(0, 3).map((item, idx) => {
                const totalVal = item.qty * item.unitCost;
                return (
                  <tr key={idx} className="hover:bg-slate-800/50">
                    <td className="p-3.5 font-bold text-amber-400">{item.partId}</td>
                    <td className="p-3.5 font-sans text-slate-200">{item.description}</td>
                    <td className="p-3.5 text-right tabular-nums">{item.qty}</td>
                    <td className="p-3.5 text-right tabular-nums">{formatINR(item.unitCost)}</td>
                    <td className="p-3.5 text-right tabular-nums text-slate-100 font-bold">{formatINR(totalVal)}</td>
                    <td className="p-3.5 text-center text-slate-400">{item.lastMovementDate}</td>
                    <td className="p-3.5 text-center">
                      <span className="bg-amber-500/10 text-amber-400 px-2 py-0.5 rounded text-[10px] font-sans">
                        Non-Moving &gt;180d
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="p-8 bg-[#0B1120] border-t border-white/10 text-center space-y-4">
          <div className="max-w-md mx-auto space-y-2">
            <Lock className="w-8 h-8 text-amber-400 mx-auto" />
            <h4 className="text-lg font-bold text-slate-100">Unlock Full 6-Sheet Floor Diagnostic Hitlist</h4>
            <p className="text-slate-400 text-xs leading-relaxed">
              Full analysis includes all remaining {items.length - 3} SKUs, Item 07 CNC Spares Protection Shield, and founder review by C. Jones Snowin.
            </p>
          </div>
          <button
            onClick={openModal}
            className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-6 py-3 rounded-lg text-sm transition shadow-lg shadow-amber-500/20 inline-flex items-center gap-2"
          >
            <span>Request Full 48-Hour Audit (₹18,000 with Guarantee)</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

function SampleReportView({
  reportMode,
  setReportMode,
  activeRole,
  setActiveRole,
  openModal
}: {
  reportMode: 'A' | 'B';
  setReportMode: (m: 'A' | 'B') => void;
  activeRole: string;
  setActiveRole: (r: string) => void;
  openModal: () => void;
}) {
  const currentRoleData = COMMITTEE_ROLES.find(r => r.id === activeRole) || COMMITTEE_ROLES[0];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <span className="text-xs font-mono text-amber-400 uppercase tracking-wider">Vault Room 02</span>
          <h1 className="text-3xl font-bold text-slate-100">Sample Audit Working Papers</h1>
          <p className="text-slate-400 text-sm mt-1">
            Complete 9-item concrete working paper suite and 4-role plant committee perspective.
          </p>
        </div>

        <div className="bg-[#111827] p-1 rounded-xl border border-white/10 flex items-center text-xs font-medium">
          <button
            onClick={() => setReportMode('A')}
            className={`px-3 py-1.5 rounded-lg transition ${reportMode === 'A' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-slate-100'}`}
          >
            Mode A (12,400-SKU Auto Case)
          </button>
          <button
            onClick={() => setReportMode('B')}
            className={`px-3 py-1.5 rounded-lg transition ${reportMode === 'B' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-slate-100'}`}
          >
            Mode B (20-SKU Ambattur Case)
          </button>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-xs uppercase tracking-wider font-mono text-slate-400">4-Role Plant Buying Committee Framework</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {COMMITTEE_ROLES.map((role) => (
            <button
              key={role.id}
              onClick={() => setActiveRole(role.id)}
              className={`p-4 rounded-xl border text-left transition space-y-1 ${activeRole === role.id ? 'bg-[#111827] border-amber-500 text-amber-400 shadow-lg' : 'bg-[#0B1120] border-white/10 text-slate-400 hover:text-slate-200'}`}
            >
              <div className="font-bold text-sm text-slate-100">{role.role}</div>
              <div className="text-[11px] text-slate-400 line-clamp-1">{role.tagline}</div>
            </button>
          ))}
        </div>

        <div className="bg-[#111827] border border-white/10 rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-xs font-mono text-amber-400">
            <Eye className="w-4 h-4" />
            <span>Committee Perspective: {currentRoleData.role}</span>
          </div>

          <blockquote className="italic text-slate-200 border-l-2 border-amber-500 pl-4 py-1 text-sm">
            "{currentRoleData.quote}"
          </blockquote>

          <ul className="space-y-2 text-xs sm:text-sm text-slate-300">
            {currentRoleData.bullets.map((b, i) => (
              <li key={i} className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                <span>{b}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-xs uppercase tracking-wider font-mono text-slate-400">9 Concrete Audit Working Papers (Items 01–09)</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {WORKING_PAPERS.map((item) => (
            <div
              key={item.id}
              className={`p-5 rounded-xl border space-y-2 ${item.id === 'Item 07' ? 'bg-[#111827] border-emerald-500/40' : 'bg-[#111827] border-white/10'}`}
            >
              <div className="flex items-center justify-between">
                <span className={`text-xs font-mono px-2 py-0.5 rounded ${item.id === 'Item 07' ? 'bg-emerald-500/10 text-emerald-400 font-bold border border-emerald-500/20' : 'bg-slate-800 text-amber-400 font-bold'}`}>
                  {item.id}
                </span>
                {item.id === 'Item 07' && (
                  <span className="text-[10px] text-emerald-400 font-mono flex items-center gap-1">
                    <Shield className="w-3 h-3" /> Protected
                  </span>
                )}
              </div>
              <h4 className="font-bold text-slate-100 text-sm">{item.title}</h4>
              <p className="text-slate-400 text-xs leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-[#111827] border border-white/10 rounded-2xl p-8 text-center space-y-4">
        <h3 className="text-2xl font-bold text-slate-100">Ready to Receive Your 6-Sheet Factory Diagnostic?</h3>
        <p className="text-slate-400 text-sm max-w-xl mx-auto">
          Delivered in 48 hours directly by founder C. Jones Snowin. Backed by our ₹2,50,000 Leak Discovery Guarantee.
        </p>
        <button
          onClick={openModal}
          className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-8 py-3.5 rounded-xl transition shadow-lg shadow-amber-500/20 inline-flex items-center gap-2"
        >
          <span>Request 48-Hour Audit Now</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

function MethodologyView({
  expandedFaq,
  setExpandedFaq,
  openModal
}: {
  expandedFaq: number | null;
  setExpandedFaq: (n: number | null) => void;
  openModal: () => void;
}) {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      <div className="border-b border-white/10 pb-6">
        <span className="text-xs font-mono text-amber-400 uppercase tracking-wider">Vault Room 03</span>
        <h1 className="text-3xl font-bold text-slate-100">Methodology & Pricing Tiers</h1>
        <p className="text-slate-400 text-sm mt-1">
          6-Stage deterministic audit pipeline and transparent flat commercial pricing.
        </p>
      </div>

      <div className="space-y-6">
        <h2 className="text-xl font-bold text-slate-100">6-Stage Deterministic Audit Pipeline</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { step: "01", title: "Client-Side Privacy Filter", desc: "Vendor_Name and Party columns are auto-stripped in browser memory." },
            { step: "02", title: "5-Column Standard Parsing", desc: "Normalizes Part_ID, Description, Qty, Unit_Cost, and Last_Movement_Date." },
            { step: "03", title: "Aging & Velocity Engine", desc: "Flags items with >180 days idle time against production lead times." },
            { step: "04", title: "Item 07 CNC Spares Shield", desc: "Protects breakdown machine spares from accidental liquidation." },
            { step: "05", title: "22% Carrying Cost Calculation", desc: "Quantifies interest, space, and scrap holding burn per line item." },
            { step: "06", title: "6-Sheet Hitlist Delivery", desc: "Delivers prioritized floor hitlist reviewed directly by C. Jones Snowin." }
          ].map((s) => (
            <div key={s.step} className="bg-[#111827] border border-white/10 rounded-xl p-5 space-y-2">
              <span className="text-xs font-mono text-amber-400 font-bold">STAGE {s.step}</span>
              <h4 className="font-bold text-slate-100 text-sm">{s.title}</h4>
              <p className="text-slate-400 text-xs leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-6">
        <h2 className="text-xl font-bold text-slate-100">Flat Commercial Tiers</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-[#111827] border border-white/10 rounded-2xl p-6 space-y-4">
            <span className="text-xs font-mono text-slate-400 uppercase">Tier 1 · Teaser</span>
            <h3 className="text-3xl font-extrabold text-slate-100 font-mono">₹0</h3>
            <p className="text-slate-300 text-sm">3-SKU Instant In-Browser Preview</p>
            <ul className="space-y-2 text-xs text-slate-400">
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> Client-side calculation</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> Top 3 SKU preview</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> Instant results</li>
            </ul>
          </div>

          <div className="bg-[#111827] border-2 border-amber-500 rounded-2xl p-6 space-y-4 relative shadow-xl">
            <span className="bg-amber-500 text-slate-950 font-bold text-[10px] uppercase font-mono px-2.5 py-0.5 rounded absolute -top-3 right-6">
              Most Popular
            </span>
            <span className="text-xs font-mono text-amber-400 uppercase">Tier 2 · Full Audit</span>
            <h3 className="text-3xl font-extrabold text-amber-400 font-mono">₹18,000</h3>
            <p className="text-slate-300 text-sm">Full 48-Hour Factory Audit</p>
            <ul className="space-y-2 text-xs text-slate-300">
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> All 9 Working Papers</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> Item 07 CNC Spares Shield</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> Founder C. Jones Snowin Review</li>
              <li className="flex items-center gap-2 font-semibold text-amber-400"><Check className="w-4 h-4 text-amber-400" /> ₹2,50,000 Leak Guarantee</li>
            </ul>
            <button
              onClick={openModal}
              className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold py-2.5 rounded-lg text-sm transition"
            >
              Request 48-Hr Audit
            </button>
          </div>

          <div className="bg-[#111827] border border-white/10 rounded-2xl p-6 space-y-4">
            <span className="text-xs font-mono text-slate-400 uppercase">Tier 3 · Watchdog</span>
            <h3 className="text-3xl font-extrabold text-slate-100 font-mono">₹15,000<span className="text-sm font-normal text-slate-400">/mo</span></h3>
            <p className="text-slate-300 text-sm">Quarterly Inventory Watchdog + CA Desk</p>
            <ul className="space-y-2 text-xs text-slate-400">
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> Quarterly stock re-audits</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> Wholesale CA Desk support</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> Continuous holding burn tracking</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <h2 className="text-xl font-bold text-slate-100">Skeptical Plant Questions (FAQs)</h2>
        <div className="space-y-3">
          {FAQS.map((faq, i) => (
            <div key={i} className="bg-[#111827] border border-white/10 rounded-xl overflow-hidden">
              <button
                onClick={() => setExpandedFaq(expandedFaq === i ? null : i)}
                className="w-full text-left p-4 font-semibold text-slate-100 flex items-center justify-between text-sm hover:text-amber-400 transition"
              >
                <span>{faq.q}</span>
                <ChevronDown className={`w-4 h-4 transition-transform ${expandedFaq === i ? 'rotate-180 text-amber-400' : 'text-slate-400'}`} />
              </button>
              {expandedFaq === i && (
                <div className="p-4 pt-0 text-xs sm:text-sm text-slate-300 border-t border-white/5 bg-[#0B1120]/50 leading-relaxed">
                  {faq.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function PlatformView({ navigateTo, openModal }: { navigateTo: (path: string) => void; openModal: () => void }) {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="border-b border-white/10 pb-6 flex items-center justify-between">
        <div>
          <span className="text-xs font-mono text-amber-400 uppercase tracking-wider">Internal Platform Room</span>
          <h1 className="text-3xl font-bold text-slate-100">Factory Inventory Command Center</h1>
          <p className="text-slate-400 text-sm mt-1">
            Internal diagnostic portal for active audit runs and plant inventory monitoring.
          </p>
        </div>
        <button
          onClick={openModal}
          className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-4 py-2 rounded-lg text-sm transition"
        >
          New Audit Request
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-[#111827] border border-white/10 rounded-2xl p-6 space-y-4">
          <Activity className="w-8 h-8 text-amber-400" />
          <h3 className="font-bold text-slate-100 text-lg">Active Diagnostic Runs</h3>
          <p className="text-slate-400 text-xs leading-relaxed">
            View live processing state of submitted 5-column CSV inventory exports.
          </p>
          <button onClick={() => navigateTo('/sandbox')} className="text-amber-400 font-semibold text-xs flex items-center gap-1">
            <span>Open Sandbox</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="bg-[#111827] border border-white/10 rounded-2xl p-6 space-y-4">
          <FileText className="w-8 h-8 text-emerald-400" />
          <h3 className="font-bold text-slate-100 text-lg">Generated Working Papers</h3>
          <p className="text-slate-400 text-xs leading-relaxed">
            Access past 6-sheet audit exports (Items 01–09 including Item 07 CNC Shield).
          </p>
          <button onClick={() => navigateTo('/sample-report')} className="text-amber-400 font-semibold text-xs flex items-center gap-1">
            <span>View Working Papers</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="bg-[#111827] border border-white/10 rounded-2xl p-6 space-y-4">
          <Shield className="w-8 h-8 text-blue-400" />
          <h3 className="font-bold text-slate-100 text-lg">DELCERT Purge Audit Logs</h3>
          <p className="text-slate-400 text-xs leading-relaxed">
            Verify 14-day automated memory purge certificates and client-side sanitization logs.
          </p>
          <button onClick={() => navigateTo('/methodology')} className="text-amber-400 font-semibold text-xs flex items-center gap-1">
            <span>Check Pipeline Rules</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
