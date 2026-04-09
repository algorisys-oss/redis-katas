import json
from .redis_client import get_client

def source_user(user_id: int) -> dict:
    return {"id": user_id, "name": "Rajesh", "role": "student"}

def cache_get(key: str) -> str | None:
    r = get_client()
    return r.get(key)

def cache_set(key: str, value: str, ttl_seconds: int) -> bool:
    r = get_client()
    return r.set(key, value, ex=ttl_seconds)

def cache_invalidate(key: str) -> int:
    r = get_client()
    return r.delete(key)

def fetch_user(user_id: int) -> dict:
    r = get_client()
    key = f"cache:user:{user_id}"
    cached = r.get(key)
    if cached:
        return {"source": "cache", "value": json.loads(cached)}
    user = source_user(user_id)
    r.set(key, json.dumps(user), ex=60)
    return {"source": "origin", "value": user}

def invalidate_user(user_id: int) -> int:
    r = get_client()
    return r.delete(f"cache:user:{user_id}")
