defmodule RedisKatas.HighAvailability do
  @moduledoc """
  Replication and Sentinel-oriented inspection helpers.
  """

  @redis RedisKatas.Redis

  def replication_info do
    {:ok,
     %{
       info: Redix.command!(@redis, ["INFO", "replication"]),
       role: Redix.command!(@redis, ["ROLE"])
     }}
  end

  def sentinel_masters do
    case Redix.command(@redis, ["SENTINEL", "MASTERS"]) do
      {:ok, result} -> {:ok, result}
      {:error, error} -> {:ok, {:unavailable, Exception.message(error)}}
    end
  end
end
