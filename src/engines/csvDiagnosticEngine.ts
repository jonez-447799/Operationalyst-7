import Papa from 'papaparse';
import * as duckdb from '@duckdb/duckdb-wasm';

/**
 * Client-side SHA-256 anonymization helper for vendor names using Web Crypto API.
 */
export async function anonymizeVendorName(vendorName: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(vendorName);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  return `VENDOR_ANON_${hashHex.substring(0, 12)}`;
}

export interface InventoryRecord {
  sku: string;
  vendor: string;
  quantity: number;
  unitCost: number;
  lastMovedDaysAgo: number;
  category?: string;
}

export interface DiagnosticResult {
  totalLeakValue: number;
  slowMovingItems: Array<{
    sku: string;
    anonymizedVendor: string;
    quantity: number;
    holdingValue: number;
    daysInactive: number;
  }>;
}

/**
 * Parses raw CSV content using PapaParse and anonymizes vendor names via SHA-256.
 */
export async function parseAndAnonymizeCsv(csvString: string): Promise<InventoryRecord[]> {
  const parseResult = Papa.parse<any>(csvString, {
    header: true,
    skipEmptyLines: true,
  });

  const processed: InventoryRecord[] = [];
  for (const row of parseResult.data) {
    const rawVendor = row.vendor || row.Vendor || 'Unknown';
    const anonymizedVendor = await anonymizeVendorName(rawVendor);
    processed.push({
      sku: row.sku || row.SKU || '',
      vendor: anonymizedVendor,
      quantity: parseFloat(row.quantity || row.Quantity || '0'),
      unitCost: parseFloat(row.unitCost || row.UnitCost || row.unit_cost || '0'),
      lastMovedDaysAgo: parseInt(row.lastMovedDaysAgo || row.DaysInactive || '0', 10),
      category: row.category || row.Category || 'General',
    });
  }
  return processed;
}

/**
 * DuckDB-Wasm SQL Query Helper to aggregate slow-moving/dead stock and flag working-capital leaks.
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
      holding_value DOUBLE
    )
  `);

  for (const r of records) {
    const holdingVal = r.quantity * r.unitCost;
    await conn.query(`
      INSERT INTO inventory VALUES (
        '${r.sku.replace(/'/g, "''")}',
        '${r.vendor.replace(/'/g, "''")}',
        ${r.quantity},
        ${r.unitCost},
        ${r.lastMovedDaysAgo},
        ${holdingVal}
      )
    `);
  }

  const result = await conn.query(`
    SELECT sku, vendor, quantity, holding_value, last_moved_days
    FROM inventory
    WHERE last_moved_days > 90
    ORDER BY holding_value DESC
  `);

  const rows = result.toArray().map((row: any) => row.toJSON());
  
  let totalLeakValue = 0;
  const slowMovingItems = rows.map((r: any) => {
    totalLeakValue += r.holding_value || 0;
    return {
      sku: r.sku,
      anonymizedVendor: r.vendor,
      quantity: r.quantity,
      holdingValue: r.holding_value,
      daysInactive: r.last_moved_days,
    };
  });

  await conn.close();
  await db.terminate();

  return {
    totalLeakValue,
    slowMovingItems,
  };
}
