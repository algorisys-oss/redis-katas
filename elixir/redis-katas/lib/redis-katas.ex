defmodule RedisKatas do
  @moduledoc """
  Entry points for the Redis katas.
  """

  @doc """
  Runs a basic Redis `PING` using the shared connection.

  ## Examples

      iex> {:ok, "PONG"} = RedisKatas.ping()

  """
  def ping do
    Redix.command(RedisKatas.Redis, ["PING"])
  end
end
