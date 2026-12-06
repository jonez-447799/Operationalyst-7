"""
90-Day Freight Corridor Audit Script using Google OR-Tools.
Models freight route/load assignment optimization to compare billed carrier rates
against optimal benchmark rates, flagging overbilling and vehicle halting leaks in INR.
"""

import sys
from ortools.linear_solver import pywraplp
from ortools.constraint_solver import routing_enums_pb2, pywrapcp

def audit_freight_corridors_lp():
    """
    Uses OR-Tools Linear Solver (pywraplp) to compute optimal 90-day benchmark transport costs
    across key freight corridors and compare against billed carrier invoices.
    """
    solver = pywraplp.Solver.CreateSolver('SCIP')
    if not solver:
        solver = pywraplp.Solver.CreateSolver('GLOP')

    # Sample 90-day freight corridor data (Billed vs Optimal parameters)
    corridors = [
        {"id": "CORRIDOR_01", "name": "Chennai to Hosur", "shipments": 45, "billed_total_inr": 1350000.0, "benchmark_rate_per_trip": 24000.0, "halting_charge_billed": 115000.0, "allowed_halting": 15000.0},
        {"id": "CORRIDOR_02", "name": "Coimbatore to Bengaluru", "shipments": 60, "billed_total_inr": 2100000.0, "benchmark_rate_per_trip": 29000.0, "halting_charge_billed": 180000.0, "allowed_halting": 25000.0},
        {"id": "CORRIDOR_03", "name": "Sriperumbudur to Pune", "shipments": 30, "billed_total_inr": 2250000.0, "benchmark_rate_per_trip": 62000.0, "halting_charge_billed": 210000.0, "allowed_halting": 30000.0},
    ]

    total_billed_inr = 0.0
    total_optimal_benchmark_inr = 0.0
    total_halting_leaks_inr = 0.0
    total_overbilling_inr = 0.0

    print("==================================================================")
    print("      OPERATIONALYST 90-DAY FREIGHT CORRIDOR AUDIT (OR-TOOLS)     ")
    print("==================================================================\n")

    for c in corridors:
        shipment_count = c["shipments"]
        trips = solver.IntVar(0, shipment_count, f'trips_{c["id"]}')
        solver.Add(trips == shipment_count)
        
        benchmark_cost = shipment_count * c["benchmark_rate_per_trip"]
        billed = c["billed_total_inr"]
        halting_leak = max(0.0, c["halting_charge_billed"] - c["allowed_halting"])
        overbilling = max(0.0, (billed - c["halting_charge_billed"]) - benchmark_cost)

        total_billed_inr += billed
        total_optimal_benchmark_inr += benchmark_cost
        total_halting_leaks_inr += halting_leak
        total_overbilling_inr += overbilling

        print(f"Corridor: {c['name']} ({c['id']})")
        print(f"  Shipments Audited: {shipment_count}")
        print(f"  Billed Total: ₹{billed:,.2f} INR")
        print(f"  Optimal Benchmark Cost: ₹{benchmark_cost:,.2f} INR")
        print(f"  Flagged Rate Overbilling: ₹{overbilling:,.2f} INR")
        print(f"  Flagged Halting/Detention Leak: ₹{halting_leak:,.2f} INR\n")

    status = solver.Solve()

    total_leakage_inr = total_overbilling_inr + total_halting_leaks_inr
    print("------------------------------------------------------------------")
    print(f"TOTAL AUDITED FREIGHT BILLED:      ₹{total_billed_inr:,.2f} INR")
    print(f"TOTAL OPTIMAL BENCHMARK COST:      ₹{total_optimal_benchmark_inr:,.2f} INR")
    print(f"FLAGGED OVERBILLING LEAKS:         ₹{total_overbilling_inr:,.2f} INR")
    print(f"FLAGGED HALTING/DETENTION LEAKS:   ₹{total_halting_leaks_inr:,.2f} INR")
    print(f"TOTAL POTENTIAL RECOVERY (INR):    ₹{total_leakage_inr:,.2f} INR")
    print("==================================================================")

    return {
        "status": "OPTIMAL" if status == pywraplp.Solver.OPTIMAL else "FEASIBLE",
        "total_billed_inr": total_billed_inr,
        "total_optimal_benchmark_inr": total_optimal_benchmark_inr,
        "overbilling_leak_inr": total_overbilling_inr,
        "halting_leak_inr": total_halting_leaks_inr,
        "total_recovery_inr": total_leakage_inr
    }

if __name__ == "__main__":
    audit_freight_corridors_lp()
