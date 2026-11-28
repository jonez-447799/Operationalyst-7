export interface InventoryRow {
  Part_ID: string;
  Description: string;
  Days_Idle: number;
  Qty: number;
  Unit_Cost: number;
}

export function generate420Benchmark(): InventoryRow[] {
  const rows: InventoryRow[] = [];

  const group1Explicit: InventoryRow[] = [
    { Part_ID: 'PRG-4402-SS', Description: 'Flange Housing Precision Machined SS316L', Days_Idle: 378, Qty: 420, Unit_Cost: 4400 },
    { Part_ID: 'HSG-910-ALU', Description: 'Die-Cast Transmission Cover Rev-A (ECN Orphan)', Days_Idle: 294, Qty: 680, Unit_Cost: 2150 },
    { Part_ID: 'SHF-208-EN24', Description: 'Induction Hardened Drive Shaft Blank EN24', Days_Idle: 431, Qty: 310, Unit_Cost: 3850 },
    { Part_ID: 'BLK-774-SG', Description: 'Ductile Iron Hydraulic Manifold Block SG500', Days_Idle: 362, Qty: 195, Unit_Cost: 5600 },
    { Part_ID: 'GER-512-20M', Description: 'Helical Pinion Gear Blank Forging 20MnCr5', Days_Idle: 409, Qty: 540, Unit_Cost: 1920 },
    { Part_ID: 'VLV-809-BRZ', Description: 'Phosphor Bronze Bush Sleeve Batch PB2', Days_Idle: 512, Qty: 390, Unit_Cost: 2050 },
    { Part_ID: 'CYL-118-ST52', Description: 'Honed Seamless Actuator Tube ST52.3', Days_Idle: 319, Qty: 240, Unit_Cost: 3100 },
  ];
  rows.push(...group1Explicit);

  for (let i = 1; i <= 46; i++) {
    const days = 185 + Math.floor((i * 305) / 46);
    const prefix = i % 3 === 0 ? 'CST' : i % 3 === 1 ? 'FRG' : 'MCH';
    rows.push({
      Part_ID: `${prefix}-DEAD-${1000 + i}`,
      Description: `Machined Cast Iron Component Spec-${i} (Non-Spare)`,
      Days_Idle: days,
      Qty: 50,
      Unit_Cost: 1060
    });
  }
  rows.push({
    Part_ID: 'MCH-DEAD-1047',
    Description: 'Custom Precision Forging Machined Flange (Non-Spare)',
    Days_Idle: 350,
    Qty: 42,
    Unit_Cost: 1100
  });

  const group2Explicit: InventoryRow[] = [
    { Part_ID: 'BRG-6209-ZZ-P4', Description: 'Mazak 5-Axis VMC Spindle Angular Bearing P4', Days_Idle: 356, Qty: 2, Unit_Cost: 72000 },
    { Part_ID: 'DRV-FANUC-A06B', Description: 'Fanuc Alpha-i Servo Amplifier Module HMC', Days_Idle: 482, Qty: 1, Unit_Cost: 285000 },
    { Part_ID: 'BAL-THK-4012', Description: 'THK Precision Ground Ballscrew Z-Axis VMC', Days_Idle: 610, Qty: 1, Unit_Cost: 390000 },
    { Part_ID: 'ENC-HEID-1387', Description: 'Heidenhain Rotary Spindle Encoder Assembly', Days_Idle: 295, Qty: 2, Unit_Cost: 112000 },
    { Part_ID: 'HYD-REX-4WE6', Description: 'Rexroth Servo Hydraulic Spindle Clamp Valve', Days_Idle: 412, Qty: 3, Unit_Cost: 59000 },
  ];
  rows.push(...group2Explicit);

  const spareTypes = ['Spindle', 'Servo', 'Ballscrew', 'Bearing', 'Fanuc', 'Encoder'];
  for (let i = 1; i <= 42; i++) {
    const days = 195 + Math.floor((i * 385) / 42);
    const kw = spareTypes[i % spareTypes.length];
    const code = kw.substring(0, 3).toUpperCase();
    rows.push({
      Part_ID: `SPR-${code}-${2000 + i}`,
      Description: `CNC Breakdown Spare ${kw} Assembly Unit-${i}`,
      Days_Idle: days,
      Qty: 2,
      Unit_Cost: 35000
    });
  }

  for (let i = 1; i <= 50; i++) {
    const days = 91 + Math.floor((i * 87) / 50);
    rows.push({
      Part_ID: `WCH-PART-${3000 + i}`,
      Description: `Slow Moving Production Bracket Type-${i}`,
      Days_Idle: days,
      Qty: 200,
      Unit_Cost: 805
    });
  }
  rows.push({
    Part_ID: 'WCH-PART-3051',
    Description: 'Slow Moving Secondary Housing Sub-assembly',
    Days_Idle: 145,
    Qty: 200,
    Unit_Cost: 850
  });

  for (let i = 1; i <= 267; i++) {
    const days = 5 + Math.floor((i * 83) / 267);
    rows.push({
      Part_ID: `ACT-PART-${4000 + i}`,
      Description: `Active Fastener Seal Spacer Unit-${i}`,
      Days_Idle: days,
      Qty: 300,
      Unit_Cost: 514
    });
  }
  rows.push({
    Part_ID: 'ACT-PART-4268',
    Description: 'Active Standard O-Ring Assembly Gasket',
    Days_Idle: 42,
    Qty: 200,
    Unit_Cost: 343
  });

  return rows;
}

export function generate420CSV(): string {
  const rows = generate420Benchmark();
  const header = 'Part_ID,Description,Days_Idle,Qty,Unit_Cost\n';
  const lines = rows.map(r => `"${r.Part_ID}","${r.Description}",${r.Days_Idle},${r.Qty},${r.Unit_Cost}`);
  return header + lines.join('\n');
}
