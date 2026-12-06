import React, { useEffect, useState } from 'react';
import {
  CheckCircle,
  ShieldAlert,
  Upload,
  RefreshCw,
  BarChart2,
  Lock,
  Calendar,
} from 'lucide-react';
import {
  parseAndNormalizeDirtyErpCsv,
  NormalizationResult,
  EngineP1Result,
} from '../engines/operationalystCanonicalEngines';

const SAMPLE_DIRTY_CSV = `skuId,description,category,stockQty,unitCost,lastMovementDate,storageLocation,isCriticalCncSpare,vendor_name
SKU-1001,CNC Carbide Insert 12mm,Spares,150,"₹1,450.00",15/01/2026,Bin-A1,true,Sri Murugan Toolings
SKU-1002,Hydraulic Oil 68,Consumables,450,"₹280.00",10/08/2025,Tank-2,false,Chennai Lubes Pvt Ltd
SKU-1003,Bearing 6204-2RS,Spares,25 Nos,"₹450.00",2024-11-05,Bin-B4,true,SKF Industrial Hub
SKU-1004,V-Belt B-65,Spares,0,"₹320.00",2024-03-20,Bin-C1,false,Ambattur Drives Co
SKU-1005,Invalid Stock Item,Raw Material,-10,"₹500.00",2025-05-12,Bin-D2,false,Kaveri Castings
,Missing SKU Description,Consumables,50,"₹100.00",2025-10-01,Bin-E1,false,Apex Traders
SKU-1007,Negative Cost Item,Spares,20,"-₹150.00",2025-09-18,Bin-F3,false,Delta Valves
SKU-1008,High Ageing Spares,Spares,100,"₹5,500.00",2023-01-10,Bin-G5,true,Fanuc India Spares`;

const EMPTY_RESULT: {
  headers: string[];
  strippedColumns: string[];
  vendorHashes: Array<{ rowIndex: number; column: string; vendorHash: string }>;
  normalization: NormalizationResult;
  p1: EngineP1Result;
} = {
  headers: [],
  strippedColumns: [],
  vendorHashes: [],
  normalization: { validRows: [], quarantinedRows: [] },
  p1: {
    totalInventoryValue: 0,
    deadStockValueOver180d: 0,
    slowMovingValue91to180d: 0,
    annualOdCarryingBurn22Pct: 0,
    caroBankDpExposure75PctHaircut: 0,
    as2Buckets: { b0to90: 0, b91to180: 0, b181to365: 0, bOver365: 0 },
    scrapRecoveryPotential: 0,
    criticalCncSparesShieldedCount: 0,
    criticalSpareRestockAlerts: [],
  },
};

export const CanonicalCsvSandboxPanel: React.FC = () => {
  const [rawCsvInput, setRawCsvInput] = useState<string>(SAMPLE_DIRTY_CSV);
  const [todayDate, setTodayDate] = useState<string>('2026-11-29');
  const [auditOutput, setAuditOutput] = useState(EMPTY_RESULT);

  useEffect(() => {
    let cancelled = false;
    parseAndNormalizeDirtyErpCsv(rawCsvInput, todayDate)
      .then((res) => {
        if (!cancelled) setAuditOutput(res);
      })
      .catch(() => {
        if (!cancelled) setAuditOutput(EMPTY_RESULT);
      });
    return () => {
      cancelled = true;
    };
  }, [rawCsvInput, todayDate]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setRawCsvInput(text);
  };

  const { normalization, p1: engineP1, strippedColumns, vendorHashes } = auditOutput;
  const totalRowsDetected =
    normalization.validRows.length + normalization.quarantinedRows.length;

  const formatINR = (val: number) => {
    if (isNaN(val)) return '₹0.00';
    return '₹' + Math.round(val).toLocaleString('en-IN');
  };

  return (
    <div className="p-6 space-y-6 bg-slate-900 text-slate-100 rounded-xl border border-slate-800">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-2xl font-bold text-amber-400 flex items-center gap-2">
            <BarChart2 className="w-7 h-7 text-amber-400" />
            Canonical ERP CSV Audit Sandbox
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            RFC-4180 multi-ERP normalizer for Tally Prime, SAP &amp; Busy exports (quoted ₹, Indian commas, DD/MM/YYYY, OWASP formula stripping) with in-browser Web Crypto SHA-256 vendor stripping.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="px-3 py-2 bg-slate-950 hover:bg-slate-800 text-slate-200 text-xs font-medium rounded-lg border border-slate-700 flex items-center gap-2 cursor-pointer transition">
            <Upload className="w-4 h-4 text-amber-400" />
            <span>Upload CSV</span>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
          <button
            onClick={() => setRawCsvInput(SAMPLE_DIRTY_CSV)}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium rounded-lg border border-slate-700 flex items-center gap-2 transition"
          >
            <RefreshCw className="w-4 h-4 text-amber-400" /> Reset Sample CSV Data
          </button>
        </div>
      </div>

      {strippedColumns.length > 0 && (
        <div className="p-4 rounded-xl bg-amber-950/40 border border-amber-500/40 text-amber-200 text-xs space-y-1.5">
          <div className="flex items-center gap-2 font-bold text-amber-300">
            <Lock className="w-4 h-4 text-amber-400" />
            Client-Side Web Crypto SHA-256 Vendor Stripping Active
          </div>
          <p className="text-slate-300">
            Removed forbidden supplier PII column(s){' '}
            <span className="font-mono text-amber-300">{strippedColumns.join(', ')}</span> in-browser and replaced with non-reversible{' '}
            <span className="font-mono text-amber-300">VND_*</span> digests before audit execution:
          </p>
          <div className="flex flex-wrap gap-2 pt-1 font-mono text-[11px]">
            {vendorHashes.slice(0, 4).map((vh) => (
              <span
                key={`${vh.rowIndex}-${vh.column}`}
                className="px-2 py-0.5 rounded bg-slate-950 border border-slate-700 text-amber-300"
              >
                Row {vh.rowIndex}: {vh.vendorHash}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-sm font-semibold text-slate-300">
              Raw CSV Stock Register Payload
            </label>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-1.5 text-xs text-slate-400">
                <Calendar className="w-3.5 h-3.5 text-amber-400" />
                <span>Audit Date:</span>
                <input
                  type="date"
                  value={todayDate}
                  onChange={(e) => setTodayDate(e.target.value)}
                  className="bg-slate-950 border border-slate-700 rounded px-2 py-0.5 text-xs text-slate-200 font-mono"
                />
              </label>
              <span className="text-xs text-slate-500">
                {totalRowsDetected} total rows detected
              </span>
            </div>
          </div>
          <textarea
            value={rawCsvInput}
            onChange={(e) => setRawCsvInput(e.target.value)}
            rows={10}
            className="w-full p-3 bg-slate-950 font-mono text-xs text-slate-200 rounded-lg border border-slate-700 focus:ring-2 focus:ring-amber-500 focus:outline-none"
            placeholder="Paste CSV stock data..."
          />
        </div>

        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-slate-200 border-b border-slate-800 pb-2">
            Audit Computation Summary
          </h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-slate-800/80 p-4 rounded-lg border border-slate-700">
              <div className="text-xs text-slate-400 font-medium">Reconciled Book Valuation</div>
              <div className="text-xl font-extrabold text-amber-400 mt-1">
                {formatINR(engineP1.totalInventoryValue)}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                {normalization.validRows.length} Validated SKUs
              </div>
            </div>

            <div className="bg-slate-800/80 p-4 rounded-lg border border-slate-700">
              <div className="text-xs text-slate-400 font-medium">&gt;180d Dead-Stock Exposure</div>
              <div className="text-xl font-extrabold text-rose-400 mt-1">
                {formatINR(engineP1.deadStockValueOver180d)}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                Carrying Burn: {formatINR(engineP1.annualOdCarryingBurn22Pct)}/yr
              </div>
            </div>

            <div className="bg-slate-800/80 p-4 rounded-lg border border-slate-700">
              <div className="text-xs text-slate-400 font-medium">CARO 3(ii)(b) 75% DP Haircut</div>
              <div className="text-xl font-extrabold text-amber-400 mt-1">
                {formatINR(engineP1.caroBankDpExposure75PctHaircut)}
              </div>
              <div className="text-xs text-slate-500 mt-1">Bank DP Borrowing Risk</div>
            </div>

            <div className="bg-slate-800/80 p-4 rounded-lg border border-slate-700">
              <div className="text-xs text-slate-400 font-medium">Critical CNC Spares Shielded</div>
              <div className="text-xl font-extrabold text-cyan-400 mt-1">
                {engineP1.criticalCncSparesShieldedCount} SKUs
              </div>
              <div className="text-xs text-slate-500 mt-1">
                Exempt from dead stock liquidation
              </div>
            </div>
          </div>

          <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 space-y-2">
            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              AS-2 Valuation Ageing Buckets
            </div>
            <div className="grid grid-cols-4 gap-2 text-center text-xs">
              <div className="bg-slate-900 p-2 rounded border border-slate-800">
                <div className="text-slate-400">0 - 90 Days</div>
                <div className="font-bold text-slate-200 mt-1">
                  {formatINR(engineP1.as2Buckets.b0to90)}
                </div>
              </div>
              <div className="bg-slate-900 p-2 rounded border border-slate-800">
                <div className="text-slate-400">91 - 180 Days</div>
                <div className="font-bold text-amber-300 mt-1">
                  {formatINR(engineP1.as2Buckets.b91to180)}
                </div>
              </div>
              <div className="bg-slate-900 p-2 rounded border border-slate-800">
                <div className="text-slate-400">181 - 365 Days</div>
                <div className="font-bold text-orange-400 mt-1">
                  {formatINR(engineP1.as2Buckets.b181to365)}
                </div>
              </div>
              <div className="bg-slate-900 p-2 rounded border border-slate-800">
                <div className="text-slate-400">&gt; 365 Days</div>
                <div className="font-bold text-rose-400 mt-1">
                  {formatINR(engineP1.as2Buckets.bOver365)}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {normalization.quarantinedRows.length > 0 && (
        <div className="bg-rose-950/90 border-2 border-rose-600 rounded-xl p-5 space-y-3 text-rose-100 shadow-xl">
          <div className="flex items-center gap-3">
            <ShieldAlert className="w-6 h-6 text-rose-400 animate-pulse" />
            <h3 className="text-lg font-bold text-rose-200">
              Pre-Audit Quarantine Alert ({normalization.quarantinedRows.length} Anomaly Rows Blocked)
            </h3>
          </div>
          <p className="text-xs text-rose-300">
            The canonical engine rejected the following records from book valuation to prevent financial statement misstatement, negative inventory inflation, or unidentifiable items:
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-rose-800 text-rose-300 bg-rose-900/50">
                  <th className="p-2">Reason Code</th>
                  <th className="p-2">Audit Detail Message</th>
                  <th className="p-2">Raw SKU</th>
                  <th className="p-2">Raw Stock Qty</th>
                  <th className="p-2">Raw Unit Cost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rose-900/60 font-mono">
                {normalization.quarantinedRows.map((q, idx) => (
                  <tr key={idx} className="hover:bg-rose-900/40">
                    <td className="p-2 font-bold text-rose-400">{q.reasonCode}</td>
                    <td className="p-2">{q.message}</td>
                    <td className="p-2">
                      {String(q.rawRow.skuId ?? q.rawRow.Part_ID ?? '') || '(Blank)'}
                    </td>
                    <td className="p-2">
                      {String(q.rawRow.stockQty ?? q.rawRow.Closing_Stock_Qty ?? '')}
                    </td>
                    <td className="p-2">
                      {String(q.rawRow.unitCost ?? q.rawRow.Unit_Cost_INR ?? '')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="space-y-3">
        <h3 className="text-md font-semibold text-slate-200 flex items-center gap-2">
          <CheckCircle className="w-5 h-5 text-amber-400" />
          Normalized Clean Stock Register ({normalization.validRows.length} Passed Audit)
        </h3>
        <div className="overflow-x-auto rounded-lg border border-slate-800">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-950 border-b border-slate-800 text-slate-400">
                <th className="p-3">SKU ID</th>
                <th className="p-3">Description</th>
                <th className="p-3">Category</th>
                <th className="p-3 text-right">Qty</th>
                <th className="p-3 text-right">Unit Cost</th>
                <th className="p-3 text-right">Total Valuation</th>
                <th className="p-3">Last Movement</th>
                <th className="p-3 text-center">Critical CNC Spare</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              {normalization.validRows.map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-800/50">
                  <td className="p-3 font-semibold text-amber-300">{row.skuId}</td>
                  <td className="p-3 text-slate-300 font-sans">{row.description}</td>
                  <td className="p-3 text-slate-400 font-sans">{row.category}</td>
                  <td className="p-3 text-right text-slate-200">{row.stockQty}</td>
                  <td className="p-3 text-right text-slate-200">{formatINR(row.unitCost)}</td>
                  <td className="p-3 text-right font-bold text-amber-400">
                    {formatINR(row.totalValue)}
                  </td>
                  <td className="p-3 text-slate-400">{row.lastMovementDate}</td>
                  <td className="p-3 text-center">
                    {row.isCriticalCncSpare ? (
                      <span className="px-2 py-0.5 rounded text-[10px] bg-cyan-950 text-cyan-400 border border-cyan-800 font-sans">
                        Shielded Spare
                      </span>
                    ) : (
                      <span className="text-slate-600">-</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
