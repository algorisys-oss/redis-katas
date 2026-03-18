defmodule RedisKatas.Lua do
  @moduledoc """
  Lua-based Redis helpers for server-side atomic workflows.
  """

  @redis RedisKatas.Redis

  @rate_limit_script """
  local current = redis.call('INCR', KEYS[1])
  if current == 1 then
    redis.call('EXPIRE', KEYS[1], ARGV[2])
  end
  local ttl = redis.call('TTL', KEYS[1])
  local allowed = current <= tonumber(ARGV[1])
  return {allowed and 1 or 0, current, ttl}
  """

  @stock_script """
  local stock = tonumber(redis.call('GET', KEYS[1]) or '0')
  local amount = tonumber(ARGV[1])
  if stock < amount then
    return {'error', stock}
  end
  local remaining = stock - amount
  redis.call('SET', KEYS[1], remaining)
  return {'ok', remaining}
  """

  def rate_limit(key, limit, ttl_seconds)
      when is_binary(key) and is_integer(limit) and limit > 0 and is_integer(ttl_seconds) and ttl_seconds > 0 do
    Redix.command(@redis, ["EVAL", @rate_limit_script, "1", key, Integer.to_string(limit), Integer.to_string(ttl_seconds)])
  end

  def decrement_stock(key, amount)
      when is_binary(key) and is_integer(amount) and amount > 0 do
    Redix.command(@redis, ["EVAL", @stock_script, "1", key, Integer.to_string(amount)])
  end
end
