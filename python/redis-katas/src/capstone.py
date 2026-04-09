from .redis_client import get_client
from .caching import source_user
import json

def enqueue_job(job_id: str) -> int:
    r = get_client()
    return r.lpush("jobs", job_id)

def dequeue_job() -> str | None:
    r = get_client()
    return r.rpop("jobs")

def list_jobs() -> list[str]:
    r = get_client()
    return r.lrange("jobs", 0, -1)

def refresh_cached_user(user_id: int, ttl_seconds: int = 60) -> dict:
    r = get_client()
    key = f"cache:user:{user_id}"
    r.delete(key)
    user = source_user(user_id)
    r.set(key, json.dumps(user), ex=ttl_seconds)
    return {"source": "origin", "value": user}
