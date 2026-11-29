export interface SkuSampleItem { code: string; desc: string; cat: string; qty: number; cost: number; dateOrDays: string; vendor: string; }

export function generate420SkuRegister(): SkuSampleItem[] {
  const skus: SkuSampleItem[] = [];
  const flagship: [string, string, string, number, number, number, string][] = [
    ['PRG-4402-SS', 'Flange Housing SS316L', 'RM', 140, 18500, 378, 'Oragadam Steel Corp'],
    ['HSG-910-ALU', 'Die-Cast Transmission Cover Rev-A ECN Orphan', 'WIP', 220, 14200, 294, 'Hosur Precision Castings'],
    ['SHF-208-EN24', 'Induction Hardened Drive Shaft Blank', 'RM', 95, 26400, 431, 'Sriperumbudur Forgings'],
    ['BLK-774-SG', 'Ductile Iron Hydraulic Manifold', 'RM', 180, 21000, 362, 'Chennai Foundry Ltd'],
    ['GER-512-20M', 'Helical Pinion Gear Blank Forging', 'RM', 310, 12800, 409, 'Hosur Gear Systems'],
    ['VLV-809-BRZ', 'Phosphor Bronze Bush Sleeve', 'MRO', 450, 4900, 512, 'Ambattur Alloys'],
    ['CYL-118-ST52', 'Honed Seamless Actuator Tube', 'RM', 130, 19800, 319, 'Vallam Precision Tubes'],
    ['RNG-405-FOR', 'Rolled Slewing Ring Forged Preform', 'RM', 75, 48000, 465, 'Hosur Heavy Forgings'],
    ['PLT-330-HR', 'Laser-Cut Heavy Mounting Plate', 'RM', 520, 3600, 248, 'Oragadam Laser Tech'],
    ['FAS-992-HT', 'M16x140 Stud Kit High-Tensile', 'MRO', 1200, 850, 276, 'Sundram Fasteners Hosur'],
    ['BRK-615-CI', 'Grey Cast Iron Caliper Carrier Rev-B', 'FG', 340, 9200, 229, 'Oragadam Auto Components'],
    ['PIN-204-SUJ', 'Gudgeon Pin Lot Hardened Steel', 'WIP', 650, 2100, 344, 'Hosur Auto Pins Ltd']
  ];
  flagship.forEach(([code, desc, cat, qty, cost, days, vendor]) => {
    skus.push({ code, desc, cat, qty, cost, dateOrDays: String(days), vendor });
  });
  for (let i = 1; i <= 42; i++) {
    const code = `DEAD-${100 + i}`;
    const desc = `Obsolete ECN Component Lot #${i} Oragadam/Hosur`;
    const cat = i % 3 === 0 ? 'WIP' : i % 2 === 0 ? 'RM' : 'FG';
    const qty = 50 + (i * 17) % 300;
    const cost = 1500 + (i * 430) % 18000;
    const days = 181 + (i * 11) % 250;
    skus.push({ code, desc, cat, qty, cost, dateOrDays: String(days), vendor: `Oragadam Vendor #${i}` });
  }
  const flagshipSpares: [string, string, number, number, number, string][] = [
    ['BRG-6209-ZZ-P4', 'Mazak 5-Axis VMC Spindle Bearing', 12, 45000, 390, 'NSK Precision Japan'],
    ['DRV-FANUC-A06B', 'Fanuc Alpha-i Servo Module', 6, 125000, 420, 'Fanuc India Hosur'],
    ['BAL-THK-4012', 'THK Ballscrew Z-Axis VMC', 8, 88000, 310, 'THK Precision Chennai'],
    ['ENC-HEID-1387', 'Heidenhain Spindle Encoder', 15, 62000, 280, 'Heidenhain India'],
    ['HYD-REX-4WE6', 'Rexroth Proportional Valve', 22, 34000, 350, 'Bosch Rexroth Hosur']
  ];
  flagshipSpares.forEach(([code, desc, qty, cost, days, vendor]) => {
    skus.push({ code, desc, cat: 'MRO', qty, cost, dateOrDays: String(days), vendor });
  });
  for (let i = 1; i <= 42; i++) {
    const code = `CNC-SPR-${200 + i}`;
    const desc = `CNC Spindle/Servo Breakdown Spare Part #${i}`;
    const qty = 2 + (i * 3) % 20;
    const cost = 5000 + (i * 2100) % 75000;
    const days = 185 + (i * 9) % 200;
    skus.push({ code, desc, cat: 'MRO', qty, cost, dateOrDays: String(days), vendor: `VMC Spare Supply Hosur #${i}` });
  }
  for (let i = 1; i <= 51; i++) {
    const code = `BUF-${300 + i}`;
    const desc = `Buffer Inventory Component #${i} Hosur Assembly`;
    const cat = i % 4 === 0 ? 'MRO' : i % 3 === 0 ? 'FG' : i % 2 === 0 ? 'WIP' : 'RM';
    const qty = 80 + (i * 29) % 500;
    const cost = 800 + (i * 350) % 12000;
    const days = 91 + (i * 7) % 88;
    skus.push({ code, desc, cat, qty, cost, dateOrDays: String(days), vendor: `Hosur Buffer Vendor #${i}` });
  }
  for (let i = 1; i <= 268; i++) {
    const code = `ACT-${1000 + i}`;
    const desc = `Active Production Line SKU #${i} Oragadam Facility`;
    const cat = i % 4 === 0 ? 'FG' : i % 3 === 0 ? 'WIP' : i % 2 === 0 ? 'RM' : 'MRO';
    const qty = 150 + (i * 47) % 1500;
    const cost = 250 + (i * 180) % 8500;
    const days = 5 + (i * 3) % 83;
    skus.push({ code, desc, cat, qty, cost, dateOrDays: String(days), vendor: `Oragadam Active Supplier #${i}` });
  }
  return skus;
}
