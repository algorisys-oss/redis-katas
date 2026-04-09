defmodule RedisKatas.Playground do
  @moduledoc """
  Real backend executions for the kata playground.
  """

  @redis RedisKatas.Redis

  def run_demo(slug, demo_id) do
    with :ok <- prepare(slug),
         {:ok, result} <- do_run_demo(slug, demo_id) do
      {:ok, result}
    else
      {:error, _} = error -> error
    end
  end

  def reset(_slug) do
    command!(["FLUSHDB"])
    {:ok, %{message: "playground reset", output: "Redis playground data cleared."}}
  end

  defp prepare(_slug) do
    command!(["FLUSHDB"])
    :ok
  rescue
    _ -> {:error, "unable to prepare playground state"}
  end

  defp do_run_demo("fundamentals", "ping") do
    {:ok, build_result("RedisKatas.ping()", inspect_ok(command!(["PING"])))}
  end

  defp do_run_demo("fundamentals", "set-get") do
    set = command!(["SET", "greeting", "hello"])
    get = command!(["GET", "greeting"])
    {:ok, build_result("SET greeting hello\nGET greeting", inspect_ok(set, get))}
  end

  defp do_run_demo("fundamentals", "incr") do
    one = command!(["INCR", "visits"])
    two = command!(["INCR", "visits"])
    {:ok, build_result("INCR visits\nINCR visits", inspect_ok(one, two))}
  end

  defp do_run_demo("fundamentals", "ttl") do
    set = command!(["SET", "flash", "soon-gone", "EX", "5"])
    ttl = command!(["TTL", "flash"])
    {:ok, build_result("SET flash soon-gone EX 5\nTTL flash", inspect_ok(set, ttl))}
  end

  defp do_run_demo("data-structures", "queue-list") do
    command!(["LPUSH", "jobs", "job-1"])
    command!(["LPUSH", "jobs", "job-2"])
    range = command!(["LRANGE", "jobs", "0", "-1"])
    {:ok, build_result("LPUSH jobs job-1\nLPUSH jobs job-2\nLRANGE jobs 0 -1", inspect_ok(range))}
  end

  defp do_run_demo("data-structures", "unique-set") do
    command!(["SADD", "tags", "redis", "redis", "elixir"])
    members = command!(["SMEMBERS", "tags"]) |> Enum.sort()
    {:ok, build_result("SADD tags redis redis elixir\nSMEMBERS tags", inspect_ok(members))}
  end

  defp do_run_demo("data-structures", "ranking-zset") do
    command!(["ZADD", "leaderboard", "10", "alice", "20", "bob"])
    ranked = command!(["ZREVRANGE", "leaderboard", "0", "-1", "WITHSCORES"])
    {:ok, build_result("ZADD leaderboard 10 alice 20 bob\nZREVRANGE leaderboard 0 -1 WITHSCORES", inspect_ok(ranked))}
  end

  defp do_run_demo("modeling", "session-model") do
    command!(["HSET", "session:abc", "user_id", "42", "status", "active"])
    command!(["SADD", "user-sessions:42", "session:abc"])
    command!(["EXPIRE", "session:abc", "3600"])
    session = command!(["HGETALL", "session:abc"])
    index = command!(["SMEMBERS", "user-sessions:42"])
    ttl = command!(["TTL", "session:abc"])

    {:ok,
     build_result(
       "HSET session:abc user_id 42 status active\nSADD user-sessions:42 session:abc\nEXPIRE session:abc 3600",
       inspect_ok(session, index, ttl)
     )}
  end

  defp do_run_demo("modeling", "cart-lookup") do
    command!(["HSET", "cart:42", "sku-1", "2", "sku-9", "1"])
    cart = command!(["HGETALL", "cart:42"])
    {:ok, build_result("HSET cart:42 sku-1 2 sku-9 1\nHGETALL cart:42", inspect_ok(cart))}
  end

  defp do_run_demo("atomicity-and-transactions", "naive-update") do
    command!(["SET", "inventory:item-1", "1"])

    race_trace =
      [1, 2]
      |> Task.async_stream(fn client ->
        {:ok, reader} = Redix.start_link(host: "localhost", port: 6379)
        value = Redix.command!(reader, ["GET", "inventory:item-1"])
        Process.sleep(25)
        Redix.command!(reader, ["SET", "inventory:item-1", Integer.to_string(String.to_integer(value) - 1)])
        Redix.stop(reader)
        "client-#{client} read #{value} and wrote #{String.to_integer(value) - 1}"
      end, timeout: 2_000)
      |> Enum.map(fn {:ok, line} -> line end)

    final_value = command!(["GET", "inventory:item-1"])

    {:ok,
     build_result(
       "naive read-modify-write on inventory:item-1",
       Enum.join(race_trace ++ ["final inventory value: #{inspect(final_value)}"], "\n")
     )}
  end

  defp do_run_demo("atomicity-and-transactions", "watch-retry") do
    command!(["SET", "inventory:item-1", "2"])

    {:ok, watcher} = Redix.start_link(host: "localhost", port: 6379)
    {:ok, contender} = Redix.start_link(host: "localhost", port: 6379)

    try do
      :ok = Redix.command!(watcher, ["WATCH", "inventory:item-1"])
      watched_value = Redix.command!(watcher, ["GET", "inventory:item-1"])
      conflict = Redix.command!(contender, ["DECR", "inventory:item-1"])
      :ok = Redix.command!(watcher, ["MULTI"])
      queued = Redix.command!(watcher, ["DECR", "inventory:item-1"])
      exec_result = Redix.command!(watcher, ["EXEC"])

      {:ok,
       build_result(
         "WATCH inventory:item-1\nMULTI\nDECR inventory:item-1\nEXEC",
         inspect_ok(watched_value, conflict, queued, exec_result)
       )}
    after
      Redix.stop(watcher)
      Redix.stop(contender)
    end
  end

  defp do_run_demo("lua-and-server-side-logic", "rate-limiter-script") do
    script = """
    local current = redis.call('INCR', KEYS[1])
    if current == 1 then
      redis.call('EXPIRE', KEYS[1], ARGV[2])
    end
    local ttl = redis.call('TTL', KEYS[1])
    local allowed = current <= tonumber(ARGV[1])
    return {allowed and 1 or 0, current, ttl}
    """

    result =
      Enum.map(1..3, fn _ ->
        command!(["EVAL", script, "1", "rate-limit:user-42", "5", "60"])
      end)

    {:ok, build_result("EVAL <rate-limiter-script> 1 rate-limit:user-42 5 60", inspect_ok(result))}
  end

  defp do_run_demo("lua-and-server-side-logic", "stock-decrement-script") do
    command!(["SET", "inventory:item-1", "5"])

    script = """
    local stock = tonumber(redis.call('GET', KEYS[1]) or '0')
    local amount = tonumber(ARGV[1])
    if stock < amount then
      return {'error', stock}
    end
    local remaining = stock - amount
    redis.call('SET', KEYS[1], remaining)
    return {'ok', remaining}
    """

    result = command!(["EVAL", script, "1", "inventory:item-1", "1"])
    {:ok, build_result("EVAL <stock-script> 1 inventory:item-1 1", inspect_ok(result))}
  end

  defp do_run_demo("persistence-and-durability", "inspect-persistence") do
    appendonly = command!(["CONFIG", "GET", "appendonly"])
    save = command!(["CONFIG", "GET", "save"])
    {:ok, build_result("CONFIG GET appendonly\nCONFIG GET save", inspect_ok(appendonly, save))}
  end

  defp do_run_demo("persistence-and-durability", "save-snapshot") do
    command!(["SET", "persisted:key", "hello"])
    before = command!(["LASTSAVE"])
    save = command!(["SAVE"])
    after_save = command!(["LASTSAVE"])
    key = command!(["GET", "persisted:key"])
    {:ok, build_result("SET persisted:key hello\nSAVE\nLASTSAVE\nGET persisted:key", inspect_ok(before, save, after_save, key))}
  end

  defp do_run_demo("caching-patterns", "cache-miss") do
    key = "cache:user:42"
    miss = command!(["GET", key])
    source = source_user(42)
    command!(["SET", key, Jason.encode!(source), "EX", "60"])
    cached = command!(["GET", key])
    {:ok, build_result("GET cache:user:42\nsource_user(42)\nSET cache:user:42 <json> EX 60", inspect_ok(miss, source, cached))}
  end

  defp do_run_demo("caching-patterns", "cache-hit") do
    key = "cache:user:42"
    command!(["SET", key, Jason.encode!(source_user(42)), "EX", "60"])
    hit = command!(["GET", key])
    {:ok, build_result("GET cache:user:42", inspect_ok(hit))}
  end

  defp do_run_demo("pub-sub-and-streams", "pubsub-event") do
    {:ok, pubsub} = Redix.PubSub.start_link(host: "localhost", port: 6379)

    try do
      ref = Redix.PubSub.subscribe(pubsub, ["feed:updates"], self())
      assert_subscription(ref)
      published = command!(["PUBLISH", "feed:updates", "score changed"])
      message =
        receive do
          {:redix_pubsub, ^pubsub, _ref, :message, %{channel: "feed:updates", payload: payload}} ->
            payload
        after
          2_000 -> "no message received"
        end

      {:ok, build_result("PUBLISH feed:updates \"score changed\"", inspect_ok(published, message))}
    after
      Redix.PubSub.stop(pubsub)
    end
  end

  defp do_run_demo("pub-sub-and-streams", "stream-event") do
    entry = command!(["XADD", "events", "*", "type", "score-updated", "user", "42"])
    stream = command!(["XREAD", "COUNT", "10", "STREAMS", "events", "0-0"])
    {:ok, build_result("XADD events * type score-updated user 42\nXREAD COUNT 10 STREAMS events 0-0", inspect_ok(entry, stream))}
  end

  defp do_run_demo("advanced-redis-features", "pipeline-commands") do
    results =
      Redix.pipeline!(@redis, [
        ["SET", "a", "1"],
        ["INCR", "visits"],
        ["GET", "a"]
      ])

    {:ok, build_result("PIPELINE [SET a 1, INCR visits, GET a]", inspect(results))}
  end

  defp do_run_demo("advanced-redis-features", "hyperloglog") do
    added = command!(["PFADD", "unique-users", "alice", "bob", "alice"])
    count = command!(["PFCOUNT", "unique-users"])
    {:ok, build_result("PFADD unique-users alice bob alice\nPFCOUNT unique-users", inspect_ok(added, count))}
  end

  defp do_run_demo("locks-and-coordination", "acquire-lock") do
    lock = command!(["SET", "lock:job-42", "token-abc", "NX", "EX", "10"])
    ttl = command!(["TTL", "lock:job-42"])
    {:ok, build_result("SET lock:job-42 token-abc NX EX 10\nTTL lock:job-42", inspect_ok(lock, ttl))}
  end

  defp do_run_demo("locks-and-coordination", "safe-unlock") do
    command!(["SET", "lock:job-42", "token-abc", "NX", "EX", "10"])

    script = """
    if redis.call('GET', KEYS[1]) == ARGV[1] then
      return redis.call('DEL', KEYS[1])
    end
    return 0
    """

    result = command!(["EVAL", script, "1", "lock:job-42", "token-abc"])
    {:ok, build_result("EVAL <unlock-script> 1 lock:job-42 token-abc", inspect_ok(result))}
  end

  defp do_run_demo("distributed-locking", "quorum-acquisition") do
    keys = ["node-a:lock:job-42", "node-b:lock:job-42", "node-c:lock:job-42"]

    results =
      Enum.map(keys, fn key ->
        {key, command!(["SET", key, "token-abc", "NX", "EX", "10"])}
      end)

    quorum = Enum.count(results, fn {_key, result} -> result == "OK" end)
    {:ok, build_result("logical quorum acquisition across three nodes", inspect(%{results: results, quorum: quorum, acquired?: quorum >= 2}))}
  end

  defp do_run_demo("distributed-locking", "partial-failure") do
    command!(["SET", "node-a:lock:job-42", "token-abc", "NX", "EX", "10"])
    command!(["SET", "node-b:lock:job-42", "token-abc", "NX", "EX", "10"])
    command!(["SET", "node-c:lock:job-42", "other-token", "NX", "EX", "10"])
    cleanup = Enum.map(["node-a:lock:job-42", "node-b:lock:job-42"], &command!(["DEL", &1]))
    remaining = command!(["GET", "node-c:lock:job-42"])
    {:ok, build_result("partial acquisition cleanup across logical nodes", inspect(%{cleanup: cleanup, remaining: remaining}))}
  end

  defp do_run_demo("reliability-under-failure", "retry-after-failure") do
    command!(["SET", "workflow:42:stage", "started"])
    first = command!(["GET", "workflow:42:stage"])
    command!(["SET", "workflow:42:stage", "retrying"])
    second = command!(["GET", "workflow:42:stage"])
    {:ok, build_result("workflow stage transition across retry", inspect_ok(first, second))}
  end

  defp do_run_demo("reliability-under-failure", "idempotency-key") do
    first = command!(["SET", "idempotency:req-42", "done", "NX", "EX", "60"])
    second = command!(["SET", "idempotency:req-42", "done", "NX", "EX", "60"])
    stored = command!(["GET", "idempotency:req-42"])
    {:ok, build_result("SET idempotency:req-42 done NX EX 60\nSET idempotency:req-42 done NX EX 60", inspect_ok(first, second, stored))}
  end

  defp do_run_demo("replication-sentinel-and-high-availability", "replication-status") do
    info = command!(["INFO", "replication"])
    role = command!(["ROLE"])
    {:ok, build_result("INFO replication\nROLE", "#{info}\n\n#{inspect(role)}")}
  end

  defp do_run_demo("replication-sentinel-and-high-availability", "sentinel-readiness") do
    sentinel = command(["SENTINEL", "MASTERS"])
    output =
      case sentinel do
        {:ok, value} -> inspect(value)
        {:error, error} -> "Sentinel not configured in this environment: #{Exception.message(error)}"
      end

    {:ok, build_result("SENTINEL MASTERS", output)}
  end

  defp do_run_demo("clustering-and-sharding", "cluster-capability") do
    cluster_info = command(["CLUSTER", "INFO"])
    output =
      case cluster_info do
        {:ok, value} -> inspect(value)
        {:error, error} -> "Cluster mode not enabled in this environment: #{Exception.message(error)}"
      end

    {:ok, build_result("CLUSTER INFO", output)}
  end

  defp do_run_demo("clustering-and-sharding", "slot-preview") do
    slots = %{
      "cart:42" => keyslot("cart:42"),
      "cart:{42}" => keyslot("cart:{42}"),
      "profile:{42}" => keyslot("profile:{42}")
    }

    {:ok, build_result("local cluster slot preview for selected keys", inspect(slots))}
  end

  defp do_run_demo("performance-and-observability", "memory-view") do
    memory = command!(["INFO", "memory"])
    keyspace = command!(["INFO", "keyspace"])
    {:ok, build_result("INFO memory\nINFO keyspace", "#{memory}\n\n#{keyspace}")}
  end

  defp do_run_demo("performance-and-observability", "slowlog-check") do
    command!(["SLOWLOG", "RESET"])
    slowlog = command!(["SLOWLOG", "GET", "5"])
    {:ok, build_result("SLOWLOG GET 5", inspect(slowlog))}
  end

  defp do_run_demo("capstone-scenarios", "job-queue-capstone") do
    command!(["LPUSH", "jobs", "job-42"])
    queued = command!(["LRANGE", "jobs", "0", "-1"])
    picked = command!(["RPOP", "jobs"])
    remaining = command!(["LRANGE", "jobs", "0", "-1"])
    {:ok, build_result("LPUSH jobs job-42\nRPOP jobs", inspect_ok(queued, picked, remaining))}
  end

  defp do_run_demo("capstone-scenarios", "cache-consistency-capstone") do
    user = source_user(42)
    command!(["SET", "cache:user:42", Jason.encode!(user), "EX", "60"])
    before = command!(["GET", "cache:user:42"])
    updated = Map.put(user, :name, "Redis Learner")
    command!(["DEL", "cache:user:42"])
    miss = command!(["GET", "cache:user:42"])
    command!(["SET", "cache:user:42", Jason.encode!(updated), "EX", "60"])
    after_write = command!(["GET", "cache:user:42"])
    {:ok, build_result("cache invalidate and repopulate flow", inspect_ok(before, miss, after_write))}
  end

  # ── real-world patterns ─────────────────────────────────────
  defp do_run_demo("real-world-patterns", "login-tracker") do
    results = Enum.map(1..5, fn _ ->
      command!(["EVAL", """
      local fails = redis.call('INCR', KEYS[1])
      if fails == 1 then redis.call('EXPIRE', KEYS[1], ARGV[2]) end
      if fails >= tonumber(ARGV[1]) then redis.call('SET', KEYS[2], '1', 'EX', ARGV[3]) end
      local locked = redis.call('EXISTS', KEYS[2])
      return {fails, locked}
      """, "2", "login-fail:user-42", "account-locked:user-42", "5", "600", "900"])
    end)

    locked = command!(["EXISTS", "account-locked:user-42"])
    command!(["DEL", "login-fail:user-42", "account-locked:user-42"])
    {:ok, build_result("login attempt tracker (5 failures)", inspect_ok(results, locked))}
  end

  defp do_run_demo("real-world-patterns", "sliding-rate-limiter") do
    now = System.system_time(:millisecond)
    results = Enum.map(1..3, fn i ->
      command!(["EVAL", """
      local key = KEYS[1]
      local now = tonumber(ARGV[1])
      local window = tonumber(ARGV[2])
      local limit = tonumber(ARGV[3])
      local request_id = ARGV[4]
      redis.call('ZREMRANGEBYSCORE', key, 0, now - window)
      local count = redis.call('ZCARD', key)
      if count >= limit then return {0, count} end
      redis.call('ZADD', key, now, request_id)
      redis.call('EXPIRE', key, math.ceil(window / 1000))
      return {1, count + 1}
      """, "1", "rate:api:user-42", to_string(now + i), "60000", "100", "req-#{i}"])
    end)

    {:ok, build_result("sliding window rate limiter (3 requests)", inspect(results))}
  end

  defp do_run_demo("real-world-patterns", "counters-dashboard") do
    Enum.each(1..3, fn _ -> command!(["INCR", "pageview:home:2024-01-15"]) end)
    command!(["PFADD", "uv:home:2024-01-15", "user-1", "user-2", "user-3", "user-1"])
    command!(["SETBIT", "online:min-1", "42", "1"])
    command!(["SETBIT", "online:min-1", "99", "1"])

    results = Redix.pipeline!(@redis, [
      ["GET", "pageview:home:2024-01-15"],
      ["PFCOUNT", "uv:home:2024-01-15"],
      ["BITCOUNT", "online:min-1"]
    ])

    {:ok, build_result("counters dashboard (views, unique, active)", inspect(results))}
  end

  defp do_run_demo("real-world-patterns", "feature-flags") do
    command!(["SET", "feature:dark-mode:enabled", "1"])
    command!(["SADD", "feature:dark-mode:users", "user-42"])
    enabled = command!(["GET", "feature:dark-mode:enabled"])
    member = command!(["SISMEMBER", "feature:dark-mode:users", "user-42"])
    command!(["SET", "feature:dark-mode:enabled", "0"])
    killed = command!(["GET", "feature:dark-mode:enabled"])

    {:ok, build_result("feature flags (enable, check, kill)", inspect_ok(enabled, member, killed))}
  end

  defp do_run_demo("real-world-patterns", "autocomplete") do
    command!(["ZADD", "autocomplete:search", "0", "redis", "0", "redlock", "0", "react", "0", "remix", "0", "rust"])
    red = command!(["ZRANGEBYLEX", "autocomplete:search", "[red", "[red\xff", "LIMIT", "0", "10"])
    re = command!(["ZRANGEBYLEX", "autocomplete:search", "[re", "[re\xff", "LIMIT", "0", "10"])

    {:ok, build_result("autocomplete (prefix search)", inspect_ok(red, re))}
  end

  # ── security and ACLs ─────────────────────────────────────────
  defp do_run_demo("security-and-acls", "acl-list") do
    acl = command(["ACL", "LIST"])
    case acl do
      {:ok, value} -> {:ok, build_result("ACL LIST", inspect(value))}
      {:error, error} -> {:ok, build_result("ACL LIST", "Error: #{Exception.message(error)}")}
    end
  end

  defp do_run_demo("security-and-acls", "protected-mode") do
    pm = command!(["CONFIG", "GET", "protected-mode"])
    {:ok, build_result("CONFIG GET protected-mode", inspect(pm))}
  end

  # ── client-side caching ─────────────────────────────────────
  defp do_run_demo("client-side-caching", "tracking-info") do
    result = command(["CLIENT", "TRACKINGINFO"])
    case result do
      {:ok, value} -> {:ok, build_result("CLIENT TRACKINGINFO", inspect(value))}
      {:error, error} -> {:ok, build_result("CLIENT TRACKINGINFO", "Not available: #{Exception.message(error)}")}
    end
  end

  defp do_run_demo("client-side-caching", "client-id") do
    cid = command!(["CLIENT", "ID"])
    {:ok, build_result("CLIENT ID", inspect(cid))}
  end

  defp do_run_demo(_slug, _demo_id) do
    {:error, "playground demo not found"}
  end

  defp command(command) do
    Redix.command(@redis, command)
  end

  defp command!(command) do
    Redix.command!(@redis, command)
  end

  defp build_result(command, output) do
    %{command: command, output: output}
  end

  defp inspect_ok(first), do: inspect(first)
  defp inspect_ok(first, second), do: Enum.map_join([first, second], "\n", &inspect/1)
  defp inspect_ok(first, second, third), do: Enum.map_join([first, second, third], "\n", &inspect/1)
  defp inspect_ok(first, second, third, fourth),
    do: Enum.map_join([first, second, third, fourth], "\n", &inspect/1)

  defp source_user(42), do: %{id: 42, name: "Rajesh", role: "student"}
  defp source_user(_id), do: %{id: nil, name: "unknown", role: "unknown"}

  defp assert_subscription(ref) do
    receive do
      {:redix_pubsub, _pubsub, ^ref, :subscribed, %{channel: "feed:updates"}} -> :ok
    after
      2_000 -> raise "subscription timed out"
    end
  end

  defp keyslot(key) do
    key
    |> hashtag()
    |> crc16()
    |> rem(16_384)
  end

  defp hashtag(key) do
    case Regex.run(~r/\{([^}]+)\}/, key) do
      [_, tag] when tag != "" -> tag
      _ -> key
    end
  end

  defp crc16(string) do
    string
    |> :erlang.binary_to_list()
    |> Enum.reduce(0, fn byte, crc ->
      crc = Bitwise.bxor(crc, Bitwise.bsl(byte, 8))

      Enum.reduce(1..8, crc, fn _, acc ->
        if Bitwise.band(acc, 0x8000) != 0 do
          Bitwise.band(Bitwise.bxor(Bitwise.bsl(acc, 1), 0x1021), 0xFFFF)
        else
          Bitwise.band(Bitwise.bsl(acc, 1), 0xFFFF)
        end
      end)
    end)
  end
end
