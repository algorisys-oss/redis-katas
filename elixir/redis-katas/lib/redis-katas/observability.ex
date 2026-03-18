defmodule RedisKatas.Observability do
  @moduledoc """
  Observability helpers for INFO and SLOWLOG-based inspection.
  """

  @redis RedisKatas.Redis

  def memory_info do
    {:ok,
     %{
       memory: Redix.command!(@redis, ["INFO", "memory"]),
       keyspace: Redix.command!(@redis, ["INFO", "keyspace"])
     }}
  end

  def recent_slowlog(limit \\ 5) when is_integer(limit) and limit > 0 do
    "OK" = Redix.command!(@redis, ["SLOWLOG", "RESET"])
    Redix.command(@redis, ["SLOWLOG", "GET", Integer.to_string(limit)])
  end
end
