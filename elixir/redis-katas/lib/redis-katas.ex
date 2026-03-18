defmodule RedisKatas do
  @moduledoc """
  Entry points for the Redis katas.
  """

  alias RedisKatas.Fundamentals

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
end
