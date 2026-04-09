from .redis_client import get_client

def store_session(session_id: str, user_id: str, status: str, ttl_seconds: int) -> None:
    r = get_client()
    key = f"session:{session_id}"
    r.hset(key, mapping={"user_id": user_id, "status": status})
    r.sadd(f"user-sessions:{user_id}", key)
    r.expire(key, ttl_seconds)

def fetch_session(session_id: str) -> dict:
    r = get_client()
    return r.hgetall(f"session:{session_id}")

def user_sessions(user_id: str) -> set[str]:
    r = get_client()
    return r.smembers(f"user-sessions:{user_id}")

def session_ttl(session_id: str) -> int:
    r = get_client()
    return r.ttl(f"session:{session_id}")

def delete_session(session_id: str, user_id: str) -> None:
    r = get_client()
    key = f"session:{session_id}"
    r.delete(key)
    r.srem(f"user-sessions:{user_id}", key)
