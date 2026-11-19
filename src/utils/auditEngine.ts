import * as XLSX from 'xlsx';

export interface ParsedSku {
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

export interface AuditSessionResult {
  skus: ParsedSku[];
  realSha256Hash: string;
  strippedColumns: string[];
  totalValue: number;
  totalAnnualBurn: number;
  deadStockValue: number;
  sparesCount: number;
  nonMovingCount: number;
}

const FORBIDDEN_PII_REGEX = /(vendor|supplier|party|gst|gstin|pan|invoice|bill_no|phone|mobile|email|address|buyer)/i;
const SPARES_REGEX = /\b(bearing|spindle|sensor|interlock|vfd|plc|servo|seal|relay|contactor|encoder|ballscrew|thyristor|solenoid)\b/i;

function parseErpDate(val: any): Date {
  if (!val) return new Date();
  if (val instanceof Date) return val;
  if (typeof val === 'number') {
    return new Date(Math.round((val - 25569) * 86400 * 1000));
  }
  const str = String(val).trim();
  const ddmmyyyy = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (ddmmyyyy) {
    return new Date(parseInt(ddmmyyyy[3], 10), parseInt(ddmmyyyy[2], 10) - 1, parseInt(ddmmyyyy[1], 10));
  }
  const parsed = new Date(str);
  return isNaN(parsed.getTime()) ? new Date() : parsed;
}

function calculateBracket(days: number): "0-90d Active" | "91-180d Slow" | "181-365d Non-Moving" | ">365d Dead Stock" {
  if (days <= 90) return "0-90d Active";
  if (days <= 180) return "91-180d Slow";
  if (days <= 365) return "181-365d Non-Moving";
  return ">365d Dead Stock";
}

export async function processUploadedErpFile(file: File, customWhitelist?: string[]): Promise<AuditSessionResult> {
  const arrayBuffer = await file.arrayBuffer();
  
  const hashBuffer = await crypto.subtle.digest('SHA-256', arrayBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const realSha256Hash = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

  const workbook = XLSX.read(arrayBuffer, { type: 'array', cellDates: true });
  const firstSheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[firstSheetName];
  
  const rawRows: Record<string, any>[] = XLSX.utils.sheet_to_json(worksheet, { defval: '' });
  if (rawRows.length === 0) {
    return {
      skus: [],
      realSha256Hash,
      strippedColumns: [],
      totalValue: 0,
      totalAnnualBurn: 0,
      deadStockValue: 0,
      sparesCount: 0,
      nonMovingCount: 0
    };
  }

  const firstRowKeys = Object.keys(rawRows[0]);
  const strippedColumns: string[] = [];
  const allowedKeys: string[] = [];

  firstRowKeys.forEach(key => {
    if (FORBIDDEN_PII_REGEX.test(key)) {
      strippedColumns.push(key);
    } else {
      allowedKeys.push(key);
    }
  });

  const now = new Date();
  const customRegex = customWhitelist && customWhitelist.length > 0
    ? new RegExp(`\\b(${customWhitelist.join('|')})\\b`, 'i')
    : null;

  const skus: ParsedSku[] = rawRows.map((row, idx) => {
    const partId = String(row['Part_ID'] || row['Part ID'] || row['part_id'] || row['SKU'] || row['Item'] || `SKU-${idx + 1}`);
    const desc = String(row['Part_Description'] || row['Description'] || row['desc'] || row['Item Description'] || `Item ${idx + 1}`);
    const qty = Number(row['Closing_Stock_Qty'] || row['Qty'] || row['Quantity'] || row['qty'] || 0);
    const cost = Number(row['Unit_Cost_INR'] || row['Unit Cost'] || row['Cost'] || row['cost'] || row['Price'] || 0);
    const dateVal = row['Last_Movement_Date'] || row['Movement Date'] || row['Date'] || row['last_movement'];

    const moveDate = parseErpDate(dateVal);
    const daysIdle = Math.max(0, Math.floor((now.getTime() - moveDate.getTime()) / (1000 * 3600 * 24)));
    const bookValue = qty * cost;
    const annualBurn = Math.round(bookValue * 0.22);

    const isSparesByRegex = SPARES_REGEX.test(desc) || (customRegex ? customRegex.test(desc) : false);

    return {
      partId,
      desc,
      qty,
      cost,
      bookValue,
      daysIdle,
      annualBurn,
      isProtectedSpare: isSparesByRegex,
      bracket: calculateBracket(daysIdle)
    };
  });

  let totalValue = 0;
  let totalAnnualBurn = 0;
  let deadStockValue = 0;
  let sparesCount = 0;
  let nonMovingCount = 0;

  skus.forEach(s => {
    totalValue += s.bookValue;
    totalAnnualBurn += s.annualBurn;
    if (s.bracket === ">365d Dead Stock") deadStockValue += s.bookValue;
    if (s.isProtectedSpare) sparesCount++;
    if (s.bracket === "181-365d Non-Moving" || s.bracket === ">365d Dead Stock") nonMovingCount++;
  });

  return {
    skus,
    realSha256Hash,
    strippedColumns,
    totalValue,
    totalAnnualBurn,
    deadStockValue,
    sparesCount,
    nonMovingCount
  };
}

export function exportSixSheetDossier(
  data: AuditSessionResult | { skus: ParsedSku[]; realSha256Hash?: string; strippedColumns?: string[] },
  plantName: string = 'Ambattur Plant 20'
) {
  const skus = data.skus || [];
  const hash = data.realSha256Hash || 'N/A';

  const totalVal = skus.reduce((a, b) => a + b.bookValue, 0);
  const totalBurn = skus.reduce((a, b) => a + b.annualBurn, 0);
  const execSummary = [
    { Parameter: 'Plant Name', Value: plantName },
    { Parameter: 'DELCERT Cryptographic SHA-256 Hash', Value: hash },
    { Parameter: 'Total SKUs Audited', Value: skus.length },
    { Parameter: 'Total Inventory Valuation (INR)', Value: totalVal },
    { Parameter: 'Total Annual Carrying Cost / Burn (INR)', Value: totalBurn },
    { Parameter: 'Stripped PII Columns Count', Value: data.strippedColumns?.length || 0 }
  ];

  const hitlist = skus
    .filter(s => s.daysIdle > 180 && !s.isProtectedSpare)
    .map(s => ({
      'Part ID': s.partId,
      'Description': s.desc,
      'Qty': s.qty,
      'Unit Cost (INR)': s.cost,
      'Book Value (INR)': s.bookValue,
      'Days Idle': s.daysIdle,
      'Annual Carrying Burn (INR)': s.annualBurn,
      'Aging Bracket': s.bracket
    }));

  const agingMatrix = [
    { Bracket: '0-90d Active', Count: skus.filter(s => s.bracket === '0-90d Active').length, Valuation: skus.filter(s => s.bracket === '0-90d Active').reduce((a, b) => a + b.bookValue, 0) },
    { Bracket: '91-180d Slow', Count: skus.filter(s => s.bracket === '91-180d Slow').length, Valuation: skus.filter(s => s.bracket === '91-180d Slow').reduce((a, b) => a + b.bookValue, 0) },
    { Bracket: '181-365d Non-Moving', Count: skus.filter(s => s.bracket === '181-365d Non-Moving').length, Valuation: skus.filter(s => s.bracket === '181-365d Non-Moving').reduce((a, b) => a + b.bookValue, 0) },
    { Bracket: '>365d Dead Stock', Count: skus.filter(s => s.bracket === '>365d Dead Stock').length, Valuation: skus.filter(s => s.bracket === '>365d Dead Stock').reduce((a, b) => a + b.bookValue, 0) }
  ];

  const sortedByVal = [...skus].sort((a, b) => b.bookValue - a.bookValue);
  let cumulative = 0;
  const pareto = sortedByVal.map(s => {
    cumulative += s.bookValue;
    const cumPct = totalVal > 0 ? (cumulative / totalVal) * 100 : 0;
    return {
      'Part ID': s.partId,
      'Description': s.desc,
      'Book Value (INR)': s.bookValue,
      'Cumulative Value (INR)': cumulative,
      'Cumulative %': cumPct.toFixed(2) + '%'
    };
  });

  const sparesShield = skus
    .filter(s => s.isProtectedSpare)
    .map(s => ({
      'Part ID': s.partId,
      'Description': s.desc,
      'Qty': s.qty,
      'Book Value (INR)': s.bookValue,
      'Days Idle': s.daysIdle,
      'Shield Status': 'Protected Breakdown Spare'
    }));

  const delcert = [
    { Field: 'Audit Hash (SHA-256)', Value: hash },
    { Field: 'Sanitization Status', Value: data.strippedColumns && data.strippedColumns.length > 0 ? `Stripped ${data.strippedColumns.join(', ')}` : 'Clean (No PII detected)' },
    { Field: 'Timestamp', Value: new Date().toISOString() },
    { Field: 'Verification Standard', Value: 'Item 09 DELCERT Cryptographic Proof' }
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(execSummary), '01_Exec_Summary');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(hitlist), '02_Actionable_Hitlist');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(agingMatrix), '03_Aging_Matrix');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(pareto), '04_Pareto_80_20');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(sparesShield), '05_Item07_Spares_Shield');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(delcert), '06_Item09_DELCERT');

  XLSX.writeFile(wb, `${plantName.replace(/\s+/g, '_')}_Audit_Dossier.xlsx`);
}
