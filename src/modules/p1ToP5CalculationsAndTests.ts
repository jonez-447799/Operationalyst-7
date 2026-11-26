import test from 'node:test';
import assert from 'node:assert/strict';

export interface InventoryItem { id: string; ageDays: number; value: number; isCriticalSpare: boolean; }

export function p1DeadStockGuard(items: InventoryItem[]) {
  let deadStockValue = 0;
  const protectedItems: InventoryItem[] = [];
  for (const item of items) {
    if (item.ageDays > 180) {
      if (item.isCriticalSpare) protectedItems.push(item);
      else deadStockValue += item.value;
    }
  }
  return { deadStockValue, protectedItems };
}

export function p2AgeingProvisioning(items: InventoryItem[]) {
  const buckets = { '0-90': 0, '91-180': 0, '181-365': 0, '365+': 0, totalProvision: 0 };
  for (const item of items) {
    if (item.ageDays <= 90) buckets['0-90'] += item.value;
    else if (item.ageDays <= 180) buckets['91-180'] += item.value;
    else if (item.ageDays <= 365) { buckets['181-365'] += item.value; buckets.totalProvision += item.value * 0.25; }
    else { buckets['365+'] += item.value; buckets.totalProvision += item.value * 0.50; }
  }
  return buckets;
}

export function p3WorkingCapitalBurn(inventoryValue: number, annualRate = 0.22) {
  return inventoryValue * annualRate;
}

export interface FreightShipment { id: string; promisedDays: number; actualDays: number; baseCost: number; chargedCost: number; }

export function p4DispatchSlaAndFreightLeak(shipments: FreightShipment[]) {
  let slaViolations = 0, freightLeakage = 0;
  for (const s of shipments) {
    if (s.actualDays > s.promisedDays) slaViolations++;
    if (s.chargedCost > s.baseCost) freightLeakage += (s.chargedCost - s.baseCost);
  }
  return { slaViolations, freightLeakage };
}

export function p5SafetyStockAlerts(currentStock: number, safetyStockThreshold: number, isCncSpare: boolean) {
  const alert = currentStock < safetyStockThreshold ? (isCncSpare ? 'CRITICAL_CNC_ALERT' : 'WARNING') : 'OK';
  return { currentStock, safetyStockThreshold, alert };
}

test('P1-P5 Module Tests', () => {
  assert.equal(p1DeadStockGuard([{ id: '1', ageDays: 200, value: 100, isCriticalSpare: false }]).deadStockValue, 100);
  assert.equal(p2AgeingProvisioning([{ id: '1', ageDays: 200, value: 100, isCriticalSpare: false }]).totalProvision, 25);
  assert.equal(p3WorkingCapitalBurn(1000), 220);
  assert.equal(p4DispatchSlaAndFreightLeak([{ id: '1', promisedDays: 2, actualDays: 4, baseCost: 50, chargedCost: 70 }]).freightLeakage, 20);
  assert.equal(p5SafetyStockAlerts(2, 5, true).alert, 'CRITICAL_CNC_ALERT');
});
