defmodule RedisKatas.Reliability do
  @moduledoc """
  Failure and retry helpers.
  """

  @redis RedisKatas.Redis

  def retry_workflow(id) when is_binary(id) do
    key = "workflow:#{id}:stage"
    "OK" = Redix.command!(@redis, ["SET", key, "started"])
    first = Redix.command!(@redis, ["GET", key])
    "OK" = Redix.command!(@redis, ["SET", key, "retrying"])
    second = Redix.command!(@redis, ["GET", key])
    {:ok, %{first: first, second: second}}
  end

  def claim_idempotency(request_id, ttl_seconds)
      when is_binary(request_id) and is_integer(ttl_seconds) and ttl_seconds > 0 do
    Redix.command(@redis, ["SET", "idempotency:#{request_id}", "done", "NX", "EX", Integer.to_string(ttl_seconds)])
  end
end
