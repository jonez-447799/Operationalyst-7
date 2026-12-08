/**
 * Operationalyst Canonical Engines & ERP Normalizer (Phase 1 & Phase 2)
 * Pure TypeScript implementation - 0 Node dependencies for browser safety.
 * Enforces RFC-4180 CSV parsing, Tally/SAP/Busy header alias resolution,
 * Web Crypto SHA-256 client-side vendor stripping, and OP-13 OWASP formula sanitization.
 */

import { resolveP1InventoryColumns } from '../utils/columnAliasResolver';

export const CRITICAL_PROTECTED_SPARE_SKUS = new Set<string>([
  'SP-2210',
  'MRO-SIEM-PLC-840D',
  'MRO-FANUC-SRV-09',
  'MRO-INDUCT-SCR-12',
  'MRO-NSK-7018-CTY',
  'MRO-REX-PV7-HYD',
  'MRO-MAZAK-SPN-01',
  'MRO-HAAS-ENC-02',
  'MRO-DMG-ATC-03',
  'MRO-MITS-DRV-04',
  'MRO-HEID-SCL-05',
  'MRO-THK-BLS-06',
  'MRO-BOSCH-PROP-07',
  'MRO-FAG-7214-08',
  'MRO-OMRON-SAF-10',
  'MRO-ABB-VFD-11',
  'MRO-SMC-PNEU-13',
  'MRO-REN-PRB-14',
  'MRO-SCHUNK-CHK-15',
]);

export const FORBIDDEN_VENDOR_PII_KEYS = new Set<string>([
  'vendor_name',
  'supplier_name',
  'party_gstin',
  'vendor_phone',
  'supplier_gstin',
  'vendor_gstin',
]);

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
  vendorHash?: string;
  [key: string]: unknown;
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
  totalBookValuePaise?: number;
  vendorHash?: string;
}

export interface NormalizationResult {
  validRows: NormalizedErpRow[];
  quarantinedRows: QuarantinedRow[];
}

export interface ClientSha256StripResult {
  sanitizedRows: Array<Record<string, unknown>>;
  strippedColumns: string[];
  vendorHashes: Array<{ rowIndex: number; column: string; vendorHash: string }>;
}

export interface EngineP1Result {
  totalInventoryValue: number;
  deadStockValueOver180d: number;
  slowMovingValue91to180d: number;
  annualOdCarryingBurn22Pct: number;
  caroBankDpExposure75PctHaircut: number;
  totalInventoryValuePaise?: number;
  deadStockValueOver180dPaise?: number;
  slowMovingValue91to180dPaise?: number;
  annualOdCarryingBurn22PctPaise?: number;
  caroBankDpExposure75PctHaircutPaise?: number;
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

const MICRO_SCALE_DIGITS = 6;
const MICRO_SCALE_FACTOR = 1_000_000n;
const PAISE_SCALE_DIGITS = 2;
const MICRO_PRODUCT_TO_PAISE_DIVISOR = 10_000_000_000n;

function roundHalfUpDivBigInt(numerator: bigint, denominator: bigint): bigint {
  const negative = numerator < 0n;
  const absNum = negative ? -numerator : numerator;
  const quotient = (absNum + denominator / 2n) / denominator;
  return negative && quotient > 0n ? -quotient : quotient;
}

function parseDecimalStringToScaledBigInt(clean: string, scaleDigits: number): bigint {
  const negative = clean.startsWith('-');
  const unsigned = clean.replace(/^[+-]/, '');
  const [intPartRaw = '0', fracPartRaw = ''] = unsigned.split('.');
  const intPart = intPartRaw || '0';
  const padded = fracPartRaw.padEnd(scaleDigits + 1, '0');
  const keptFrac = padded.slice(0, scaleDigits);
  const nextDigit = Number(padded[scaleDigits] ?? '0');
  const scaleFactor = 10n ** BigInt(scaleDigits);
  let mag = BigInt(intPart) * scaleFactor + (keptFrac ? BigInt(keptFrac) : 0n);
  if (nextDigit >= 5) {
    mag += 1n;
  }
  return negative && mag > 0n ? -mag : mag;
}

function scaledBigIntToString(scaled: bigint, scaleDigits: number, trimTrailingZeros: boolean): string {
  const negative = scaled < 0n;
  const absVal = negative ? -scaled : scaled;
  const scaleFactor = 10n ** BigInt(scaleDigits);
  const intPart = absVal / scaleFactor;
  const fracPart = absVal % scaleFactor;
  let fracStr = fracPart.toString().padStart(scaleDigits, '0');
  if (trimTrailingZeros) {
    fracStr = fracStr.replace(/0+$/, '');
  }
  const sign = negative && absVal > 0n ? '-' : '';
  return fracStr.length > 0 ? `${sign}${intPart.toString()}.${fracStr}` : `${sign}${intPart.toString()}`;
}

export function isProtectedCriticalSpareSku(skuId: string, explicitFlag?: unknown): boolean {
  const normSku = stripOwaspFormulaPrefixes(skuId).trim().toUpperCase();
  if (CRITICAL_PROTECTED_SPARE_SKUS.has(normSku)) {
    return true;
  }
  if (explicitFlag === true) {
    return true;
  }
  if (
    typeof explicitFlag === 'string' &&
    ['true', '1', 'yes', 'y'].includes(explicitFlag.trim().toLowerCase())
  ) {
    return true;
  }
  return false;
}

export function cleanIndianNumericString(val: string | number | undefined | null): string | null {
  if (val === undefined || val === null || val === '') return null;
  if (typeof val === 'number') {
    if (!Number.isFinite(val)) return null;
    const rawStr = val.toString();
    if (!/[eE]/.test(rawStr)) return rawStr;
    return val.toFixed(12).replace(/\.?0+$/, '') || '0';
  }

  let clean = val.toString().trim();
  if (!clean) return null;

  let isNegativeParen = false;
  if (/^\(.*\)$/.test(clean)) {
    isNegativeParen = true;
    clean = clean.slice(1, -1).trim();
  }

  clean = clean.replace(/₹|\bINR(?:\.|\b)|\bRS(?:\.|\b)/gi, '').trim();
  if (/^\(.*\)$/.test(clean)) {
    isNegativeParen = true;
    clean = clean.slice(1, -1).trim();
  }
  clean = clean.replace(/\/-\s*$/, '').trim();
  clean = clean.replace(/\s*(Nos|Kg|Kgs|Mtr|Mtrs|Pcs|Boxes|Units|Ltr|Ltrs)\b\.?/gi, '');
  clean = clean.replace(/\s*(Cr|Dr)\b/gi, '');
  clean = clean.replace(/,/g, '');
  clean = clean.replace(/\s+/g, '');

  if (isNegativeParen && !clean.startsWith('-')) {
    clean = '-' + clean.replace(/^\+/, '');
  }

  if (!/^[+-]?(\d+(\.\d+)?|\.\d+)$/.test(clean)) {
    return null;
  }

  return clean;
}

export function parseIndianDecimalMicro(val: string | number | undefined | null): bigint | null {
  const clean = cleanIndianNumericString(val);
  if (clean === null) return null;
  return parseDecimalStringToScaledBigInt(clean, MICRO_SCALE_DIGITS);
}

export function parseIndianAmountPaise(val: string | number | undefined | null): bigint | null {
  const clean = cleanIndianNumericString(val);
  if (clean === null) return null;
  return parseDecimalStringToScaledBigInt(clean, PAISE_SCALE_DIGITS);
}

export function multiplyMicroToPaise(qtyMicro: bigint, costMicro: bigint): bigint {
  return roundHalfUpDivBigInt(qtyMicro * costMicro, MICRO_PRODUCT_TO_PAISE_DIVISOR);
}

/**
 * Exact, unrounded qty × cost product at micro × micro scale (1e-12 INR).
 * Use this for aggregation so sub-paise line values are preserved until the
 * final total is rounded once via `microProductToPaise` (0 paise drift).
 */
export function multiplyMicroExact(qtyMicro: bigint, costMicro: bigint): bigint {
  return qtyMicro * costMicro;
}

/**
 * Rounds an aggregated micro × micro product (1e-12 INR) to integer paise (ROUND_HALF_UP).
 */
export function microProductToPaise(microProduct: bigint): bigint {
  return roundHalfUpDivBigInt(microProduct, MICRO_PRODUCT_TO_PAISE_DIVISOR);
}

/**
 * Lifts an integer-paise amount to micro × micro product scale (1e-12 INR) without loss.
 */
export function paiseToMicroProduct(paise: bigint): bigint {
  return paise * MICRO_PRODUCT_TO_PAISE_DIVISOR;
}

export function paiseToInrString(paise: bigint): string {
  return scaledBigIntToString(paise, PAISE_SCALE_DIGITS, false);
}

export function paiseToInrNumber(paise: bigint): number {
  return Number(scaledBigIntToString(paise, PAISE_SCALE_DIGITS, true));
}

export function microToQuantityNumber(micro: bigint): number {
  return Number(scaledBigIntToString(micro, MICRO_SCALE_DIGITS, true));
}

/**
 * OP-13: Recursively strips leading OWASP CSV/Excel formula injection triggers
 * (=, +, -, @, \t, \r, |) and leading whitespace/control chars from text fields.
 */
export function stripOwaspFormulaPrefixes(val: unknown): string {
  if (val === null || val === undefined) return '';
  let current = String(val);
  const rx = /^[\s\u0000-\u001F]*[=+\-@\t\r|]+/;
  while (rx.test(current)) {
    current = current.replace(rx, '');
  }
  return current.trim();
}

/**
 * RFC-4180 compliant CSV parser supporting quoted commas (e.g. "₹1,450.00"),
 * escaped quotes (""), and CRLF/LF line endings.
 */
export function parseRfc4180Csv(csvText: string): {
  headers: string[];
  rows: Array<Record<string, string>>;
} {
  const input = String(csvText || '').replace(/^\uFEFF/, '');
  if (!input.trim()) return { headers: [], rows: [] };

  const records: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    const next = input[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(field.trim());
      if (row.some((c) => c.length > 0)) records.push(row);
      row = [];
      field = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(field.trim());
      if (row.some((c) => c.length > 0)) records.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  row.push(field.trim());
  if (row.some((c) => c.length > 0)) records.push(row);

  if (records.length < 2) {
    return { headers: records[0] || [], rows: [] };
  }

  const headers = records[0].map((h) => h.trim());
  const rows: Array<Record<string, string>> = [];

  for (let r = 1; r < records.length; r++) {
    const cols = records[r];
    const obj: Record<string, string> = {};
    for (let c = 0; c < headers.length; c++) {
      obj[headers[c]] = cols[c] ?? '';
    }
    rows.push(obj);
  }

  return { headers, rows };
}

/**
 * Browser Web Crypto SHA-256 vendor PII stripping.
 * Removes vendor_name, supplier_name, party_gstin, and vendor_phone before data leaves browser.
 */
export async function stripVendorColumnsClientSideSha256(
  rawRows: Array<Record<string, unknown>>,
  clientSalt: string = 'operationalyst-browser-salt'
): Promise<ClientSha256StripResult> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error('Web Crypto SubtleCrypto SHA-256 is required for client-side vendor stripping.');
  }

  const strippedSet = new Set<string>();
  const vendorHashes: Array<{ rowIndex: number; column: string; vendorHash: string }> = [];
  const sanitizedRows: Array<Record<string, unknown>> = [];

  const hashText = async (rawVal: string): Promise<string> => {
    const payload = `${clientSalt.trim()}::${rawVal.trim().toUpperCase()}`;
    const bytes = new TextEncoder().encode(payload);
    const digest = await subtle.digest('SHA-256', bytes);
    const hex = Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
      .slice(0, 16)
      .toUpperCase();
    return `VND_${hex}`;
  };

  for (let i = 0; i < rawRows.length; i++) {
    const row = rawRows[i] || {};
    const next: Record<string, unknown> = {};
    const piiTokens: string[] = [];

    for (const [k, v] of Object.entries(row)) {
      const normKey = k.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
      if (FORBIDDEN_VENDOR_PII_KEYS.has(normKey)) {
        strippedSet.add(k);
        const strVal = String(v ?? '').trim();
        if (strVal.length > 0) {
          const singleHash = await hashText(`${normKey}=${strVal}`);
          vendorHashes.push({ rowIndex: i + 1, column: k, vendorHash: singleHash });
          piiTokens.push(`${normKey}=${strVal}`);
        }
      } else {
        next[k] = v;
      }
    }

    if (piiTokens.length > 0) {
      next.vendorHash = await hashText(piiTokens.join('|'));
    }
    sanitizedRows.push(next);
  }

  return {
    sanitizedRows,
    strippedColumns: Array.from(strippedSet).sort(),
    vendorHashes,
  };
}

/**
 * Parses Indian comma currency strings while strictly preserving negative signs
 * so negative stock or unit costs are quarantined instead of flipped positive.
 */
export function parseIndianNumber(val: string | number | undefined | null): number {
  if (typeof val === 'number') return Number.isFinite(val) ? val : NaN;
  const clean = cleanIndianNumericString(val);
  if (clean === null) return NaN;
  const num = Number(clean);
  return Number.isFinite(num) ? num : NaN;
}

const MONTH_ABBR: Record<string, number> = {
  jan: 1,
  feb: 2,
  mar: 3,
  apr: 4,
  may: 5,
  jun: 6,
  jul: 7,
  aug: 8,
  sep: 9,
  sept: 9,
  oct: 10,
  nov: 11,
  dec: 12,
};

function isValidYmd(year: number, month: number, day: number): boolean {
  if (year < 1970 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) return false;
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

function fmtYmd(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function parseErpDate(dateStr: string | undefined | null): string {
  if (!dateStr) return new Date().toISOString().split('T')[0];
  const s = dateStr.trim();
  if (!s) return new Date().toISOString().split('T')[0];

  const isoMatch = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[T\s].*)?$/);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]);
    const d = Number(isoMatch[3]);
    if (isValidYmd(y, m, d)) return fmtYmd(y, m, d);
  }

  const namedMatch = s.match(/^(\d{1,2})[-/\s.]([A-Za-z]{3,4})[-/\s.](\d{2,4})$/);
  if (namedMatch) {
    const d = Number(namedMatch[1]);
    const m = MONTH_ABBR[namedMatch[2].toLowerCase()];
    let y = Number(namedMatch[3]);
    if (y < 100) y += 2000;
    if (m && isValidYmd(y, m, d)) return fmtYmd(y, m, d);
  }

  const dmyMatch = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/);
  if (dmyMatch) {
    const p1 = Number(dmyMatch[1]);
    const p2 = Number(dmyMatch[2]);
    let y = Number(dmyMatch[3]);
    if (y < 100) y += 2000;
    // Indian ERP default DD/MM/YYYY; fall back to MM/DD/YYYY only if p2 > 12
    const day = p2 > 12 ? p2 : p1;
    const month = p2 > 12 ? p1 : p2;
    if (isValidYmd(y, month, day)) return fmtYmd(y, month, day);
  }

  return s;
}

function computeAgeDaysBetween(lastMovementDate: string, auditDate?: string): number | null {
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(lastMovementDate.trim());
  if (!isoMatch) return null;
  const refIso = auditDate && /^\d{4}-\d{2}-\d{2}$/.test(auditDate.trim())
    ? auditDate.trim()
    : new Date().toISOString().split('T')[0];
  const moveMs = Date.parse(`${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}T00:00:00Z`);
  const auditMs = Date.parse(`${refIso}T00:00:00Z`);
  if (Number.isNaN(moveMs) || Number.isNaN(auditMs)) return null;
  return Math.max(0, Math.floor((auditMs - moveMs) / 86_400_000));
}

export function normalizeErpStockRegister(
  rows: RawErpRow[],
  auditDate?: string
): NormalizationResult {
  const validRows: NormalizedErpRow[] = [];
  const quarantinedRows: QuarantinedRow[] = [];

  const resolved = resolveP1InventoryColumns(rows as Array<Record<string, unknown>>);

  for (let i = 0; i < rows.length; i++) {
    const raw = rows[i] || {};
    const mapped = resolved.mappedRows[i] || {};

    const rawSkuCandidate =
      raw.skuId ?? mapped.Part_ID ?? raw.Part_ID ?? raw.part_id ?? raw.sku_code ?? raw.sku;
    const skuId = stripOwaspFormulaPrefixes(rawSkuCandidate);

    if (!skuId) {
      quarantinedRows.push({
        rawRow: raw,
        reasonCode: 'MISSING_SKU',
        message: 'SKU identifier is missing or blank.',
      });
      continue;
    }

    const rawQtyCandidate =
      raw.stockQty ?? mapped.Closing_Stock_Qty ?? raw.Closing_Stock_Qty ?? raw.qty_on_hand;
    const stockQtyMicro = parseIndianDecimalMicro(
      rawQtyCandidate as string | number | undefined
    );
    if (stockQtyMicro === null) {
      quarantinedRows.push({
        rawRow: raw,
        reasonCode: 'NAN_FIELD',
        message: `stockQty '${String(rawQtyCandidate ?? '')}' parsed to NaN.`,
      });
      continue;
    }
    const stockQty = microToQuantityNumber(stockQtyMicro);
    if (stockQtyMicro < 0n) {
      quarantinedRows.push({
        rawRow: raw,
        reasonCode: 'NEGATIVE_QTY',
        message: `Negative stock quantity encountered: ${stockQty}`,
      });
      continue;
    }

    const rawCostCandidate =
      raw.unitCost ?? mapped.Unit_Cost_INR ?? raw.Unit_Cost_INR ?? raw.unit_cost_inr;
    const unitCostMicro = parseIndianDecimalMicro(
      rawCostCandidate as string | number | undefined
    );
    if (unitCostMicro === null || unitCostMicro < 0n) {
      quarantinedRows.push({
        rawRow: raw,
        reasonCode: 'INVALID_COST',
        message: `Unit cost '${String(rawCostCandidate ?? '')}' is invalid or negative.`,
      });
      continue;
    }
    const unitCost = microToQuantityNumber(unitCostMicro);

    const rawNrvMicro = parseIndianDecimalMicro(raw.nrvFloorPrice);
    const nrvMicro =
      rawNrvMicro === null || rawNrvMicro < 0n ? unitCostMicro : rawNrvMicro;
    const nrvFloorPrice = microToQuantityNumber(nrvMicro);

    const rawMoveCandidate =
      raw.lastMovementDate ??
      mapped.Last_Movement_Date ??
      raw.Last_Movement_Date ??
      raw.last_movement_date;
    const lastMovementDate = parseErpDate(
      rawMoveCandidate !== undefined ? String(rawMoveCandidate) : undefined
    );

    const parsedAge = parseIndianNumber(raw.ageDays);
    const computedAge = computeAgeDaysBetween(lastMovementDate, auditDate);
    const ageDays = !isNaN(parsedAge) && parsedAge >= 0 ? parsedAge : (computedAge ?? 0);

    const parsedLead = parseIndianNumber(raw.leadTimeDays);
    const leadTimeDays = isNaN(parsedLead) ? 0 : parsedLead;
    const parsedSafety = parseIndianNumber(raw.minSafetyQty);
    const minSafetyQty = isNaN(parsedSafety) ? 0 : parsedSafety;

    const criticalValue =
      raw.isCriticalSpare ??
      raw.isCriticalCncSpare ??
      mapped.Is_Reserve_Spare ??
      raw.Is_Reserve_Spare;
    const isCriticalSpare = isProtectedCriticalSpareSku(skuId, criticalValue);

    const rawDescCandidate =
      raw.itemDescription ??
      raw.description ??
      mapped.Part_Description ??
      raw.Part_Description ??
      raw.item_name;
    const itemDescription = stripOwaspFormulaPrefixes(rawDescCandidate) || skuId;
    const category =
      stripOwaspFormulaPrefixes(raw.category ?? mapped.Category ?? raw.Category) || 'GENERAL';
    const totalBookValuePaise = multiplyMicroToPaise(stockQtyMicro, unitCostMicro);
    const totalBookValue = paiseToInrNumber(totalBookValuePaise);

    validRows.push({
      skuId,
      itemDescription,
      description: itemDescription,
      category,
      stockQty,
      unitCost,
      nrvFloorPrice,
      ageDays,
      lastMovementDate,
      uom: stripOwaspFormulaPrefixes(raw.uom) || 'Nos',
      isCriticalSpare,
      isCriticalCncSpare: isCriticalSpare,
      leadTimeDays,
      minSafetyQty,
      totalBookValue,
      totalValue: totalBookValue,
      totalBookValuePaise: Number(totalBookValuePaise),
      ...(typeof raw.vendorHash === 'string' ? { vendorHash: raw.vendorHash } : {}),
    });
  }

  return { validRows, quarantinedRows };
}

export async function parseAndNormalizeDirtyErpCsv(
  csvText: string,
  auditDate: string,
  clientSalt: string = 'operationalyst-browser-salt'
): Promise<{
  headers: string[];
  strippedColumns: string[];
  vendorHashes: Array<{ rowIndex: number; column: string; vendorHash: string }>;
  normalization: NormalizationResult;
  p1: EngineP1Result;
}> {
  const { headers, rows } = parseRfc4180Csv(csvText);
  const stripRes = await stripVendorColumnsClientSideSha256(rows, clientSalt);
  const normalization = normalizeErpStockRegister(stripRes.sanitizedRows as RawErpRow[], auditDate);
  const p1 = runEngineP1DeadStockCaroAndAs2(normalization.validRows, auditDate);
  return {
    headers,
    strippedColumns: stripRes.strippedColumns,
    vendorHashes: stripRes.vendorHashes,
    normalization,
    p1,
  };
}

export function runEngineP1DeadStockCaroAndAs2(
  rows: NormalizedErpRow[],
  auditDate?: string
): EngineP1Result {
  let totalInventoryPaise = 0n;
  let deadStockPaise = 0n;
  let slowMovingPaise = 0n;
  let scrapRecoveryPaise = 0n;

  let b0to90Paise = 0n;
  let b91to180Paise = 0n;
  let b181to365Paise = 0n;
  let bOver365Paise = 0n;

  const criticalSpareRestockAlerts: EngineP1Result['criticalSpareRestockAlerts'] = [];
  let criticalCncSparesShieldedCount = 0;

  for (const item of rows) {
    const qtyMicro = parseIndianDecimalMicro(item.stockQty) ?? 0n;
    const costMicro = parseIndianDecimalMicro(item.unitCost) ?? 0n;
    const valPaise =
      typeof item.totalBookValuePaise === 'number' &&
      Number.isSafeInteger(item.totalBookValuePaise)
        ? BigInt(item.totalBookValuePaise)
        : (parseIndianAmountPaise(item.totalBookValue) ??
            multiplyMicroToPaise(qtyMicro, costMicro));

    totalInventoryPaise += valPaise;

    const isProtected = isProtectedCriticalSpareSku(
      item.skuId,
      item.isCriticalSpare || item.isCriticalCncSpare
    );

    const dynamicAge =
      auditDate && item.lastMovementDate
        ? computeAgeDaysBetween(item.lastMovementDate, auditDate)
        : null;
    const effectiveAgeDays = dynamicAge !== null ? dynamicAge : item.ageDays;

    if (effectiveAgeDays <= 90) {
      b0to90Paise += valPaise;
    } else if (effectiveAgeDays <= 180) {
      b91to180Paise += valPaise;
      slowMovingPaise += valPaise;
    } else if (effectiveAgeDays <= 365) {
      b181to365Paise += valPaise;
      if (!isProtected) {
        deadStockPaise += valPaise;
      }
    } else {
      bOver365Paise += valPaise;
      if (!isProtected) {
        deadStockPaise += valPaise;
      }
    }

    if (effectiveAgeDays > 180 && !isProtected) {
      const nrvMicro = parseIndianDecimalMicro(item.nrvFloorPrice) ?? costMicro;
      scrapRecoveryPaise += multiplyMicroToPaise(qtyMicro, nrvMicro);
    } else if (isProtected) {
      criticalCncSparesShieldedCount++;
    }

    const needsRestock = item.stockQty < item.minSafetyQty;
    const isLongLeadCritical = isProtected || item.leadTimeDays >= 60;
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

  const annualBurnPaise = roundHalfUpDivBigInt(deadStockPaise * 22n, 100n);
  const dpExposurePaise = roundHalfUpDivBigInt(deadStockPaise * 75n, 100n);

  return {
    totalInventoryValue: paiseToInrNumber(totalInventoryPaise),
    deadStockValueOver180d: paiseToInrNumber(deadStockPaise),
    slowMovingValue91to180d: paiseToInrNumber(slowMovingPaise),
    annualOdCarryingBurn22Pct: paiseToInrNumber(annualBurnPaise),
    caroBankDpExposure75PctHaircut: paiseToInrNumber(dpExposurePaise),
    totalInventoryValuePaise: Number(totalInventoryPaise),
    deadStockValueOver180dPaise: Number(deadStockPaise),
    slowMovingValue91to180dPaise: Number(slowMovingPaise),
    annualOdCarryingBurn22PctPaise: Number(annualBurnPaise),
    caroBankDpExposure75PctHaircutPaise: Number(dpExposurePaise),
    as2Buckets: {
      b0to90: paiseToInrNumber(b0to90Paise),
      b91to180: paiseToInrNumber(b91to180Paise),
      b181to365: paiseToInrNumber(b181to365Paise),
      bOver365: paiseToInrNumber(bOver365Paise),
    },
    scrapRecoveryPotential: paiseToInrNumber(scrapRecoveryPaise),
    criticalCncSparesShieldedCount,
    criticalSpareRestockAlerts,
  };
}

export function runEngineP2DualGateOtif(orders: OtifDispatchRow[]): EngineP2Result {
  const totalOrders = orders.length;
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
  let totalBilledPaise = 0n;
  let totalContractedPaise = 0n;
  let overbillingPaise = 0n;
  let detentionAllowedPaise = 0n;
  const seenLrKeys = new Set<string>();
  const duplicateLrs: string[] = [];

  for (const s of shipments) {
    const compositeKey = `${s.transporterCode.trim()}::${s.lrNumber.trim()}`;
    if (seenLrKeys.has(compositeKey)) {
      duplicateLrs.push(compositeKey);
    } else {
      seenLrKeys.add(compositeKey);
    }

    const billedPaise = parseIndianAmountPaise(s.billedRate) ?? 0n;
    const contractedPaise = parseIndianAmountPaise(s.contractedRate) ?? 0n;

    totalBilledPaise += billedPaise;
    totalContractedPaise += contractedPaise;

    if (billedPaise > contractedPaise) {
      overbillingPaise += billedPaise - contractedPaise;
    }

    const freeWindowMicro = parseIndianDecimalMicro(s.freeWindowHours ?? 24) ?? 24n * MICRO_SCALE_FACTOR;
    const detentionHoursMicro = parseIndianDecimalMicro(s.detentionHours) ?? 0n;
    const hourlyRateMicro = parseIndianDecimalMicro(s.detentionRatePerHour ?? 200) ?? 200n * MICRO_SCALE_FACTOR;
    if (detentionHoursMicro > freeWindowMicro) {
      detentionAllowedPaise += multiplyMicroToPaise(
        detentionHoursMicro - freeWindowMicro,
        hourlyRateMicro
      );
    }
  }

  const auditedPayablePaise = totalContractedPaise + detentionAllowedPaise;

  return {
    totalBilledFreight: paiseToInrNumber(totalBilledPaise),
    totalContractedFreight: paiseToInrNumber(totalContractedPaise),
    overbillingAmount: paiseToInrNumber(overbillingPaise),
    detentionChargesAllowed: paiseToInrNumber(detentionAllowedPaise),
    duplicateLrs,
    auditedPayableFreight: paiseToInrNumber(auditedPayablePaise),
  };
}

export function runEngineP4BlindBinVariance(items: BlindBinRow[]): EngineP4Result {
  const totalItems = items.length;
  let matchedCount = 0;
  let recountRequiredCount = 0;
  let totalShrinkageQtyMicro = 0n;
  let totalShrinkagePaise = 0n;
  let totalSurplusQtyMicro = 0n;
  let totalSurplusPaise = 0n;

  for (const item of items) {
    const pass1Micro = parseIndianDecimalMicro(item.pass1Count) ?? 0n;
    const pass2Micro = parseIndianDecimalMicro(item.pass2Count) ?? 0n;
    if (pass1Micro !== pass2Micro) {
      recountRequiredCount++;
      continue;
    }

    const bookMicro = parseIndianDecimalMicro(item.bookQty) ?? 0n;
    const costMicro = parseIndianDecimalMicro(item.unitCost) ?? 0n;
    const diffMicro = pass1Micro - bookMicro;

    if (diffMicro === 0n) {
      matchedCount++;
    } else if (diffMicro < 0n) {
      const shrinkMicro = -diffMicro;
      totalShrinkageQtyMicro += shrinkMicro;
      totalShrinkagePaise += multiplyMicroToPaise(shrinkMicro, costMicro);
    } else {
      totalSurplusQtyMicro += diffMicro;
      totalSurplusPaise += multiplyMicroToPaise(diffMicro, costMicro);
    }
  }

  const netRupeeVariancePaise = totalSurplusPaise - totalShrinkagePaise;

  return {
    totalItems,
    matchedCount,
    recountRequiredCount,
    totalShrinkageQty: microToQuantityNumber(totalShrinkageQtyMicro),
    totalShrinkageValue: paiseToInrNumber(totalShrinkagePaise),
    totalSurplusQty: microToQuantityNumber(totalSurplusQtyMicro),
    totalSurplusValue: paiseToInrNumber(totalSurplusPaise),
    netRupeeVariance: paiseToInrNumber(netRupeeVariancePaise),
  };
}
