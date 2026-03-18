defmodule RedisKatas.DataStructures do
  @moduledoc """
  Redis data structure helpers used in the data structures kata.
  """

  @redis RedisKatas.Redis

  def push_recent_job(queue_key, job_id) when is_binary(queue_key) and is_binary(job_id) do
    Redix.command(@redis, ["LPUSH", queue_key, job_id])
  end

  def append_job(queue_key, job_id) when is_binary(queue_key) and is_binary(job_id) do
    Redix.command(@redis, ["RPUSH", queue_key, job_id])
  end

  def pop_next_job(queue_key) when is_binary(queue_key) do
    Redix.command(@redis, ["LPOP", queue_key])
  end

  def list_jobs(queue_key) when is_binary(queue_key) do
    Redix.command(@redis, ["LRANGE", queue_key, "0", "-1"])
  end

  def add_tag(tags_key, tag) when is_binary(tags_key) and is_binary(tag) do
    Redix.command(@redis, ["SADD", tags_key, tag])
  end

  def list_tags(tags_key) when is_binary(tags_key) do
    case Redix.command(@redis, ["SMEMBERS", tags_key]) do
      {:ok, members} -> {:ok, Enum.sort(members)}
      error -> error
    end
  end

  def tag_member?(tags_key, tag) when is_binary(tags_key) and is_binary(tag) do
    case Redix.command(@redis, ["SISMEMBER", tags_key, tag]) do
      {:ok, 1} -> {:ok, true}
      {:ok, 0} -> {:ok, false}
      error -> error
    end
  end

  def record_score(leaderboard_key, member, score)
      when is_binary(leaderboard_key) and is_binary(member) and is_number(score) do
    Redix.command(@redis, ["ZADD", leaderboard_key, to_string(score), member])
  end

  def top_scores(leaderboard_key, limit \\ 10)
      when is_binary(leaderboard_key) and is_integer(limit) and limit > 0 do
    Redix.command(@redis, ["ZREVRANGE", leaderboard_key, "0", Integer.to_string(limit - 1), "WITHSCORES"])
  end

  def profile_put(profile_key, fields) when is_binary(profile_key) and is_map(fields) do
    command = ["HSET", profile_key] ++ Enum.flat_map(fields, fn {key, value} -> [to_string(key), to_string(value)] end)
    Redix.command(@redis, command)
  end

  def profile_get(profile_key, field) when is_binary(profile_key) and is_binary(field) do
    Redix.command(@redis, ["HGET", profile_key, field])
  end

  def profile_all(profile_key) when is_binary(profile_key) do
    Redix.command(@redis, ["HGETALL", profile_key])
  end
end
