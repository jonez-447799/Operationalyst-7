export function cleanPartCode(raw: string): string {
  if (!raw) return '';
  return raw.trim().replace(/\s+/g, ' ').toUpperCase();
}

export function normalizeUom(raw: string): string {
  if (!raw) return '';
  const cleaned = raw.trim().toUpperCase();
  if (['NOS', 'PCS', 'EA', 'NO', 'PIECE', 'PIECES'].includes(cleaned)) return 'NOS';
  if (['KG', 'KGS', 'KILOGRAM', 'KILOGRAMS'].includes(cleaned)) return 'KG';
  if (['MTR', 'MTRS', 'METER', 'METERS', 'M'].includes(cleaned)) return 'MTR';
  if (['SET', 'SETS'].includes(cleaned)) return 'SET';
  if (['LTR', 'LTRS', 'LITER', 'LITERS', 'L'].includes(cleaned)) return 'LTR';
  return cleaned;
}

export function parseIndianNumber(raw: any): number {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : 0;
  if (raw === undefined || raw === null || raw === '') return 0;
  let str = String(raw).trim();
  if (!str) return 0;
  let isNegative = false;
  if (str.startsWith('(') && str.endsWith(')')) {
    isNegative = true;
    str = str.slice(1, -1).trim();
  }
  str = str.replace(/₹|\bINR(?:\.|\b)|\bRS(?:\.|\b)/gi, '').trim();
  if (str.startsWith('(') && str.endsWith(')')) {
    isNegative = true;
    str = str.slice(1, -1).trim();
  }
  str = str.replace(/\/-\s*$/, '').trim();
  str = str
    .replace(/(Dr|Cr)\.?\s*$/gi, (match) => {
      if (match.toUpperCase().startsWith('CR')) isNegative = true;
      return '';
    })
    .trim();
  str = str.replace(/\s*(NOS|PCS|EA|KG|KGS|MT|MTR|MTRS|SET|SETS|LTR|LTRS|BOXES|UNITS)\b\.?\s*$/gi, '');
  str = str.replace(/,/g, '').replace(/\s+/g, '');
  if (!/^[+-]?(\d+(\.\d+)?|\.\d+)$/.test(str)) return 0;
  const val = Number(str);
  if (!Number.isFinite(val)) return 0;
  return isNegative ? -Math.abs(val) : val;
}

export function parseIndianDate(raw: any): Date | null {
  if (!raw) return null;
  if (raw instanceof Date) return isNaN(raw.getTime()) ? null : raw;
  if (typeof raw === 'number') {
    const date = new Date(Math.round((raw - 25569) * 86400 * 1000));
    return isNaN(date.getTime()) ? null : date;
  }
  const str = String(raw).trim();
  const tallyMatch = str.match(/^(\d{1,2})[-/]([A-Za-z]{3})[-/](\d{2,4})$/);
  if (tallyMatch) {
    const day = parseInt(tallyMatch[1], 10);
    const monthStr = tallyMatch[2].toLowerCase();
    let year = parseInt(tallyMatch[3], 10);
    if (year < 100) year += 2000;
    const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
    const month = months.indexOf(monthStr);
    if (month !== -1) {
      return new Date(Date.UTC(year, month, day));
    }
  }
  const isoMatch = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (isoMatch) {
    return new Date(Date.UTC(parseInt(isoMatch[1], 10), parseInt(isoMatch[2], 10) - 1, parseInt(isoMatch[3], 10)));
  }
  const indMatch = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})$/);
  if (indMatch) {
    const day = parseInt(indMatch[1], 10);
    const month = parseInt(indMatch[2], 10) - 1;
    let year = parseInt(indMatch[3], 10);
    if (year < 100) year += 2000;
    return new Date(Date.UTC(year, month, day));
  }
  const parsed = new Date(str);
  return isNaN(parsed.getTime()) ? null : parsed;
}

export interface StockRow {
  partCode: string;
  description?: string;
  category?: string;
  uom: string;
  qty: number;
  unitCost: number;
  lastMovementDate?: string | Date;
}

export function runP1StockAudit(rows: StockRow[], auditAsOfDate: Date | string, annualCarryingRate = 0.22) {
  const asOf = parseIndianDate(auditAsOfDate) || new Date();
  const mergedMap = new Map<string, {
    partCode: string;
    description: string;
    category: string;
    uom: string;
    uomConflict: boolean;
    totalQty: number;
    unitCost: number;
    totalValue: number;
    lastMovementDate: Date | null;
  }>();

  for (const r of rows) {
    const code = cleanPartCode(r.partCode);
    if (!code) continue;
    const uom = normalizeUom(r.uom);
    const qty = parseIndianNumber(r.qty);
    const cost = parseIndianNumber(r.unitCost);
    const lastDate = r.lastMovementDate ? parseIndianDate(r.lastMovementDate) : null;
    const desc = r.description || '';
    const cat = r.category || '';

    if (!mergedMap.has(code)) {
      mergedMap.set(code, {
        partCode: code,
        description: desc,
        category: cat,
        uom,
        uomConflict: false,
        totalQty: qty,
        unitCost: cost,
        totalValue: qty * cost,
        lastMovementDate: lastDate
      });
    } else {
      const existing = mergedMap.get(code)!;
      if (existing.uom !== uom) {
        existing.uomConflict = true;
      }
      existing.totalQty += qty;
      existing.totalValue += qty * cost;
      if (cost > 0) existing.unitCost = cost;
      if (lastDate && (!existing.lastMovementDate || lastDate > existing.lastMovementDate)) {
        existing.lastMovementDate = lastDate;
      }
    }
  }

  const results: Array<{
    partCode: string;
    description: string;
    category: string;
    uom: string;
    uomConflict: boolean;
    totalQty: number;
    totalValue: number;
    idleDays: number;
    isIdleOver180: boolean;
    isSpareShielded: boolean;
    disposition: string;
    annualCarryingCost: number;
  }> = [];

  const spareRegex = /SPINDLE|BEARING|BRG|SERVO|PLC|BALLSCREW|DIE SPARE|CRITICAL SPARE|SEAL KIT|DRIVE CARD|ENCODER|HYDRAULIC PUMP|SPARE/i;

  for (const item of mergedMap.values()) {
    let idleDays = 0;
    if (item.lastMovementDate) {
      const diffMs = asOf.getTime() - item.lastMovementDate.getTime();
      idleDays = Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
    }
    const isIdleOver180 = idleDays > 180;
    const isSpareShielded = spareRegex.test(item.description) || spareRegex.test(item.category) || item.category.toUpperCase().includes('SPARE');

    let disposition = 'ACTIVE';
    if (isIdleOver180) {
      if (isSpareShielded) {
        disposition = 'DO NOT SCRAP (Spare)';
      } else if (item.category.toUpperCase().includes('ECN') || item.description.toUpperCase().includes('ECN')) {
        disposition = 'OEM ECN Claim';
      } else if (item.category.toUpperCase().includes('VENDOR') || item.description.toUpperCase().includes('RETURN')) {
        disposition = 'Vendor Credit Swap';
      } else {
        disposition = 'Re-machine / Scrap';
      }
    }

    const carryingCost = item.totalValue * annualCarryingRate * (idleDays / 365);

    results.push({
      partCode: item.partCode,
      description: item.description,
      category: item.category,
      uom: item.uom,
      uomConflict: item.uomConflict,
      totalQty: item.totalQty,
      totalValue: item.totalValue,
      idleDays,
      isIdleOver180,
      isSpareShielded,
      disposition,
      annualCarryingCost: carryingCost
    });
  }

  return results;
}

export interface OtifRow {
  invoiceNo: string;
  invoiceDate: string | Date;
  dispatchTime: string | Date;
  gateInTime: string | Date;
}

export function runP2OtifAudit(rows: OtifRow[]) {
  return rows.map(r => {
    const invDate = parseIndianDate(r.invoiceDate);
    const dispTime = parseIndianDate(r.dispatchTime);
    const gateIn = parseIndianDate(r.gateInTime);

    let dockLagHours = 0;
    if (dispTime && gateIn) {
      dockLagHours = (gateIn.getTime() - dispTime.getTime()) / (1000 * 60 * 60);
    }

    let isMonthEnd = false;
    if (invDate) {
      isMonthEnd = invDate.getUTCDate() >= 28;
    }

    let flag = 'NORMAL';
    if (isMonthEnd && dockLagHours > 12) {
      flag = 'FLAG: Month-End Phantom Billing (>12h Dock Lag)';
    }

    return {
      invoiceNo: r.invoiceNo,
      dockLagHours,
      isMonthEnd,
      flag
    };
  });
}

export interface FreightRow {
  lrNo: string;
  actualFreight: number;
  rateCardFreight: number;
  gateInTime?: string | Date;
  gateOutTime?: string | Date;
  freeHours?: number;
  detentionRatePerHour?: number;
  actualDetentionCharged?: number;
  truckCapacityTons?: number;
  loadedWeightTons?: number;
}

export function runP3FreightAudit(rows: FreightRow[]) {
  return rows.map(r => {
    const actualFreight = parseIndianNumber(r.actualFreight);
    const rateCardFreight = parseIndianNumber(r.rateCardFreight);
    const freightOvercharge = Math.max(0, actualFreight - rateCardFreight);

    const gateIn = r.gateInTime ? parseIndianDate(r.gateInTime) : null;
    const gateOut = r.gateOutTime ? parseIndianDate(r.gateOutTime) : null;
    const freeHrs = r.freeHours || 0;
    const detRate = r.detentionRatePerHour || 0;
    const actualDet = parseIndianNumber(r.actualDetentionCharged);

    let allowedDetention = 0;
    if (gateIn && gateOut) {
      const dwellHours = (gateOut.getTime() - gateIn.getTime()) / (1000 * 60 * 60);
      const billableHours = Math.max(0, dwellHours - freeHrs);
      allowedDetention = billableHours * detRate;
    }

    const detentionOvercharge = Math.max(0, actualDet - allowedDetention);

    const cap = parseIndianNumber(r.truckCapacityTons);
    const load = parseIndianNumber(r.loadedWeightTons);
    let payloadUtilPercent = 100;
    let truckUpsizingFlag = false;

    if (cap > 0) {
      payloadUtilPercent = (load / cap) * 100;
      if (payloadUtilPercent < 65) {
        truckUpsizingFlag = true;
      }
    }

    return {
      lrNo: r.lrNo,
      freightOvercharge,
      detentionOvercharge,
      payloadUtilPercent,
      truckUpsizingFlag,
      totalLeak: freightOvercharge + detentionOvercharge
    };
  });
}

export interface BinVarianceRow {
  partCode: string;
  physicalQty: number;
  systemQty: number;
  unpostedFloorSlipsQty?: number;
  lastGrnNumber?: string;
  lastMaterialIssueSlip?: string;
  lastDispatchChallan?: string;
}

export interface CutOffFreeze {
  lastGrnNumber: string;
  lastMaterialIssueSlip: string;
  lastDispatchChallan: string;
}

export function runP4BinVarianceAudit(rows: BinVarianceRow[], cutOff: CutOffFreeze) {
  return rows.map(r => {
    const code = cleanPartCode(r.partCode);
    const phys = parseIndianNumber(r.physicalQty);
    const sys = parseIndianNumber(r.systemQty);
    const unposted = parseIndianNumber(r.unpostedFloorSlipsQty);

    const adjustedSys = sys - unposted;
    const varianceQty = phys - adjustedSys;
    const variancePercent = adjustedSys !== 0 ? (Math.abs(varianceQty) / adjustedSys) * 100 : 0;

    const grnValid = !r.lastGrnNumber || r.lastGrnNumber === cutOff.lastGrnNumber;
    const slipValid = !r.lastMaterialIssueSlip || r.lastMaterialIssueSlip === cutOff.lastMaterialIssueSlip;
    const challanValid = !r.lastDispatchChallan || r.lastDispatchChallan === cutOff.lastDispatchChallan;
    const cutOffValid = grnValid && slipValid && challanValid;

    const caroClause3iiAFlag = variancePercent >= 10;

    return {
      partCode: code,
      physicalQty: phys,
      systemQty: sys,
      unpostedFloorSlipsQty: unposted,
      adjustedSystemQty: adjustedSys,
      varianceQty,
      variancePercent,
      cutOffValid,
      caroClause3iiAFlag
    };
  });
}
