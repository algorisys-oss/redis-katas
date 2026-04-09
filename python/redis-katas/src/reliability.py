from .redis_client import get_client

def set_stage(workflow_id: str, stage: str) -> bool:
    r = get_client()
    return r.set(f"workflow:{workflow_id}:stage", stage)

def get_stage(workflow_id: str) -> str | None:
    r = get_client()
    return r.get(f"workflow:{workflow_id}:stage")

def claim_idempotency(request_id: str, ttl_seconds: int) -> bool:
    r = get_client()
    result = r.set(f"idempotency:{request_id}", "done", nx=True, ex=ttl_seconds)
    return result is True
