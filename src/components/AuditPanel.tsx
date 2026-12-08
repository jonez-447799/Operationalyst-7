import React, { useState, useEffect } from 'react';
import { PDFDownloadLink } from '@react-pdf/renderer';
import { CfoBriefPdf } from './CfoBriefPdf';
import {
  parseAndAnonymizeCsv,
  runDuckDbDiagnostic,
  DiagnosticResult
} from '../engines/csvDiagnosticEngine';
import { manualFreightEstimateFromInput } from '../utils/freightLeakEvidence';

export const AuditPanel: React.FC = () => {
  const [plantName, setPlantName] = useState<string>('Chennai Plant 01');
  // Free-text manual estimate; never a default amount. Only ever labelled UNVERIFIED in the brief.
  const [manualFreightEstimate, setManualFreightEstimate] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [diagnosticResult, setDiagnosticResult] = useState<DiagnosticResult | null>(null);

  useEffect(() => {
    const envObj = (
      import.meta as unknown as { env?: Record<string, string | undefined> }
    ).env;
    const apiUrl = envObj?.VITE_FREIGHT_API_URL;
    if (apiUrl) {
      fetch(`${apiUrl}/health`)
        .then((res) => res.json())
        .then((data) => {
          if (data && data.status === 'ok') {
            console.log('Freight API service healthy:', data);
          }
        })
        .catch((err) => {
          console.warn('Freight API health check failed (no freight audit is run from this panel):', err);
        });
    }
  }, []);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setError(null);
    setDiagnosticResult(null);

    try {
      const text = await file.text();
      const records = await parseAndAnonymizeCsv(text);
      const res = await runDuckDbDiagnostic(records);
      setDiagnosticResult(res);
    } catch (err: any) {
      console.error(err);
      setError(err?.message || 'Failed to process CSV diagnostic.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto p-6 bg-black text-[#F8FAFC] border border-[#F59E0B]/30 rounded-xl shadow-2xl space-y-6">
      <div className="border-b border-[#F59E0B]/20 pb-4">
        <h2 className="text-2xl font-bold tracking-tight text-[#F59E0B]">
          In-Browser CSV Diagnostic &amp; Freight Corridor Audit
        </h2>
        <p className="text-sm text-[#F8FAFC]/70 mt-1">
          SHA-256 Client-Side Anonymization &amp; DuckDB-Wasm Exact-Paise Dead Stock Engine
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#F8FAFC]/80 mb-2">
            Plant Name / Facility ID
          </label>
          <input
            type="text"
            value={plantName}
            onChange={(e) => setPlantName(e.target.value)}
            className="w-full bg-[#121212] border border-[#F59E0B]/40 rounded px-3 py-2 text-[#F8FAFC] focus:outline-none focus:border-[#F59E0B]"
            placeholder="e.g., Hosur Unit 2"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#F8FAFC]/80 mb-2">
            Manual Freight Leak Estimate (Optional · Unverified, INR)
          </label>
          <input
            type="text"
            inputMode="decimal"
            value={manualFreightEstimate}
            onChange={(e) => setManualFreightEstimate(e.target.value)}
            className="w-full bg-[#121212] border border-[#F59E0B]/40 rounded px-3 py-2 text-[#F8FAFC] focus:outline-none focus:border-[#F59E0B]"
            placeholder="Leave blank if no freight ledger was audited"
          />
          <p className="text-[11px] text-[#F8FAFC]/60 mt-1">
            Inventory uploads do not audit freight. Any figure entered here is printed in the CFO Brief as an
            unverified manual estimate, never as an audited P3 leak.
          </p>
        </div>
      </div>

      <div className="border border-dashed border-[#F59E0B]/50 rounded-lg p-6 text-center bg-[#121212]/50">
        <label className="cursor-pointer inline-flex flex-col items-center justify-center space-y-2">
          <span className="text-sm font-medium text-[#F59E0B]">
            {loading ? 'Processing CSV with DuckDB-Wasm...' : 'Upload 5-Column or 6-Column Inventory CSV'}
          </span>
          <span className="text-xs text-[#F8FAFC]/60">
            Canonical 5-col (Part_ID, Part_Description, Closing_Stock_Qty, Unit_Cost_INR, Last_Movement_Date) or 6-col (SKU, Vendor, Qty, UnitCost, DaysIdle, IsCriticalSpare)
          </span>
          <input
            type="file"
            accept=".csv"
            onChange={handleFileUpload}
            disabled={loading}
            className="hidden"
          />
        </label>
      </div>

      {error && (
        <div className="p-3 bg-red-950/80 border border-red-500/50 rounded text-red-200 text-sm">
          {error}
        </div>
      )}

      {diagnosticResult && (
        <div className="space-y-4 bg-[#121212] p-5 rounded-lg border border-[#F59E0B]/30">
          <h3 className="text-lg font-semibold text-[#F59E0B]">Diagnostic Summary</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
            <div className="p-3 bg-black rounded border border-[#F8FAFC]/10">
              <div className="text-2xl font-bold text-[#F8FAFC]">{diagnosticResult.total_skus}</div>
              <div className="text-xs text-[#F8FAFC]/70 uppercase mt-1">Total SKUs Checked</div>
            </div>
            <div className="p-3 bg-black rounded border border-[#F8FAFC]/10">
              <div className="text-2xl font-bold text-[#F59E0B]">
                {diagnosticResult.shielded_spares_count}
              </div>
              <div className="text-xs text-[#F8FAFC]/70 uppercase mt-1">Shielded Spares</div>
            </div>
            <div className="p-3 bg-black rounded border border-[#F8FAFC]/10">
              <div className="text-2xl font-bold text-[#F59E0B]">
                ₹{diagnosticResult.dead_stock_inr.toLocaleString('en-IN')}
              </div>
              <div className="text-xs text-[#F8FAFC]/70 uppercase mt-1">Dead Stock (INR)</div>
            </div>
          </div>

          <div className="pt-4 flex justify-end">
            <PDFDownloadLink
              document={
                <CfoBriefPdf
                  companyName="Operationalyst Executive Diagnostic"
                  plantName={plantName}
                  deadStockInr={diagnosticResult.dead_stock_inr}
                  shieldedSparesCount={diagnosticResult.shielded_spares_count}
                  freightLeak={manualFreightEstimateFromInput(manualFreightEstimate)}
                  auditDate={new Date().toLocaleDateString('en-IN')}
                />
              }
              fileName={`CFO_Brief_${plantName.replace(/\s+/g, '_')}.pdf`}
              className="px-4 py-2 bg-[#F59E0B] hover:bg-[#F59E0B]/80 text-black font-semibold text-sm rounded shadow transition-colors"
            >
              {({ loading: pdfLoading }) =>
                pdfLoading ? 'Generating CFO Brief PDF...' : 'Download CFO Brief PDF'
              }
            </PDFDownloadLink>
          </div>
        </div>
      )}
    </div>
  );
};

export default AuditPanel;
