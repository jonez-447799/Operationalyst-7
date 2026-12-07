import * as duckdb from '@duckdb/duckdb-wasm';
import Papa from 'papaparse';
import { resolveP1InventoryColumns } from '../utils/columnAliasResolver';
import {
  CRITICAL_PROTECTED_SPARE_SKUS,
  isProtectedCriticalSpareSku,
  microToQuantityNumber,
  multiplyMicroToPaise,
  paiseToInrNumber,
  parseErpDate,
  parseIndianDecimalMicro,
  stripOwaspFormulaPrefixes,
} from './operationalystCanonicalEngines';

export { CRITICAL_PROTECTED_SPARE_SKUS };

export interface InventoryRecord {
  sku: string;
  vendor: string;
  quantity: number;
  unitCost: number;
  quantityMicro?: bigint;
  unitCostMicro?: bigint;
  holdingValuePaise?: bigint;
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
  const lowerHeaders = new Set(
    (parseResult.meta?.fields || []).map((h) => String(h).trim().toLowerCase())
  );
  const resolved = resolveP1InventoryColumns(rawRows);
  if (lowerHeaders.size > 0) {
    const hasSkuCol =
      Boolean(resolved.columnMappingUsed.Part_ID) ||
      ['sku', 'part_id', 'sku_code'].some((h) => lowerHeaders.has(h));
    const hasQtyCol =
      Boolean(resolved.columnMappingUsed.Closing_Stock_Qty) ||
      ['qty', 'quantity', 'closing_stock_qty', 'qty_on_hand'].some((h) => lowerHeaders.has(h));
    const hasCostCol =
      Boolean(resolved.columnMappingUsed.Unit_Cost_INR) ||
      ['unitcost', 'unit_cost', 'unit_cost_inr'].some((h) => lowerHeaders.has(h));
    if (!hasSkuCol || !hasQtyCol || !hasCostCol) {
      throw new Error(
        'Missing required CSV column(s): SKU/Part_ID, Qty/Closing_Stock_Qty, and UnitCost/Unit_Cost_INR are required.'
      );
    }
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

    const sku = stripOwaspFormulaPrefixes(
      row.SKU ??
        row.sku ??
        row.Sku ??
        mapped.Part_ID ??
        row.Part_ID ??
        row.part_id ??
        row.sku_code ??
        ''
    );
    if (!sku) continue;

    const rawQty =
      row.Qty ??
      row.qty ??
      row.QTY ??
      row.Quantity ??
      row.quantity ??
      mapped.Closing_Stock_Qty ??
      row.Closing_Stock_Qty ??
      row.qty_on_hand ??
      '0';
    const quantityMicro = parseIndianDecimalMicro(rawQty as string | number | undefined);
    if (quantityMicro === null || quantityMicro < 0n) continue;

    const rawCost =
      row.UnitCost ??
      row.unitCost ??
      row.UNIT_COST ??
      row.unit_cost ??
      row.Unit_Cost ??
      mapped.Unit_Cost_INR ??
      row.Unit_Cost_INR ??
      row.unit_cost_inr ??
      '0';
    const unitCostMicro = parseIndianDecimalMicro(rawCost as string | number | undefined);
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
    const holdingValuePaise = multiplyMicroToPaise(quantityMicro, unitCostMicro);

    processed.push({
      sku,
      vendor: anonymizedVendor,
      quantity: microToQuantityNumber(quantityMicro),
      unitCost: microToQuantityNumber(unitCostMicro),
      quantityMicro,
      unitCostMicro,
      holdingValuePaise,
      lastMovedDaysAgo,
      isCriticalSpare,
      category:
        stripOwaspFormulaPrefixes(row.category ?? row.Category ?? mapped.Category) || 'General',
    });
  }

  return processed;
}

/**
 * Pure deterministic fixed-point integer-paise diagnostic evaluator.
 * Strictly enforces the SP-2210 + 18 critical CNC/VMC spares shield so protected
 * spares are never flagged in dead stock or >90d slow-moving liquidation lists.
 */
export function evaluateInventoryDiagnosticExactPaise(records: InventoryRecord[]): DiagnosticResult {
  const prepared = records.map((r) => {
    const qtyMicro =
      typeof r.quantityMicro === 'bigint'
        ? r.quantityMicro
        : (parseIndianDecimalMicro(r.quantity) ?? 0n);
    const costMicro =
      typeof r.unitCostMicro === 'bigint'
        ? r.unitCostMicro
        : (parseIndianDecimalMicro(r.unitCost) ?? 0n);
    const holdingPaise =
      typeof r.holdingValuePaise === 'bigint'
        ? r.holdingValuePaise
        : multiplyMicroToPaise(qtyMicro, costMicro);
    const isCrit = isProtectedCriticalSpareSku(r.sku, r.isCriticalSpare);
    return {
      sku: r.sku,
      vendor: r.vendor,
      quantity: microToQuantityNumber(qtyMicro),
      holdingPaise,
      daysInactive: Number.isFinite(r.lastMovedDaysAgo) ? Math.trunc(r.lastMovedDaysAgo) : 0,
      isCriticalSpare: isCrit,
    };
  });

  prepared.sort((a, b) => {
    if (b.holdingPaise > a.holdingPaise) return 1;
    if (b.holdingPaise < a.holdingPaise) return -1;
    return 0;
  });

  let deadStockPaise = 0n;
  let shieldedSparesCount = 0;
  let shieldedSparesPaise = 0n;
  const slowMovingItems: DiagnosticResult['slowMovingItems'] = [];

  for (const r of prepared) {
    if (r.isCriticalSpare) {
      shieldedSparesCount += 1;
      shieldedSparesPaise += r.holdingPaise;
    } else if (r.daysInactive > 180) {
      deadStockPaise += r.holdingPaise;
      slowMovingItems.push({
        sku: r.sku,
        anonymizedVendor: r.vendor,
        quantity: r.quantity,
        holdingValue: paiseToInrNumber(r.holdingPaise),
        holdingValuePaise: Number(r.holdingPaise),
        daysInactive: r.daysInactive,
        isCriticalSpare: false,
      });
    }
  }

  const deadStockInr = paiseToInrNumber(deadStockPaise);
  const shieldedSparesValue = paiseToInrNumber(shieldedSparesPaise);

  return {
    total_skus: records.length,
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
 * DuckDB-Wasm SQL Query Helper using exact BIGINT micro/paise columns (zero binary floating-point columns)
 * to aggregate dead stock (>180 days idle & not critical) and shielded critical spares.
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
        is_critical BOOLEAN
      )
    `);

    for (const r of records) {
      const qtyMicro =
        typeof r.quantityMicro === 'bigint'
          ? r.quantityMicro
          : (parseIndianDecimalMicro(r.quantity) ?? 0n);
      const costMicro =
        typeof r.unitCostMicro === 'bigint'
          ? r.unitCostMicro
          : (parseIndianDecimalMicro(r.unitCost) ?? 0n);
      const holdingPaise =
        typeof r.holdingValuePaise === 'bigint'
          ? r.holdingValuePaise
          : multiplyMicroToPaise(qtyMicro, costMicro);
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
          ${isCrit ? 'TRUE' : 'FALSE'}
        )
      `);
    }

    const result = await conn.query(`
      SELECT sku, vendor, quantity_micro, unit_cost_micro, holding_value_paise, last_moved_days, is_critical
      FROM inventory
      ORDER BY holding_value_paise DESC
    `);

    const rows = result.toArray().map((row: { toJSON: () => Record<string, unknown> }) => row.toJSON());

    let deadStockPaise = 0n;
    let shieldedSparesCount = 0;
    let shieldedSparesPaise = 0n;
    const slowMovingItems: DiagnosticResult['slowMovingItems'] = [];

    for (const r of rows) {
      const sku = String(r.sku ?? '');
      const vendor = String(r.vendor ?? '');
      const qtyMicro = toBigIntValue(r.quantity_micro);
      const holdingPaise = toBigIntValue(r.holding_value_paise);
      const isCrit = isProtectedCriticalSpareSku(sku, Boolean(r.is_critical));
      const daysIdle = Number(r.last_moved_days ?? 0) || 0;

      if (isCrit) {
        shieldedSparesCount += 1;
        shieldedSparesPaise += holdingPaise;
      } else if (daysIdle > 180) {
        deadStockPaise += holdingPaise;
        slowMovingItems.push({
          sku,
          anonymizedVendor: vendor,
          quantity: microToQuantityNumber(qtyMicro),
          holdingValue: paiseToInrNumber(holdingPaise),
          holdingValuePaise: Number(holdingPaise),
          daysInactive: daysIdle,
          isCriticalSpare: false,
        });
      }
    }

    const deadStockInr = paiseToInrNumber(deadStockPaise);
    const shieldedSparesValue = paiseToInrNumber(shieldedSparesPaise);

    return {
      total_skus: records.length,
      dead_stock_inr: deadStockInr,
      dead_stock_paise: Number(deadStockPaise),
      shielded_spares_count: shieldedSparesCount,
      shielded_spares_value: shieldedSparesValue,
      shielded_spares_paise: Number(shieldedSparesPaise),
      totalLeakValue: deadStockInr,
      slowMovingItems,
    };
  } finally {
    await conn.close();
    await db.terminate();
  }
}
