import time
import hashlib
from .redis_client import get_client

# ── Login attempt tracker ──────────────────────────────────

LOGIN_SCRIPT = """
local fails = redis.call('INCR', KEYS[1])
if fails == 1 then
  redis.call('EXPIRE', KEYS[1], ARGV[2])
end
if fails >= tonumber(ARGV[1]) then
  redis.call('SET', KEYS[2], '1', 'EX', ARGV[3])
end
local locked = redis.call('EXISTS', KEYS[2])
return {fails, locked}
"""


def record_login_failure(
    user_id: str,
    max_attempts: int = 5,
    window_seconds: int = 600,
    lockout_seconds: int = 900,
) -> list:
    r = get_client()
    return r.eval(
        LOGIN_SCRIPT,
        2,
        f"login-fail:{user_id}",
        f"account-locked:{user_id}",
        str(max_attempts),
        str(window_seconds),
        str(lockout_seconds),
    )


def is_locked(user_id: str) -> bool:
    r = get_client()
    return r.exists(f"account-locked:{user_id}") == 1


def reset_login_failures(user_id: str) -> int:
    r = get_client()
    return r.delete(f"login-fail:{user_id}")


# ── Sliding window rate limiter ────────────────────────────

RATE_SCRIPT = """
local key = KEYS[1]
local now = tonumber(ARGV[1])
local window = tonumber(ARGV[2])
local limit = tonumber(ARGV[3])
local request_id = ARGV[4]
redis.call('ZREMRANGEBYSCORE', key, 0, now - window)
local count = redis.call('ZCARD', key)
if count >= limit then
  return {0, count}
end
redis.call('ZADD', key, now, request_id)
redis.call('EXPIRE', key, math.ceil(window / 1000))
return {1, count + 1}
"""


def sliding_rate_check(
    key: str, window_ms: int, limit: int, request_id: str
) -> dict:
    r = get_client()
    now = int(time.time() * 1000)
    result = r.eval(
        RATE_SCRIPT,
        1,
        f"rate:{key}",
        str(now),
        str(window_ms),
        str(limit),
        request_id,
    )
    return {"allowed": result[0] == 1, "count": result[1]}


# ── Counters dashboard ─────────────────────────────────────


def record_page_view(page: str, date: str) -> int:
    r = get_client()
    return r.incr(f"pageview:{page}:{date}")


def record_unique_visitor(page: str, date: str, user_id: str) -> int:
    r = get_client()
    return r.pfadd(f"uv:{page}:{date}", user_id)


def mark_active(minute_bucket: str, user_id: int) -> int:
    r = get_client()
    return r.setbit(f"online:{minute_bucket}", user_id, 1)


def dashboard(page: str, date: str, minute_buckets: list[str]) -> dict:
    r = get_client()
    pipe = r.pipeline(transaction=False)
    pipe.get(f"pageview:{page}:{date}")
    pipe.pfcount(f"uv:{page}:{date}")
    bucket_keys = [f"online:{b}" for b in minute_buckets]
    pipe.execute_command("BITOP", "OR", "online:dashboard", *bucket_keys)
    pipe.bitcount("online:dashboard")
    results = pipe.execute()
    return {
        "page_views": results[0],
        "unique_visitors": results[1],
        "active_users": results[3],
    }


# ── Feature flags ──────────────────────────────────────────


def set_feature_flag(name: str, enabled: bool) -> bool:
    r = get_client()
    return r.set(f"feature:{name}:enabled", "1" if enabled else "0")


def add_feature_user(name: str, user_id: str) -> int:
    r = get_client()
    return r.sadd(f"feature:{name}:users", user_id)


def remove_feature_user(name: str, user_id: str) -> int:
    r = get_client()
    return r.srem(f"feature:{name}:users", user_id)


def set_feature_percent(name: str, percent: int) -> bool:
    r = get_client()
    return r.set(f"feature:{name}:percent", str(percent))


def check_feature(name: str, user_id: str) -> bool:
    r = get_client()
    pipe = r.pipeline(transaction=False)
    pipe.get(f"feature:{name}:enabled")
    pipe.sismember(f"feature:{name}:users", user_id)
    pipe.get(f"feature:{name}:percent")
    enabled, is_member, percent = pipe.execute()

    if enabled == "0" or enabled is None:
        return False
    if is_member:
        return True
    if percent is not None:
        bucket = int(hashlib.md5(user_id.encode()).hexdigest(), 16) % 100
        return bucket < int(percent)
    return False


# ── Autocomplete ───────────────────────────────────────────


def autocomplete_add(index: str, terms: list[str]) -> int:
    r = get_client()
    mapping = {term: 0 for term in terms}
    return r.zadd(f"autocomplete:{index}", mapping)


def autocomplete_query(index: str, prefix: str, limit: int = 10) -> list[str]:
    r = get_client()
    return r.zrangebylex(
        f"autocomplete:{index}",
        f"[{prefix}",
        f"[{prefix}\xff",
        start=0,
        num=limit,
    )


def autocomplete_remove(index: str, term: str) -> int:
    r = get_client()
    return r.zrem(f"autocomplete:{index}", term)
