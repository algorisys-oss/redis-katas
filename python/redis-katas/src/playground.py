import json
from .redis_client import get_client, create_client
from .caching import source_user
from .cluster import keyslot

def reset_playground(slug: str) -> dict:
    r = get_client()
    r.flushdb()
    return {"command": "FLUSHDB", "output": "Redis playground data cleared."}

def run_demo(slug: str, demo_id: str) -> dict:
    r = get_client()
    r.flushdb()
    key = f"{slug}/{demo_id}"
    handler = DEMOS.get(key)
    if handler is None:
        raise ValueError("playground demo not found")
    return handler()

def _inspect(*values) -> str:
    return "\n".join(json.dumps(v, default=str) for v in values)

# -- fundamentals --
def _ping():
    r = get_client()
    return {"command": "PING", "output": _inspect(r.ping())}

def _set_get():
    r = get_client()
    s = r.set("greeting", "hello")
    g = r.get("greeting")
    return {"command": "SET greeting hello\nGET greeting", "output": _inspect(s, g)}

def _incr():
    r = get_client()
    one = r.incr("visits")
    two = r.incr("visits")
    return {"command": "INCR visits\nINCR visits", "output": _inspect(one, two)}

def _ttl():
    r = get_client()
    s = r.set("flash", "soon-gone", ex=5)
    t = r.ttl("flash")
    return {"command": "SET flash soon-gone EX 5\nTTL flash", "output": _inspect(s, t)}

# -- data structures --
def _queue_list():
    r = get_client()
    r.lpush("jobs", "job-1")
    r.lpush("jobs", "job-2")
    rng = r.lrange("jobs", 0, -1)
    return {"command": "LPUSH jobs job-1\nLPUSH jobs job-2\nLRANGE jobs 0 -1", "output": _inspect(rng)}

def _unique_set():
    r = get_client()
    r.sadd("tags", "redis", "redis", "elixir")
    members = sorted(r.smembers("tags"))
    return {"command": "SADD tags redis redis elixir\nSMEMBERS tags", "output": _inspect(members)}

def _ranking_zset():
    r = get_client()
    r.zadd("leaderboard", {"alice": 10, "bob": 20})
    ranked = r.zrevrange("leaderboard", 0, -1, withscores=True)
    return {"command": "ZADD leaderboard 10 alice 20 bob\nZREVRANGE leaderboard 0 -1 WITHSCORES", "output": _inspect(ranked)}

# -- modeling --
def _session_model():
    r = get_client()
    r.hset("session:abc", mapping={"user_id": "42", "status": "active"})
    r.sadd("user-sessions:42", "session:abc")
    r.expire("session:abc", 3600)
    session = r.hgetall("session:abc")
    index = list(r.smembers("user-sessions:42"))
    ttl = r.ttl("session:abc")
    return {"command": "HSET session:abc user_id 42 status active\nSADD user-sessions:42 session:abc\nEXPIRE session:abc 3600", "output": _inspect(session, index, ttl)}

def _cart_lookup():
    r = get_client()
    r.hset("cart:42", mapping={"sku-1": "2", "sku-9": "1"})
    cart = r.hgetall("cart:42")
    return {"command": "HSET cart:42 sku-1 2 sku-9 1\nHGETALL cart:42", "output": _inspect(cart)}

# -- atomicity --
def _naive_update():
    import threading, time
    r = get_client()
    r.set("inventory:item-1", "1")
    trace = []
    def worker(num):
        c = create_client()
        v = c.get("inventory:item-1")
        time.sleep(0.025)
        nxt = int(v) - 1
        c.set("inventory:item-1", str(nxt))
        trace.append(f"client-{num} read {v} and wrote {nxt}")
        c.close()
    threads = [threading.Thread(target=worker, args=(i,)) for i in [1, 2]]
    for t in threads: t.start()
    for t in threads: t.join()
    final = r.get("inventory:item-1")
    return {"command": "naive read-modify-write on inventory:item-1", "output": "\n".join(trace + [f"final inventory value: {final}"])}

def _watch_retry():
    r = get_client()
    r.set("inventory:item-1", "2")
    watcher = create_client()
    contender = create_client()
    try:
        with watcher.pipeline() as pipe:
            pipe.watch("inventory:item-1")
            watched = pipe.get("inventory:item-1")
            conflict = contender.decr("inventory:item-1")
            pipe.multi()
            pipe.decr("inventory:item-1")
            try:
                result = pipe.execute()
            except Exception:
                result = None
        return {"command": "WATCH/MULTI/EXEC", "output": _inspect(watched, conflict, result)}
    finally:
        watcher.close()
        contender.close()

# -- lua --
def _rate_limiter():
    r = get_client()
    script = """
local current = redis.call('INCR', KEYS[1])
if current == 1 then redis.call('EXPIRE', KEYS[1], ARGV[2]) end
local ttl = redis.call('TTL', KEYS[1])
local allowed = current <= tonumber(ARGV[1])
return {allowed and 1 or 0, current, ttl}
"""
    results = [r.eval(script, 1, "rate-limit:user-42", "5", "60") for _ in range(3)]
    return {"command": "EVAL <rate-limiter> 1 rate-limit:user-42 5 60", "output": _inspect(results)}

def _stock_decrement():
    r = get_client()
    r.set("inventory:item-1", "5")
    script = """
local stock = tonumber(redis.call('GET', KEYS[1]) or '0')
local amount = tonumber(ARGV[1])
if stock < amount then return {'error', stock} end
local remaining = stock - amount
redis.call('SET', KEYS[1], remaining)
return {'ok', remaining}
"""
    result = r.eval(script, 1, "inventory:item-1", "1")
    return {"command": "EVAL <stock-script> 1 inventory:item-1 1", "output": _inspect(result)}

# -- persistence --
def _inspect_persistence():
    r = get_client()
    ao = r.config_get("appendonly")
    sv = r.config_get("save")
    return {"command": "CONFIG GET appendonly\nCONFIG GET save", "output": _inspect(ao, sv)}

def _save_snapshot():
    r = get_client()
    r.set("persisted:key", "hello")
    before = r.lastsave()
    r.save()
    after = r.lastsave()
    return {"command": "SET persisted:key hello\nSAVE\nLASTSAVE", "output": _inspect(str(before), str(after))}

# -- caching --
def _cache_miss():
    r = get_client()
    miss = r.get("cache:user:42")
    source = source_user(42)
    r.set("cache:user:42", json.dumps(source), ex=60)
    cached = r.get("cache:user:42")
    return {"command": "GET cache:user:42\nsource_user(42)\nSET", "output": _inspect(miss, source, cached)}

def _cache_hit():
    r = get_client()
    r.set("cache:user:42", json.dumps(source_user(42)), ex=60)
    hit = r.get("cache:user:42")
    return {"command": "GET cache:user:42", "output": _inspect(hit)}

# -- pub/sub and streams --
def _pubsub_event():
    import threading, time
    subscriber = create_client()
    result = {"published": 0, "received": None}
    def listen():
        ps = subscriber.pubsub()
        ps.subscribe("feed:updates")
        for msg in ps.listen():
            if msg["type"] == "message":
                result["received"] = msg["data"]
                break
    t = threading.Thread(target=listen, daemon=True)
    t.start()
    time.sleep(0.1)
    r = get_client()
    result["published"] = r.publish("feed:updates", "score changed")
    t.join(timeout=2)
    subscriber.close()
    return {"command": "PUBLISH feed:updates \"score changed\"", "output": _inspect(result)}

def _stream_event():
    r = get_client()
    entry = r.xadd("events", {"type": "score-updated", "user": "42"})
    stream = r.xread({"events": "0-0"}, count=10)
    return {"command": "XADD events * type score-updated user 42\nXREAD", "output": _inspect(entry, stream)}

# -- advanced --
def _pipeline_commands():
    r = get_client()
    pipe = r.pipeline(transaction=False)
    pipe.set("a", "1")
    pipe.incr("visits")
    pipe.get("a")
    results = pipe.execute()
    return {"command": "PIPELINE [SET a 1, INCR visits, GET a]", "output": _inspect(results)}

def _hyperloglog():
    r = get_client()
    added = r.pfadd("unique-users", "alice", "bob", "alice")
    count = r.pfcount("unique-users")
    return {"command": "PFADD unique-users alice bob alice\nPFCOUNT unique-users", "output": _inspect(added, count)}

# -- locks --
def _acquire_lock():
    r = get_client()
    lock = r.set("lock:job-42", "token-abc", nx=True, ex=10)
    ttl = r.ttl("lock:job-42")
    return {"command": "SET lock:job-42 token-abc NX EX 10\nTTL lock:job-42", "output": _inspect(lock, ttl)}

def _safe_unlock():
    r = get_client()
    r.set("lock:job-42", "token-abc", nx=True, ex=10)
    script = "if redis.call('GET', KEYS[1]) == ARGV[1] then return redis.call('DEL', KEYS[1]) end\nreturn 0"
    result = r.eval(script, 1, "lock:job-42", "token-abc")
    return {"command": "EVAL <unlock-script>", "output": _inspect(result)}

# -- distributed locking --
def _quorum_acquisition():
    r = get_client()
    keys = ["node-a:lock:job-42", "node-b:lock:job-42", "node-c:lock:job-42"]
    results = [(k, r.set(k, "token-abc", nx=True, ex=10)) for k in keys]
    quorum = sum(1 for _, ok in results if ok)
    return {"command": "logical quorum acquisition", "output": _inspect({"results": [(k, bool(v)) for k,v in results], "quorum": quorum, "acquired": quorum >= 2})}

def _partial_failure():
    r = get_client()
    r.set("node-a:lock:job-42", "token-abc", nx=True, ex=10)
    r.set("node-b:lock:job-42", "token-abc", nx=True, ex=10)
    r.set("node-c:lock:job-42", "other-token", nx=True, ex=10)
    cleanup = [r.delete("node-a:lock:job-42"), r.delete("node-b:lock:job-42")]
    remaining = r.get("node-c:lock:job-42")
    return {"command": "partial cleanup", "output": _inspect({"cleanup": cleanup, "remaining": remaining})}

# -- reliability --
def _retry_after_failure():
    r = get_client()
    r.set("workflow:42:stage", "started")
    first = r.get("workflow:42:stage")
    r.set("workflow:42:stage", "retrying")
    second = r.get("workflow:42:stage")
    return {"command": "workflow stage transition", "output": _inspect(first, second)}

def _idempotency_key():
    r = get_client()
    first = r.set("idempotency:req-42", "done", nx=True, ex=60)
    second = r.set("idempotency:req-42", "done", nx=True, ex=60)
    stored = r.get("idempotency:req-42")
    return {"command": "SET NX idempotency key", "output": _inspect(first, second, stored)}

# -- replication/sentinel --
def _replication_status():
    r = get_client()
    info = r.info("replication")
    role = r.role()
    return {"command": "INFO replication\nROLE", "output": _inspect(info, role)}

def _sentinel_readiness():
    r = get_client()
    try:
        result = r.execute_command("SENTINEL", "MASTERS")
        return {"command": "SENTINEL MASTERS", "output": _inspect(result)}
    except Exception as e:
        return {"command": "SENTINEL MASTERS", "output": f"Sentinel not configured: {e}"}

# -- clustering --
def _cluster_capability():
    r = get_client()
    try:
        result = r.execute_command("CLUSTER", "INFO")
        return {"command": "CLUSTER INFO", "output": _inspect(result)}
    except Exception as e:
        return {"command": "CLUSTER INFO", "output": f"Cluster mode not enabled: {e}"}

def _slot_preview():
    slots = {
        "cart:42": keyslot("cart:42"),
        "cart:{42}": keyslot("cart:{42}"),
        "profile:{42}": keyslot("profile:{42}"),
    }
    return {"command": "local slot preview", "output": _inspect(slots)}

# -- observability --
def _memory_view():
    r = get_client()
    mem = r.info("memory")
    ks = r.info("keyspace")
    return {"command": "INFO memory\nINFO keyspace", "output": _inspect(mem, ks)}

def _slowlog_check():
    r = get_client()
    r.slowlog_reset()
    sl = r.slowlog_get(5)
    return {"command": "SLOWLOG GET 5", "output": _inspect(sl)}

# -- capstone --
def _job_queue():
    r = get_client()
    r.lpush("jobs", "job-42")
    queued = r.lrange("jobs", 0, -1)
    picked = r.rpop("jobs")
    remaining = r.lrange("jobs", 0, -1)
    return {"command": "LPUSH jobs job-42\nRPOP jobs", "output": _inspect(queued, picked, remaining)}

def _cache_consistency():
    r = get_client()
    user = source_user(42)
    r.set("cache:user:42", json.dumps(user), ex=60)
    before = r.get("cache:user:42")
    updated = {**user, "name": "Redis Learner"}
    r.delete("cache:user:42")
    miss = r.get("cache:user:42")
    r.set("cache:user:42", json.dumps(updated), ex=60)
    after_write = r.get("cache:user:42")
    return {"command": "cache invalidate and repopulate", "output": _inspect(before, miss, after_write)}

# -- security --
def _acl_list():
    r = get_client()
    acl = r.execute_command("ACL", "LIST")
    return {"command": "ACL LIST", "output": _inspect(acl)}

def _protected_mode():
    r = get_client()
    pm = r.config_get("protected-mode")
    return {"command": "CONFIG GET protected-mode", "output": _inspect(pm)}

# -- client-side caching --
def _tracking_info():
    r = get_client()
    try:
        info = r.execute_command("CLIENT", "TRACKINGINFO")
        return {"command": "CLIENT TRACKINGINFO", "output": _inspect(info)}
    except Exception as e:
        return {"command": "CLIENT TRACKINGINFO", "output": f"Not available: {e}"}

def _client_id():
    r = get_client()
    cid = r.execute_command("CLIENT", "ID")
    return {"command": "CLIENT ID", "output": _inspect(cid)}

# -- real-world patterns --
def _login_tracker():
    r = get_client()
    script = """
local fails = redis.call('INCR', KEYS[1])
if fails == 1 then redis.call('EXPIRE', KEYS[1], ARGV[2]) end
if fails >= tonumber(ARGV[1]) then redis.call('SET', KEYS[2], '1', 'EX', ARGV[3]) end
local locked = redis.call('EXISTS', KEYS[2])
return {fails, locked}
"""
    results = [r.eval(script, 2, "login-fail:user-42", "account-locked:user-42", "5", "600", "900") for _ in range(5)]
    locked = r.exists("account-locked:user-42")
    r.delete("login-fail:user-42", "account-locked:user-42")
    return {"command": "login tracker (5 failures)", "output": _inspect(results, locked)}

def _sliding_rate():
    import time as _time
    r = get_client()
    script = """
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
"""
    now = int(_time.time() * 1000)
    results = [r.eval(script, 1, "rate:api:user-42", str(now + i), "60000", "100", f"req-{i}") for i in range(1, 4)]
    return {"command": "sliding rate limiter (3 requests)", "output": _inspect(results)}

def _counters_dashboard():
    r = get_client()
    for _ in range(3):
        r.incr("pageview:home:2024-01-15")
    r.pfadd("uv:home:2024-01-15", "user-1", "user-2", "user-3", "user-1")
    r.setbit("online:min-1", 42, 1)
    r.setbit("online:min-1", 99, 1)
    pipe = r.pipeline(transaction=False)
    pipe.get("pageview:home:2024-01-15")
    pipe.pfcount("uv:home:2024-01-15")
    pipe.bitcount("online:min-1")
    results = pipe.execute()
    return {"command": "counters dashboard", "output": _inspect({"views": results[0], "unique": results[1], "active": results[2]})}

def _feature_flags():
    r = get_client()
    r.set("feature:dark-mode:enabled", "1")
    r.sadd("feature:dark-mode:users", "user-42")
    enabled = r.get("feature:dark-mode:enabled")
    member = r.sismember("feature:dark-mode:users", "user-42")
    r.set("feature:dark-mode:enabled", "0")
    killed = r.get("feature:dark-mode:enabled")
    return {"command": "feature flags", "output": _inspect(enabled, member, killed)}

def _autocomplete():
    r = get_client()
    r.zadd("autocomplete:search", {"redis": 0, "redlock": 0, "react": 0, "remix": 0, "rust": 0})
    red = r.zrangebylex("autocomplete:search", "[red", "[red\xff", start=0, num=10)
    re = r.zrangebylex("autocomplete:search", "[re", "[re\xff", start=0, num=10)
    return {"command": "autocomplete", "output": _inspect(red, re)}

DEMOS = {
    "fundamentals/ping": _ping,
    "fundamentals/set-get": _set_get,
    "fundamentals/incr": _incr,
    "fundamentals/ttl": _ttl,
    "data-structures/queue-list": _queue_list,
    "data-structures/unique-set": _unique_set,
    "data-structures/ranking-zset": _ranking_zset,
    "modeling/session-model": _session_model,
    "modeling/cart-lookup": _cart_lookup,
    "atomicity-and-transactions/naive-update": _naive_update,
    "atomicity-and-transactions/watch-retry": _watch_retry,
    "lua-and-server-side-logic/rate-limiter-script": _rate_limiter,
    "lua-and-server-side-logic/stock-decrement-script": _stock_decrement,
    "persistence-and-durability/inspect-persistence": _inspect_persistence,
    "persistence-and-durability/save-snapshot": _save_snapshot,
    "caching-patterns/cache-miss": _cache_miss,
    "caching-patterns/cache-hit": _cache_hit,
    "pub-sub-and-streams/pubsub-event": _pubsub_event,
    "pub-sub-and-streams/stream-event": _stream_event,
    "advanced-redis-features/pipeline-commands": _pipeline_commands,
    "advanced-redis-features/hyperloglog": _hyperloglog,
    "locks-and-coordination/acquire-lock": _acquire_lock,
    "locks-and-coordination/safe-unlock": _safe_unlock,
    "distributed-locking/quorum-acquisition": _quorum_acquisition,
    "distributed-locking/partial-failure": _partial_failure,
    "reliability-under-failure/retry-after-failure": _retry_after_failure,
    "reliability-under-failure/idempotency-key": _idempotency_key,
    "replication-sentinel-and-high-availability/replication-status": _replication_status,
    "replication-sentinel-and-high-availability/sentinel-readiness": _sentinel_readiness,
    "clustering-and-sharding/cluster-capability": _cluster_capability,
    "clustering-and-sharding/slot-preview": _slot_preview,
    "performance-and-observability/memory-view": _memory_view,
    "performance-and-observability/slowlog-check": _slowlog_check,
    "capstone-scenarios/job-queue-capstone": _job_queue,
    "capstone-scenarios/cache-consistency-capstone": _cache_consistency,
    "security-and-acls/acl-list": _acl_list,
    "security-and-acls/protected-mode": _protected_mode,
    "client-side-caching/tracking-info": _tracking_info,
    "client-side-caching/client-id": _client_id,
    "real-world-patterns/login-tracker": _login_tracker,
    "real-world-patterns/sliding-rate-limiter": _sliding_rate,
    "real-world-patterns/counters-dashboard": _counters_dashboard,
    "real-world-patterns/feature-flags": _feature_flags,
    "real-world-patterns/autocomplete": _autocomplete,
}
