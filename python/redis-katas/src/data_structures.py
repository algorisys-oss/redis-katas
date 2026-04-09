from .redis_client import get_client

def push_recent_job(key: str, value: str) -> int:
    r = get_client()
    return r.lpush(key, value)

def list_jobs(key: str) -> list[str]:
    r = get_client()
    return r.lrange(key, 0, -1)

def add_tag(key: str, tag: str) -> int:
    r = get_client()
    return r.sadd(key, tag)

def list_tags(key: str) -> set[str]:
    r = get_client()
    return r.smembers(key)

def record_score(key: str, member: str, score: float) -> int:
    r = get_client()
    return r.zadd(key, {member: score})

def top_scores(key: str, count: int) -> list:
    r = get_client()
    return r.zrevrange(key, 0, count - 1, withscores=True)

def profile_put(key: str, fields: dict) -> int:
    r = get_client()
    return r.hset(key, mapping=fields)

def profile_get(key: str, field: str) -> str | None:
    r = get_client()
    return r.hget(key, field)

def profile_all(key: str) -> dict:
    r = get_client()
    return r.hgetall(key)
