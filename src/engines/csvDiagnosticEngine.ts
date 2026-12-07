import * as duckdb from '@duckdb/duckdb-wasm';
import Papa from 'papaparse';

export interface InventoryRecord {
  sku: string;
  vendor: string;
  quantity: number;
  unitCost: number;
  lastMovedDaysAgo: number;
  isCriticalSpare: boolean;
  category?: string;
}

export interface DiagnosticResult {
  total_skus: number;
  dead_stock_inr: number;
  shielded_spares_count: number;
  shielded_spares_value: number;
  totalLeakValue: number;
  slowMovingItems: Array<{
    sku: string;
    anonymizedVendor: string;
    quantity: number;
    holdingValue: number;
    daysInactive: number;
    isCriticalSpare: boolean;
  }>;
}

/**
 * Anonymizes vendor name using client-side SHA-256 digest.
 */
export async function anonymizeVendorName(vendorName: string): Promise<string> {
  if (!vendorName || vendorName === 'Unknown') return 'VENDOR_ANON_UNKNOWN';
  const encoder = new TextEncoder();
  const data = encoder.encode(vendorName);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  return `VENDOR_HASH_${hashHex.substring(0, 10).toUpperCase()}`;
}

/**
 * Parses raw CSV content using PapaParse, handles 6 columns gracefully, and anonymizes vendor names via SHA-256.
 */
export async function parseAndAnonymizeCsv(csvString: string): Promise<InventoryRecord[]> {
  const parseResult = Papa.parse<any>(csvString, {
    header: true,
    skipEmptyLines: true,
  });

  const processed: InventoryRecord[] = [];
  for (const row of parseResult.data) {
    const rawVendor = row.Vendor || row.vendor || row.VENDOR || 'Unknown';
    const anonymizedVendor = await anonymizeVendorName(String(rawVendor).trim());

    const rawCritical =
      row.IsCriticalSpare ??
      row.isCriticalSpare ??
      row.is_critical_spare ??
      row.IS_CRITICAL_SPARE ??
      row.CriticalSpare ??
      '';
    const critStr = String(rawCritical).trim().toLowerCase();
    const isCriticalSpare = critStr === 'true' || critStr === 'yes' || critStr === '1' || critStr === 'y';

    const sku = String(row.SKU || row.sku || row.Sku || '').trim();
    const quantity = parseFloat(row.Qty || row.qty || row.QTY || row.Quantity || row.quantity || '0') || 0;
    const unitCost = parseFloat(row.UnitCost || row.unitCost || row.UNIT_COST || row.unit_cost || row.Unit_Cost || '0') || 0;
    const lastMovedDaysAgo = parseInt(
      row.DaysIdle || row.daysIdle || row.DAYS_IDLE || row.lastMovedDaysAgo || row.last_moved_days || row.DaysInactive || '0',
      10
    ) || 0;

    processed.push({
      sku,
      vendor: anonymizedVendor,
      quantity,
      unitCost,
      lastMovedDaysAgo,
      isCriticalSpare,
      category: row.category || row.Category || 'General',
    });
  }

  return processed;
}

/**
 * DuckDB-Wasm SQL Query Helper to aggregate dead stock (180+ days idle & not critical) and shielded critical spares.
 */
export async function runDuckDbDiagnostic(records: InventoryRecord[]): Promise<DiagnosticResult> {
  const JSDELIVR_BUNDLES = duckdb.getJsDelivrBundles();
  const bundle = await duckdb.selectBundle(JSDELIVR_BUNDLES);
  const worker = await duckdb.createWorker(bundle.mainWorker!);
  const logger = new duckdb.ConsoleLogger();
  const db = new duckdb.AsyncDuckDB(logger, worker);
  await db.instantiate(bundle.mainModule, bundle.pthreadWorker);

  const conn = await db.connect();

  await conn.query(`
    CREATE TABLE inventory (
      sku VARCHAR,
      vendor VARCHAR,
      quantity DOUBLE,
      unit_cost DOUBLE,
      last_moved_days INTEGER,
      holding_value DOUBLE,
      is_critical BOOLEAN
    )
  `);

  for (const r of records) {
    const holdingVal = r.quantity * r.unitCost;
    const safeSku = r.sku.replace(/'/g, "''");
    const safeVendor = r.vendor.replace(/'/g, "''");
    await conn.query(`
      INSERT INTO inventory VALUES (
        '${safeSku}',
        '${safeVendor}',
        ${r.quantity},
        ${r.unitCost},
        ${r.lastMovedDaysAgo},
        ${holdingVal},
        ${r.isCriticalSpare ? 'TRUE' : 'FALSE'}
      )
    `);
  }

  const result = await conn.query(`
    SELECT sku, vendor, quantity, unit_cost, holding_value, last_moved_days, is_critical
    FROM inventory
    ORDER BY holding_value DESC
  `);

  const rows = result.toArray().map((row: any) => row.toJSON());

  let total_skus = records.length;
  let dead_stock_inr = 0;
  let shielded_spares_count = 0;
  let shielded_spares_value = 0;

  const slowMovingItems: Array<{
    sku: string;
    anonymizedVendor: string;
    quantity: number;
    holdingValue: number;
    daysInactive: number;
    isCriticalSpare: boolean;
  }> = [];

  for (const r of rows) {
    const holdingVal = r.holding_value || (r.quantity * r.unit_cost) || 0;
    const isCrit = Boolean(r.is_critical);
    const daysIdle = r.last_moved_days || 0;

    if (isCrit) {
      shielded_spares_count += 1;
      shielded_spares_value += holdingVal;
    } else if (daysIdle >= 180) {
      dead_stock_inr += holdingVal;
      slowMovingItems.push({
        sku: r.sku,
        anonymizedVendor: r.vendor,
        quantity: r.quantity,
        holdingValue: holdingVal,
        daysInactive: daysIdle,
        isCriticalSpare: false,
      });
    }
  }

  await conn.close();
  await db.terminate();

  return {
    total_skus,
    dead_stock_inr,
    shielded_spares_count,
    shielded_spares_value,
    totalLeakValue: dead_stock_inr,
    slowMovingItems,
  };
}
