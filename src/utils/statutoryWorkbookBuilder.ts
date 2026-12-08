/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { PilotWorkspaceSnapshot } from './pilotWorkspaceStore';
import { sanitizeSpreadsheetCell } from './importValidation';
import { isProtectedCriticalSpareSku } from '../engines/operationalystCanonicalEngines';

/**
 * G2 Poka-Yoke gate: the exact, ordered 8-tab statutory workbook promised by the
 * Tier 2 invoice ("8-Sheet .XLSX Action Plan") and delivered by the paid walkthrough export.
 */
export const STATUTORY_WORKBOOK_TABS = [
  '01_Exec_Health',
  '02_Idle_180d_Hitlist',
  '03_CARO_Bank_DP',
  '04_AS2_NRV_Ageing',
  '05_Freight_Audit',
  '06_Spares_Guard',
  '07_Reorder_Cap',
  '08_Audit_Trail',
] as const;
export type StatutoryWorkbookTab = (typeof STATUTORY_WORKBOOK_TABS)[number];

export type WorkbookCell = string | number;
export type WorkbookRow = Record<string, WorkbookCell>;

export interface WorkbookSheetBlock {
  title?: string;
  rows: WorkbookRow[];
  /** Shown as a single-row note when `rows` is empty, so no tab is ever silently blank. */
  emptyNote?: string;
}

export interface WorkbookSheetSpec {
  name: StatutoryWorkbookTab;
  blocks: WorkbookSheetBlock[];
  colWidths?: number[];
}

type SnapshotForWorkbook = Pick<
  PilotWorkspaceSnapshot,
  | 'workspaceId'
  | 'companyName'
  | 'plantLocation'
  | 'preparedBy'
  | 'rules'
  | 'summaryMetrics'
  | 'multiModuleSummary'
  | 'evaluatedSkus'
  | 'evaluatedP2Dispatches'
  | 'evaluatedP3Trips'
  | 'evaluatedP4Bins'
  | 'importRunId'
  | 'datasetSha256'
  | 'prePurgeSnapshotIntegrityHash'
  | 'retentionPolicyDays'
  | 'retentionExpiresAt'
  | 'retentionStatus'
  | 'deletionCertificateId'
  | 'invoiceId'
  | 'paymentVerifiedAt'
> &
  Partial<Pick<PilotWorkspaceSnapshot, 'createdAt'>>;

const text = (val: unknown): string => String(sanitizeSpreadsheetCell(String(val ?? '')));
const num = (val: unknown): number => {
  const n = Number(val);
  return Number.isFinite(n) ? n : 0;
};

/** Ind AS 2 / AS-2 ageing bracket (classification only — no arithmetic). */
export function classifyAs2AgeingBracket(daysIdle: number, isShieldedSpare: boolean): string {
  if (isShieldedSpare) return 'Quarantined Spare (Retain · SHIELDED)';
  if (daysIdle <= 90) return 'Active (0-90d)';
  if (daysIdle <= 180) return 'Slow-Moving (91-180d)';
  if (daysIdle <= 365) return 'Non-Moving (181-365d)';
  return 'Obsolete (>365d)';
}

/**
 * Builds the ordered 8-tab statutory workbook from engine-computed snapshot values.
 * This export performs no financial arithmetic: it filters, classifies, and lays out
 * values already produced by the deterministic engines (OP-11 / Zero LLM Math).
 */
export function buildStatutoryWorkbookSheets(snapshot: SnapshotForWorkbook): WorkbookSheetSpec[] {
  const p2Summary = snapshot.multiModuleSummary?.p2;
  const p3Summary = snapshot.multiModuleSummary?.p3;
  const p4Summary = snapshot.multiModuleSummary?.p4;

  const skus = [...(snapshot.evaluatedSkus || [])]
    .map((item) => ({
      item,
      daysIdle: num(item.daysIdle),
      shielded: isProtectedCriticalSpareSku(String(item.itemCode ?? ''), item.isReserveSpare),
    }))
    .sort((a, b) => num(b.item.closingValue) - num(a.item.closingValue));

  // 01_Exec_Health
  const execRows: WorkbookRow[] = [
    { Field: 'Workspace Reference ID', Value: text(snapshot.workspaceId) },
    { Field: 'Company / Factory Name', Value: text(snapshot.companyName) },
    { Field: 'Plant Location', Value: text(snapshot.plantLocation) },
    { Field: 'Prepared By', Value: text(snapshot.preparedBy || 'C. Jones Snowin') },
    { Field: 'Audit As-Of Date', Value: text(snapshot.rules?.asOfDate) },
    { Field: 'P1: Total SKUs Evaluated', Value: num(snapshot.summaryMetrics?.totalSkus) },
    {
      Field: 'P1: Total Inventory Valuation (INR)',
      Value: num(snapshot.summaryMetrics?.totalStockValue),
    },
    {
      Field: `P1: Non-Moving Dead Stock (>=${snapshot.rules?.deadThresholdDays}d, INR)`,
      Value: num(snapshot.summaryMetrics?.deadStockValue),
    },
    {
      Field: `P1: Slow-Moving Stock (${snapshot.rules?.slowThresholdDays}–${num(snapshot.rules?.deadThresholdDays) - 1}d, INR)`,
      Value: num(snapshot.summaryMetrics?.slowMovingValue),
    },
    {
      Field: `P1: Annual Holding Cost Drain (@${snapshot.rules?.holdingCostPercent}%, INR)`,
      Value: num(snapshot.summaryMetrics?.annualCarryingCostDrain),
    },
    { Field: 'P1: Monthly Carrying Burn (INR)', Value: num(snapshot.summaryMetrics?.monthlyBurn) },
    {
      Field: 'P1: Target Working Capital Release (INR)',
      Value: num(snapshot.summaryMetrics?.targetCashRelease),
    },
  ];
  if (p2Summary) {
    execRows.push(
      {
        Field: 'P2: Gate OTIF Pass Rate (%)',
        Value: `${p2Summary.otifPercent}% (${p2Summary.passes}/${p2Summary.totalDispatches})`,
      },
      {
        Field: 'P2: Failed Dispatches Breakdown',
        Value: `${p2Summary.failsLateOnly} Late Only, ${p2Summary.failsShortOnly} Short Only, ${p2Summary.failsLateAndShort} Late & Short`,
      }
    );
  }
  if (p3Summary) {
    execRows.push(
      { Field: 'P3: Total Billed Freight Spend (INR)', Value: num(p3Summary.freightPaid) },
      { Field: 'P3: Total Freight & Detention Leakage (INR)', Value: num(p3Summary.totalLeak) }
    );
  }
  if (p4Summary) {
    execRows.push(
      {
        Field: 'P4: Warehouse Bin Match Accuracy (%)',
        Value: `${p4Summary.binAccuracyPercent}% (${p4Summary.linesMatched}/${p4Summary.skusCounted} matched)`,
      },
      { Field: 'P4: Ghost Stock Shortage Exposure (INR)', Value: num(p4Summary.shelfShortRupees) }
    );
  }

  const skuBase = (entry: (typeof skus)[number]): WorkbookRow => ({
    Part_ID: text(entry.item.itemCode),
    Part_Description: text(entry.item.itemName),
    Category: text(entry.item.category),
    Days_Idle: entry.daysIdle,
    Closing_Qty: num(entry.item.qtyOnHand),
    Unit_Cost_INR: num(entry.item.costRate),
    Closing_Value_INR: num(entry.item.closingValue),
    Last_Movement_Date: text(entry.item.lastMovement),
  });

  // 02_Idle_180d_Hitlist — non-spare stock idle > 180 days; shielded spares never listed.
  const idleRows: WorkbookRow[] = skus
    .filter((e) => !e.shielded && e.daysIdle > 180)
    .map((e) => ({
      Rank: num(e.item.valueRank),
      ...skuBase(e),
      ABC_Class: text(e.item.abcClass || 'C'),
      Recommended_Action: text(e.item.action || ''),
    }));

  // 03_CARO_Bank_DP
  const caroRows: WorkbookRow[] = (snapshot.evaluatedP4Bins || []).map((b) => ({
    Part_Code: text(b.code),
    Part_Description: text(b.part),
    Bin_Location: text(b.spot),
    System_Qty: num(b.systemQty),
    Physical_Qty: num(b.physicalQty),
    Variance_Qty: num(b.gapQty),
    Unit_Cost_INR: num(b.cost),
    Variance_Value_INR: num(b.gapRupees),
    Recommended_Action: text(b.action || ''),
  }));

  // 04_AS2_NRV_Ageing
  const ageingRows: WorkbookRow[] = skus.map((e) => ({
    ...skuBase(e),
    AS2_Ageing_Bracket: classifyAs2AgeingBracket(e.daysIdle, e.shielded),
    Status: text(e.item.status || 'Moving'),
  }));

  // 05_Freight_Audit
  const freightRows: WorkbookRow[] = (snapshot.evaluatedP3Trips || []).map((t) => ({
    Trip_ID: text(t.id),
    Date: text(t.date),
    Lane: text(t.lane),
    Transporter: text(t.transporter),
    Weight_Kg: num(t.weightKg),
    Billed_INR: num(t.bill),
    Rate_Leak_INR: num(t.rateLeak),
    Wait_Hours: num(t.waitHours),
    Detention_INR: num(t.detention),
    Total_Leak_INR: num(t.totalLeak),
  }));
  const otifRows: WorkbookRow[] = (snapshot.evaluatedP2Dispatches || []).map((r) => ({
    Dispatch_ID: text(r.id),
    Customer: text(r.customer),
    PO_Number: text(r.po),
    Part: text(r.part),
    Ordered_Qty: num(r.orderedQty),
    Shipped_Qty: num(r.shippedQty),
    Promised_Date: text(r.promisedDate),
    Actual_Gate_Out: text(r.actualOut),
    OTIF_Result: r.otif ? 'PASS' : 'FAIL',
    Fail_Type: text(r.failType || 'On-Time In-Full'),
    Delay_Reason: text(r.delayReason || ''),
  }));

  // 06_Spares_Guard
  const sparesRows: WorkbookRow[] = skus
    .filter((e) => e.shielded)
    .map((e) => ({
      ...skuBase(e),
      Disposition: 'Retain',
      Shield_Status: 'SHIELDED',
      Note: 'Locked out of scrap, disposal, and liquidation hitlists (SP-2210 + 18 CNC/VMC spares shield).',
    }));

  // 07_Reorder_Cap — freeze replenishment on stagnant (>120d) non-spare items.
  const reorderRows: WorkbookRow[] = skus
    .filter((e) => !e.shielded && e.daysIdle > 120)
    .map((e) => ({
      Part_ID: text(e.item.itemCode),
      Part_Description: text(e.item.itemName),
      Days_Idle: e.daysIdle,
      Closing_Qty: num(e.item.qtyOnHand),
      Replenishment_Control: 'FREEZE open auto-replenishment POs / Min-Max / EOQ triggers',
    }));

  // 08_Audit_Trail
  const auditRows: WorkbookRow[] = [
    { Field: 'Workspace Reference ID', Value: text(snapshot.workspaceId) },
    { Field: 'Import Run ID', Value: text(snapshot.importRunId || 'N/A') },
    { Field: 'raw_input_sha256 (Dataset Digest)', Value: text(snapshot.datasetSha256 || 'N/A') },
    {
      Field: 'Snapshot Integrity Hash',
      Value: text(snapshot.prePurgeSnapshotIntegrityHash || 'N/A'),
    },
    {
      Field: 'Data Retention Policy (Days)',
      Value: num(snapshot.retentionPolicyDays),
    },
    {
      Field: 'DELCERT Purge Scheduled (UTC)',
      Value: text(snapshot.retentionExpiresAt || 'N/A'),
    },
    { Field: 'Retention Status', Value: text(snapshot.retentionStatus || 'N/A') },
    {
      Field: 'Deletion Certificate ID',
      Value: text(snapshot.deletionCertificateId || 'Pending (issued on purge)'),
    },
    { Field: 'Invoice ID', Value: text(snapshot.invoiceId || 'N/A') },
    { Field: 'Payment Verified At (UTC)', Value: text(snapshot.paymentVerifiedAt || 'N/A') },
    { Field: 'Founder Sign-Off', Value: 'C.JONES SNOWIN' },
    { Field: 'MSME Registration', Value: 'UDYAM-TN-02-0444630' },
    { Field: 'Invoicing', Value: '0% GST Bill of Supply (No GSTIN)' },
  ];

  return [
    { name: '01_Exec_Health', blocks: [{ rows: execRows }], colWidths: [46, 42] },
    {
      name: '02_Idle_180d_Hitlist',
      blocks: [
        {
          rows: idleRows,
          emptyNote: 'No non-spare SKUs idle for more than 180 days.',
        },
      ],
    },
    {
      name: '03_CARO_Bank_DP',
      blocks: [
        {
          title: 'CARO 2020 Clause 3(ii)(a) — Physical vs. Book Bin Variance',
          rows: caroRows,
          emptyNote: 'No P4 physical bin count was supplied for this workspace.',
        },
        {
          title: 'CARO 2020 Clause 3(ii)(b) — Bank Drawing Power (75% haircut)',
          rows: [],
          emptyNote:
            'DP haircut exposure is computed by the authoritative Python Decimal engine (OP-11) and is not recomputed in this export.',
        },
      ],
    },
    {
      name: '04_AS2_NRV_Ageing',
      blocks: [{ rows: ageingRows, emptyNote: 'No SKUs evaluated.' }],
    },
    {
      name: '05_Freight_Audit',
      blocks: [
        {
          title: 'P3 Freight Rate-Card & Detention Audit',
          rows: freightRows,
          emptyNote: 'No P3 freight ledger was supplied — freight leakage was not audited.',
        },
        {
          title: 'P2 Dual-Gate OTIF Dispatch Audit',
          rows: otifRows,
          emptyNote: 'No P2 dispatch register was supplied.',
        },
      ],
    },
    {
      name: '06_Spares_Guard',
      blocks: [
        {
          rows: sparesRows,
          emptyNote: 'No SP-2210 / critical CNC/VMC spares present in this register.',
        },
      ],
    },
    {
      name: '07_Reorder_Cap',
      blocks: [{ rows: reorderRows, emptyNote: 'No non-spare SKUs idle for more than 120 days.' }],
    },
    { name: '08_Audit_Trail', blocks: [{ rows: auditRows }], colWidths: [40, 70] },
  ];
}
