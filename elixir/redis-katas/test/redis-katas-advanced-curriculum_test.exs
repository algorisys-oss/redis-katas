defmodule RedisKatas.AdvancedCurriculumTest do
  use ExUnit.Case, async: false

  alias RedisKatas.Advanced
  alias RedisKatas.Atomicity
  alias RedisKatas.Caching
  alias RedisKatas.Capstone
  alias RedisKatas.Cluster
  alias RedisKatas.DistributedLock
  alias RedisKatas.HighAvailability
  alias RedisKatas.Lock
  alias RedisKatas.Lua
  alias RedisKatas.Messaging
  alias RedisKatas.Observability
  alias RedisKatas.Persistence
  alias RedisKatas.Reliability

  setup do
    assert {:ok, "OK"} = Redix.command(RedisKatas.Redis, ["FLUSHDB"])
    :ok
  end

  test "atomicity module demonstrates a naive race and watch conflict" do
    race = Atomicity.naive_decrement_race("inventory:item-1")
    assert length(race.trace) == 2
    assert race.final_value == "0"

    conflict = Atomicity.watch_conflict_demo("inventory:item-1")
    assert conflict.watched == "2"
    assert conflict.exec_result == nil
  end

  test "lua helpers implement a rate limiter and guarded stock decrement" do
    assert {:ok, [1, 1, 60]} = Lua.rate_limit("rate-limit:user-42", 5, 60)
    assert {:ok, "OK"} = Redix.command(RedisKatas.Redis, ["SET", "inventory:item-1", "5"])
    assert {:ok, ["ok", 4]} = Lua.decrement_stock("inventory:item-1", 1)
  end

  test "persistence and caching helpers expose runnable flows" do
    assert {:ok, config} = Persistence.config()
    assert is_list(config.appendonly)
    assert {:ok, snapshot} = Persistence.save_snapshot("persisted:key", "hello")
    assert snapshot.value == "hello"

    assert {:ok, %{source: :source}} = Caching.fetch_user(42)
    assert {:ok, %{source: :redis}} = Caching.fetch_user(42)
  end

  test "messaging and advanced features use real Redis structures" do
    assert {:ok, %{published: 1, received: "score changed"}} =
             Messaging.publish_and_receive("feed:updates", "score changed")

    assert {:ok, _entry_id} = Messaging.append_event("events", %{type: "score-updated", user: 42})
    assert {:ok, stream} = Messaging.read_events("events")
    assert is_list(stream)

    assert {:ok, ["OK", 1, "1"]} = Advanced.pipeline_basics()
    assert {:ok, 2} = Advanced.estimate_unique_users(["alice", "bob", "alice"])
    assert {:ok, 0} = Advanced.set_bitmap_flag("bitmap:users", 0)
    assert {:ok, 1} = Advanced.bitmap_flag("bitmap:users", 0)
  end

  test "locking, reliability, and capstone flows behave coherently" do
    assert {:ok, "OK"} = Lock.acquire("lock:job-42", "token-abc", 10)
    assert {:ok, ttl} = Lock.ttl("lock:job-42")
    assert ttl in 1..10
    assert {:ok, 1} = Lock.release("lock:job-42", "token-abc")

    assert {:ok, %{results: results, quorum: 3, acquired?: true}} =
             DistributedLock.acquire_quorum("lock:job-42", "token-abc", 10, ["node-a", "node-b", "node-c"])

    assert length(results) == 3
    assert {:ok, [1, 1, 1]} = DistributedLock.cleanup_partial("lock:job-42", ["node-a", "node-b", "node-c"])

    assert {:ok, %{first: "started", second: "retrying"}} = Reliability.retry_workflow("42")
    assert {:ok, "OK"} = Reliability.claim_idempotency("req-42", 60)
    assert {:ok, nil} = Reliability.claim_idempotency("req-42", 60)

    assert {:ok, 1} = Capstone.enqueue_job("job-42")
    assert {:ok, ["job-42"]} = Capstone.list_jobs()
    assert {:ok, "job-42"} = Capstone.dequeue_job()
    assert {:ok, %{source: :source, value: %{id: 42}}} = Capstone.refresh_user_cache(42)
  end

  test "high availability, cluster, and observability helpers provide useful inspection" do
    assert {:ok, info} = HighAvailability.replication_info()
    assert is_binary(info.info)
    assert is_list(info.role)
    assert {:ok, _sentinel} = HighAvailability.sentinel_masters()

    assert {:ok, _cluster_info} = Cluster.cluster_info()
    assert {:ok, slot_a} = Cluster.keyslot("cart:42")
    assert {:ok, slot_b} = Cluster.keyslot("cart:{42}")
    assert is_integer(slot_a)
    assert is_integer(slot_b)

    assert {:ok, memory_info} = Observability.memory_info()
    assert is_binary(memory_info.memory)
    assert {:ok, slowlog} = Observability.recent_slowlog()
    assert is_list(slowlog)
  end
end
