defmodule RedisKatas.Lock do
  @moduledoc """
  Single-node Redis lock helpers.
  """

  @redis RedisKatas.Redis

  @unlock_script """
  if redis.call('GET', KEYS[1]) == ARGV[1] then
    return redis.call('DEL', KEYS[1])
  end
  return 0
  """

  def acquire(key, token, ttl_seconds)
      when is_binary(key) and is_binary(token) and is_integer(ttl_seconds) and ttl_seconds > 0 do
    Redix.command(@redis, ["SET", key, token, "NX", "EX", Integer.to_string(ttl_seconds)])
  end

  def release(key, token) when is_binary(key) and is_binary(token) do
    Redix.command(@redis, ["EVAL", @unlock_script, "1", key, token])
  end

  def ttl(key) when is_binary(key) do
    Redix.command(@redis, ["TTL", key])
  end
end
