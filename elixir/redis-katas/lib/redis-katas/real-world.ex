defmodule RedisKatas.RealWorld do
  @moduledoc """
  Real-world Redis patterns: login tracker, sliding rate limiter,
  counters dashboard, feature flags, and autocomplete.
  """

  @redis RedisKatas.Redis

  # ── Login attempt tracker ──────────────────────────────────

  @login_script """
  local fails = redis.call('INCR', KEYS[1])
  if fails == 1 then
    redis.call('EXPIRE', KEYS[1], ARGV[2])
  end
  if fails >= tonumber(ARGV[1]) then
    redis.call('SET', KEYS[2], '1', 'EX', ARGV[3])
  end
  local locked = redis.call('EXISTS', KEYS[2])
  return {fails, locked}
  """

  def record_login_failure(user_id, max_attempts, window_seconds, lockout_seconds) do
    Redix.command(@redis, [
      "EVAL", @login_script, "2",
      "login-fail:#{user_id}", "account-locked:#{user_id}",
      to_string(max_attempts), to_string(window_seconds), to_string(lockout_seconds)
    ])
  end

  def is_locked(user_id) do
    case Redix.command(@redis, ["EXISTS", "account-locked:#{user_id}"]) do
      {:ok, 1} -> {:ok, true}
      {:ok, 0} -> {:ok, false}
      error -> error
    end
  end

  def reset_login_failures(user_id) do
    Redix.command(@redis, ["DEL", "login-fail:#{user_id}"])
  end

  # ── Sliding window rate limiter ────────────────────────────

  @rate_script """
  local key = KEYS[1]
  local now = tonumber(ARGV[1])
  local window = tonumber(ARGV[2])
  local limit = tonumber(ARGV[3])
  local request_id = ARGV[4]
  redis.call('ZREMRANGEBYSCORE', key, 0, now - window)
  local count = redis.call('ZCARD', key)
  if count >= limit then
    return {0, count}
  end
  redis.call('ZADD', key, now, request_id)
  redis.call('EXPIRE', key, math.ceil(window / 1000))
  return {1, count + 1}
  """

  def sliding_rate_check(key, window_ms, limit, request_id) do
    now = System.system_time(:millisecond)

    Redix.command(@redis, [
      "EVAL", @rate_script, "1",
      "rate:#{key}",
      to_string(now), to_string(window_ms), to_string(limit), request_id
    ])
  end

  # ── Counters dashboard ─────────────────────────────────────

  def record_page_view(page, date) do
    Redix.command(@redis, ["INCR", "pageview:#{page}:#{date}"])
  end

  def record_unique_visitor(page, date, user_id) do
    Redix.command(@redis, ["PFADD", "uv:#{page}:#{date}", user_id])
  end

  def mark_active(minute_bucket, user_id) when is_integer(user_id) do
    Redix.command(@redis, ["SETBIT", "online:#{minute_bucket}", to_string(user_id), "1"])
  end

  def dashboard(page, date, minute_buckets) do
    pipeline =
      [
        ["GET", "pageview:#{page}:#{date}"],
        ["PFCOUNT", "uv:#{page}:#{date}"]
      ] ++
        [["BITOP", "OR", "online:dashboard" | Enum.map(minute_buckets, &"online:#{&1}")]] ++
        [["BITCOUNT", "online:dashboard"]]

    {:ok, Redix.pipeline!(@redis, pipeline)}
  end

  # ── Feature flags ──────────────────────────────────────────

  def set_feature_flag(name, enabled) do
    Redix.command(@redis, ["SET", "feature:#{name}:enabled", if(enabled, do: "1", else: "0")])
  end

  def add_feature_user(name, user_id) do
    Redix.command(@redis, ["SADD", "feature:#{name}:users", user_id])
  end

  def remove_feature_user(name, user_id) do
    Redix.command(@redis, ["SREM", "feature:#{name}:users", user_id])
  end

  def set_feature_percent(name, percent) when is_integer(percent) do
    Redix.command(@redis, ["SET", "feature:#{name}:percent", to_string(percent)])
  end

  def check_feature(name, user_id) do
    results =
      Redix.pipeline!(@redis, [
        ["GET", "feature:#{name}:enabled"],
        ["SISMEMBER", "feature:#{name}:users", user_id],
        ["GET", "feature:#{name}:percent"]
      ])

    [enabled, is_member, percent] = results

    cond do
      enabled == "0" or is_nil(enabled) -> {:ok, false}
      is_member == 1 -> {:ok, true}
      not is_nil(percent) -> {:ok, :erlang.phash2(user_id, 100) < String.to_integer(percent)}
      true -> {:ok, false}
    end
  end

  # ── Autocomplete ───────────────────────────────────────────

  def autocomplete_add(index, terms) when is_list(terms) do
    args = Enum.flat_map(terms, fn term -> ["0", term] end)
    Redix.command(@redis, ["ZADD", "autocomplete:#{index}" | args])
  end

  def autocomplete_query(index, prefix, limit \\ 10) do
    Redix.command(@redis, [
      "ZRANGEBYLEX", "autocomplete:#{index}",
      "[#{prefix}", "[#{prefix}\xff",
      "LIMIT", "0", to_string(limit)
    ])
  end

  def autocomplete_remove(index, term) do
    Redix.command(@redis, ["ZREM", "autocomplete:#{index}", term])
  end
end
