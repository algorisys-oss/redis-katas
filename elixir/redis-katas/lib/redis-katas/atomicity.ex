defmodule RedisKatas.Atomicity do
  @moduledoc """
  Transaction and optimistic locking examples for the atomicity kata.
  """

  @redis RedisKatas.Redis

  def naive_decrement_race(key) when is_binary(key) do
    Redix.command!(@redis, ["SET", key, "1"])

    trace =
      [1, 2]
      |> Task.async_stream(fn client ->
        {:ok, reader} = Redix.start_link(host: "localhost", port: 6379)
        value = Redix.command!(reader, ["GET", key])
        Process.sleep(25)
        next = Integer.to_string(String.to_integer(value) - 1)
        Redix.command!(reader, ["SET", key, next])
        Redix.stop(reader)
        %{client: client, read: value, wrote: next}
      end, timeout: 2_000)
      |> Enum.map(fn {:ok, result} -> result end)

    final_value = Redix.command!(@redis, ["GET", key])
    %{trace: trace, final_value: final_value}
  end

  def watch_conflict_demo(key) when is_binary(key) do
    Redix.command!(@redis, ["SET", key, "2"])

    {:ok, watcher} = Redix.start_link(host: "localhost", port: 6379)
    {:ok, contender} = Redix.start_link(host: "localhost", port: 6379)

    try do
      "OK" = Redix.command!(watcher, ["WATCH", key])
      watched = Redix.command!(watcher, ["GET", key])
      contender_result = Redix.command!(contender, ["DECR", key])
      "OK" = Redix.command!(watcher, ["MULTI"])
      queued = Redix.command!(watcher, ["DECR", key])
      exec_result = Redix.command!(watcher, ["EXEC"])

      %{
        watched: watched,
        contender_result: contender_result,
        queued: queued,
        exec_result: exec_result
      }
    after
      Redix.stop(watcher)
      Redix.stop(contender)
    end
  end
end
