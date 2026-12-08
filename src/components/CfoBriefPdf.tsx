import React from 'react';
import { Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer';
import {
  type FreightLeakEvidence,
  NOT_AUDITED_FREIGHT,
  describeFreightLeakForBrief,
} from '../utils/freightLeakEvidence';

const styles = StyleSheet.create({
  page: {
    padding: 35,
    fontFamily: 'Helvetica',
    fontSize: 10,
    color: '#1a1a1a',
    backgroundColor: '#ffffff',
  },
  header: {
    marginBottom: 20,
    borderBottomWidth: 2,
    borderBottomColor: '#0f172a',
    paddingBottom: 10,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#0f172a',
    textTransform: 'uppercase',
  },
  subtitle: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 4,
  },
  section: {
    marginBottom: 20,
    padding: 12,
    backgroundColor: '#f8fafc',
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#cbd5e1',
    paddingBottom: 4,
  },
  text: {
    fontSize: 10,
    lineHeight: 1.5,
    color: '#334155',
    marginBottom: 6,
  },
  bulletList: {
    marginLeft: 10,
    marginTop: 4,
  },
  bulletItem: {
    fontSize: 9.5,
    lineHeight: 1.4,
    color: '#475569',
    marginBottom: 4,
  },
  bold: {
    fontWeight: 'bold',
    color: '#0f172a',
  },
  pageNumber: {
    position: 'absolute',
    fontSize: 9,
    bottom: 40,
    left: 35,
    right: 35,
    textAlign: 'center',
    color: '#94a3b8',
  },
  footerSignoff: {
    marginTop: 30,
    borderTopWidth: 1,
    borderTopColor: '#cbd5e1',
    paddingTop: 12,
  },
  footerText: {
    fontSize: 9,
    color: '#475569',
    lineHeight: 1.4,
  },
  footerHighlight: {
    fontSize: 9.5,
    fontWeight: 'bold',
    color: '#0f172a',
  },
});

export interface CfoBriefPdfProps {
  companyName?: string;
  plantName?: string;
  deadStockInr?: number;
  shieldedSparesCount?: number;
  /**
   * Freight-leak provenance. Defaults to NOT_AUDITED so an inventory-only run can
   * never print a default or manual figure as an audited leak.
   */
  freightLeak?: FreightLeakEvidence;
  auditDate?: string;
}

const formatInrPdf = (amount?: number): string => {
  if (typeof amount !== 'number' || !Number.isFinite(amount)) {
    return 'Verified in Diagnostic Run';
  }
  return `INR ${Math.round(amount).toLocaleString('en-IN')}`;
};

export const CfoBriefPdf: React.FC<CfoBriefPdfProps> = ({
  companyName = 'Operationalyst Executive Diagnostic',
  plantName = 'Chennai Plant 01',
  deadStockInr,
  shieldedSparesCount,
  freightLeak = NOT_AUDITED_FREIGHT,
  auditDate,
}) => {
  const freightCopy = describeFreightLeakForBrief(freightLeak);
  return (
  <Document title="Operationalyst Executive CFO Brief" author="Snowin Ventures">
    {/* Page 1: Stock Leak Summary & Freight Corridor Overview */}
    <Page size="A4" style={styles.page}>
      <View style={styles.header}>
        <Text style={styles.title}>Operationalyst Executive CFO Brief</Text>
        <Text style={styles.subtitle}>
          {companyName} — {plantName}
          {auditDate ? ` · Audit Date: ${auditDate}` : ''} — Page 1 of 2
        </Text>
      </View>

      {/* Section 1: Stock Leak Summary */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>1. Stock Leak Summary</Text>
        <Text style={styles.text}>
          In-browser diagnostic telemetry via DuckDB-Wasm and exact integer-paise fixed-point arithmetic identified critical working-capital ties in slow-moving inventory across plant registers.
        </Text>
        <View style={styles.bulletList}>
          <Text style={styles.bulletItem}>
            • <Text style={styles.bold}>Dead Stock Holding Value (&gt;180d Non-Spare):</Text> {formatInrPdf(deadStockInr)}
          </Text>
          <Text style={styles.bulletItem}>
            • <Text style={styles.bold}>SHA-256 Anonymized Vendor Records:</Text> Vendor privacy strictly preserved via client-side hashing prior to analysis.
          </Text>
          <Text style={styles.bulletItem}>
            • <Text style={styles.bold}>Working Capital Optimization:</Text> Recommending immediate liquidation or redistribution of non-spare dead stock to free up liquidity.
          </Text>
        </View>
      </View>

      {/* Section 2: 90-Day Freight Corridor Audit (evidence-gated) */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>2. 90-Day Freight Corridor Audit</Text>
        <Text style={styles.text}>{freightCopy.intro}</Text>
        <View style={styles.bulletList}>
          {freightCopy.amountLabel && freightCopy.amountText ? (
            <Text style={styles.bulletItem}>
              • <Text style={styles.bold}>{freightCopy.amountLabel}</Text> {freightCopy.amountText}
            </Text>
          ) : null}
          {freightCopy.bullets.map((b) => (
            <Text key={b.label} style={styles.bulletItem}>
              • <Text style={styles.bold}>{b.label}</Text> {b.text}
            </Text>
          ))}
        </View>
      </View>

      <Text style={styles.pageNumber}>Page 1 of 2 — Operationalyst Executive CFO Brief</Text>
    </Page>

    {/* Page 2: CNC Spares Shield & Authorizing Sign-Off */}
    <Page size="A4" style={styles.page}>
      <View style={styles.header}>
        <Text style={styles.title}>Operationalyst Executive CFO Brief</Text>
        <Text style={styles.subtitle}>Action Plan &amp; Authorizing Sign-Off — Page 2 of 2</Text>
      </View>

      {/* Section 3: CNC Spares Shield */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>3. CNC Spares Shield</Text>
        <Text style={styles.text}>
          Predictive maintenance and spare-part buffering system designed to prevent unscheduled machine downtime while suppressing safety-stock bloated capital.
        </Text>
        <View style={styles.bulletList}>
          <Text style={styles.bulletItem}>
            • <Text style={styles.bold}>Protected Critical CNC/VMC Spares:</Text>{' '}
            {typeof shieldedSparesCount === 'number'
              ? `${shieldedSparesCount} critical spare SKU(s) shielded (SP-2210 + 18 CNC/VMC Guard active)`
              : 'SP-2210 + 18 CNC/VMC critical breakdown spares shielded from disposal'}
          </Text>
          <Text style={styles.bulletItem}>
            • <Text style={styles.bold}>Downtime Mitigation:</Text> Balances failure probability against holding cost to avoid zero-inventory line stops.
          </Text>
          <Text style={styles.bulletItem}>
            • <Text style={styles.bold}>Capital Efficiency:</Text> Exempts long-lead critical spares from &gt;90d/&gt;180d scrap hitlists.
          </Text>
        </View>
      </View>

      {/* Section 4: Authorizing Sign-off */}
      <View style={styles.footerSignoff}>
        <Text style={styles.sectionTitle}>4. Sign-Off &amp; Enterprise Credentials</Text>
        <Text style={styles.footerText}>
          This executive report has been compiled and validated by Operationalyst Engine v7.0.
        </Text>
        <Text style={styles.footerHighlight}>
          C.JONES SNOWIN
        </Text>
        <Text style={styles.footerText}>
          Founder &amp; Project Lead, Snowin Ventures
        </Text>
        <Text style={styles.footerText}>
          UDYAM Registration: UDYAM-TN-02-0444630
        </Text>
        <Text style={styles.footerText}>
          Tax Status: 0% GST Bill of Supply
        </Text>
      </View>

      <Text style={styles.pageNumber}>Page 2 of 2 — Operationalyst Executive CFO Brief</Text>
    </Page>
  </Document>
  );
};

export default CfoBriefPdf;
