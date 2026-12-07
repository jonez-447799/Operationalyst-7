from decimal import Decimal
import os
import sys
from typing import Any, Dict, List, Optional
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

# Ensure local imports work cleanly
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

_SOLVER_IMPORT_ERROR: Optional[str] = None
try:
    from freight_corridor_ortools import audit_freight_corridors_lp
except ImportError:
    try:
        from scripts.freight_corridor_ortools import audit_freight_corridors_lp
    except ImportError as exc:
        audit_freight_corridors_lp = None
        _SOLVER_IMPORT_ERROR = str(exc)

app = FastAPI(
    title="Operationalyst Freight Audit API",
    description="Google OR-Tools Freight Corridor Audit & Leakage Detection Service",
    version="1.0.0",
)

# CORS middleware allowing operationalyst.com and local Vite dev servers
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://operationalyst.com",
        "https://www.operationalyst.com",
        "http://localhost:5173",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        "*",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class FreightLane(BaseModel):
    corridor: str
    trips: int = Field(default=1, ge=1)
    billed_rate_inr: Decimal = Field(ge=Decimal("0"))
    benchmark_rate_inr: Decimal = Field(ge=Decimal("0"))
    vehicle_type: Optional[str] = "9T FTL"
    carrier: Optional[str] = None
    historical_leak_inr: Optional[Decimal] = Decimal("0")

class FreightAuditRequest(BaseModel):
    lanes: List[FreightLane]
    plant_name: Optional[str] = "Chennai Unit 01"

@app.get("/health")
def health_check():
    return {
        "status": "ok",
        "service": "Operationalyst Freight Audit API",
        "engine": "Google OR-Tools Linear Solver"
    }

@app.post("/audit-freight")
def audit_freight(payload: FreightAuditRequest):
    if audit_freight_corridors_lp is None:
        raise HTTPException(status_code=503, detail="Freight OR-Tools solver module unavailable")
    if not payload.lanes:
        raise HTTPException(status_code=422, detail="At least 1 freight lane is required")
    if len(payload.lanes) > 500:
        raise HTTPException(status_code=422, detail="Maximum 500 freight lanes per request")
    try:
        lane_dicts = [lane.model_dump() if hasattr(lane, 'model_dump') else lane.dict() for lane in payload.lanes]
        result = audit_freight_corridors_lp(lane_dicts)
        
        annualized_leak = result.get("annualized_leak_inr", "0.00") if isinstance(result, dict) else "0.00"
        flagged = result.get("flagged_corridors", []) if isinstance(result, dict) else []

        return {
            "status": "success",
            "plant_name": payload.plant_name,
            "audit_summary": result,
            "annualized_leak_inr": str(annualized_leak),
            "flagged_corridors": flagged
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
