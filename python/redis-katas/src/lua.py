from .redis_client import get_client

RATE_LIMITER_SCRIPT = """
local current = redis.call('INCR', KEYS[1])
if current == 1 then
  redis.call('EXPIRE', KEYS[1], ARGV[2])
end
local ttl = redis.call('TTL', KEYS[1])
local allowed = current <= tonumber(ARGV[1])
return {allowed and 1 or 0, current, ttl}
"""

STOCK_DECREMENT_SCRIPT = """
local stock = tonumber(redis.call('GET', KEYS[1]) or '0')
local amount = tonumber(ARGV[1])
if stock < amount then
  return {'error', stock}
end
local remaining = stock - amount
redis.call('SET', KEYS[1], remaining)
return {'ok', remaining}
"""

def rate_limiter(key: str, limit: int, window_seconds: int) -> list:
    r = get_client()
    return r.eval(RATE_LIMITER_SCRIPT, 1, key, str(limit), str(window_seconds))

def stock_decrement(key: str, amount: int) -> list:
    r = get_client()
    return r.eval(STOCK_DECREMENT_SCRIPT, 1, key, str(amount))
