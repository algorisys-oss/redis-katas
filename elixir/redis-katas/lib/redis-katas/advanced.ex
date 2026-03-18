defmodule RedisKatas.Advanced do
  @moduledoc """
  Selected advanced Redis helpers.
  """

  @redis RedisKatas.Redis

  def pipeline_basics do
    {:ok,
     Redix.pipeline!(@redis, [
       ["SET", "a", "1"],
       ["INCR", "visits"],
       ["GET", "a"]
     ])}
  end

  def estimate_unique_users(members) when is_list(members) do
    {:ok, _} = Redix.command(@redis, ["PFADD", "unique-users" | members])
    Redix.command(@redis, ["PFCOUNT", "unique-users"])
  end

  def set_bitmap_flag(key, offset) when is_binary(key) and is_integer(offset) and offset >= 0 do
    Redix.command(@redis, ["SETBIT", key, Integer.to_string(offset), "1"])
  end

  def bitmap_flag(key, offset) when is_binary(key) and is_integer(offset) and offset >= 0 do
    Redix.command(@redis, ["GETBIT", key, Integer.to_string(offset)])
  end
end
