defmodule RedisKatas.Caching do
  @moduledoc """
  Cache-aside helpers backed by Redis and an in-memory source stub.
  """

  @redis RedisKatas.Redis

  def fetch_user(user_id) when is_integer(user_id) do
    key = cache_key(user_id)

    case Redix.command!(@redis, ["GET", key]) do
      nil ->
        source = source_user(user_id)
        "OK" = Redix.command!(@redis, ["SET", key, Jason.encode!(source), "EX", "60"])
        {:ok, %{source: :source, value: source}}

      cached ->
        {:ok, %{source: :redis, value: Jason.decode!(cached)}}
    end
  end

  def invalidate_user(user_id) when is_integer(user_id) do
    Redix.command(@redis, ["DEL", cache_key(user_id)])
  end

  def cache_key(user_id), do: "cache:user:#{user_id}"

  defp source_user(42), do: %{id: 42, name: "Rajesh", role: "student"}
  defp source_user(user_id), do: %{id: user_id, name: "unknown", role: "unknown"}
end
