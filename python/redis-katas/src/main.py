import os
import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from .playground import run_demo, reset_playground

app = FastAPI(title="Redis Katas - Python")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["content-type"],
)

class RunRequest(BaseModel):
    slug: str
    demo_id: str

class ResetRequest(BaseModel):
    slug: str

@app.get("/api/health")
def health():
    return {"status": "ok"}

@app.post("/api/playground/run")
def playground_run(req: RunRequest):
    try:
        result = run_demo(req.slug, req.demo_id)
        return result
    except ValueError as e:
        return {"error": str(e)}

@app.post("/api/playground/reset")
def playground_reset(req: ResetRequest):
    return reset_playground(req.slug)

if __name__ == "__main__":
    port = int(os.environ.get("PORT", "4000"))
    uvicorn.run("src.main:app", host="0.0.0.0", port=port, reload=True)
