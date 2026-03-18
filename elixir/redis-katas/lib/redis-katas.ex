defmodule RedisKatas do
  @moduledoc """
  Entry points for the Redis katas.
  """

  alias RedisKatas.DataStructures
  alias RedisKatas.Fundamentals
  alias RedisKatas.Modeling

  @doc """
  Runs a basic Redis `PING` using the shared connection.

  ## Examples

      iex> {:ok, "PONG"} = RedisKatas.ping()

  """
  def ping do
    Redix.command(RedisKatas.Redis, ["PING"])
  end

  @doc """
  Stores a value using the fundamentals helper module.
  """
  defdelegate set(key, value), to: Fundamentals

  @doc """
  Reads a value using the fundamentals helper module.
  """
  defdelegate get(key), to: Fundamentals

  @doc """
  Increments a counter using the fundamentals helper module.
  """
  defdelegate incr(key), to: Fundamentals

  @doc """
  Lists jobs from the data structures kata helper module.
  """
  defdelegate list_jobs(queue_key), to: DataStructures

  @doc """
  Fetches a modeled session hash.
  """
  defdelegate fetch_session(session_id), to: Modeling
end
