// Production App
import { useState, useEffect, useMemo, type FormEvent, type ChangeEvent } from "react";

type RoomId = "home" | "sandbox" | "sample" | "methodology";
type SampleMode = "modeA" | "modeB";
type HitlistFilter = "all" | "action" | "spares";

interface ParsedSku {
  partId: string;
  desc: string;
  qty: number;
  cost: number;
  bookValue: number;
  daysIdle: number;import { useState, useEffect, useimport { useState, useEffect, useMemo, type FormEvent, type ChangeEvent } from "react";
import { processUploadedErpFile, exportSixSheetDossier, type AuditSessionResult, type ParsedSku } from "./utils/auditEngine";

type RoomId = "home" | "sandbox" | "sample" | "methodology";
type SampleMode = "modeA" | "modeB";
type HitlistFilter = "all" | "action" | "spares";

const AMBATTUR_20_CSV = `Part_ID,Part_Description,Closing_Stock_Qty,Unit_Cost_INR,Last_Movement_Date,Vendor_Name
PRG-4402-SS,CNC Machined Flange Housing SS316,185,4200,2025-11-10,Sri Lakshmi Precision Works
HSG-910-ALU,Die-Cast Gearbox Cover Housing,220,1900,2026-03-04,Apex Die Castings Pvt Ltd
SHF-208-EN24,Hardened Spline Drive Shaft EN24,95,3400,2025-09-18,Coimbatore Forgings Ltd
MTR-1.5KW-IE3,3-Phase Foot Mounted Motor 1.5kW,18,14800,2025-10-05,CG Power Industrial
BRG-6205-2RS,Deep Groove Ball Bearing 6205 2RS,450,380,2024-04-12,SKF Bearings India
VFD-0.75KW-A,Variable Frequency Drive 0.75kW,12,18500,2024-01-15,Schneider Electric
VAL-3IN-GATE,Cast Iron Gate Valve 3 Inch,65,4600,2025-06-22,Leader Valves India
PLC-CPU-1200,Programmable Logic Controller CPU,8,34500,2023-11-05,Siemens India
SEN-PROX-M18,Inductive Proximity Sensor M18,140,1250,2026-01-30,Pepperl+Fuchs India
PMP-SUB-5HP,Submersible Dewatering Pump 5HP,14,28900,2024-08-19,KSB Pumps India
SEAL-MECH-45,Mechanical Shaft Seal 45mm,85,2100,2024-02-28,EagleBurgmann India
GBX-HEL-401,Helical Gear Reducer 40:1 Ratio,6,62000,2023-08-14,Elecon Engineering
FLT-HYD-10M,Hydraulic Return Line Filter 10u,90,1650,2025-12-01,Hydac India
COU-JAW-95,Flexible Jaw Coupling Size 95,110,1450,2026-02-14,Rathi Transmissions
THY-SCR-120,Phase Control Thyristor 1200V,32,4800,2023-05-20,BHEL India
CYL-HYD-80,Hydraulic Cylinder 80mm Bore,10,24500,2024-07-11,UT Limited
SOL-VAL-24V,Directional Solenoid Valve 24VDC,42,3900,2024-03-19,Festo India
SCR-BAL-3210,Precision Ground Ball Screw 3210,15,41000,2023-10-10,THK India
RLY-SSR-40A,Solid State Relay 40A 480V,75,1850,2025-08-04,Omron India
CNT-3P-40A,3-Pole Power Contactor 40A,50,2300,2025-04-18,ABB India`;

export const AMBATTUR_20_SKUS: ParsedSku[] = [
  { partId: "PRG-4402-SS", desc: "CNC Machined Flange Housing SS316", qty: 185, cost: 4200, bookValue: 777000, daysIdle: 374, annualBurn: 170940, isProtectedSpare: false, bracket: ">365d Dead Stock" },
  { partId: "HSG-910-ALU", desc: "Die-Cast Gearbox Cover Housing", qty: 220, cost: 1900, bookValue: 418000, daysIdle: 260, annualBurn: 91960, isProtectedSpare: false, bracket: "181-365d Non-Moving" },
  { partId: "SHF-208-EN24", desc: "Hardened Spline Drive Shaft EN24", qty: 95, cost: 3400, bookValue: 323000, daysIdle: 427, annualBurn: 71060, isProtectedSpare: false, bracket: ">365d Dead Stock" },
  { partId: "MTR-1.5KW-IE3", desc: "3-Phase Foot Mounted Motor 1.5kW", qty: 18, cost: 14800, bookValue: 266400, daysIdle: 410, annualBurn: 58608, isProtectedSpare: false, bracket: ">365d Dead Stock" },
  { partId: "BRG-6205-2RS", desc: "Deep Groove Ball Bearing 6205 2RS", qty: 450, cost: 380, bookValue: 171000, daysIdle: 951, annualBurn: 37620, isProtectedSpare: true, bracket: ">365d Dead Stock" },
  { partId: "VFD-0.75KW-A", desc: "Variable Frequency Drive 0.75kW", qty: 12, cost: 18500, bookValue: 222000, daysIdle: 1039, annualBurn: 48840, isProtectedSpare: true, bracket: ">365d Dead Stock" },
  { partId: "VAL-3IN-GATE", desc: "Cast Iron Gate Valve 3 Inch", qty: 65, cost: 4600, bookValue: 299000, daysIdle: 515, annualBurn: 65780, isProtectedSpare: false, bracket: ">365d Dead Stock" },
  { partId: "PLC-CPU-1200", desc: "Programmable Logic Controller CPU", qty: 8, cost: 34500, bookValue: 276000, daysIdle: 1110, annualBurn: 60720, isProtectedSpare: true, bracket: ">365d Dead Stock" },
  { partId: "SEN-PROX-M18", desc: "Inductive Proximity Sensor M18", qty: 140, cost: 1250, bookValue: 175000, daysIdle: 293, annualBurn: 38500, isProtectedSpare: true, bracket: "181-365d Non-Moving" },
  { partId: "PMP-SUB-5HP", desc: "Submersible Dewatering Pump 5HP", qty: 14, cost: 28900, bookValue: 404600, daysIdle: 822, annualBurn: 89012, isProtectedSpare: false, bracket: ">365d Dead Stock" },
  { partId: "SEAL-MECH-45", desc: "Mechanical Shaft Seal 45mm", qty: 85, cost: 2100, bookValue: 178500, daysIdle: 995, annualBurn: 39270, isProtectedSpare: true, bracket: ">365d Dead Stock" },
  { partId: "GBX-HEL-401", desc: "Helical Gear Reducer 40:1 Ratio", qty: 6, cost: 62000, bookValue: 372000, daysIdle: 1193, annualBurn: 81840, isProtectedSpare: false, bracket: ">365d Dead Stock" },
  { partId: "FLT-HYD-10M", desc: "Hydraulic Return Line Filter 10u", qty: 90, cost: 1650, bookValue: 148500, daysIdle: 353, annualBurn: 32670, isProtectedSpare: false, bracket: "181-365d Non-Moving" },
  { partId: "COU-JAW-95", desc: "Flexible Jaw Coupling Size 95", qty: 110, cost: 1450, bookValue: 159500, daysIdle: 278, annualBurn: 35090, isProtectedSpare: false, bracket: "181-365d Non-Moving" },
  { partId: "THY-SCR-120", desc: "Phase Control Thyristor 1200V", qty: 32, cost: 4800, bookValue: 153600, daysIdle: 1279, annualBurn: 33792, isProtectedSpare: true, bracket: ">365d Dead Stock" },
  { partId: "CYL-HYD-80", desc: "Hydraulic Cylinder 80mm Bore", qty: 10, cost: 24500, bookValue: 245000, daysIdle: 861, annualBurn: 53900, isProtectedSpare: false, bracket: ">365d Dead Stock" },
  { partId: "SOL-VAL-24V", desc: "Directional Solenoid Valve 24VDC", qty: 42, cost: 3900, bookValue: 163800, daysIdle: 974, annualBurn: 36036, isProtectedSpare: true, bracket: ">365d Dead Stock" },
  { partId: "SCR-BAL-3210", desc: "Precision Ground Ball Screw 3210", qty: 15, cost: 41000, bookValue: 615000, daysIdle: 1136, annualBurn: 135300, isProtectedSpare: true, bracket: ">365d Dead Stock" },
  { partId: "RLY-SSR-40A", desc: "Solid State Relay 40A 480V", qty: 75, cost: 1850, bookValue: 138750, daysIdle: 472, annualBurn: 30525, isProtectedSpare: true, bracket: ">365d Dead Stock" },
  { partId: "CNT-3P-40A", desc: "3-Pole Power Contactor 40A", qty: 50, cost: 2300, bookValue: 115000, daysIdle: 580, annualBurn: 25300, isProtectedSpare: true, bracket: ">365d Dead Stock" }
];

export default function App() {
  const [activeRoom, setActiveRoom] = useState<RoomId>("home");
  const [sandboxData, setSandboxData] = useState<ParsedSku[]>(AMBATTUR_20_SKUS);
  const [realSha256Hash, setRealSha256Hash] = useState<string>("");
  const [strippedColumns, setStrippedColumns] = useState<string[]>([]);
  const [auditResult, setAuditResult] = useState<AuditSessionResult | null>(null);
  const [customWhitelistText, setCustomWhitelistText] = useState<string>("");

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const whitelist = customWhitelistText.split(",").map(s => s.trim()).filter(Boolean);
    const result = await processUploadedErpFile(file, whitelist);
    setAuditResult(result);
    setSandboxData(result.skus);
    setRealSha256Hash(result.realSha256Hash);
    setStrippedColumns(result.strippedColumns);
  };

  const handleExportDossier = () => {
    if (auditResult) {
      exportSixSheetDossier(auditResult, "Uploaded Audit Plant");
    } else {
      exportSixSheetDossier({ skus: sandboxData, realSha256Hash, strippedColumns }, "Ambattur Plant 20");
    }
  };

  const totalValuation = useMemo(() => sandboxData.reduce((acc, item) => acc + item.bookValue, 0), [sandboxData]);
  const totalAnnualBurn = useMemo(() => sandboxData.reduce((acc, item) => acc + item.annualBurn, 0), [sandboxData]);

  return (
    <div style={{ fontFamily: "system-ui, sans-serif", padding: "24px", backgroundColor: "#0f172a", color: "#f8fafc", minHeight: "100vh" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px", borderBottom: "1px solid #334155", paddingBottom: "16px" }}>
        <div>
          <h1 style={{ margin: 0, color: "#38bdf8", fontSize: "24px" }}>Operationalyst-7</h1>
          <p style={{ margin: "4px 0 0 0", color: "#94a3b8", fontSize: "14px" }}>Live Industrial ERP Audit Engine & Inventory Capital Recovery</p>
        </div>
        <nav style={{ display: "flex", gap: "12px" }}>
          <button onClick={() => setActiveRoom("home")} style={{ padding: "8px 16px", borderRadius: "6px", border: "none", backgroundColor: activeRoom === "home" ? "#0284c7" : "#1e293b", color: "#fff", cursor: "pointer" }}>Home</button>
          <button onClick={() => setActiveRoom("sandbox")} style={{ padding: "8px 16px", borderRadius: "6px", border: "none", backgroundColor: activeRoom === "sandbox" ? "#0284c7" : "#1e293b", color: "#fff", cursor: "pointer" }}>/sandbox</button>
          <button onClick={() => setActiveRoom("sample")} style={{ padding: "8px 16px", borderRadius: "6px", border: "none", backgroundColor: activeRoom === "sample" ? "#0284c7" : "#1e293b", color: "#fff", cursor: "pointer" }}>Sample Audit</button>
          <button onClick={() => setActiveRoom("methodology")} style={{ padding: "8px 16px", borderRadius: "6px", border: "none", backgroundColor: activeRoom === "methodology" ? "#0284c7" : "#1e293b", color: "#fff", cursor: "pointer" }}>Methodology</button>
        </nav>
      </header>

      {activeRoom === "sandbox" && (
        <main>
          <div style={{ backgroundColor: "#1e293b", padding: "20px", borderRadius: "8px", marginBottom: "24px" }}>
            <h2>Live Audit Engine Sandbox</h2>
            <div style={{ display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap", marginBottom: "16px" }}>
              <label style={{ cursor: "pointer", backgroundColor: "#0284c7", color: "#fff", padding: "10px 18px", borderRadius: "6px", fontWeight: 600 }}>
                Upload Live ERP CSV / XLSX
                <input type="file" accept=".csv,.xlsx,.xls" onChange={handleFileUpload} style={{ display: "none" }} />
              </label>
              <button onClick={handleExportDossier} style={{ backgroundColor: "#10b981", color: "#fff", padding: "10px 18px", borderRadius: "6px", border: "none", cursor: "pointer", fontWeight: 600 }}>
                Download 6-Sheet Dossier (.xlsx)
              </button>
              <button onClick={() => setSandboxData(AMBATTUR_20_SKUS)} style={{ backgroundColor: "#475569", color: "#fff", padding: "10px 18px", borderRadius: "6px", border: "none", cursor: "pointer" }}>
                Load Ambattur 20 Preset
              </button>
            </div>

            {realSha256Hash && (
              <div style={{ backgroundColor: "#0f172a", padding: "12px", borderRadius: "6px", marginBottom: "12px", fontSize: "14px" }}>
                <strong>DELCERT Cryptographic SHA-256 Hash:</strong> <code style={{ color: "#38bdf8" }}>{realSha256Hash}</code>
              </div>
            )}

            {strippedColumns.length > 0 && (
              <div style={{ backgroundColor: "#7f1d1d", color: "#fca5a5", padding: "12px", borderRadius: "6px", marginBottom: "12px", fontSize: "14px" }}>
                <strong>Stripped PII Columns:</strong> {strippedColumns.join(", ")}
              </div>
            )}

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "16px", marginTop: "16px" }}>
              <div style={{ backgroundColor: "#0f172a", padding: "16px", borderRadius: "6px" }}>
                <span style={{ color: "#94a3b8", fontSize: "12px" }}>TOTAL AUDITED VALUATION</span>
                <h3 style={{ margin: "4px 0 0 0", color: "#f8fafc" }}>₹{totalValuation.toLocaleString("en-IN")}</h3>
              </div>
              <div style={{ backgroundColor: "#0f172a", padding: "16px", borderRadius: "6px" }}>
                <span style={{ color: "#94a3b8", fontSize: "12px" }}>ANNUAL CARRYING BURN (22%)</span>
                <h3 style={{ margin: "4px 0 0 0", color: "#ef4444" }}>₹{totalAnnualBurn.toLocaleString("en-IN")}</h3>
              </div>
              <div style={{ backgroundColor: "#0f172a", padding: "16px", borderRadius: "6px" }}>
                <span style={{ color: "#94a3b8", fontSize: "12px" }}>AUDITED SKU COUNT</span>
                <h3 style={{ margin: "4px 0 0 0", color: "#38bdf8" }}>{sandboxData.length}</h3>
              </div>
            </div>
          </div>

          <div style={{ backgroundColor: "#1e293b", padding: "20px", borderRadius: "8px" }}>
            <h3>Audited Inventory Breakdown</h3>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "14px" }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid #334155", color: "#94a3b8" }}>
                    <th style={{ padding: "10px" }}>Part ID</th>
                    <th style={{ padding: "10px" }}>Description</th>
                    <th style={{ padding: "10px" }}>Qty</th>
                    <th style={{ padding: "10px" }}>Cost (INR)</th>
                    <th style={{ padding: "10px" }}>Book Value (INR)</th>
                    <th style={{ padding: "10px" }}>Idle Days</th>
                    <th style={{ padding: "10px" }}>Aging Bracket</th>
                    <th style={{ padding: "10px" }}>Spares Shield</th>
                  </tr>
                </thead>
                <tbody>
                  {sandboxData.map((item, i) => (
                    <tr key={i} style={{ borderBottom: "1px solid #334155" }}>
                      <td style={{ padding: "10px", fontWeight: 600, color: "#38bdf8" }}>{item.partId}</td>
                      <td style={{ padding: "10px" }}>{item.desc}</td>
                      <td style={{ padding: "10px" }}>{item.qty}</td>
                      <td style={{ padding: "10px" }}>₹{item.cost.toLocaleString("en-IN")}</td>
                      <td style={{ padding: "10px" }}>₹{item.bookValue.toLocaleString("en-IN")}</td>
                      <td style={{ padding: "10px" }}>{item.daysIdle}</td>
                      <td style={{ padding: "10px" }}>{item.bracket}</td>
                      <td style={{ padding: "10px" }}>{item.isProtectedSpare ? "🛡️ Protected" : "⚠️ Actionable"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      )}

      {activeRoom !== "sandbox" && (
        <main style={{ backgroundColor: "#1e293b", padding: "24px", borderRadius: "8px" }}>
          <h2>Operationalyst-7 Audit Workspace</h2>
          <p>Switch to <code>/sandbox</code> tab to perform live ERP file uploads, run Web Crypto SHA-256 DELCERT verification, and download 6-sheet audit dossiers.</p>
        </main>
      )}
    </div>
  );
}
Memo, type FormEvent, type ChangeEvent } from "react";
import { processUploadedErpFile, exportSixSheetDossier, type AuditSessionResult, type ParsedSku } from "./utils/auditEngine";

type RoomId = "home" | "sandbox" | "sample" | "methodology";
type SampleMode = "modeA" | "modeB";
type HitlistFilter = "all" | "action" | "spares";

const AMBATTUR_20_CSV = `Part_ID,Part_Description,Closing_Stock_Qty,Unit_Cost_INR,Last_Movement_Date,Vendor_Name
PRG-4402-SS,CNC Machined Flange Housing SS316,185,4200,2025-11-10,Sri Lakshmi Precision Works
HSG-910-ALU,Die-Cast Gearbox Cover Housing,220,1900,2026-03-04,Apex Die Castings Pvt Ltd
SHF-208-EN24,Hardened Spline Drive Shaft EN24,95,3400,2025-09-18,Coimbatore Forgings Ltd
MTR-1.5KW-IE3,3-Phase Foot Mounted Motor 1.5kW,18,14800,2025-10-05,CG Power Industrial
BRG-6205-2RS,Deep Groove Ball Bearing 6205 2RS,450,380,2024-04-12,SKF Bearings India
VFD-0.75KW-A,Variable Frequency Drive 0.75kW,12,18500,2024-01-15,Schneider Electric
VAL-3IN-GATE,Cast Iron Gate Valve 3 Inch,65,4600,2025-06-22,Leader Valves India
PLC-CPU-1200,Programmable Logic Controller CPU,8,34500,2023-11-05,Siemens India
SEN-PROX-M18,Inductive Proximity Sensor M18,140,1250,2026-01-30,Pepperl+Fuchs India
PMP-SUB-5HP,Submersible Dewatering Pump 5HP,14,28900,2024-08-19,KSB Pumps India
SEAL-MECH-45,Mechanical Shaft Seal 45mm,85,2100,2024-02-28,EagleBurgmann India
GBX-HEL-401,Helical Gear Reducer 40:1 Ratio,6,62000,2023-08-14,Elecon Engineering
FLT-HYD-10M,Hydraulic Return Line Filter 10u,90,1650,2025-12-01,Hydac India
COU-JAW-95,Flexible Jaw Coupling Size 95,110,1450,2026-02-14,Rathi Transmissions
THY-SCR-120,Phase Control Thyristor 1200V,32,4800,2023-05-20,BHEL India
CYL-HYD-80,Hydraulic Cylinder 80mm Bore,10,24500,2024-07-11,UT Limited
SOL-VAL-24V,Directional Solenoid Valve 24VDC,42,3900,2024-03-19,Festo India
SCR-BAL-3210,Precision Ground Ball Screw 3210,15,41000,2023-10-10,THK India
RLY-SSR-40A,Solid State Relay 40A 480V,75,1850,2025-08-04,Omron India
CNT-3P-40A,3-Pole Power Contactor 40A,50,2300,2025-04-18,ABB India`;

export const AMBATTUR_20_SKUS: ParsedSku[] = [
  { partId: "PRG-4402-SS", desc: "CNC Machined Flange Housing SS316", qty: 185, cost: 4200, bookValue: 777000, daysIdle: 374, annualBurn: 170940, isProtectedSpare: false, bracket: ">365d Dead Stock" },
  { partId: "HSG-910-ALU", desc: "Die-Cast Gearbox Cover Housing", qty: 220, cost: 1900, bookValue: 418000, daysIdle: 260, annualBurn: 91960, isProtectedSpare: false, bracket: "181-365d Non-Moving" },
  { partId: "SHF-208-EN24", desc: "Hardened Spline Drive Shaft EN24", qty: 95, cost: 3400, bookValue: 323000, daysIdle: 427, annualBurn: 71060, isProtectedSpare: false, bracket: ">365d Dead Stock" },
  { partId: "MTR-1.5KW-IE3", desc: "3-Phase Foot Mounted Motor 1.5kW", qty: 18, cost: 14800, bookValue: 266400, daysIdle: 410, annualBurn: 58608, isProtectedSpare: false, bracket: ">365d Dead Stock" },
  { partId: "BRG-6205-2RS", desc: "Deep Groove Ball Bearing 6205 2RS", qty: 450, cost: 380, bookValue: 171000, daysIdle: 951, annualBurn: 37620, isProtectedSpare: true, bracket: ">365d Dead Stock" },
  { partId: "VFD-0.75KW-A", desc: "Variable Frequency Drive 0.75kW", qty: 12, cost: 18500, bookValue: 222000, daysIdle: 1039, annualBurn: 48840, isProtectedSpare: true, bracket: ">365d Dead Stock" },
  { partId: "VAL-3IN-GATE", desc: "Cast Iron Gate Valve 3 Inch", qty: 65, cost: 4600, bookValue: 299000, daysIdle: 515, annualBurn: 65780, isProtectedSpare: false, bracket: ">365d Dead Stock" },
  { partId: "PLC-CPU-1200", desc: "Programmable Logic Controller CPU", qty: 8, cost: 34500, bookValue: 276000, daysIdle: 1110, annualBurn: 60720, isProtectedSpare: true, bracket: ">365d Dead Stock" },
  { partId: "SEN-PROX-M18", desc: "Inductive Proximity Sensor M18", qty: 140, cost: 1250, bookValue: 175000, daysIdle: 293, annualBurn: 38500, isProtectedSpare: true, bracket: "181-365d Non-Moving" },
  { partId: "PMP-SUB-5HP", desc: "Submersible Dewatering Pump 5HP", qty: 14, cost: 28900, bookValue: 404600, daysIdle: 822, annualBurn: 89012, isProtectedSpare: false, bracket: ">365d Dead Stock" },
  { partId: "SEAL-MECH-45", desc: "Mechanical Shaft Seal 45mm", qty: 85, cost: 2100, bookValue: 178500, daysIdle: 995, annualBurn: 39270, isProtectedSpare: true, bracket: ">365d Dead Stock" },
  { partId: "GBX-HEL-401", desc: "Helical Gear Reducer 40:1 Ratio", qty: 6, cost: 62000, bookValue: 372000, daysIdle: 1193, annualBurn: 81840, isProtectedSpare: false, bracket: ">365d Dead Stock" },
  { partId: "FLT-HYD-10M", desc: "Hydraulic Return Line Filter 10u", qty: 90, cost: 1650, bookValue: 148500, daysIdle: 353, annualBurn: 32670, isProtectedSpare: false, bracket: "181-365d Non-Moving" },
  { partId: "COU-JAW-95", desc: "Flexible Jaw Coupling Size 95", qty: 110, cost: 1450, bookValue: 159500, daysIdle: 278, annualBurn: 35090, isProtectedSpare: false, bracket: "181-365d Non-Moving" },
  { partId: "THY-SCR-120", desc: "Phase Control Thyristor 1200V", qty: 32, cost: 4800, bookValue: 153600, daysIdle: 1279, annualBurn: 33792, isProtectedSpare: true, bracket: ">365d Dead Stock" },
  { partId: "CYL-HYD-80", desc: "Hydraulic Cylinder 80mm Bore", qty: 10, cost: 24500, bookValue: 245000, daysIdle: 861, annualBurn: 53900, isProtectedSpare: false, bracket: ">365d Dead Stock" },
  { partId: "SOL-VAL-24V", desc: "Directional Solenoid Valve 24VDC", qty: 42, cost: 3900, bookValue: 163800, daysIdle: 974, annualBurn: 36036, isProtectedSpare: true, bracket: ">365d Dead Stock" },
  { partId: "SCR-BAL-3210", desc: "Precision Ground Ball Screw 3210", qty: 15, cost: 41000, bookValue: 615000, daysIdle: 1136, annualBurn: 135300, isProtectedSpare: true, bracket: ">365d Dead Stock" },
  { partId: "RLY-SSR-40A", desc: "Solid State Relay 40A 480V", qty: 75, cost: 1850, bookValue: 138750, daysIdle: 472, annualBurn: 30525, isProtectedSpare: true, bracket: ">365d Dead Stock" },
  { partId: "CNT-3P-40A", desc: "3-Pole Power Contactor 40A", qty: 50, cost: 2300, bookValue: 115000, daysIdle: 580, annualBurn: 25300, isProtectedSpare: true, bracket: ">365d Dead Stock" }
];

export default function App() {
  const [activeRoom, setActiveRoom] = useState<RoomId>("home");
  const [sandboxData, setSandboxData] = useState<ParsedSku[]>(AMBATTUR_20_SKUS);
  const [realSha256Hash, setRealSha256Hash] = useState<string>("");
  const [strippedColumns, setStrippedColumns] = useState<string[]>([]);
  const [auditResult, setAuditResult] = useState<AuditSessionResult | null>(null);
  const [customWhitelistText, setCustomWhitelistText] = useState<string>("");

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const whitelist = customWhitelistText.split(",").map(s => s.trim()).filter(Boolean);
    const result = await processUploadedErpFile(file, whitelist);
    setAuditResult(result);
    setSandboxData(result.skus);
    setRealSha256Hash(result.realSha256Hash);
    setStrippedColumns(result.strippedColumns);
  };

  const handleExportDossier = () => {
    if (auditResult) {
      exportSixSheetDossier(auditResult, "Uploaded Audit Plant");
    } else {
      exportSixSheetDossier({ skus: sandboxData, realSha256Hash, strippedColumns }, "Ambattur Plant 20");
    }
  };

  const totalValuation = useMemo(() => sandboxData.reduce((acc, item) => acc + item.bookValue, 0), [sandboxData]);
  const totalAnnualBurn = useMemo(() => sandboxData.reduce((acc, item) => acc + item.annualBurn, 0), [sandboxData]);

  return (
    <div style={{ fontFamily: "system-ui, sans-serif", padding: "24px", backgroundColor: "#0f172a", color: "#f8fafc", minHeight: "100vh" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px", borderBottom: "1px solid #334155", paddingBottom: "16px" }}>
        <div>
          <h1 style={{ margin: 0, color: "#38bdf8", fontSize: "24px" }}>Operationalyst-7</h1>
          <p style={{ margin: "4px 0 0 0", color: "#94a3b8", fontSize: "14px" }}>Live Industrial ERP Audit Engine & Inventory Capital Recovery</p>
        </div>
        <nav style={{ display: "flex", gap: "12px" }}>
          <button onClick={() => setActiveRoom("home")} style={{ padding: "8px 16px", borderRadius: "6px", border: "none", backgroundColor: activeRoom === "home" ? "#0284c7" : "#1e293b", color: "#fff", cursor: "pointer" }}>Home</button>
          <button onClick={() => setActiveRoom("sandbox")} style={{ padding: "8px 16px", borderRadius: "6px", border: "none", backgroundColor: activeRoom === "sandbox" ? "#0284c7" : "#1e293b", color: "#fff", cursor: "pointer" }}>/sandbox</button>
          <button onClick={() => setActiveRoom("sample")} style={{ padding: "8px 16px", borderRadius: "6px", border: "none", backgroundColor: activeRoom === "sample" ? "#0284c7" : "#1e293b", color: "#fff", cursor: "pointer" }}>Sample Audit</button>
          <button onClick={() => setActiveRoom("methodology")} style={{ padding: "8px 16px", borderRadius: "6px", border: "none", backgroundColor: activeRoom === "methodology" ? "#0284c7" : "#1e293b", color: "#fff", cursor: "pointer" }}>Methodology</button>
        </nav>
      </header>

      {activeRoom === "sandbox" && (
        <main>
          <div style={{ backgroundColor: "#1e293b", padding: "20px", borderRadius: "8px", marginBottom: "24px" }}>
            <h2>Live Audit Engine Sandbox</h2>
            <div style={{ display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap", marginBottom: "16px" }}>
              <label style={{ cursor: "pointer", backgroundColor: "#0284c7", color: "#fff", padding: "10px 18px", borderRadius: "6px", fontWeight: 600 }}>
                Upload Live ERP CSV / XLSX
                <input type="file" accept=".csv,.xlsx,.xls" onChange={handleFileUpload} style={{ display: "none" }} />
              </label>
              <button onClick={handleExportDossier} style={{ backgroundColor: "#10b981", color: "#fff", padding: "10px 18px", borderRadius: "6px", border: "none", cursor: "pointer", fontWeight: 600 }}>
                Download 6-Sheet Dossier (.xlsx)
              </button>
              <button onClick={() => setSandboxData(AMBATTUR_20_SKUS)} style={{ backgroundColor: "#475569", color: "#fff", padding: "10px 18px", borderRadius: "6px", border: "none", cursor: "pointer" }}>
                Load Ambattur 20 Preset
              </button>
            </div>

            {realSha256Hash && (
              <div style={{ backgroundColor: "#0f172a", padding: "12px", borderRadius: "6px", marginBottom: "12px", fontSize: "14px" }}>
                <strong>DELCERT Cryptographic SHA-256 Hash:</strong> <code style={{ color: "#38bdf8" }}>{realSha256Hash}</code>
              </div>
            )}

            {strippedColumns.length > 0 && (
              <div style={{ backgroundColor: "#7f1d1d", color: "#fca5a5", padding: "12px", borderRadius: "6px", marginBottom: "12px", fontSize: "14px" }}>
                <strong>Stripped PII Columns:</strong> {strippedColumns.join(", ")}
              </div>
            )}

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "16px", marginTop: "16px" }}>
              <div style={{ backgroundColor: "#0f172a", padding: "16px", borderRadius: "6px" }}>
                <span style={{ color: "#94a3b8", fontSize: "12px" }}>TOTAL AUDITED VALUATION</span>
                <h3 style={{ margin: "4px 0 0 0", color: "#f8fafc" }}>₹{totalValuation.toLocaleString("en-IN")}</h3>
              </div>
              <div style={{ backgroundColor: "#0f172a", padding: "16px", borderRadius: "6px" }}>
                <span style={{ color: "#94a3b8", fontSize: "12px" }}>ANNUAL CARRYING BURN (22%)</span>
                <h3 style={{ margin: "4px 0 0 0", color: "#ef4444" }}>₹{totalAnnualBurn.toLocaleString("en-IN")}</h3>
              </div>
              <div style={{ backgroundColor: "#0f172a", padding: "16px", borderRadius: "6px" }}>
                <span style={{ color: "#94a3b8", fontSize: "12px" }}>AUDITED SKU COUNT</span>
                <h3 style={{ margin: "4px 0 0 0", color: "#38bdf8" }}>{sandboxData.length}</h3>
              </div>
            </div>
          </div>

          <div style={{ backgroundColor: "#1e293b", padding: "20px", borderRadius: "8px" }}>
            <h3>Audited Inventory Breakdown</h3>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "14px" }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid #334155", color: "#94a3b8" }}>
                    <th style={{ padding: "10px" }}>Part ID</th>
                    <th style={{ padding: "10px" }}>Description</th>
                    <th style={{ padding: "10px" }}>Qty</th>
                    <th style={{ padding: "10px" }}>Cost (INR)</th>
                    <th style={{ padding: "10px" }}>Book Value (INR)</th>
                    <th style={{ padding: "10px" }}>Idle Days</th>
                    <th style={{ padding: "10px" }}>Aging Bracket</th>
                    <th style={{ padding: "10px" }}>Spares Shield</th>
                  </tr>
                </thead>
                <tbody>
                  {sandboxData.map((item, i) => (
                    <tr key={i} style={{ borderBottom: "1px solid #334155" }}>
                      <td style={{ padding: "10px", fontWeight: 600, color: "#38bdf8" }}>{item.partId}</td>
                      <td style={{ padding: "10px" }}>{item.desc}</td>
                      <td style={{ padding: "10px" }}>{item.qty}</td>
                      <td style={{ padding: "10px" }}>₹{item.cost.toLocaleString("en-IN")}</td>
                      <td style={{ padding: "10px" }}>₹{item.bookValue.toLocaleString("en-IN")}</td>
                      <td style={{ padding: "10px" }}>{item.daysIdle}</td>
                      <td style={{ padding: "10px" }}>{item.bracket}</td>
                      <td style={{ padding: "10px" }}>{item.isProtectedSpare ? "🛡️ Protected" : "⚠️ Actionable"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      )}

      {activeRoom !== "sandbox" && (
        <main style={{ backgroundColor: "#1e293b", padding: "24px", borderRadius: "8px" }}>
          <h2>Operationalyst-7 Audit Workspace</h2>
          <p>Switch to <code>/sandbox</code> tab to perform live ERP file uploads, run Web Crypto SHA-256 DELCERT verification, and download 6-sheet audit dossiers.</p>
        </main>
      )}
    </div>
  );
}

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

const IcebergEmblem = () => (
  <div className="w-9 h-9 rounded-lg bg-gradient-to-b from-[#131E36] to-[#080D1A] border border-white/10 border-t-white/25 flex items-center justify-center shadow-md shrink-0">
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 2.5L18 9.2H6L12 2.5Z" fill="#F8FAFC" />
      <path d="M12 2.5L18 9.2H12V2.5Z" fill="#CBD5E1" />
      <line x1="3" y1="10.8" x2="21" y2="10.8" stroke="#64748B" strokeWidth="1" />
      <path d="M5.5 12.4H18.5L12 21.5L5.5 12.4Z" fill="#F59E0B" />
      <path d="M12 12.4H18.5L12 21.5V12.4Z" fill="#D97706" />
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
    question: "Do supplier names, customer identities, or ERP passwords ever leave our company laptop?",
    answer:
      "Zero ERP logins, zero cloud plugins, and automatic in-browser removal of Vendor Name, Customer Name, and GSTIN columns before submission—retaining only anonymous Part IDs, quantities, unit book costs, and dates.",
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
    <div className="min-h-screen bg-[#050811] text-[#F8FAFC] vault-grid overflow-x-hidden selection:bg-amber-500/30 selection:text-amber-200">
      {/* QUIET STATUTORY TOP BAR */}
      <div className="no-print hidden md:block bg-[#03050B] border-b border-white/[0.06]">
        <div className="max-w-7xl mx-auto px-6 h-8 flex items-center justify-between gap-4 text-[11px] text-slate-400">
          <span className="truncate">
            Snowin Ventures (Chennai) · Udyam MSME: UDYAM-TN-02-0444630 · SAC 998311 (0% GST Bill of Supply)
          </span>
          <span className="font-mono text-slate-300 shrink-0">
            Vendor Names Stripped In-Browser · 14-Day Signed Purge
          </span>
        </div>
      </div>

      {/* CLEAN SINGLE-LINE ARCHITECTURAL HEADER (Zero v7.4, Zero Slashes, Zero Clipping) */}
      <header className="no-print sticky top-0 z-40 bg-[#050811]/90 backdrop-blur-md border-b border-white/[0.08]">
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
                    ? "bg-white/[0.11] text-white border border-white/20 shadow-sm"
                    : "text-slate-300 hover:text-white border border-transparent"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>

          <button
            onClick={() => setAuditModalOpen(true)}
            className="px-4 lg:px-5 py-2 rounded-lg bg-gradient-to-b from-[#FBBF24] via-[#F59E0B] to-[#D97706] hover:brightness-105 text-[#050811] font-bold text-xs lg:text-sm whitespace-nowrap transition-all shadow-[0_0_0_1px_rgba(251,191,36,0.45),0_8px_20px_-6px_rgba(245,158,11,0.35)] shrink-0"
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

      {/* =====================================================================
          ROOM 1: THE CALM "FRONT DOOR" HOMEPAGE
         ===================================================================== */}
      {activeRoom === "home" && (
        <main className="no-print">
          <section className="relative py-16 lg:py-24 border-b border-white/[0.07]">
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "radial-gradient(ellipse 70% 50% at 68% 30%, rgba(30, 58, 138, 0.22), transparent 65%)",
              }}
            />

            <div className="relative max-w-7xl mx-auto px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              {/* 62% LEFT COLUMN */}
              <div className="lg:col-span-7 space-y-6">
                <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-md bg-white/[0.04] border border-white/10 border-t-white/20 text-xs font-medium text-slate-200">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  Read-Only Factory Stock Audit · Tally Prime · SAP · Busy · Excel
                </div>

                <h1 className="text-4xl sm:text-5xl lg:text-[52px] font-extrabold tracking-[-0.03em] text-white leading-[1.1]">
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
                      className="px-6 py-3.5 rounded-lg bg-gradient-to-b from-[#FBBF24] via-[#F59E0B] to-[#D97706] hover:brightness-105 text-[#050811] font-bold text-sm sm:text-base whitespace-nowrap transition-all shadow-[0_0_0_1px_rgba(251,191,36,0.5),0_12px_28px_-6px_rgba(245,158,11,0.38)]"
                    >
                      Request 48-Hr Factory Audit (₹0 Teaser First) →
                    </button>
                    <button
                      onClick={() => navigateRoom("sandbox", "/sandbox")}
                      className="px-5 py-3.5 rounded-lg bg-[#0B1221] hover:bg-white/[0.07] text-white font-semibold text-sm border border-white/15 border-t-white/25 whitespace-nowrap transition-all"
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

              {/* 38% RIGHT COLUMN: DOUBLE-BEZEL RIM-LIT VAULT CARD */}
              <div className="lg:col-span-5">
                <div className="p-1.5 rounded-2xl bg-white/[0.025] border border-white/[0.08]">
                  <div className="rounded-xl bg-gradient-to-b from-[#0D1526] to-[#080D1A] border border-white/[0.09] border-t-white/25 p-6 space-y-5 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.85)]">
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
                      <div className="h-3 w-full rounded-md overflow-hidden flex bg-[#050811] p-0.5 border border-white/10 gap-0.5">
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

                      <div className="p-3.5 rounded-lg bg-[#050811]/80 border border-white/[0.08] flex items-center justify-between">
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
                      <div className="flex items-center justify-between p-2.5 rounded bg-[#050811]/70 border border-white/[0.06]">
                        <div>
                          <span className="font-mono font-semibold text-white">PRG-4402-SS</span>
                          <span className="text-slate-400 ml-2">374d idle · Housing</span>
                        </div>
                        <span className="font-mono font-semibold text-amber-400 tabular-nums">₹7,77,000</span>
                      </div>
                      <div className="flex items-center justify-between p-2.5 rounded bg-[#050811]/70 border border-white/[0.06]">
                        <div>
                          <span className="font-mono font-semibold text-white">BRG-6209-ZZ</span>
                          <span className="text-emerald-300 ml-2">Shielded CNC Spare</span>
                        </div>
                        <span className="font-mono text-slate-300 tabular-nums">Kept Safe</span>
                      </div>
                      <div className="flex items-center justify-between p-2.5 rounded bg-[#050811]/40 border border-white/[0.04] blur-[2.5px] opacity-60 select-none">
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

          {/* SECTION 2: THE 3 CORE EXECUTIVE ANSWERS */}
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
                <div className="rounded-xl bg-gradient-to-b from-[#0D1526] to-[#080D1A] border border-white/10 border-t-white/20 p-7 space-y-4">
                  <div className="text-xs font-mono text-slate-400">01 · THE 22% YEARLY DRAIN</div>
                  <h3 className="text-xl font-bold text-white">Idle Stock Is Quietly Eating Your OD Limit</h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Inventory untouched past 180 days drains roughly <strong className="text-white">22% per year</strong>:
                    11.5% bank CC/OD interest, 4.5% floor & rack space, 2.5% insurance/handling, and 3.5% rust or design
                    obsolescence.
                  </p>
                </div>

                <div className="rounded-xl bg-gradient-to-b from-[#0D1526] to-[#080D1A] border border-white/10 border-t-white/20 p-7 space-y-4">
                  <div className="text-xs font-mono text-slate-400">02 · ₹2,50,000 LEAK GUARANTEE</div>
                  <h3 className="text-xl font-bold text-white">13.8x Minimum Finding—or 100% Refund</h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Inspect a <strong className="text-white">₹0</strong> 3-SKU teaser first. On the{" "}
                    <strong className="text-white">₹18,000</strong> full audit, if we identify less than{" "}
                    <strong className="text-amber-400 font-mono">₹2,50,000</strong> in verifiable stock leaks, your fee
                    is refunded in full.
                  </p>
                </div>

                <div className="rounded-xl bg-gradient-to-b from-[#0D1526] to-[#080D1A] border border-white/10 border-t-white/20 p-7 space-y-4">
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

          {/* SECTION 3: THREE VAULT DOORWAYS */}
          <section className="py-20">
            <div className="max-w-7xl mx-auto px-6 lg:px-8 space-y-10">
              <div className="max-w-2xl">
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                  Step Inside Operationalyst
                </h2>
                <p className="text-slate-300 mt-2">
                  Test your own stock sheet in-browser, read the printable A4 MD brief, or verify our flat MSME pricing.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <button
                  onClick={() => navigateRoom("sandbox", "/sandbox")}
                  className="text-left group rounded-xl bg-gradient-to-b from-[#0D1526] to-[#080D1A] hover:from-[#131F38] hover:to-[#0A1020] border border-white/10 border-t-white/20 p-7 transition-all flex flex-col justify-between space-y-6"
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
                  className="text-left group rounded-xl bg-gradient-to-b from-[#0D1526] to-[#080D1A] hover:from-[#131F38] hover:to-[#0A1020] border border-white/10 border-t-white/20 p-7 transition-all flex flex-col justify-between space-y-6"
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
                  className="text-left group rounded-xl bg-gradient-to-b from-[#0D1526] to-[#080D1A] hover:from-[#131F38] hover:to-[#0A1020] border border-white/10 border-t-white/20 p-7 transition-all flex flex-col justify-between space-y-6"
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

      {/* =====================================================================
          ROOM 2: 5-COLUMN LOCAL CSV SANDBOX
         ===================================================================== */}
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
                className="px-4 py-2.5 rounded-lg bg-gradient-to-b from-[#FBBF24] via-[#F59E0B] to-[#D97706] text-[#050811] font-bold text-xs whitespace-nowrap"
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
              <label className="block rounded-xl bg-[#0B1221] border border-dashed border-white/20 hover:border-amber-400 p-8 text-center cursor-pointer transition-colors">
                <input type="file" accept=".csv" onChange={handleFileUpload} className="hidden" />
                <div className="text-sm font-bold text-white">Select or Drop 5-Column .CSV Stock Export</div>
                <div className="text-xs text-slate-400 font-mono mt-2 break-words">
                  Part_ID, Part_Description, Closing_Stock_Qty, Unit_Cost_INR, Last_Movement_Date
                </div>
              </label>

              <div className="rounded-xl bg-[#0B1221] border border-white/10 border-t-white/20 p-6 space-y-4">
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
                <div className="rounded-xl bg-[#0B1221] border border-white/10 p-4 space-y-2 text-xs">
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
                <div className="h-full min-h-[320px] rounded-xl bg-[#0B1221] border border-white/10 p-10 flex flex-col items-center justify-center text-center space-y-3">
                  <div className="text-lg font-bold text-white">Ready to Inspect Your Stock Velocity</div>
                  <p className="text-sm text-slate-400 max-w-md">
                    Click <strong className="text-white">Load 20-SKU Ambattur CNC Sheet</strong> above to see instant
                    non-moving rupee exposure, annual holding drain, and CNC spares protection.
                  </p>
                </div>
              ) : (
                <div className="rounded-xl bg-gradient-to-b from-[#0D1526] to-[#080D1A] border border-white/10 border-t-white/20 p-6 space-y-6">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                    <div className="p-3.5 rounded-lg bg-[#050811] border border-white/[0.07]">
                      <div className="text-[11px] text-slate-400">Analysed ({sandboxData.totalSkus} SKUs)</div>
                      <div className="text-lg font-mono font-bold text-white tabular-nums mt-1">
                        {formatINR(sandboxData.totalValue)}
                      </div>
                    </div>
                    <div className="p-3.5 rounded-lg bg-[#050811] border border-amber-500/35">
                      <div className="text-[11px] text-slate-300">Idle &gt;180d ({sandboxData.nonMovingCount})</div>
                      <div className="text-lg font-mono font-bold text-amber-400 tabular-nums mt-1">
                        {formatINR(sandboxData.nonMovingValue)}
                      </div>
                    </div>
                    <div className="p-3.5 rounded-lg bg-[#050811] border border-white/[0.07]">
                      <div className="text-[11px] text-slate-400">Yearly Drain ({totalHoldingRate}%)</div>
                      <div className="text-lg font-mono font-bold text-white tabular-nums mt-1">
                        {formatINR(sandboxData.annualBurnOnDead)}
                      </div>
                    </div>
                    <div className="p-3.5 rounded-lg bg-[#050811] border border-emerald-500/25">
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
                        className="flex flex-wrap items-center justify-between gap-2 p-3.5 rounded-lg bg-[#050811]/80 border border-white/[0.07] text-sm"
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
                      <div className="p-4 rounded-lg bg-[#050811] border border-white/10 flex flex-wrap items-center justify-between gap-4">
                        <div className="text-xs text-slate-300">
                          + <strong>{sandboxData.topHitlist.length - 3} more stagnant SKUs</strong> isolated in the full
                          6-sheet workbook with floor recovery actions.
                        </div>
                        <button
                          onClick={() => setAuditModalOpen(true)}
                          className="px-4 py-2 rounded-md bg-amber-500 hover:bg-amber-400 text-[#050811] font-bold text-xs whitespace-nowrap"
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

      {/* =====================================================================
          ROOM 3: SAMPLE REPORT + CRISP WHITE PRINTABLE A4 BRIEF
         ===================================================================== */}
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

            <div className="p-1.5 rounded-2xl bg-white/[0.04] border border-white/15">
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

            <div className="overflow-x-auto rounded-xl bg-[#0B1221] border border-white/10">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-xs text-slate-400 bg-[#050811]">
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
                  className={`p-4 rounded-xl text-left border transition-all ${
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

            <div className="rounded-xl bg-gradient-to-b from-[#0D1526] to-[#080D1A] border border-white/10 border-t-white/20 p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-7 space-y-4">
                <div className="text-xs font-mono text-emerald-400">{COMMITTEE_ROLES[selectedRole].badge}</div>
                <h3 className="text-xl font-bold text-white leading-snug">
                  “{COMMITTEE_ROLES[selectedRole].question}”
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed">{COMMITTEE_ROLES[selectedRole].answer}</p>
                <div className="p-4 rounded-lg bg-[#050811] border border-white/[0.08] text-xs text-slate-300">
                  <strong className="text-white">Built-In Safeguard:</strong>{" "}
                  {COMMITTEE_ROLES[selectedRole].safeguard}
                </div>
              </div>
              <div className="lg:col-span-5 rounded-xl bg-[#050811] border border-white/[0.08] p-6 flex flex-col justify-between space-y-5">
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
                  className="w-full py-3 rounded-lg bg-gradient-to-b from-[#FBBF24] via-[#F59E0B] to-[#D97706] text-[#050811] font-bold text-sm"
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
                  className="rounded-xl bg-gradient-to-b from-[#0D1526] to-[#080D1A] border border-white/10 border-t-white/20 p-6 space-y-2.5"
                >
                  <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                    <span>PAPER {wp.id}</span>
                    <span>{wp.format}</span>
                  </div>
                  <h3 className="text-base font-bold text-white">{wp.title}</h3>
                  <div className="text-[11px] font-mono text-slate-200 bg-[#050811] px-2.5 py-1.5 rounded border border-white/[0.06] break-words">
                    {wp.rule}
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{wp.desc}</p>
                </div>
              ))}
            </div>
          </section>
        </main>
      )}

      {/* =====================================================================
          ROOM 4: PLAIN ACCOUNTING RULES, P1-P4 MATRIX & PRICING
         ===================================================================== */}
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
                <div
                  key={s.step}
                  className="rounded-xl bg-gradient-to-b from-[#0D1526] to-[#080D1A] border border-white/10 border-t-white/20 p-6 space-y-3"
                >
                  <div className="text-[11px] font-mono text-slate-400">{s.tag}</div>
                  <div className="text-base font-bold text-white">{s.step}</div>
                  <div className="p-3 rounded-lg bg-[#050811] border border-white/[0.08] font-mono text-xs text-slate-200 whitespace-normal break-words">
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
                <div key={title} className="rounded-xl bg-gradient-to-b from-[#0D1526] to-[#080D1A] border border-white/10 border-t-white/20 p-6 space-y-2">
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
              <div className="rounded-xl bg-gradient-to-b from-[#0D1526] to-[#080D1A] border border-white/10 p-7 flex flex-col justify-between space-y-6">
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

              <div className="rounded-xl bg-gradient-to-b from-[#0D1526] to-[#080D1A] border-2 border-amber-500 p-7 flex flex-col justify-between space-y-6 shadow-[0_20px_50px_-15px_rgba(245,158,11,0.2)]">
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
                  className="w-full py-3.5 rounded-lg bg-gradient-to-b from-[#FBBF24] via-[#F59E0B] to-[#D97706] hover:brightness-105 text-[#050811] font-bold text-sm"
                >
                  Request 48-Hr Pilot Audit →
                </button>
              </div>

              <div className="rounded-xl bg-gradient-to-b from-[#0D1526] to-[#080D1A] border border-white/10 p-7 flex flex-col justify-between space-y-6">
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

            <div className="rounded-xl bg-gradient-to-b from-[#0D1526] to-[#080D1A] border border-white/15 border-t-white/25 p-7 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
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
                q: "How do we know our supplier names and OEM customers stay confidential?",
                a: "You only export 5 anonymous stock columns (Part ID, Description, Closing Qty, Unit Cost, Last Movement Date). Supplier names, customer names, and GSTINs are stripped in your browser before submission, and all working files are permanently purged within 14 days.",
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
              <div key={item.q} className="rounded-xl bg-[#0B1221] border border-white/10">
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

      <footer className="no-print bg-[#03050B] border-t border-white/10 py-14">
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
                Supply) · <span className="font-mono text-slate-200">jonessnowin@operationalyst.com</span> ·{" "}
                <span className="font-mono text-slate-200">+91 90805 40047</span>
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
          <div className="w-full max-w-md rounded-2xl bg-[#0B1221] border border-white/15 border-t-white/25 p-7 space-y-5 shadow-2xl">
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
                  className="block w-full py-3.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#050811] font-bold text-sm text-center"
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
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#050811] border border-white/15 text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Company / Factory Name</label>
                  <input
                    required
                    value={leadForm.company}
                    onChange={(e) => setLeadForm({ ...leadForm, company: e.target.value })}
                    placeholder="e.g., Sri Chakra Precision Components Pvt Ltd"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#050811] border border-white/15 text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Stock System</label>
                    <select
                      value={leadForm.erp}
                      onChange={(e) => setLeadForm({ ...leadForm, erp: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-lg bg-[#050811] border border-white/15 text-white focus:outline-none focus:border-amber-500"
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
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#050811] border border-white/15 text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-3.5 rounded-lg bg-gradient-to-b from-[#FBBF24] via-[#F59E0B] to-[#D97706] hover:brightness-105 text-[#050811] font-bold text-sm"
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
