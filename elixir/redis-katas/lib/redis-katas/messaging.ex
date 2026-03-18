defmodule RedisKatas.Messaging do
  @moduledoc """
  Pub/Sub and Streams helpers for messaging exercises.
  """

  @redis RedisKatas.Redis

  def publish_and_receive(channel, payload) when is_binary(channel) and is_binary(payload) do
    {:ok, pubsub} = Redix.PubSub.start_link(host: "localhost", port: 6379)

    try do
      _ref = Redix.PubSub.subscribe(pubsub, [channel], self())
      Process.sleep(25)
      published = Redix.command!(@redis, ["PUBLISH", channel, payload])

      received =
        receive do
          {:redix_pubsub, ^pubsub, _reference, :message, %{channel: ^channel, payload: message}} ->
            message
        after
          2_000 -> :timeout
        end

      {:ok, %{published: published, received: received}}
    after
      Redix.PubSub.stop(pubsub)
    end
  end

  def append_event(stream, fields) when is_binary(stream) and is_map(fields) do
    command = ["XADD", stream, "*"] ++ Enum.flat_map(fields, fn {k, v} -> [to_string(k), to_string(v)] end)
    Redix.command(@redis, command)
  end

  def read_events(stream, offset \\ "0-0") when is_binary(stream) and is_binary(offset) do
    Redix.command(@redis, ["XREAD", "COUNT", "10", "STREAMS", stream, offset])
  end

end
