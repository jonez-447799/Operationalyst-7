/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { paiseToInrNumber, parseIndianAmountPaise } from '../engines/operationalystCanonicalEngines';

/**
 * Provenance of the freight-leak figure printed in the CFO/MD Brief.
 * Only `VERIFIED_ENGINE` may be presented as an audited P3 leak; a manual
 * operator figure is always labelled as an unverified estimate, and an
 * inventory-only run reports no freight amount at all.
 */
export type FreightLeakEvidence =
  | { status: 'VERIFIED_ENGINE'; leakInr: number; source: string }
  | { status: 'UNVERIFIED_MANUAL_ESTIMATE'; leakInr: number }
  | { status: 'NOT_AUDITED' };

export interface FreightLeakBriefCopy {
  intro: string;
  /** Bold label for the amount bullet, or null when no amount may be shown. */
  amountLabel: string | null;
  /** Formatted amount text, or null when no amount may be shown. */
  amountText: string | null;
  bullets: Array<{ label: string; text: string }>;
}

export const NOT_AUDITED_FREIGHT: FreightLeakEvidence = { status: 'NOT_AUDITED' };

const formatInrForBrief = (amount: number): string =>
  `INR ${Math.round(amount).toLocaleString('en-IN')}`;

/**
 * Builds a manual-estimate evidence record from free-text operator input.
 * Parses Indian notation exactly (integer paise); blank, zero, negative, or
 * unparseable input yields NOT_AUDITED rather than a fabricated amount.
 */
export function manualFreightEstimateFromInput(raw: string): FreightLeakEvidence {
  const paise = parseIndianAmountPaise(String(raw ?? '').trim());
  if (paise === null || paise <= 0n) return NOT_AUDITED_FREIGHT;
  return { status: 'UNVERIFIED_MANUAL_ESTIMATE', leakInr: paiseToInrNumber(paise) };
}

/**
 * Deterministic CFO Brief copy for Section 2 (Freight Corridor Audit) by evidence status.
 */
export function describeFreightLeakForBrief(
  evidence: FreightLeakEvidence = NOT_AUDITED_FREIGHT
): FreightLeakBriefCopy {
  if (
    evidence.status === 'VERIFIED_ENGINE' &&
    Number.isFinite(evidence.leakInr) &&
    evidence.leakInr >= 0
  ) {
    return {
      intro: `Verified P3 freight engine output (${evidence.source}) benchmarking billed carrier freight against contracted rate-card slabs and detention free windows.`,
      amountLabel: '90-Day Freight Corridor Leak (Verified):',
      amountText: formatInrForBrief(evidence.leakInr),
      bullets: [
        {
          label: 'Overbilling & Detention Detail:',
          text: 'Line-item rate-card overbilling, LR duplicates, and detention overcharges are itemised in 05_Freight_Audit.',
        },
      ],
    };
  }

  if (
    evidence.status === 'UNVERIFIED_MANUAL_ESTIMATE' &&
    Number.isFinite(evidence.leakInr) &&
    evidence.leakInr > 0
  ) {
    return {
      intro:
        'No freight ledger was audited in this run. The figure below is an operator-entered manual estimate; it has NOT been computed or verified by the P3 freight engine and must not be cited as an audited leak.',
      amountLabel: 'Manual Freight Leak Estimate (UNVERIFIED):',
      amountText: formatInrForBrief(evidence.leakInr),
      bullets: [
        {
          label: 'Next Step:',
          text: 'Upload the LR-level freight / rate-card ledger for a verified P3 Freight Rate-Card & Detention Audit before using this figure.',
        },
      ],
    };
  }

  return {
    intro:
      'Not audited — no freight ledger was supplied with this inventory-only upload, so no freight leak amount is reported.',
    amountLabel: null,
    amountText: null,
    bullets: [
      {
        label: 'Next Step:',
        text: 'Run the P3 Freight Rate-Card & Detention Audit with LR-level data to quantify overbilling and detention leaks.',
      },
    ],
  };
}
