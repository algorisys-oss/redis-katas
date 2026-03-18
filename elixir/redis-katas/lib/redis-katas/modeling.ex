defmodule RedisKatas.Modeling do
  @moduledoc """
  Example Redis modeling helpers for session-oriented access patterns.
  """

  @redis RedisKatas.Redis

  def store_session(session_id, attrs, ttl_seconds)
      when is_binary(session_id) and is_map(attrs) and is_integer(ttl_seconds) and ttl_seconds > 0 do
    user_id = Map.fetch!(attrs, :user_id)
    session_key = session_key(session_id)
    user_sessions_key = user_sessions_key(user_id)

    fields =
      attrs
      |> Map.put(:session_id, session_id)
      |> Enum.flat_map(fn {key, value} -> [to_string(key), to_string(value)] end)

    with {:ok, _} <- Redix.command(@redis, ["HSET", session_key | fields]),
         {:ok, _} <- Redix.command(@redis, ["SADD", user_sessions_key, session_key]),
         {:ok, _} <- Redix.command(@redis, ["EXPIRE", session_key, Integer.to_string(ttl_seconds)]) do
      {:ok, session_key}
    end
  end

  def fetch_session(session_id) when is_binary(session_id) do
    Redix.command(@redis, ["HGETALL", session_key(session_id)])
  end

  def fetch_user_sessions(user_id) when is_binary(user_id) or is_integer(user_id) do
    case Redix.command(@redis, ["SMEMBERS", user_sessions_key(user_id)]) do
      {:ok, sessions} -> {:ok, Enum.sort(sessions)}
      error -> error
    end
  end

  def session_ttl(session_id) when is_binary(session_id) do
    Redix.command(@redis, ["TTL", session_key(session_id)])
  end

  def delete_session(session_id, user_id) when is_binary(session_id) do
    session_key = session_key(session_id)
    user_sessions_key = user_sessions_key(user_id)

    with {:ok, deleted} <- Redix.command(@redis, ["DEL", session_key]),
         {:ok, _} <- Redix.command(@redis, ["SREM", user_sessions_key, session_key]) do
      {:ok, deleted}
    end
  end

  def session_key(session_id), do: "session:#{session_id}"
  def user_sessions_key(user_id), do: "user-sessions:#{user_id}"
end
