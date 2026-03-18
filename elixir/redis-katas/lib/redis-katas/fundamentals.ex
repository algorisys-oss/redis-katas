defmodule RedisKatas.Fundamentals do
  @moduledoc """
  Basic Redis operations used in the fundamentals kata.
  """

  @redis RedisKatas.Redis

  @doc """
  Stores a string value at the given key.
  """
  def set(key, value) when is_binary(key) and is_binary(value) do
    Redix.command(@redis, ["SET", key, value])
  end

  @doc """
  Reads a string value by key.
  """
  def get(key) when is_binary(key) do
    Redix.command(@redis, ["GET", key])
  end

  @doc """
  Increments a counter value and returns the new integer.
  """
  def incr(key) when is_binary(key) do
    Redix.command(@redis, ["INCR", key])
  end

  @doc """
  Stores a string value with a TTL in seconds.
  """
  def set_with_ttl(key, value, ttl_seconds)
      when is_binary(key) and is_binary(value) and is_integer(ttl_seconds) and ttl_seconds > 0 do
    Redix.command(@redis, ["SET", key, value, "EX", Integer.to_string(ttl_seconds)])
  end

  @doc """
  Returns the current TTL for a key in seconds.
  """
  def ttl(key) when is_binary(key) do
    Redix.command(@redis, ["TTL", key])
  end

  @doc """
  Deletes a key.
  """
  def delete(key) when is_binary(key) do
    Redix.command(@redis, ["DEL", key])
  end
end
