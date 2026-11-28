import fs from 'fs';
import path from 'path';
import * as XLSX from 'xlsx';
imp// ort fs from 'fs';
imp// ort path from 'path';
imp// ort XLSX from 'xlsx';

const publicDir = path.resolve(process.cwd(), 'public');
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

// 1. GENERATE 8-SHEET STYLED XLSX WORKBOOK
const wb = XLSX.utils.book_new();

// Tab 1: 01_Exec_Health
const ws1Data = [
  ["Operationalyst Engineering Working Capital Benchmark", "", "", ""],
  ["Metric / Indicator", "Value (INR)", "SKU Count", "Regulatory & Statutory Notes"],
  ["Reconciled Book Stock", 68500000, 1420, "Audited physical stock baseline (1,420 SKUs)"],
  ["Gross Idle Inventory >180d", 14250000, 310, "20.8% of total book inventory"],
  ["Shielded CNC/VMC Spares", 2450000, 18, "Quarantined breakdown critical spares (06_Spares_Guard)"],
  ["Net Actionable Cash Trap", 11800000, 292, "= Gross Idle - Shielded Spares"],
  ["Immediate NRV/Swap Cash Floor", 7435000, 292, "Direct scrap / vendor swap cash realization floor"],
  ["Annual 22% CC/OD + Rack Burn", 2596000, 292, "22% p.a. bank interest + space carrying cost"],
  ["Bank DP Haircut Exposure", 8850000, 1420, "75% advance rate risk under CARO 2020 Clause 3(ii)(b)"],
  ["Annualized 90d Freight Leak", 940000, 0, "Recoverable freight overbillings across 4 corridors"],
  ["Total Year-1 Verified Liquidity Impact", 10971000, 292, "Cash Floor (₹74.35L) + Annual Burn (₹25.96L) + Freight (₹9.40L)"]
];
const ws1 = XLSX.utils.aoa_to_sheet(ws1Data);
ws1['!cols'] = [{ wch: 42 }, { wch: 18 }, { wch: 12 }, { wch: 60 }];
ws1['!views'] = [{ state: 'frozen', xSplit: 0, ySplit: 2 }];
ws1['B6'] = { f: 'B4-B5', t: 'n', z: '"₹"#,##0' };
ws1['B8'] = { f: 'B6*0.22', t: 'n', z: '"₹"#,##0' };
ws1['B11'] = { f: 'B7+B8+B10', t: 'n', z: '"₹"#,##0' };
for (let r = 3; r <= 11; r++) {
  if (ws1[`B${r}`]) ws1[`B${r}`].z = '"₹"#,##0';
}
XLSX.utils.book_append_sheet(wb, ws1, "01_Exec_Health");

// Tab 2: 02_Idle_180d_Hitlist
const ws2Data = [
  ["SKU Code", "Description", "Category", "Age (Days)", "Book Value (₹)", "NRV Floor (₹)", "Action Roadmap"],
  ["RM-SS316-FLG-4402", "SS316 Flange Raw Material", "RM", 210, 1480000, 1140000, "Vendor Buyback / Scrap Swap"],
  ["RM-EN353-CRB-112", "EN353 Carburizing Steel Bar", "RM", 240, 1290000, 1020000, "Re-allocation to Active Line"],
  ["RM-CUETP-BUS-309", "Copper ETP Busbar 300mm", "RM", 195, 1185000, 1090000, "Direct Smelter Swap"],
  ["FG-ALU-HSG-910A", "Aluminium Die-Cast Housing", "FG", 360, 960000, 385000, "Secondary Market Liquidation"],
  ["WIP-EN24-SHF-208", "EN24 Shaft Semi-Finished", "WIP", 205, 645000, 597000, "Complete Machining Order"],
  ["FG-SG500-BRK-774", "SG Iron Brake Disc Bracket", "FG", 310, 870000, 510000, "OEM Spare Lot Discount"],
  ["WIP-42CRMO4-PIN-51", "42CrMo4 HRC Pin Assembly", "WIP", 220, 790000, 615000, "Rework to Standard Spec"],
  ["RM-CRCA-16G-COIL", "CRCA 16G Steel Sheet Coil", "RM", 185, 1120000, 840000, "Supplier Return Protocol"],
  ["FG-HYD-MAN-602A", "Hydraulic Manifold Block", "FG", 290, 740000, 445000, "Distributor Stock clearance"],
  ["CLUSTER-REM-189", "189 Remaining Minor SKUs", "VAR", 250, 2720000, 793000, "Batch Auction / Scrap Floor"],
  ["TOTALS", "Sum of 292 Actionable SKUs", "ALL", 248, 11800000, 7435000, "Total Actionable Cash Trap & NRV Floor"]
];
const ws2 = XLSX.utils.aoa_to_sheet(ws2Data);
ws2['!cols'] = [{ wch: 22 }, { wch: 32 }, { wch: 10 }, { wch: 12 }, { wch: 18 }, { wch: 18 }, { wch: 35 }];
ws2['!views'] = [{ state: 'frozen', xSplit: 0, ySplit: 1 }];
ws2['E12'] = { f: 'SUM(E2:E11)', t: 'n', z: '"₹"#,##0' };
ws2['F12'] = { f: 'SUM(F2:F11)', t: 'n', z: '"₹"#,##0' };
ws2['D12'] = { f: 'AVERAGE(D2:D11)', t: 'n', z: '0' };
for (let r = 2; r <= 12; r++) {
  if (ws2[`E${r}`]) ws2[`E${r}`].z = '"₹"#,##0';
  if (ws2[`F${r}`]) ws2[`F${r}`].z = '"₹"#,##0';
}
XLSX.utils.book_append_sheet(wb, ws2, "02_Idle_180d_Hitlist");

// Tab 3: 03_CARO_Bank_DP
const ws3Data = [
  ["CARO 2020 Clause 3(ii)(a) Inventory Variance Audit", "", "", "", "", ""],
  ["Category", "Book Value (₹)", "Physical Audit (₹)", "Variance (₹)", "Variance %", "CARO Clause 3(ii)(a) Status"],
  ["Raw Materials (RM)", 29400000, 28650000, 750000, 0.0255, "COMPLIANT (<10%)"],
  ["Work in Progress (WIP)", 16800000, 16290000, 510000, 0.0304, "COMPLIANT (<10%)"],
  ["Finished Goods (FG)", 15200000, 14910000, 290000, 0.0191, "COMPLIANT (<10%)"],
  ["MRO & Spares", 710000, 698500, 11500, 0.0162, "COMPLIANT (<10%)"],
  ["TOTAL INVENTORY", 62110000, 60548500, 1561500, 0.0251, "COMPLIANT (<10%)"],
  ["", "", "", "", "", ""],
  ["CARO 2020 Clause 3(ii)(b) Bank Drawing Power (DP) Reconciliation", "", "", "", "", ""],
  ["Metric", "Value (₹)", "Notes & Audit Context", "", "", ""],
  ["Sanctioned Working Capital Limit", 50000000, "Consortium OD/CC Sanction", "", "", ""],
  ["Eligible Paid Inventory Basis", 42000000, "Net of Unpaid Creditor Retention", "", "", ""],
  ["Sanctioned Advance Rate", 0.75, "75% DP Advance Rate", "", "", ""],
  ["Drawing Power Calculated", 31500000, "= 75% of Eligible Inventory", "", "", ""],
  ["Bank DP Haircut Risk Exposure", 8850000, "75% Advance Rate Exposure on ₹1.18Cr Net Trap", "", "", ""]
];
const ws3 = XLSX.utils.aoa_to_sheet(ws3Data);
ws3['!cols'] = [{ wch: 32 }, { wch: 20 }, { wch: 22 }, { wch: 18 }, { wch: 15 }, { wch: 25 }];
ws3['!views'] = [{ state: 'frozen', xSplit: 0, ySplit: 2 }];
ws3['D3'] = { f: 'ABS(B3-C3)', t: 'n', z: '"₹"#,##0' };
ws3['E3'] = { f: 'D3/B3', t: 'n', z: '0.00%' };
ws3['D4'] = { f: 'ABS(B4-C4)', t: 'n', z: '"₹"#,##0' };
ws3['E4'] = { f: 'D4/B4', t: 'n', z: '0.00%' };
ws3['D5'] = { f: 'ABS(B5-C5)', t: 'n', z: '"₹"#,##0' };
ws3['E5'] = { f: 'D5/B5', t: 'n', z: '0.00%' };
ws3['D6'] = { f: 'ABS(B6-C6)', t: 'n', z: '"₹"#,##0' };
ws3['E6'] = { f: 'D6/B6', t: 'n', z: '0.00%' };
ws3['B7'] = { f: 'SUM(B3:B6)', t: 'n', z: '"₹"#,##0' };
ws3['C7'] = { f: 'SUM(C3:C6)', t: 'n', z: '"₹"#,##0' };
ws3['D7'] = { f: 'SUM(D3:D6)', t: 'n', z: '"₹"#,##0' };
ws3['E7'] = { f: 'D7/B7', t: 'n', z: '0.00%' };
ws3['B14'] = { f: 'B12*B13', t: 'n', z: '"₹"#,##0' };
XLSX.utils.book_append_sheet(wb, ws3, "03_CARO_Bank_DP");

// Tab 4: 04_AS2_NRV_Ageing
const ws4Data = [
  ["Ind AS 2 Item-by-Item Valuation & Provision Schedule", "", "", "", "", ""],
  ["Ageing Bucket", "SKU Count", "Total Cost (₹)", "Realizable NRV (₹)", "AS 2 Write-Down (₹)", "Valuation Rule Applied"],
  ["0–90 Days", 912, 41800000, 41800000, 0, "Cost (Fully Active Inventory)"],
  ["91–180 Days", 292, 12450000, 11920000, 530000, "Lower of Cost or NRV"],
  ["181–365 Days", 148, 8650000, 5685000, 2965000, "NRV Liquidation Assessment"],
  ["365+ Days Obsolete", 50, 3150000, 1750000, 1400000, "Scrap Floor Realization"],
  ["365+ Days Shielded Spares", 18, 2450000, 2450000, 0, "Quarantined Strategic Spares"],
  ["TOTAL IND AS 2 SCHEDULE", 1420, 68500000, 63605000, 4895000, "Total Statutory Inventory Provision"]
];
const ws4 = XLSX.utils.aoa_to_sheet(ws4Data);
ws4['!cols'] = [{ wch: 28 }, { wch: 12 }, { wch: 18 }, { wch: 18 }, { wch: 20 }, { wch: 32 }];
ws4['!views'] = [{ state: 'frozen', xSplit: 0, ySplit: 2 }];
ws4['E3'] = { f: 'MAX(0, C3-D3)', t: 'n', z: '"₹"#,##0' };
ws4['E4'] = { f: 'MAX(0, C4-D4)', t: 'n', z: '"₹"#,##0' };
ws4['E5'] = { f: 'MAX(0, C5-D5)', t: 'n', z: '"₹"#,##0' };
ws4['E6'] = { f: 'MAX(0, C6-D6)', t: 'n', z: '"₹"#,##0' };
ws4['E7'] = { f: 'MAX(0, C7-D7)', t: 'n', z: '"₹"#,##0' };
ws4['B8'] = { f: 'SUM(B3:B7)', t: 'n', z: '#,##0' };
ws4['C8'] = { f: 'SUM(C3:C7)', t: 'n', z: '"₹"#,##0' };
ws4['D8'] = { f: 'SUM(D3:D7)', t: 'n', z: '"₹"#,##0' };
ws4['E8'] = { f: 'SUM(E3:E7)', t: 'n', z: '"₹"#,##0' };
for (let r = 3; r <= 8; r++) {
  if (ws4[`C${r}`]) ws4[`C${r}`].z = '"₹"#,##0';
  if (ws4[`D${r}`]) ws4[`D${r}`].z = '"₹"#,##0';
  if (ws4[`E${r}`]) ws4[`E${r}`].z = '"₹"#,##0';
}
XLSX.utils.book_append_sheet(wb, ws4, "04_AS2_NRV_Ageing");

// Tab 5: 05_Freight_Audit
const ws5Data = [
  ["Corridor Code", "Route Description", "90d Billed Spend (₹)", "Benchmark Target (₹)", "Annualized Leakage (₹)", "Audit Finding"],
  ["FRT-HOS-ORG-L04", "Hosur -> Oragadam", 1820000, 1585000, 235000, "Detention Surcharge Overbilling"],
  ["FRT-PUN-CHN-L09", "Chakan -> Chennai", 1640000, 1338000, 302000, "Unapproved Fuel Surcharge"],
  ["FRT-AMB-SRP-L01", "Ambattur -> Sriperumbudur", 940000, 724000, 216000, "Empty Return Charge Dup"],
  ["FRT-ORG-PRT-L12", "Oragadam -> Ennore Port", 890000, 703000, 187000, "Off-Peak Rate Misapplication"],
  ["TOTAL FREIGHT AUDIT", "4 Core Logistics Corridors", 5290000, 4350000, 940000, "Total Recoverable Freight Leakage"]
];
const ws5 = XLSX.utils.aoa_to_sheet(ws5Data);
ws5['!cols'] = [{ wch: 18 }, { wch: 28 }, { wch: 20 }, { wch: 20 }, { wch: 22 }, { wch: 32 }];
ws5['!views'] = [{ state: 'frozen', xSplit: 0, ySplit: 1 }];
ws5['C6'] = { f: 'SUM(C2:C5)', t: 'n', z: '"₹"#,##0' };
ws5['D6'] = { f: 'SUM(D2:D5)', t: 'n', z: '"₹"#,##0' };
ws5['E6'] = { f: 'SUM(E2:E5)', t: 'n', z: '"₹"#,##0' };
for (let r = 2; r <= 6; r++) {
  if (ws5[`C${r}`]) ws5[`C${r}`].z = '"₹"#,##0';
  if (ws5[`D${r}`]) ws5[`D${r}`].z = '"₹"#,##0';
  if (ws5[`E${r}`]) ws5[`E${r}`].z = '"₹"#,##0';
}
XLSX.utils.book_append_sheet(wb, ws5, "05_Freight_Audit");

// Tab 6: 06_Spares_Guard
const ws6Data = [
  ["Part Number", "Description", "Machine/Cell", "Book Value (₹)", "Criticality", "Quarantine Status"],
  ["MRO-SIEM-PLC-840D", "Siemens Sinumerik 840D Main Board", "CNC Cell 1-4", 540000, "CRITICAL", "SHIELDED"],
  ["MRO-FANUC-SRV-09", "Fanuc AC Servo Amplifier Module", "VMC Main Line", 485000, "CRITICAL", "SHIELDED"],
  ["MRO-INDUCT-SCR-12", "Inductotherm SCR Thyristor Unit", "Foundry Line 2", 312000, "HIGH", "SHIELDED"],
  ["MRO-NSK-7018-CTY", "NSK Precision Spindle Bearing Set", "High Precision Grinder", 218000, "CRITICAL", "SHIELDED"],
  ["MRO-REX-PV7-HYD", "Rexroth Variable Vane Pump PV7", "Press Brake 300T", 195000, "HIGH", "SHIELDED"],
  ["MRO-POOL-13SKUS", "13 Quarantined Maintenance Spares", "Plant-Wide Machinery", 700000, "HIGH", "SHIELDED"],
  ["TOTAL SHIELDED SPARES", "18 Breakdown Critical Spares", "Plant Machinery Guard", 2450000, "PROTECTED", "EXCLUDED FROM HITLIST"]
];
const ws6 = XLSX.utils.aoa_to_sheet(ws6Data);
ws6['!cols'] = [{ wch: 20 }, { wch: 35 }, { wch: 24 }, { wch: 18 }, { wch: 15 }, { wch: 24 }];
ws6['!views'] = [{ state: 'frozen', xSplit: 0, ySplit: 1 }];
ws6['D8'] = { f: 'SUM(D2:D7)', t: 'n', z: '"₹"#,##0' };
for (let r = 2; r <= 8; r++) {
  if (ws6[`D${r}`]) ws6[`D${r}`].z = '"₹"#,##0';
}
XLSX.utils.book_append_sheet(wb, ws6, "06_Spares_Guard");

// Tab 7: 07_Reorder_Cap
const ws7Data = [
  ["Rule ID", "ERP Reorder Guard Rule", "Blocked Value (₹)", "Affected SKUs", "Implementation Action"],
  ["CAP-EOQ-01", "Reset EOQ formula on non-moving items (>120d)", 850000, 42, "Block auto-generated Purchase Orders"],
  ["CAP-MIN-02", "Freeze Safety Stock Min-Max override", 620000, 31, "Require CFO approval for PO release"],
  ["CAP-BOM-03", "BOM level scrap allowance recalibration", 480000, 19, "Adjust ERP scrap factor from 5% to 2%"],
  ["TOTAL REORDER CAP", "Blocked Open Auto-Replenishment POs", 1950000, 92, "Immediate Working Capital Block"]
];
const ws7 = XLSX.utils.aoa_to_sheet(ws7Data);
ws7['!cols'] = [{ wch: 15 }, { wch: 45 }, { wch: 18 }, { wch: 15 }, { wch: 40 }];
ws7['!views'] = [{ state: 'frozen', xSplit: 0, ySplit: 1 }];
ws7['C5'] = { f: 'SUM(C2:C4)', t: 'n', z: '"₹"#,##0' };
ws7['D5'] = { f: 'SUM(D2:D4)', t: 'n', z: '#,##0' };
for (let r = 2; r <= 5; r++) {
  if (ws7[`C${r}`]) ws7[`C${r}`].z = '"₹"#,##0';
}
XLSX.utils.book_append_sheet(wb, ws7, "07_Reorder_Cap");

// Tab 8: 08_Audit_Trail
const ws8Data = [
  ["Audit Stage / Step", "Verification Protocol & Result", "Timestamp / Hash", "Sign-Off Lead"],
  ["SHA-256 Vendor Stripping Certificate", "Cleaned 1,420 SKU records; vendor PII & sensitive supplier contracts purged", "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855", "System Automated Security"],
  ["Duplicate SKU Merges", "Identified & consolidated 48 duplicate part numbers across 3 plant locations", "VERIFIED - 48 Merges", "Operationalyst Engineering"],
  ["Ind AS 2 Overhead Exclusion", "Excluded idle-shift unallocated fixed manufacturing overheads per Ind AS 2", "COMPLIANT WITH IND AS 2", "Statutory Audit Verification"],
  ["7-Day Data Purge SLA", "All temporary customer inventory data permanently purged from memory within 7 days", "ENFORCED SLA", "Operationalyst Security"],
  ["Founder Sign-Off & Lead", "C.JONES SNOWIN · Founder & Project Lead | Operationalyst (A Snowin Ventures Platform, Chennai) · B.Com (Loyola College) · MBA (Supply Chain & Finance) · Udyam MSME: UDYAM-TN-02-0444630", "VERIFIED & SIGNED OFF", "C.JONES SNOWIN"]
];
const ws8 = XLSX.utils.aoa_to_sheet(ws8Data);
ws8['!cols'] = [{ wch: 35 }, { wch: 65 }, { wch: 40 }, { wch: 30 }];
ws8['!views'] = [{ state: 'frozen', xSplit: 0, ySplit: 1 }];
XLSX.utils.book_append_sheet(wb, ws8, "08_Audit_Trail");

const xlsxPath = path.join(publicDir, 'Operationalyst_8_Sheet_Engineering_Benchmark_6.85Cr.xlsx');
XLSX.writeFile(wb, xlsxPath);
console.log('XLSX generated successfully:', xlsxPath);

// ==========================================
// 2. GENERATE 2-PAGE A4 EXECUTIVE BRIEF PDF
// ==========================================
function generatePdfBuffer() {
  const p1Stream = `
0.0588 0.0902 0.1647 rg
0 780 595.28 61.89 re f
1 1 1 rg
BT /F2 14 Tf 25 815 Td (OP-2026-8S-STD | OPERATIONALYST EXECUTIVE BRIEF) Tj ET
BT /F1 9 Tf 25 795 Td (6.85 Cr Industrial Engineering Working Capital Benchmark) Tj ET

0.97 0.96 0.95 rg
25 680 100 80 re f
0.0588 0.0902 0.1647 rg
25 680 100 80 re S
BT /F2 13 Tf 30 730 Td (Rs 6.85 Cr) Tj ET
BT /F1 8 Tf 30 705 Td (Book Stock) Tj ET
BT /F1 7 Tf 30 690 Td ((1,420 SKUs)) Tj ET

0.97 0.96 0.95 rg
135 680 100 80 re f
0.8 0.1 0.1 rg
135 680 100 80 re S
BT /F2 13 Tf 140 730 Td (Rs 1.18 Cr) Tj ET
0 0 0 rg
BT /F1 8 Tf 140 705 Td (Action Trap) Tj ET
BT /F1 7 Tf 140 690 Td ((292 SKUs)) Tj ET

0.97 0.96 0.95 rg
245 680 100 80 re f
0.08 0.5 0.2 rg
245 680 100 80 re S
0 0 0 rg
BT /F2 13 Tf 250 730 Td (Rs 74.35L) Tj ET
BT /F1 8 Tf 250 705 Td (Cash Floor) Tj ET
BT /F1 7 Tf 250 690 Td ((Immediate NRV)) Tj ET

0.97 0.96 0.95 rg
355 680 100 80 re f
0.9 0.4 0 rg
355 680 100 80 re S
0 0 0 rg
BT /F2 13 Tf 360 730 Td (Rs 25.96L/yr) Tj ET
BT /F1 8 Tf 360 705 Td (22% CC Burn) Tj ET
BT /F1 7 Tf 360 690 Td ((Annual Carrying)) Tj ET

0.97 0.96 0.95 rg
465 680 105 80 re f
0.9 0.4 0 rg
465 680 105 80 re S
0 0 0 rg
BT /F2 13 Tf 470 730 Td (Rs 9.40L/yr) Tj ET
BT /F1 8 Tf 470 705 Td (Freight Leak) Tj ET
BT /F1 7 Tf 470 690 Td ((Annualized 90d)) Tj ET

0.0588 0.0902 0.1647 rg
BT /F2 12 Tf 25 645 Td (Priority Floor Execution Queue & Actionable Trap) Tj ET
0 0 0 rg
BT /F1 9 Tf 25 625 Td (SKU Code               Book Value      NRV Floor       Action Plan) Tj ET
BT /F1 9 Tf 25 605 Td (RM-SS316-FLG-4402     Rs 14.80L       Rs 11.40L       Vendor Buyback / Swap) Tj ET
BT /F1 9 Tf 25 590 Td (RM-EN353-CRB-112      Rs 12.90L       Rs 10.20L       Re-allocation to Line) Tj ET
BT /F1 9 Tf 25 575 Td (RM-CUETP-BUS-309      Rs 11.85L       Rs 10.90L       Direct Smelter Swap) Tj ET
BT /F1 9 Tf 25 560 Td (FG-ALU-HSG-910A       Rs 9.60L        Rs 3.85L        Secondary Market Sale) Tj ET
BT /F1 9 Tf 25 545 Td (WIP-EN24-SHF-208      Rs 6.45L        Rs 5.97L        Complete Machining) Tj ET
BT /F1 9 Tf 25 530 Td (CLUSTER-REM-189       Rs 27.20L       Rs 7.93L        Batch Scrap Auction) Tj ET
BT /F2 9 Tf 25 510 Td (TOTAL (292 SKUs)       Rs 1.18 Cr      Rs 74.35L       Actionable Trap & Floor) Tj ET

0.0588 0.0902 0.1647 rg
BT /F2 12 Tf 25 465 Td (CARO 2020 Compliance & Bank DP Shield) Tj ET
0 0 0 rg
BT /F1 9 Tf 25 445 Td (Clause 3(ii)(a) 10% Class-wise Variance Audit:) Tj ET
BT /F1 9 Tf 25 430 Td (- Raw Materials (RM): Rs 2.94Cr book vs Rs 2.865Cr physical [2.55% variance] - COMPLIANT) Tj ET
BT /F1 9 Tf 25 415 Td (- Work in Progress (WIP): Rs 1.68Cr book vs Rs 1.629Cr physical [3.04% variance] - COMPLIANT) Tj ET
BT /F1 9 Tf 25 400 Td (- Finished Goods (FG): Rs 1.52Cr book vs Rs 1.491Cr physical [1.91% variance] - COMPLIANT) Tj ET
BT /F1 9 Tf 25 385 Td (- MRO & Spares: Rs 71L book vs Rs 69.85L physical [1.62% variance] - COMPLIANT) Tj ET
BT /F1 9 Tf 25 365 Td (Clause 3(ii)(b) Bank Drawing Power (DP) Reconciliation:) Tj ET
BT /F2 9 Tf 25 350 Td (- Bank DP Haircut Exposure: Rs 88,50,000 (75% advance rate under CARO 2020 Clause 3(ii)(b))) Tj ET

0.95 0.95 0.95 rg
25 25 545 35 re f
0 0 0 rg
BT /F1 7.5 Tf 30 40 Td (Operationalyst Executive MD/CFO Brief | OP-2026-8S-STD | Page 1 of 2) Tj ET
`;

  const p2Stream = `
0.0588 0.0902 0.1647 rg
0 780 595.28 61.89 re f
1 1 1 rg
BT /F2 14 Tf 25 815 Td (OP-2026-8S-STD | PAGE 2 - STRATEGIC LIQUIDITY & ROADMAP) Tj ET
BT /F1 9 Tf 25 795 Td (Ind AS 2 NRV Schedule, Freight Audit & 30-Day Execution Plan) Tj ET

0.0588 0.0902 0.1647 rg
BT /F2 12 Tf 25 745 Td (Total Year-1 Verified Liquidity Impact: Rs 1,09,71,000) Tj ET
0 0 0 rg
BT /F1 9 Tf 25 725 Td (Liquidity Breakdown: Cash Floor Rs 74.35L + Annual Burn Rs 25.96L + Freight Rs 9.40L) Tj ET

BT /F2 12 Tf 25 685 Td (Ind AS 2 Item-by-Item Valuation & Provision Schedule) Tj ET
BT /F1 9 Tf 25 665 Td (Ageing Bucket          SKUs    Total Cost      Realizable NRV  AS 2 Write-Down) Tj ET
BT /F1 9 Tf 25 645 Td (0-90 Days               912     Rs 4.18 Cr      Rs 4.18 Cr      Rs 0) Tj ET
BT /F1 9 Tf 25 630 Td (91-180 Days             292     Rs 1.245 Cr     Rs 1.192 Cr     Rs 53.00L) Tj ET
BT /F1 9 Tf 25 615 Td (181-365 Days            148     Rs 86.50L       Rs 56.85L       Rs 29.65L) Tj ET
BT /F1 9 Tf 25 600 Td (365+ Days Obsolete      50      Rs 31.50L       Rs 17.50L       Rs 14.00L) Tj ET
BT /F1 9 Tf 25 585 Td (365+ Days Shielded      18      Rs 24.50L       Rs 24.50L       Rs 0) Tj ET
BT /F2 9 Tf 25 565 Td (TOTAL IND AS 2 SCHEDULE 1,420   Rs 6.85 Cr      Rs 6.36 Cr      Rs 48.95L) Tj ET

0.0588 0.0902 0.1647 rg
BT /F2 12 Tf 25 525 Td (90-Day Freight Audit Summary) Tj ET
0 0 0 rg
BT /F1 9 Tf 25 505 Td (Corridor                Route                   90d Spend       Annual Leakage) Tj ET
BT /F1 9 Tf 25 485 Td (FRT-HOS-ORG-L04         Hosur -> Oragadam       Rs 18.20L       Rs 2.35L) Tj ET
BT /F1 9 Tf 25 470 Td (FRT-PUN-CHN-L09         Chakan -> Chennai       Rs 16.40L       Rs 3.02L) Tj ET
BT /F1 9 Tf 25 455 Td (Ambattur -> Sriperumb.  Rs 9.40L        Rs 2.16L) Tj ET
BT /F1 9 Tf 25 440 Td (FRT-ORG-PRT-L12         Oragadam -> Ennore Port Rs 8.90L        Rs 1.87L) Tj ET
BT /F2 9 Tf 25 420 Td (TOTAL FREIGHT LEAKAGE    4 Core Corridors        Rs 52.90L       Rs 9.40L/yr) Tj ET

0.0588 0.0902 0.1647 rg
BT /F2 12 Tf 25 380 Td (30-Day MD/CFO Action Roadmap & Governance) Tj ET
0 0 0 rg
BT /F1 9 Tf 25 360 Td (- Block Rs 19,50,000 open auto-replenishment POs via ERP Min-Max reset rules.) Tj ET
BT /F1 9 Tf 25 345 Td (- Shield 18 critical CNC/VMC breakdown spares (Rs 24.50L) from scrap liquidation.) Tj ET
BT /F1 9 Tf 25 330 Td (- Enforce 7-day data purge SLA and SHA-256 vendor stripping protocol.) Tj ET

0.98 0.96 0.95 rg
20 60 555 130 re f
0.0588 0.0902 0.1647 rg
20 60 555 130 re S
BT /F2 8 Tf 25 175 Td (FOUNDER SIGN-OFF & ENGAGEMENT GOVERNANCE) Tj ET
0 0 0 rg
BT /F1 7.5 Tf 25 158 Td (C.JONES SNOWIN - Founder & Project Lead | Operationalyst (A Snowin Ventures Platform, Chennai)) Tj ET
BT /F1 7.5 Tf 25 145 Td (B.Com (Loyola College) - MBA (Supply Chain & Finance) - Udyam MSME: UDYAM-TN-02-0444630) Tj ET
BT /F1 7.5 Tf 25 132 Td (0% GST Bill of Supply - Rs 45,000 Fixed 48-Hr Audit with Rs 10,00,000+ Leak Guarantee) Tj ET
BT /F1 7.5 Tf 25 119 Td (on Rs 5 Cr+ Stock or Rs 0 Fee - Retainer: Rs 18,000/Qtr) Tj ET
BT /F1 7.5 Tf 25 106 Td (jonessnowin@operationalyst.com - +91 90805 40047) Tj ET
BT /F2 7.5 Tf 25 80 Td (Verified Founder Sign-off: C.JONES SNOWIN - UDYAM-TN-02-0444630) Tj ET
`;

  const objects = [];
  objects[1] = `<</Type /Catalog /Pages 2 0 R>>`;
  objects[2] = `<</Type /Pages /Count 2 /Kids [3 0 R 4 0 R]>>`;
  objects[3] = `<</Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources <</Font <</F1 5 0 R /F2 6 0 R>>>> /Contents 7 0 R>>`;
  objects[4] = `<</Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources <</Font <</F1 5 0 R /F2 6 0 R>>>> /Contents 8 0 R>>`;
  objects[5] = `<</Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding>>`;
  objects[6] = `<</Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding>>`;
  objects[7] = `<</Length ${Buffer.byteLength(p1Stream)}>>\nstream\n${p1Stream}\nendstream`;
  objects[8] = `<</Length ${Buffer.byteLength(p2Stream)}>>\nstream\n${p2Stream}\nendstream`;

  const pdfHeader = '%PDF-1.4\n';
  let body = '';
  const offsets = [];
  let currentOffset = Buffer.byteLength(pdfHeader);

  for (let i = 1; i <= 8; i++) {
    offsets[i] = currentOffset;
    const objStr = `${i} 0 obj\n${objects[i]}\nendobj\n`;
    body += objStr;
    currentOffset += Buffer.byteLength(objStr);
  }

  const xrefOffset = currentOffset;
  let xref = `xref\n0 9\n0000000000 65535 f \n`;
  for (let i = 1; i <= 8; i++) {
    xref += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
  }

  const trailer = `trailer\n<</Size 9 /Root 1 0 R>>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdfHeader + body + xref + trailer);
}

const pdfPath = path.join(publicDir, 'Operationalyst_2_Page_A4_Executive_CFO_Brief_6.85Cr.pdf');
fs.writeFileSync(pdfPath, generatePdfBuffer());
console.log('PDF generated successfully:', pdfPath);

const publicDir = path.resolve(process.cwd(), 'public');
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

// 1. GENERATE 8-SHEET STYLED XLSX WORKBOOK
const wb = XLSX.utils.book_new();

// Tab 1: 01_Exec_Health
const ws1Data = [
  ["Operationalyst Engineering Working Capital Benchmark", "", "", ""],
  ["Metric / Indicator", "Value (INR)", "SKU Count", "Regulatory & Statutory Notes"],
  ["Reconciled Book Stock", 68500000, 1420, "Audited physical stock baseline (1,420 SKUs)"],
  ["Gross Idle Inventory >180d", 14250000, 310, "20.8% of total book inventory"],
  ["Shielded CNC/VMC Spares", 2450000, 18, "Quarantined breakdown critical spares (06_Spares_Guard)"],
  ["Net Actionable Cash Trap", 11800000, 292, "= Gross Idle - Shielded Spares"],
  ["Immediate NRV/Swap Cash Floor", 7435000, 292, "Direct scrap / vendor swap cash realization floor"],
  ["Annual 22% CC/OD + Rack Burn", 2596000, 292, "22% p.a. bank interest + space carrying cost"],
  ["Bank DP Haircut Exposure", 8850000, 1420, "75% advance rate risk under CARO 2020 Clause 3(ii)(b)"],
  ["Annualized 90d Freight Leak", 940000, 0, "Recoverable freight overbillings across 4 corridors"],
  ["Total Year-1 Verified Liquidity Impact", 10971000, 292, "Cash Floor (₹74.35L) + Annual Burn (₹25.96L) + Freight (₹9.40L)"]
];
const ws1 = XLSX.utils.aoa_to_sheet(ws1Data);
ws1['!cols'] = [{ wch: 42 }, { wch: 18 }, { wch: 12 }, { wch: 60 }];
ws1['!views'] = [{ state: 'frozen', xSplit: 0, ySplit: 2 }];
ws1['B6'] = { f: 'B4-B5', t: 'n', z: '"₹"#,##0' };
ws1['B8'] = { f: 'B6*0.22', t: 'n', z: '"₹"#,##0' };
ws1['B11'] = { f: 'B7+B8+B10', t: 'n', z: '"₹"#,##0' };
for (let r = 3; r <= 11; r++) {
  if (ws1[`B${r}`]) ws1[`B${r}`].z = '"₹"#,##0';
}
XLSX.utils.book_append_sheet(wb, ws1, "01_Exec_Health");

// Tab 2: 02_Idle_180d_Hitlist
const ws2Data = [
  ["SKU Code", "Description", "Category", "Age (Days)", "Book Value (₹)", "NRV Floor (₹)", "Action Roadmap"],
  ["RM-SS316-FLG-4402", "SS316 Flange Raw Material", "RM", 210, 1480000, 1140000, "Vendor Buyback / Scrap Swap"],
  ["RM-EN353-CRB-112", "EN353 Carburizing Steel Bar", "RM", 240, 1290000, 1020000, "Re-allocation to Active Line"],
  ["RM-CUETP-BUS-309", "Copper ETP Busbar 300mm", "RM", 195, 1185000, 1090000, "Direct Smelter Swap"],
  ["FG-ALU-HSG-910A", "Aluminium Die-Cast Housing", "FG", 360, 960000, 385000, "Secondary Market Liquidation"],
  ["WIP-EN24-SHF-208", "EN24 Shaft Semi-Finished", "WIP", 205, 645000, 597000, "Complete Machining Order"],
  ["FG-SG500-BRK-774", "SG Iron Brake Disc Bracket", "FG", 310, 870000, 510000, "OEM Spare Lot Discount"],
  ["WIP-42CRMO4-PIN-51", "42CrMo4 HRC Pin Assembly", "WIP", 220, 790000, 615000, "Rework to Standard Spec"],
  ["RM-CRCA-16G-COIL", "CRCA 16G Steel Sheet Coil", "RM", 185, 1120000, 840000, "Supplier Return Protocol"],
  ["FG-HYD-MAN-602A", "Hydraulic Manifold Block", "FG", 290, 740000, 445000, "Distributor Stock clearance"],
  ["CLUSTER-REM-189", "189 Remaining Minor SKUs", "VAR", 250, 2720000, 793000, "Batch Auction / Scrap Floor"],
  ["TOTALS", "Sum of 292 Actionable SKUs", "ALL", 248, 11800000, 7435000, "Total Actionable Cash Trap & NRV Floor"]
];
const ws2 = XLSX.utils.aoa_to_sheet(ws2Data);
ws2['!cols'] = [{ wch: 22 }, { wch: 32 }, { wch: 10 }, { wch: 12 }, { wch: 18 }, { wch: 18 }, { wch: 35 }];
ws2['!views'] = [{ state: 'frozen', xSplit: 0, ySplit: 1 }];
ws2['E12'] = { f: 'SUM(E2:E11)', t: 'n', z: '"₹"#,##0' };
ws2['F12'] = { f: 'SUM(F2:F11)', t: 'n', z: '"₹"#,##0' };
ws2['D12'] = { f: 'AVERAGE(D2:D11)', t: 'n', z: '0' };
for (let r = 2; r <= 12; r++) {
  if (ws2[`E${r}`]) ws2[`E${r}`].z = '"₹"#,##0';
  if (ws2[`F${r}`]) ws2[`F${r}`].z = '"₹"#,##0';
}
XLSX.utils.book_append_sheet(wb, ws2, "02_Idle_180d_Hitlist");

// Tab 3: 03_CARO_Bank_DP
const ws3Data = [
  ["CARO 2020 Clause 3(ii)(a) Inventory Variance Audit", "", "", "", "", ""],
  ["Category", "Book Value (₹)", "Physical Audit (₹)", "Variance (₹)", "Variance %", "CARO Clause 3(ii)(a) Status"],
  ["Raw Materials (RM)", 29400000, 28650000, 750000, 0.0255, "COMPLIANT (<10%)"],
  ["Work in Progress (WIP)", 16800000, 16290000, 510000, 0.0304, "COMPLIANT (<10%)"],
  ["Finished Goods (FG)", 15200000, 14910000, 290000, 0.0191, "COMPLIANT (<10%)"],
  ["MRO & Spares", 710000, 698500, 11500, 0.0162, "COMPLIANT (<10%)"],
  ["TOTAL INVENTORY", 62110000, 60548500, 1561500, 0.0251, "COMPLIANT (<10%)"],
  ["", "", "", "", "", ""],
  ["CARO 2020 Clause 3(ii)(b) Bank Drawing Power (DP) Reconciliation", "", "", "", "", ""],
  ["Metric", "Value (₹)", "Notes & Audit Context", "", "", ""],
  ["Sanctioned Working Capital Limit", 50000000, "Consortium OD/CC Sanction", "", "", ""],
  ["Eligible Paid Inventory Basis", 42000000, "Net of Unpaid Creditor Retention", "", "", ""],
  ["Sanctioned Advance Rate", 0.75, "75% DP Advance Rate", "", "", ""],
  ["Drawing Power Calculated", 31500000, "= 75% of Eligible Inventory", "", "", ""],
  ["Bank DP Haircut Risk Exposure", 8850000, "75% Advance Rate Exposure on ₹1.18Cr Net Trap", "", "", ""]
];
const ws3 = XLSX.utils.aoa_to_sheet(ws3Data);
ws3['!cols'] = [{ wch: 32 }, { wch: 20 }, { wch: 22 }, { wch: 18 }, { wch: 15 }, { wch: 25 }];
ws3['!views'] = [{ state: 'frozen', xSplit: 0, ySplit: 2 }];
ws3['D3'] = { f: 'ABS(B3-C3)', t: 'n', z: '"₹"#,##0' };
ws3['E3'] = { f: 'D3/B3', t: 'n', z: '0.00%' };
ws3['D4'] = { f: 'ABS(B4-C4)', t: 'n', z: '"₹"#,##0' };
ws3['E4'] = { f: 'D4/B4', t: 'n', z: '0.00%' };
ws3['D5'] = { f: 'ABS(B5-C5)', t: 'n', z: '"₹"#,##0' };
ws3['E5'] = { f: 'D5/B5', t: 'n', z: '0.00%' };
ws3['D6'] = { f: 'ABS(B6-C6)', t: 'n', z: '"₹"#,##0' };
ws3['E6'] = { f: 'D6/B6', t: 'n', z: '0.00%' };
ws3['B7'] = { f: 'SUM(B3:B6)', t: 'n', z: '"₹"#,##0' };
ws3['C7'] = { f: 'SUM(C3:C6)', t: 'n', z: '"₹"#,##0' };
ws3['D7'] = { f: 'SUM(D3:D6)', t: 'n', z: '"₹"#,##0' };
ws3['E7'] = { f: 'D7/B7', t: 'n', z: '0.00%' };
ws3['B14'] = { f: 'B12*B13', t: 'n', z: '"₹"#,##0' };
XLSX.utils.book_append_sheet(wb, ws3, "03_CARO_Bank_DP");

// Tab 4: 04_AS2_NRV_Ageing
const ws4Data = [
  ["Ind AS 2 Item-by-Item Valuation & Provision Schedule", "", "", "", "", ""],
  ["Ageing Bucket", "SKU Count", "Total Cost (₹)", "Realizable NRV (₹)", "AS 2 Write-Down (₹)", "Valuation Rule Applied"],
  ["0–90 Days", 912, 41800000, 41800000, 0, "Cost (Fully Active Inventory)"],
  ["91–180 Days", 292, 12450000, 11920000, 530000, "Lower of Cost or NRV"],
  ["181–365 Days", 148, 8650000, 5685000, 2965000, "NRV Liquidation Assessment"],
  ["365+ Days Obsolete", 50, 3150000, 1750000, 1400000, "Scrap Floor Realization"],
  ["365+ Days Shielded Spares", 18, 2450000, 2450000, 0, "Quarantined Strategic Spares"],
  ["TOTAL IND AS 2 SCHEDULE", 1420, 68500000, 63605000, 4895000, "Total Statutory Inventory Provision"]
];
const ws4 = XLSX.utils.aoa_to_sheet(ws4Data);
ws4['!cols'] = [{ wch: 28 }, { wch: 12 }, { wch: 18 }, { wch: 18 }, { wch: 20 }, { wch: 32 }];
ws4['!views'] = [{ state: 'frozen', xSplit: 0, ySplit: 2 }];
ws4['E3'] = { f: 'MAX(0, C3-D3)', t: 'n', z: '"₹"#,##0' };
ws4['E4'] = { f: 'MAX(0, C4-D4)', t: 'n', z: '"₹"#,##0' };
ws4['E5'] = { f: 'MAX(0, C5-D5)', t: 'n', z: '"₹"#,##0' };
ws4['E6'] = { f: 'MAX(0, C6-D6)', t: 'n', z: '"₹"#,##0' };
ws4['E7'] = { f: 'MAX(0, C7-D7)', t: 'n', z: '"₹"#,##0' };
ws4['B8'] = { f: 'SUM(B3:B7)', t: 'n', z: '#,##0' };
ws4['C8'] = { f: 'SUM(C3:C7)', t: 'n', z: '"₹"#,##0' };
ws4['D8'] = { f: 'SUM(D3:D7)', t: 'n', z: '"₹"#,##0' };
ws4['E8'] = { f: 'SUM(E3:E7)', t: 'n', z: '"₹"#,##0' };
for (let r = 3; r <= 8; r++) {
  if (ws4[`C${r}`]) ws4[`C${r}`].z = '"₹"#,##0';
  if (ws4[`D${r}`]) ws4[`D${r}`].z = '"₹"#,##0';
  if (ws4[`E${r}`]) ws4[`E${r}`].z = '"₹"#,##0';
}
XLSX.utils.book_append_sheet(wb, ws4, "04_AS2_NRV_Ageing");

// Tab 5: 05_Freight_Audit
const ws5Data = [
  ["Corridor Code", "Route Description", "90d Billed Spend (₹)", "Benchmark Target (₹)", "Annualized Leakage (₹)", "Audit Finding"],
  ["FRT-HOS-ORG-L04", "Hosur -> Oragadam", 1820000, 1585000, 235000, "Detention Surcharge Overbilling"],
  ["FRT-PUN-CHN-L09", "Chakan -> Chennai", 1640000, 1338000, 302000, "Unapproved Fuel Surcharge"],
  ["FRT-AMB-SRP-L01", "Ambattur -> Sriperumbudur", 940000, 724000, 216000, "Empty Return Charge Dup"],
  ["FRT-ORG-PRT-L12", "Oragadam -> Ennore Port", 890000, 703000, 187000, "Off-Peak Rate Misapplication"],
  ["TOTAL FREIGHT AUDIT", "4 Core Logistics Corridors", 5290000, 4350000, 940000, "Total Recoverable Freight Leakage"]
];
const ws5 = XLSX.utils.aoa_to_sheet(ws5Data);
ws5['!cols'] = [{ wch: 18 }, { wch: 28 }, { wch: 20 }, { wch: 20 }, { wch: 22 }, { wch: 32 }];
ws5['!views'] = [{ state: 'frozen', xSplit: 0, ySplit: 1 }];
ws5['C6'] = { f: 'SUM(C2:C5)', t: 'n', z: '"₹"#,##0' };
ws5['D6'] = { f: 'SUM(D2:D5)', t: 'n', z: '"₹"#,##0' };
ws5['E6'] = { f: 'SUM(E2:E5)', t: 'n', z: '"₹"#,##0' };
for (let r = 2; r <= 6; r++) {
  if (ws5[`C${r}`]) ws5[`C${r}`].z = '"₹"#,##0';
  if (ws5[`D${r}`]) ws5[`D${r}`].z = '"₹"#,##0';
  if (ws5[`E${r}`]) ws5[`E${r}`].z = '"₹"#,##0';
}
XLSX.utils.book_append_sheet(wb, ws5, "05_Freight_Audit");

// Tab 6: 06_Spares_Guard
const ws6Data = [
  ["Part Number", "Description", "Machine/Cell", "Book Value (₹)", "Criticality", "Quarantine Status"],
  ["MRO-SIEM-PLC-840D", "Siemens Sinumerik 840D Main Board", "CNC Cell 1-4", 540000, "CRITICAL", "SHIELDED"],
  ["MRO-FANUC-SRV-09", "Fanuc AC Servo Amplifier Module", "VMC Main Line", 485000, "CRITICAL", "SHIELDED"],
  ["MRO-INDUCT-SCR-12", "Inductotherm SCR Thyristor Unit", "Foundry Line 2", 312000, "HIGH", "SHIELDED"],
  ["MRO-NSK-7018-CTY", "NSK Precision Spindle Bearing Set", "High Precision Grinder", 218000, "CRITICAL", "SHIELDED"],
  ["MRO-REX-PV7-HYD", "Rexroth Variable Vane Pump PV7", "Press Brake 300T", 195000, "HIGH", "SHIELDED"],
  ["MRO-POOL-13SKUS", "13 Quarantined Maintenance Spares", "Plant-Wide Machinery", 700000, "HIGH", "SHIELDED"],
  ["TOTAL SHIELDED SPARES", "18 Breakdown Critical Spares", "Plant Machinery Guard", 2450000, "PROTECTED", "EXCLUDED FROM HITLIST"]
];
const ws6 = XLSX.utils.aoa_to_sheet(ws6Data);
ws6['!cols'] = [{ wch: 20 }, { wch: 35 }, { wch: 24 }, { wch: 18 }, { wch: 15 }, { wch: 24 }];
ws6['!views'] = [{ state: 'frozen', xSplit: 0, ySplit: 1 }];
ws6['D8'] = { f: 'SUM(D2:D7)', t: 'n', z: '"₹"#,##0' };
for (let r = 2; r <= 8; r++) {
  if (ws6[`D${r}`]) ws6[`D${r}`].z = '"₹"#,##0';
}
XLSX.utils.book_append_sheet(wb, ws6, "06_Spares_Guard");

// Tab 7: 07_Reorder_Cap
const ws7Data = [
  ["Rule ID", "ERP Reorder Guard Rule", "Blocked Value (₹)", "Affected SKUs", "Implementation Action"],
  ["CAP-EOQ-01", "Reset EOQ formula on non-moving items (>120d)", 850000, 42, "Block auto-generated Purchase Orders"],
  ["CAP-MIN-02", "Freeze Safety Stock Min-Max override", 620000, 31, "Require CFO approval for PO release"],
  ["CAP-BOM-03", "BOM level scrap allowance recalibration", 480000, 19, "Adjust ERP scrap factor from 5% to 2%"],
  ["TOTAL REORDER CAP", "Blocked Open Auto-Replenishment POs", 1950000, 92, "Immediate Working Capital Block"]
];
const ws7 = XLSX.utils.aoa_to_sheet(ws7Data);
ws7['!cols'] = [{ wch: 15 }, { wch: 45 }, { wch: 18 }, { wch: 15 }, { wch: 40 }];
ws7['!views'] = [{ state: 'frozen', xSplit: 0, ySplit: 1 }];
ws7['C5'] = { f: 'SUM(C2:C4)', t: 'n', z: '"₹"#,##0' };
ws7['D5'] = { f: 'SUM(D2:D4)', t: 'n', z: '#,##0' };
for (let r = 2; r <= 5; r++) {
  if (ws7[`C${r}`]) ws7[`C${r}`].z = '"₹"#,##0';
}
XLSX.utils.book_append_sheet(wb, ws7, "07_Reorder_Cap");

// Tab 8: 08_Audit_Trail
const ws8Data = [
  ["Audit Stage / Step", "Verification Protocol & Result", "Timestamp / Hash", "Sign-Off Lead"],
  ["SHA-256 Vendor Stripping Certificate", "Cleaned 1,420 SKU records; vendor PII & sensitive supplier contracts purged", "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855", "System Automated Security"],
  ["Duplicate SKU Merges", "Identified & consolidated 48 duplicate part numbers across 3 plant locations", "VERIFIED - 48 Merges", "Operationalyst Engineering"],
  ["Ind AS 2 Overhead Exclusion", "Excluded idle-shift unallocated fixed manufacturing overheads per Ind AS 2", "COMPLIANT WITH IND AS 2", "Statutory Audit Verification"],
  ["7-Day Data Purge SLA", "All temporary customer inventory data permanently purged from memory within 7 days", "ENFORCED SLA", "Operationalyst Security"],
  ["Founder Sign-Off & Lead", "C.JONES SNOWIN · Founder & Project Lead | Operationalyst (A Snowin Ventures Platform, Chennai) · B.Com (Loyola College) · MBA (Supply Chain & Finance) · Udyam MSME: UDYAM-TN-02-0444630", "VERIFIED & SIGNED OFF", "C.JONES SNOWIN"]
];
const ws8 = XLSX.utils.aoa_to_sheet(ws8Data);
ws8['!cols'] = [{ wch: 35 }, { wch: 65 }, { wch: 40 }, { wch: 30 }];
ws8['!views'] = [{ state: 'frozen', xSplit: 0, ySplit: 1 }];
XLSX.utils.book_append_sheet(wb, ws8, "08_Audit_Trail");

const xlsxPath = path.join(publicDir, 'Operationalyst_8_Sheet_Engineering_Benchmark_6.85Cr.xlsx');
XLSX.writeFile(wb, xlsxPath);
console.log('XLSX generated successfully:', xlsxPath);

// ==========================================
// 2. GENERATE 2-PAGE A4 EXECUTIVE BRIEF PDF
// ==========================================
function generatePdfBuffer() {
  const p1Stream = `
0.0588 0.0902 0.1647 rg
0 780 595.28 61.89 re f
1 1 1 rg
BT /F2 14 Tf 25 815 Td (OP-2026-8S-STD | OPERATIONALYST EXECUTIVE BRIEF) Tj ET
BT /F1 9 Tf 25 795 Td (6.85 Cr Industrial Engineering Working Capital Benchmark) Tj ET

0.97 0.96 0.95 rg
25 680 100 80 re f
0.0588 0.0902 0.1647 rg
25 680 100 80 re S
BT /F2 13 Tf 30 730 Td (Rs 6.85 Cr) Tj ET
BT /F1 8 Tf 30 705 Td (Book Stock) Tj ET
BT /F1 7 Tf 30 690 Td ((1,420 SKUs)) Tj ET

0.97 0.96 0.95 rg
135 680 100 80 re f
0.8 0.1 0.1 rg
135 680 100 80 re S
BT /F2 13 Tf 140 730 Td (Rs 1.18 Cr) Tj ET
0 0 0 rg
BT /F1 8 Tf 140 705 Td (Action Trap) Tj ET
BT /F1 7 Tf 140 690 Td ((292 SKUs)) Tj ET

0.97 0.96 0.95 rg
245 680 100 80 re f
0.08 0.5 0.2 rg
245 680 100 80 re S
0 0 0 rg
BT /F2 13 Tf 250 730 Td (Rs 74.35L) Tj ET
BT /F1 8 Tf 250 705 Td (Cash Floor) Tj ET
BT /F1 7 Tf 250 690 Td ((Immediate NRV)) Tj ET

0.97 0.96 0.95 rg
355 680 100 80 re f
0.9 0.4 0 rg
355 680 100 80 re S
0 0 0 rg
BT /F2 13 Tf 360 730 Td (Rs 25.96L/yr) Tj ET
BT /F1 8 Tf 360 705 Td (22% CC Burn) Tj ET
BT /F1 7 Tf 360 690 Td ((Annual Carrying)) Tj ET

0.97 0.96 0.95 rg
465 680 105 80 re f
0.9 0.4 0 rg
465 680 105 80 re S
0 0 0 rg
BT /F2 13 Tf 470 730 Td (Rs 9.40L/yr) Tj ET
BT /F1 8 Tf 470 705 Td (Freight Leak) Tj ET
BT /F1 7 Tf 470 690 Td ((Annualized 90d)) Tj ET

0.0588 0.0902 0.1647 rg
BT /F2 12 Tf 25 645 Td (Priority Floor Execution Queue & Actionable Trap) Tj ET
0 0 0 rg
BT /F1 9 Tf 25 625 Td (SKU Code               Book Value      NRV Floor       Action Plan) Tj ET
BT /F1 9 Tf 25 605 Td (RM-SS316-FLG-4402     Rs 14.80L       Rs 11.40L       Vendor Buyback / Swap) Tj ET
BT /F1 9 Tf 25 590 Td (RM-EN353-CRB-112      Rs 12.90L       Rs 10.20L       Re-allocation to Line) Tj ET
BT /F1 9 Tf 25 575 Td (RM-CUETP-BUS-309      Rs 11.85L       Rs 10.90L       Direct Smelter Swap) Tj ET
BT /F1 9 Tf 25 560 Td (FG-ALU-HSG-910A       Rs 9.60L        Rs 3.85L        Secondary Market Sale) Tj ET
BT /F1 9 Tf 25 545 Td (WIP-EN24-SHF-208      Rs 6.45L        Rs 5.97L        Complete Machining) Tj ET
BT /F1 9 Tf 25 530 Td (CLUSTER-REM-189       Rs 27.20L       Rs 7.93L        Batch Scrap Auction) Tj ET
BT /F2 9 Tf 25 510 Td (TOTAL (292 SKUs)       Rs 1.18 Cr      Rs 74.35L       Actionable Trap & Floor) Tj ET

0.0588 0.0902 0.1647 rg
BT /F2 12 Tf 25 465 Td (CARO 2020 Compliance & Bank DP Shield) Tj ET
0 0 0 rg
BT /F1 9 Tf 25 445 Td (Clause 3(ii)(a) 10% Class-wise Variance Audit:) Tj ET
BT /F1 9 Tf 25 430 Td (- Raw Materials (RM): Rs 2.94Cr book vs Rs 2.865Cr physical [2.55% variance] - COMPLIANT) Tj ET
BT /F1 9 Tf 25 415 Td (- Work in Progress (WIP): Rs 1.68Cr book vs Rs 1.629Cr physical [3.04% variance] - COMPLIANT) Tj ET
BT /F1 9 Tf 25 400 Td (- Finished Goods (FG): Rs 1.52Cr book vs Rs 1.491Cr physical [1.91% variance] - COMPLIANT) Tj ET
BT /F1 9 Tf 25 385 Td (- MRO & Spares: Rs 71L book vs Rs 69.85L physical [1.62% variance] - COMPLIANT) Tj ET
BT /F1 9 Tf 25 365 Td (Clause 3(ii)(b) Bank Drawing Power (DP) Reconciliation:) Tj ET
BT /F2 9 Tf 25 350 Td (- Bank DP Haircut Exposure: Rs 88,50,000 (75% advance rate under CARO 2020 Clause 3(ii)(b))) Tj ET

0.95 0.95 0.95 rg
25 25 545 35 re f
0 0 0 rg
BT /F1 7.5 Tf 30 40 Td (Operationalyst Executive MD/CFO Brief | OP-2026-8S-STD | Page 1 of 2) Tj ET
`;

  const p2Stream = `
0.0588 0.0902 0.1647 rg
0 780 595.28 61.89 re f
1 1 1 rg
BT /F2 14 Tf 25 815 Td (OP-2026-8S-STD | PAGE 2 - STRATEGIC LIQUIDITY & ROADMAP) Tj ET
BT /F1 9 Tf 25 795 Td (Ind AS 2 NRV Schedule, Freight Audit & 30-Day Execution Plan) Tj ET

0.0588 0.0902 0.1647 rg
BT /F2 12 Tf 25 745 Td (Total Year-1 Verified Liquidity Impact: Rs 1,09,71,000) Tj ET
0 0 0 rg
BT /F1 9 Tf 25 725 Td (Liquidity Breakdown: Cash Floor Rs 74.35L + Annual Burn Rs 25.96L + Freight Rs 9.40L) Tj ET

BT /F2 12 Tf 25 685 Td (Ind AS 2 Item-by-Item Valuation & Provision Schedule) Tj ET
BT /F1 9 Tf 25 665 Td (Ageing Bucket          SKUs    Total Cost      Realizable NRV  AS 2 Write-Down) Tj ET
BT /F1 9 Tf 25 645 Td (0-90 Days               912     Rs 4.18 Cr      Rs 4.18 Cr      Rs 0) Tj ET
BT /F1 9 Tf 25 630 Td (91-180 Days             292     Rs 1.245 Cr     Rs 1.192 Cr     Rs 53.00L) Tj ET
BT /F1 9 Tf 25 615 Td (181-365 Days            148     Rs 86.50L       Rs 56.85L       Rs 29.65L) Tj ET
BT /F1 9 Tf 25 600 Td (365+ Days Obsolete      50      Rs 31.50L       Rs 17.50L       Rs 14.00L) Tj ET
BT /F1 9 Tf 25 585 Td (365+ Days Shielded      18      Rs 24.50L       Rs 24.50L       Rs 0) Tj ET
BT /F2 9 Tf 25 565 Td (TOTAL IND AS 2 SCHEDULE 1,420   Rs 6.85 Cr      Rs 6.36 Cr      Rs 48.95L) Tj ET

0.0588 0.0902 0.1647 rg
BT /F2 12 Tf 25 525 Td (90-Day Freight Audit Summary) Tj ET
0 0 0 rg
BT /F1 9 Tf 25 505 Td (Corridor                Route                   90d Spend       Annual Leakage) Tj ET
BT /F1 9 Tf 25 485 Td (FRT-HOS-ORG-L04         Hosur -> Oragadam       Rs 18.20L       Rs 2.35L) Tj ET
BT /F1 9 Tf 25 470 Td (FRT-PUN-CHN-L09         Chakan -> Chennai       Rs 16.40L       Rs 3.02L) Tj ET
BT /F1 9 Tf 25 455 Td (FRT-AMB-SRP-L01         Ambattur -> Sriperumb.  Rs 9.40L        Rs 2.16L) Tj ET
BT /F1 9 Tf 25 440 Td (FRT-ORG-PRT-L12         Oragadam -> Ennore Port Rs 8.90L        Rs 1.87L) Tj ET
BT /F2 9 Tf 25 420 Td (TOTAL FREIGHT LEAKAGE    4 Core Corridors        Rs 52.90L       Rs 9.40L/yr) Tj ET

0.0588 0.0902 0.1647 rg
BT /F2 12 Tf 25 380 Td (30-Day MD/CFO Action Roadmap & Governance) Tj ET
0 0 0 rg
BT /F1 9 Tf 25 360 Td (- Block Rs 19,50,000 open auto-replenishment POs via ERP Min-Max reset rules.) Tj ET
BT /F1 9 Tf 25 345 Td (- Shield 18 critical CNC/VMC breakdown spares (Rs 24.50L) from scrap liquidation.) Tj ET
BT /F1 9 Tf 25 330 Td (- Enforce 7-day data purge SLA and SHA-256 vendor stripping protocol.) Tj ET

0.98 0.96 0.95 rg
20 60 555 130 re f
0.0588 0.0902 0.1647 rg
20 60 555 130 re S
BT /F2 8 Tf 25 175 Td (FOUNDER SIGN-OFF & ENGAGEMENT GOVERNANCE) Tj ET
0 0 0 rg
BT /F1 7.5 Tf 25 158 Td (C.JONES SNOWIN - Founder & Project Lead | Operationalyst (A Snowin Ventures Platform, Chennai)) Tj ET
BT /F1 7.5 Tf 25 145 Td (B.Com (Loyola College) - MBA (Supply Chain & Finance) - Udyam MSME: UDYAM-TN-02-0444630) Tj ET
BT /F1 7.5 Tf 25 132 Td (0% GST Bill of Supply - Rs 45,000 Fixed 48-Hr Audit with Rs 10,00,000+ Leak Guarantee) Tj ET
BT /F1 7.5 Tf 25 119 Td (on Rs 5 Cr+ Stock or Rs 0 Fee - Retainer: Rs 18,000/Qtr) Tj ET
BT /F1 7.5 Tf 25 106 Td (jonessnowin@operationalyst.com - +91 90805 40047) Tj ET
BT /F2 7.5 Tf 25 80 Td (Verified Founder Sign-off: C.JONES SNOWIN - UDYAM-TN-02-0444630) Tj ET
`;

  const objects = [];
  objects[1] = `<</Type /Catalog /Pages 2 0 R>>`;
  objects[2] = `<</Type /Pages /Count 2 /Kids [3 0 R 4 0 R]>>`;
  objects[3] = `<</Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources <</Font <</F1 5 0 R /F2 6 0 R>>>> /Contents 7 0 R>>`;
  objects[4] = `<</Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources <</Font <</F1 5 0 R /F2 6 0 R>>>> /Contents 8 0 R>>`;
  objects[5] = `<</Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding>>`;
  objects[6] = `<</Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding>>`;
  objects[7] = `<</Length ${Buffer.byteLength(p1Stream)}>>\nstream\n${p1Stream}\nendstream`;
  objects[8] = `<</Length ${Buffer.byteLength(p2Stream)}>>\nstream\n${p2Stream}\nendstream`;

  const pdfHeader = '%PDF-1.4\n';
  let body = '';
  const offsets = [];
  let currentOffset = Buffer.byteLength(pdfHeader);

  for (let i = 1; i <= 8; i++) {
    offsets[i] = currentOffset;
    const objStr = `${i} 0 obj\n${objects[i]}\nendobj\n`;
    body += objStr;
    currentOffset += Buffer.byteLength(objStr);
  }

  const xrefOffset = currentOffset;
  let xref = `xref\n0 9\n0000000000 65535 f \n`;
  for (let i = 1; i <= 8; i++) {
    xref += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
  }

  const trailer = `trailer\n<</Size 9 /Root 1 0 R>>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdfHeader + body + xref + trailer);
}

const pdfPath = path.join(publicDir, 'Operationalyst_2_Page_A4_Executive_CFO_Brief_6.85Cr.pdf');
fs.writeFileSync(pdfPath, generatePdfBuffer());
console.log('PDF generated successfully:', pdfPath);
