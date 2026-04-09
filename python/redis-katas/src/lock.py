from .redis_client import get_client

UNLOCK_SCRIPT = """
if redis.call('GET', KEYS[1]) == ARGV[1] then
  return redis.call('DEL', KEYS[1])
end
return 0
"""

def acquire(key: str, token: str, ttl_seconds: int) -> bool:
    r = get_client()
    result = r.set(key, token, nx=True, ex=ttl_seconds)
    return result is True

def release(key: str, token: str) -> bool:
    r = get_client()
    result = r.eval(UNLOCK_SCRIPT, 1, key, token)
    return result == 1

def ttl(key: str) -> int:
    r = get_client()
    return r.ttl(key)
