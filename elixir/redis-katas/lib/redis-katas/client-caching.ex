defmodule RedisKatas.ClientCaching do
  @moduledoc """
  Redis client-side caching helpers.
  """

  @redis RedisKatas.Redis

  def tracking_info do
    try do
      Redix.command(@redis, ["CLIENT", "TRACKINGINFO"])
    rescue
      e -> {:ok, {:unavailable, Exception.message(e)}}
    end
  end

  def client_id do
    Redix.command(@redis, ["CLIENT", "ID"])
  end

  def enable_tracking do
    try do
      Redix.command(@redis, ["CLIENT", "TRACKING", "ON"])
    rescue
      e -> {:ok, {:unavailable, Exception.message(e)}}
    end
  end

  def disable_tracking do
    try do
      Redix.command(@redis, ["CLIENT", "TRACKING", "OFF"])
    rescue
      e -> {:ok, {:unavailable, Exception.message(e)}}
    end
  end
end
