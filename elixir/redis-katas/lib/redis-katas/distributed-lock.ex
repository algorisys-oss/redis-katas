defmodule RedisKatas.DistributedLock do
  @moduledoc """
  Logical multi-node lock simulation using separate key namespaces.
  """

  @redis RedisKatas.Redis

  def acquire_quorum(base_key, token, ttl_seconds, node_ids)
      when is_binary(base_key) and is_binary(token) and is_integer(ttl_seconds) and is_list(node_ids) do
    results =
      Enum.map(node_ids, fn node_id ->
        key = node_key(node_id, base_key)
        {node_id, Redix.command!(@redis, ["SET", key, token, "NX", "EX", Integer.to_string(ttl_seconds)])}
      end)

    quorum = Enum.count(results, fn {_node, result} -> result == "OK" end)
    {:ok, %{results: results, quorum: quorum, acquired?: quorum >= majority(node_ids)}}
  end

  def cleanup_partial(base_key, node_ids) do
    deleted =
      Enum.map(node_ids, fn node_id ->
        Redix.command!(@redis, ["DEL", node_key(node_id, base_key)])
      end)

    {:ok, deleted}
  end

  defp node_key(node_id, base_key), do: "#{node_id}:#{base_key}"
  defp majority(node_ids), do: div(length(node_ids), 2) + 1
end
