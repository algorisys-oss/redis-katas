defmodule RedisKatas.Persistence do
  @moduledoc """
  Persistence inspection helpers.
  """

  @redis RedisKatas.Redis

  def config do
    {:ok,
     %{
       appendonly: Redix.command!(@redis, ["CONFIG", "GET", "appendonly"]),
       save: Redix.command!(@redis, ["CONFIG", "GET", "save"])
     }}
  end

  def save_snapshot(key, value) when is_binary(key) and is_binary(value) do
    "OK" = Redix.command!(@redis, ["SET", key, value])
    before_save = Redix.command!(@redis, ["LASTSAVE"])
    "OK" = Redix.command!(@redis, ["SAVE"])
    after_save = Redix.command!(@redis, ["LASTSAVE"])
    persisted = Redix.command!(@redis, ["GET", key])

    {:ok, %{before_save: before_save, after_save: after_save, value: persisted}}
  end
end
