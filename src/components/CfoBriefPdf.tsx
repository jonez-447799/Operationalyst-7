import React from 'react';
import { Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer';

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

export const CfoBriefPdf: React.FC = () => (
  <Document title="Operationalyst Executive CFO Brief" author="Snowin Ventures">
    {/* Page 1: Stock Leak Summary & Freight Corridor Overview */}
    <Page size="A4" style={styles.page}>
      <View style={styles.header}>
        <Text style={styles.title}>Operationalyst Executive CFO Brief</Text>
        <Text style={styles.subtitle}>Confidential Audit & Operational Leakage Report — Page 1 of 2</Text>
      </View>

      {/* Section 1: Stock Leak Summary */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>1. Stock Leak Summary</Text>
        <Text style={styles.text}>
          In-browser diagnostic telemetry via DuckDB-Wasm and PapaParse identified critical working-capital ties in slow-moving inventory across multiple warehouses.
        </Text>
        <View style={styles.bulletList}>
          <Text style={styles.bulletItem}>
            • <Text style={styles.bold}>Dead Stock Holding Value:</Text> Identified surplus inventory exceeding 90+ days inactive holding period.
          </Text>
          <Text style={styles.bulletItem}>
            • <Text style={styles.bold}>SHA-256 Anonymized Vendor Records:</Text> Vendor privacy strictly preserved via client-side hashing prior to analysis.
          </Text>
          <Text style={styles.bulletItem}>
            • <Text style={styles.bold}>Working Capital Optimization:</Text> Recommending immediate liquidation or redistribution of dead stock to free up liquidity.
          </Text>
        </View>
      </View>

      {/* Section 2: 90-Day Freight Corridor Audit */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>2. 90-Day Freight Corridor Audit</Text>
        <Text style={styles.text}>
          Algorithmic route & load optimization using Google OR-Tools benchmarked billed carrier rates against optimal logistics models across all major transport corridors.
        </Text>
        <View style={styles.bulletList}>
          <Text style={styles.bulletItem}>
            • <Text style={styles.bold}>Overbilling Detection:</Text> Identified systematic carrier line-item discrepancies and unverified fuel surcharges.
          </Text>
          <Text style={styles.bulletItem}>
            • <Text style={styles.bold}>Halting & Detention Leaks:</Text> Flagged unexpected vehicle halt times and demurrage penalties across key origin-destination pairs.
          </Text>
          <Text style={styles.bulletItem}>
            • <Text style={styles.bold}>Financial Impact:</Text> Substantial recovery opportunities calculated in INR through automated audit reconciliation.
          </Text>
        </View>
      </View>

      <Text style={styles.pageNumber}>Page 1 of 2 — Operationalyst Executive CFO Brief</Text>
    </Page>

    {/* Page 2: CNC Spares Shield & Authorizing Sign-Off */}
    <Page size="A4" style={styles.page}>
      <View style={styles.header}>
        <Text style={styles.title}>Operationalyst Executive CFO Brief</Text>
        <Text style={styles.subtitle}>Action Plan & Authorizing Sign-Off — Page 2 of 2</Text>
      </View>

      {/* Section 3: CNC Spares Shield */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>3. CNC Spares Shield</Text>
        <Text style={styles.text}>
          Predictive maintenance and spare-part buffering system designed to prevent unscheduled machine downtime while suppressing safety-stock bloated capital.
        </Text>
        <View style={styles.bulletList}>
          <Text style={styles.bulletItem}>
            • <Text style={styles.bold}>Critical Spare Part Risk Index:</Text> Categorizes high-lead-time CNC components into dynamic buffer tiers.
          </Text>
          <Text style={styles.bulletItem}>
            • <Text style={styles.bold}>Downtime Mitigation:</Text> Balances failure probability against holding cost to avoid zero-inventory line stops.
          </Text>
          <Text style={styles.bulletItem}>
            • <Text style={styles.bold}>Capital Efficiency:</Text> Target 18% reduction in unnecessary maintenance inventory buffer outlay.
          </Text>
        </View>
      </View>

      {/* Section 4: Authorizing Sign-off */}
      <View style={styles.footerSignoff}>
        <Text style={styles.sectionTitle}>4. Sign-Off & Enterprise Credentials</Text>
        <Text style={styles.footerText}>
          This executive report has been compiled and validated by Operationalyst Engine v7.0.
        </Text>
        <Text style={styles.footerHighlight}>
          C.JONES SNOWIN
        </Text>
        <Text style={styles.footerText}>
          Founder & Project Lead, Snowin Ventures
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

export default CfoBriefPdf;
