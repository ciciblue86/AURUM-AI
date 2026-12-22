from fastapi import FastAPI
from engine import db

app = FastAPI(title="AURUM AI")

@app.get("/health")
def health():
    last = db("GET", "market_analysis?select=created_at&order=created_at.desc&limit=1")
    return {"ok": True, "lastAnalysis": last[0]["created_at"] if last else None}

@app.get("/signals")
def signals(limit: int = 50):
    return db("GET", f"trading_signals?order=created_at.desc&limit={max(1, min(limit, 200))}")
