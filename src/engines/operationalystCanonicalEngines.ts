/**
 * Operationalyst Canonical Engines & ERP Normalizer (Phase 1 & Phase 2)
 * Pure TypeScript implementation - 0 Node dependencies for browser safety.
 */

export interface RawErpRow {
  skuId?: string;
  itemDescription?: string;
  description?: string;
  category?: string;
  stockQty?: string | number;
  unitCost?: string | number;
  nrvFloorPrice?: string | number;
  ageDays?: string | number;
  lastMovementDate?: string;
  uom?: string;
  storageLocation?: string;
  isCriticalSpare?: boolean | string;
  isCriticalCncSpare?: boolean | string;
  leadTimeDays?: string | number;
  minSafetyQty?: string | number;
}

export interface QuarantinedRow {
  rawRow: RawErpRow;
  reasonCode: 'MISSING_SKU' | 'NEGATIVE_QTY' | 'INVALID_COST' | 'NAN_FIELD';
  message: string;
}

export interface NormalizedErpRow {
  skuId: string;
  itemDescription: string;
  description: string;
  category: string;
  stockQty: number;
  unitCost: number;
  nrvFloorPrice: number;
  ageDays: number;
  lastMovementDate: string;
  uom: string;
  isCriticalSpare: boolean;
  isCriticalCncSpare: boolean;
  leadTimeDays: number;
  minSafetyQty: number;
  totalBookValue: number;
  totalValue: number;
}

export interface NormalizationResult {
  validRows: NormalizedErpRow[];
  quarantinedRows: QuarantinedRow[];
}

export interface EngineP1Result {
  totalInventoryValue: number;
  deadStockValueOver180d: number;
  slowMovingValue91to180d: number;
  annualOdCarryingBurn22Pct: number;
  caroBankDpExposure75PctHaircut: number;
  as2Buckets: {
    b0to90: number;
    b91to180: number;
    b181to365: number;
    bOver365: number;
  };
  scrapRecoveryPotential: number;
  criticalCncSparesShieldedCount: number;
  criticalSpareRestockAlerts: {
    skuId: string;
    itemDescription: string;
    stockQty: number;
    minSafetyQty: number;
    leadTimeDays: number;
  }[];
}

export interface OtifDispatchRow {
  orderId: string;
  promisedDate: string;
  factoryDispatchDate: string;
  actualDeliveryDate: string;
  orderedQty: number;
  shippedQty: number;
}

export interface EngineP2Result {
  totalOrders: number;
  gate1FactoryDelayCount: number;
  gate2TransitDelayCount: number;
  shortShippedCount: number;
  perfectOtifCount: number;
  trueOtifPct: number;
}

export interface FreightShipmentRow {
  shipmentId: string;
  transporterCode: string;
  lrNumber: string;
  contractedRate: number;
  billedRate: number;
  detentionHours: number;
  freeWindowHours?: number;
  detentionRatePerHour?: number;
}

export interface EngineP3Result {
  totalBilledFreight: number;
  totalContractedFreight: number;
  overbillingAmount: number;
  detentionChargesAllowed: number;
  duplicateLrs: string[];
  auditedPayableFreight: number;
}

export interface BlindBinRow {
  skuId: string;
  bookQty: number;
  unitCost: number;
  pass1Count: number;
  pass2Count: number;
}

export interface EngineP4Result {
  totalItems: number;
  matchedCount: number;
  recountRequiredCount: number;
  totalShrinkageQty: number;
  totalShrinkageValue: number;
  totalSurplusQty: number;
  totalSurplusValue: number;
  netRupeeVariance: number;
}

export function parseIndianNumber(val: string | number | undefined | null): number {
  if (val === undefined || val === null || val === '') return NaN;
  if (typeof val === 'number') return val;
  
  let clean = val.toString().trim();
  clean = clean.replace(/₹|INR|RS|Rs|rs|\/|-/g, '');
  clean = clean.replace(/\s*(Nos|Kg|Kgs|Mtr|Mtrs|Pcs|Boxes|Units|Ltr|Ltrs)\b/gi, '');
  clean = clean.replace(/\s*(Cr|Dr)\b/gi, '');
  clean = clean.replace(/\s+/g, '');
  clean = clean.replace(/,/g, '');
  
  return parseFloat(clean);
}

export function parseErpDate(dateStr: string | undefined | null): string {
  if (!dateStr) return new Date().toISOString().split('T')[0];
  const s = dateStr.trim();
  if (/^\d{2}[-/]\d{2}[-/]\d{4}$/.test(s)) {
    const parts = s.split(/[-/]/);
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  }
  return s;
}

export function normalizeErpStockRegister(rows: RawErpRow[]): NormalizationResult {
  const validRows: NormalizedErpRow[] = [];
  const quarantinedRows: QuarantinedRow[] = [];

  for (const raw of rows) {
    const skuId = raw.skuId?.toString().trim();
    if (!skuId) {
      quarantinedRows.push({
        rawRow: raw,
        reasonCode: 'MISSING_SKU',
        message: 'SKU identifier is missing or blank.',
      });
      continue;
    }

    const stockQty = parseIndianNumber(raw.stockQty);
    if (isNaN(stockQty)) {
      quarantinedRows.push({
        rawRow: raw,
        reasonCode: 'NAN_FIELD',
        message: `stockQty '${raw.stockQty}' parsed to NaN.`,
      });
      continue;
    }
    if (stockQty < 0) {
      quarantinedRows.push({
        rawRow: raw,
        reasonCode: 'NEGATIVE_QTY',
        message: `Negative stock quantity encountered: ${stockQty}`,
      });
      continue;
    }

    const unitCost = parseIndianNumber(raw.unitCost);
    if (isNaN(unitCost) || unitCost < 0) {
      quarantinedRows.push({
        rawRow: raw,
        reasonCode: 'INVALID_COST',
        message: `Unit cost '${raw.unitCost}' is invalid or negative.`,
      });
      continue;
    }

    const nrvFloorPrice = parseIndianNumber(raw.nrvFloorPrice) || unitCost;
    const ageDays = parseIndianNumber(raw.ageDays) || 0;
    const leadTimeDays = parseIndianNumber(raw.leadTimeDays) || 0;
    const minSafetyQty = parseIndianNumber(raw.minSafetyQty) || 0;
    const criticalValue = raw.isCriticalSpare ?? raw.isCriticalCncSpare;
    const isCriticalSpare =
      Boolean(criticalValue) ||
      (typeof criticalValue === 'string' && ['true', '1', 'yes'].includes(criticalValue.toLowerCase()));
    const itemDescription = raw.itemDescription || raw.description || skuId;
    const totalBookValue = stockQty * unitCost;

    validRows.push({
      skuId,
      itemDescription,
      description: itemDescription,
      category: raw.category || 'GENERAL',
      stockQty,
      unitCost,
      nrvFloorPrice,
      ageDays,
      lastMovementDate: parseErpDate(raw.lastMovementDate),
      uom: raw.uom || 'Nos',
      isCriticalSpare,
      isCriticalCncSpare: isCriticalSpare,
      leadTimeDays,
      minSafetyQty,
      totalBookValue,
      totalValue: totalBookValue,
    });
  }

  return { validRows, quarantinedRows };
}

export function runEngineP1DeadStockCaroAndAs2(
  rows: NormalizedErpRow[],
  _auditDate?: string
): EngineP1Result {
  let totalInventoryValue = 0;
  let deadStockValueOver180d = 0;
  let slowMovingValue91to180d = 0;
  let scrapRecoveryPotential = 0;

  const as2Buckets = {
    b0to90: 0,
    b91to180: 0,
    b181to365: 0,
    bOver365: 0,
  };

  const criticalSpareRestockAlerts: EngineP1Result['criticalSpareRestockAlerts'] = [];
  let criticalCncSparesShieldedCount = 0;

  for (const item of rows) {
    const val = item.totalBookValue;
    totalInventoryValue += val;

    if (item.ageDays <= 90) {
      as2Buckets.b0to90 += val;
    } else if (item.ageDays <= 180) {
      as2Buckets.b91to180 += val;
      slowMovingValue91to180d += val;
    } else if (item.ageDays <= 365) {
      as2Buckets.b181to365 += val;
      if (!item.isCriticalSpare) deadStockValueOver180d += val;
    } else {
      as2Buckets.bOver365 += val;
      if (!item.isCriticalSpare) deadStockValueOver180d += val;
    }

    if (item.ageDays > 180 && !item.isCriticalSpare) {
      scrapRecoveryPotential += item.stockQty * item.nrvFloorPrice;
    } else if (item.ageDays > 180 && item.isCriticalSpare) {
      criticalCncSparesShieldedCount++;
    }

    const needsRestock = item.stockQty < item.minSafetyQty;
    const isLongLeadCritical = item.isCriticalSpare || item.leadTimeDays >= 60;
    if (isLongLeadCritical && needsRestock) {
      criticalSpareRestockAlerts.push({
        skuId: item.skuId,
        itemDescription: item.itemDescription,
        stockQty: item.stockQty,
        minSafetyQty: item.minSafetyQty,
        leadTimeDays: item.leadTimeDays,
      });
    }
  }

  const annualOdCarryingBurn22Pct = deadStockValueOver180d * 0.22;
  const caroBankDpExposure75PctHaircut = deadStockValueOver180d * 0.75;

  return {
    totalInventoryValue,
    deadStockValueOver180d,
    slowMovingValue91to180d,
    annualOdCarryingBurn22Pct,
    caroBankDpExposure75PctHaircut,
    as2Buckets,
    scrapRecoveryPotential,
    criticalCncSparesShieldedCount,
    criticalSpareRestockAlerts,
  };
}

export function runEngineP2DualGateOtif(orders: OtifDispatchRow[]): EngineP2Result {
  let totalOrders = orders.length;
  let gate1FactoryDelayCount = 0;
  let gate2TransitDelayCount = 0;
  let shortShippedCount = 0;
  let perfectOtifCount = 0;

  for (const order of orders) {
    const promised = new Date(order.promisedDate).getTime();
    const dispatched = new Date(order.factoryDispatchDate).getTime();
    const delivered = new Date(order.actualDeliveryDate).getTime();

    const factoryDelayed = dispatched > promised;
    const transitDelayed = delivered > promised && !factoryDelayed;
    const shortShipped = order.shippedQty < order.orderedQty;

    if (factoryDelayed) gate1FactoryDelayCount++;
    if (transitDelayed) gate2TransitDelayCount++;
    if (shortShipped) shortShippedCount++;

    if (!factoryDelayed && !transitDelayed && !shortShipped) {
      perfectOtifCount++;
    }
  }

  const trueOtifPct = totalOrders > 0 ? (perfectOtifCount / totalOrders) * 100 : 0;

  return {
    totalOrders,
    gate1FactoryDelayCount,
    gate2TransitDelayCount,
    shortShippedCount,
    perfectOtifCount,
    trueOtifPct,
  };
}

export function runEngineP3FreightAndDetentionAudit(shipments: FreightShipmentRow[]): EngineP3Result {
  let totalBilledFreight = 0;
  let totalContractedFreight = 0;
  let overbillingAmount = 0;
  let detentionChargesAllowed = 0;
  const seenLrKeys = new Set<string>();
  const duplicateLrs: string[] = [];

  for (const s of shipments) {
    const compositeKey = `${s.transporterCode.trim()}::${s.lrNumber.trim()}`;
    if (seenLrKeys.has(compositeKey)) {
      duplicateLrs.push(compositeKey);
    } else {
      seenLrKeys.add(compositeKey);
    }

    totalBilledFreight += s.billedRate;
    totalContractedFreight += s.contractedRate;

    if (s.billedRate > s.contractedRate) {
      overbillingAmount += (s.billedRate - s.contractedRate);
    }

    const freeWindow = s.freeWindowHours ?? 24;
    const hourlyRate = s.detentionRatePerHour ?? 200;
    if (s.detentionHours > freeWindow) {
      detentionChargesAllowed += (s.detentionHours - freeWindow) * hourlyRate;
    }
  }

  const auditedPayableFreight = totalContractedFreight + detentionChargesAllowed;

  return {
    totalBilledFreight,
    totalContractedFreight,
    overbillingAmount,
    detentionChargesAllowed,
    duplicateLrs,
    auditedPayableFreight,
  };
}

export function runEngineP4BlindBinVariance(items: BlindBinRow[]): EngineP4Result {
  let totalItems = items.length;
  let matchedCount = 0;
  let recountRequiredCount = 0;
  let totalShrinkageQty = 0;
  let totalShrinkageValue = 0;
  let totalSurplusQty = 0;
  let totalSurplusValue = 0;

  for (const item of items) {
    if (item.pass1Count !== item.pass2Count) {
      recountRequiredCount++;
      continue;
    }

    const physicalCount = item.pass1Count;
    const diff = physicalCount - item.bookQty;

    if (diff === 0) {
      matchedCount++;
    } else if (diff < 0) {
      const shrinkQty = Math.abs(diff);
      totalShrinkageQty += shrinkQty;
      totalShrinkageValue += shrinkQty * item.unitCost;
    } else {
      totalSurplusQty += diff;
      totalSurplusValue += diff * item.unitCost;
    }
  }

  const netRupeeVariance = totalSurplusValue - totalShrinkageValue;

  return {
    totalItems,
    matchedCount,
    recountRequiredCount,
    totalShrinkageQty,
    totalShrinkageValue,
    totalSurplusQty,
    totalSurplusValue,
    netRupeeVariance,
  };
}
