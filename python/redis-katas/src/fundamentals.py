from .redis_client import get_client

def set(key: str, value: str) -> str:
    r = get_client()
    return r.set(key, value)

def get(key: str) -> str | None:
    r = get_client()
    return r.get(key)

def incr(key: str) -> int:
    r = get_client()
    return r.incr(key)

def set_with_ttl(key: str, value: str, ttl_seconds: int) -> str:
    r = get_client()
    return r.set(key, value, ex=ttl_seconds)

def ttl(key: str) -> int:
    r = get_client()
    return r.ttl(key)

def delete(key: str) -> int:
    r = get_client()
    return r.delete(key)
