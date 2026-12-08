import * as duckdb from '@duckdb/duckdb-wasm';
import Papa from 'papaparse';
import { normalizeHeaderKey, resolveP1InventoryColumns } from '../utils/columnAliasResolver';
import {
  CRITICAL_PROTECTED_SPARE_SKUS,
  isProtectedCriticalSpareSku,
  microProductToPaise,
  microToQuantityNumber,
  multiplyMicroExact,
  paiseToInrNumber,
  paiseToMicroProduct,
  parseErpDate,
  parseIndianDecimalMicro,
  stripOwaspFormulaPrefixes,
} from './operationalystCanonicalEngines';

export { CRITICAL_PROTECTED_SPARE_SKUS };

/** R1 Schema: required header candidates in priority order (6-col diagnostic first, then canonical 5-col). */
const REQUIRED_SKU_HEADERS = ['SKU', 'Part_ID', 'sku_code'] as const;
const REQUIRED_QTY_HEADERS = ['Qty', 'Quantity', 'Closing_Stock_Qty', 'qty_on_hand'] as const;
const REQUIRED_COST_HEADERS = ['UnitCost', 'Unit_Cost', 'Unit_Cost_INR', 'unit_cost_inr'] as const;

export interface InventoryRecord {
  sku: string;
  vendor: string;
  quantity: number;
  unitCost: number;
  quantityMicro?: bigint;
  unitCostMicro?: bigint;
  /** Per-row value rounded to paise — display only; never summed for totals. */
  holdingValuePaise?: bigint;
  /** Exact qty × cost product at 1e-12 INR scale; totals aggregate this and round once. */
  holdingValueMicroProduct?: bigint;
  lastMovedDaysAgo: number;
  isCriticalSpare: boolean;
  category?: string;
}

export interface DiagnosticResult {
  total_skus: number;
  dead_stock_inr: number;
  dead_stock_paise: number;
  shielded_spares_count: number;
  shielded_spares_value: number;
  shielded_spares_paise: number;
  totalLeakValue: number;
  slowMovingItems: Array<{
    sku: string;
    anonymizedVendor: string;
    quantity: number;
    holdingValue: number;
    holdingValuePaise: number;
    daysInactive: number;
    isCriticalSpare: boolean;
  }>;
}

function computeDaysSinceMovement(lastMovementDate: string, auditDate?: string): number {
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(lastMovementDate.trim());
  if (!isoMatch) return 0;
  const refIso =
    auditDate && /^\d{4}-\d{2}-\d{2}$/.test(auditDate.trim())
      ? auditDate.trim()
      : new Date().toISOString().split('T')[0];
  const moveMs = Date.parse(`${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}T00:00:00Z`);
  const auditMs = Date.parse(`${refIso}T00:00:00Z`);
  if (Number.isNaN(moveMs) || Number.isNaN(auditMs)) return 0;
  return Math.max(0, Math.floor((auditMs - moveMs) / 86_400_000));
}

function toBigIntValue(val: unknown): bigint {
  if (typeof val === 'bigint') return val;
  if (typeof val === 'number') {
    return Number.isSafeInteger(val) ? BigInt(val) : BigInt(Math.trunc(val));
  }
  const str = String(val ?? '0').trim();
  return /^-?\d+$/.test(str) ? BigInt(str) : 0n;
}

/**
 * Anonymizes vendor name using client-side SHA-256 digest (`VND_<16-HEX>`).
 */
export async function anonymizeVendorName(vendorName: string): Promise<string> {
  const cleanVendor = stripOwaspFormulaPrefixes(vendorName).trim();
  if (!cleanVendor || cleanVendor.toLowerCase() === 'unknown') {
    return 'VND_UNKNOWN0000000';
  }
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error('Web Crypto SubtleCrypto SHA-256 is required for client-side vendor stripping.');
  }
  const encoder = new TextEncoder();
  const data = encoder.encode(cleanVendor.toUpperCase());
  const hashBuffer = await subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, 16)
    .toUpperCase();
  return `VND_${hashHex}`;
}

/**
 * Parses raw CSV content (supporting both canonical 5-column Tally/SAP/Busy exports
 * and 6-column diagnostic CSVs), strips OWASP formula prefixes, parses Indian currency
 * (`Rs. 4,85,000/-`) via exact fixed-point integer micro/paise math, enforces the
 * `SP-2210` + 18 CNC/VMC spares shield, and anonymizes vendor PII via SHA-256.
 */
export async function parseAndAnonymizeCsv(
  csvString: string,
  auditDate?: string
): Promise<InventoryRecord[]> {
  const parseResult = Papa.parse<Record<string, unknown>>(String(csvString || '').replace(/^\uFEFF/, ''), {
    header: true,
    skipEmptyLines: true,
  });

  const rawRows = Array.isArray(parseResult.data) ? parseResult.data : [];
  const headerFields = (parseResult.meta?.fields || []).map((h) => String(h));
  if (headerFields.length === 0 || rawRows.length === 0) {
    return [];
  }
  const resolved = resolveP1InventoryColumns(rawRows);

  /**
   * R1 Schema: resolve the exact raw header used for a required canonical field.
   * Direct 6-col / canonical names take priority (in candidate order), then the
   * deterministic Tally/SAP/Busy alias mapping. Returns undefined when absent.
   */
  const findHeaderKey = (candidates: readonly string[], canonical: string): string | undefined => {
    for (const candidate of candidates) {
      const norm = normalizeHeaderKey(candidate);
      const hit = headerFields.find((f) => normalizeHeaderKey(f) === norm);
      if (hit !== undefined) return hit;
    }
    const aliasRaw = resolved.columnMappingUsed[canonical];
    return aliasRaw && headerFields.includes(aliasRaw) ? aliasRaw : undefined;
  };

  const skuKey = findHeaderKey(REQUIRED_SKU_HEADERS, 'Part_ID');
  const qtyKey = findHeaderKey(REQUIRED_QTY_HEADERS, 'Closing_Stock_Qty');
  const costKey = findHeaderKey(REQUIRED_COST_HEADERS, 'Unit_Cost_INR');
  if (!skuKey || !qtyKey || !costKey) {
    const missing = [
      !skuKey ? 'SKU/Part_ID' : null,
      !qtyKey ? 'Qty/Closing_Stock_Qty' : null,
      !costKey ? 'UnitCost/Unit_Cost_INR' : null,
    ].filter(Boolean);
    throw new Error(
      `Missing required CSV column(s): ${missing.join(', ')}. SKU/Part_ID, Qty/Closing_Stock_Qty, and UnitCost/Unit_Cost_INR are required.`
    );
  }

  const processed: InventoryRecord[] = [];

  for (let i = 0; i < rawRows.length; i++) {
    const row = rawRows[i] || {};
    const mapped = resolved.mappedRows[i] || {};

    const rawVendor =
      row.Vendor ??
      row.vendor ??
      row.VENDOR ??
      row.vendor_name ??
      row.Vendor_Name ??
      row.supplier_name ??
      row.Supplier_Name ??
      'Unknown';
    const anonymizedVendor = await anonymizeVendorName(String(rawVendor ?? 'Unknown'));

    const sku = stripOwaspFormulaPrefixes(row[skuKey] ?? '');
    if (!sku) continue;

    // R4 quarantine: a short/ragged row with no qty or cost cell is never defaulted to 0.
    // An explicit "0" cell remains a valid value.
    const rawQty = row[qtyKey];
    if (rawQty === undefined || rawQty === null) continue;
    const quantityMicro = parseIndianDecimalMicro(rawQty as string | number);
    if (quantityMicro === null || quantityMicro < 0n) continue;

    const rawCost = row[costKey];
    if (rawCost === undefined || rawCost === null) continue;
    const unitCostMicro = parseIndianDecimalMicro(rawCost as string | number);
    if (unitCostMicro === null || unitCostMicro < 0n) continue;

    const rawDays =
      row.DaysIdle ??
      row.daysIdle ??
      row.DAYS_IDLE ??
      row.lastMovedDaysAgo ??
      row.last_moved_days ??
      row.DaysInactive;
    let lastMovedDaysAgo = 0;
    if (rawDays !== undefined && rawDays !== null && String(rawDays).trim() !== '') {
      const parsedDays = parseInt(String(rawDays).trim(), 10);
      lastMovedDaysAgo = Number.isFinite(parsedDays) && parsedDays > 0 ? parsedDays : 0;
    } else {
      const rawMoveDate =
        mapped.Last_Movement_Date ?? row.Last_Movement_Date ?? row.last_movement_date;
      if (rawMoveDate !== undefined && rawMoveDate !== null && String(rawMoveDate).trim() !== '') {
        lastMovedDaysAgo = computeDaysSinceMovement(
          parseErpDate(String(rawMoveDate)),
          auditDate
        );
      }
    }

    const rawCritical =
      row.IsCriticalSpare ??
      row.isCriticalSpare ??
      row.is_critical_spare ??
      row.IS_CRITICAL_SPARE ??
      row.CriticalSpare ??
      mapped.Is_Reserve_Spare ??
      row.Is_Reserve_Spare ??
      '';
    const isCriticalSpare = isProtectedCriticalSpareSku(sku, rawCritical);
    // Keep the exact qty × cost product (1e-12 INR); per-row paise is display-only.
    const holdingValueMicroProduct = multiplyMicroExact(quantityMicro, unitCostMicro);
    const holdingValuePaise = microProductToPaise(holdingValueMicroProduct);

    processed.push({
      sku,
      vendor: anonymizedVendor,
      quantity: microToQuantityNumber(quantityMicro),
      unitCost: microToQuantityNumber(unitCostMicro),
      quantityMicro,
      unitCostMicro,
      holdingValuePaise,
      holdingValueMicroProduct,
      lastMovedDaysAgo,
      isCriticalSpare,
      category:
        stripOwaspFormulaPrefixes(row.category ?? row.Category ?? mapped.Category) || 'General',
    });
  }

  return processed;
}

/**
 * Resolves the exact qty × cost product (1e-12 INR) for a record. Precedence:
 * explicit exact product → explicit paise (lifted losslessly) → exact qty × cost.
 */
function resolveExactHoldingMicroProduct(r: InventoryRecord): {
  qtyMicro: bigint;
  costMicro: bigint;
  holdingMicroProduct: bigint;
} {
  const qtyMicro =
    typeof r.quantityMicro === 'bigint'
      ? r.quantityMicro
      : (parseIndianDecimalMicro(r.quantity) ?? 0n);
  const costMicro =
    typeof r.unitCostMicro === 'bigint'
      ? r.unitCostMicro
      : (parseIndianDecimalMicro(r.unitCost) ?? 0n);
  const holdingMicroProduct =
    typeof r.holdingValueMicroProduct === 'bigint'
      ? r.holdingValueMicroProduct
      : typeof r.holdingValuePaise === 'bigint'
        ? paiseToMicroProduct(r.holdingValuePaise)
        : multiplyMicroExact(qtyMicro, costMicro);
  return { qtyMicro, costMicro, holdingMicroProduct };
}

interface PreparedDiagnosticRow {
  sku: string;
  vendor: string;
  qtyMicro: bigint;
  holdingMicroProduct: bigint;
  daysInactive: number;
  isCriticalSpare: boolean;
}

/**
 * Shared deterministic aggregation for both evaluators. Totals are summed at exact
 * micro × micro scale and rounded to paise exactly once per total (0 paise drift);
 * per-item paise values are rounded individually for display only.
 */
function aggregatePreparedDiagnostic(
  prepared: PreparedDiagnosticRow[],
  totalSkus: number
): DiagnosticResult {
  const ordered = [...prepared].sort((a, b) => {
    if (b.holdingMicroProduct > a.holdingMicroProduct) return 1;
    if (b.holdingMicroProduct < a.holdingMicroProduct) return -1;
    return 0;
  });

  let deadStockMicroProduct = 0n;
  let shieldedSparesCount = 0;
  let shieldedSparesMicroProduct = 0n;
  const slowMovingItems: DiagnosticResult['slowMovingItems'] = [];

  for (const r of ordered) {
    if (r.isCriticalSpare) {
      shieldedSparesCount += 1;
      shieldedSparesMicroProduct += r.holdingMicroProduct;
    } else if (r.daysInactive > 180) {
      deadStockMicroProduct += r.holdingMicroProduct;
      const itemPaise = microProductToPaise(r.holdingMicroProduct);
      slowMovingItems.push({
        sku: r.sku,
        anonymizedVendor: r.vendor,
        quantity: microToQuantityNumber(r.qtyMicro),
        holdingValue: paiseToInrNumber(itemPaise),
        holdingValuePaise: Number(itemPaise),
        daysInactive: r.daysInactive,
        isCriticalSpare: false,
      });
    }
  }

  const deadStockPaise = microProductToPaise(deadStockMicroProduct);
  const shieldedSparesPaise = microProductToPaise(shieldedSparesMicroProduct);
  const deadStockInr = paiseToInrNumber(deadStockPaise);
  const shieldedSparesValue = paiseToInrNumber(shieldedSparesPaise);

  return {
    total_skus: totalSkus,
    dead_stock_inr: deadStockInr,
    dead_stock_paise: Number(deadStockPaise),
    shielded_spares_count: shieldedSparesCount,
    shielded_spares_value: shieldedSparesValue,
    shielded_spares_paise: Number(shieldedSparesPaise),
    totalLeakValue: deadStockInr,
    slowMovingItems,
  };
}

/**
 * Pure deterministic fixed-point integer-paise diagnostic evaluator.
 * Strictly enforces the SP-2210 + 18 critical CNC/VMC spares shield so protected
 * spares are never flagged in dead stock or >90d slow-moving liquidation lists.
 */
export function evaluateInventoryDiagnosticExactPaise(records: InventoryRecord[]): DiagnosticResult {
  const prepared: PreparedDiagnosticRow[] = records.map((r) => {
    const { qtyMicro, holdingMicroProduct } = resolveExactHoldingMicroProduct(r);
    return {
      sku: r.sku,
      vendor: r.vendor,
      qtyMicro,
      holdingMicroProduct,
      daysInactive: Number.isFinite(r.lastMovedDaysAgo) ? Math.trunc(r.lastMovedDaysAgo) : 0,
      isCriticalSpare: isProtectedCriticalSpareSku(r.sku, r.isCriticalSpare),
    };
  });
  return aggregatePreparedDiagnostic(prepared, records.length);
}

/**
 * DuckDB-Wasm SQL Query Helper using exact BIGINT micro/paise columns (zero binary floating-point columns)
 * to aggregate dead stock (>180 days idle & not critical) and shielded critical spares.
 * The exact micro × micro product is stored as a VARCHAR integer string because it can
 * exceed the BIGINT range; it is parsed back into BigInt for drift-free aggregation.
 */
export async function runDuckDbDiagnostic(records: InventoryRecord[]): Promise<DiagnosticResult> {
  const JSDELIVR_BUNDLES = duckdb.getJsDelivrBundles();
  const bundle = await duckdb.selectBundle(JSDELIVR_BUNDLES);
  const worker = await duckdb.createWorker(bundle.mainWorker!);
  const logger = new duckdb.ConsoleLogger();
  const db = new duckdb.AsyncDuckDB(logger, worker);
  await db.instantiate(bundle.mainModule, bundle.pthreadWorker);

  const conn = await db.connect();

  try {
    await conn.query(`
      CREATE TABLE inventory (
        sku VARCHAR,
        vendor VARCHAR,
        quantity_micro BIGINT,
        unit_cost_micro BIGINT,
        last_moved_days INTEGER,
        holding_value_paise BIGINT,
        holding_value_micro_product VARCHAR,
        is_critical BOOLEAN
      )
    `);

    for (const r of records) {
      const { qtyMicro, costMicro, holdingMicroProduct } = resolveExactHoldingMicroProduct(r);
      const holdingPaise = microProductToPaise(holdingMicroProduct);
      const isCrit = isProtectedCriticalSpareSku(r.sku, r.isCriticalSpare);
      const safeSku = r.sku.replace(/'/g, "''");
      const safeVendor = r.vendor.replace(/'/g, "''");
      const daysInt = Number.isFinite(r.lastMovedDaysAgo) ? Math.trunc(r.lastMovedDaysAgo) : 0;

      await conn.query(`
        INSERT INTO inventory VALUES (
          '${safeSku}',
          '${safeVendor}',
          ${qtyMicro.toString()},
          ${costMicro.toString()},
          ${daysInt},
          ${holdingPaise.toString()},
          '${holdingMicroProduct.toString()}',
          ${isCrit ? 'TRUE' : 'FALSE'}
        )
      `);
    }

    const result = await conn.query(`
      SELECT sku, vendor, quantity_micro, holding_value_micro_product, last_moved_days, is_critical
      FROM inventory
      ORDER BY holding_value_paise DESC
    `);

    const rows = result.toArray().map((row: { toJSON: () => Record<string, unknown> }) => row.toJSON());

    const prepared: PreparedDiagnosticRow[] = rows.map((r) => {
      const sku = String(r.sku ?? '');
      return {
        sku,
        vendor: String(r.vendor ?? ''),
        qtyMicro: toBigIntValue(r.quantity_micro),
        holdingMicroProduct: toBigIntValue(r.holding_value_micro_product),
        daysInactive: Number(r.last_moved_days ?? 0) || 0,
        isCriticalSpare: isProtectedCriticalSpareSku(sku, Boolean(r.is_critical)),
      };
    });

    return aggregatePreparedDiagnostic(prepared, records.length);
  } finally {
    await conn.close();
    await db.terminate();
  }
}
