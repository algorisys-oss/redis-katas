defmodule RedisKatas.Capstone do
  @moduledoc """
  Small capstone-oriented helpers that combine multiple Redis ideas.
  """

  alias RedisKatas.Caching

  @redis RedisKatas.Redis

  def enqueue_job(job_id) when is_binary(job_id) do
    Redix.command(@redis, ["LPUSH", "jobs", job_id])
  end

  def dequeue_job do
    Redix.command(@redis, ["RPOP", "jobs"])
  end

  def list_jobs do
    Redix.command(@redis, ["LRANGE", "jobs", "0", "-1"])
  end

  def refresh_user_cache(user_id) when is_integer(user_id) do
    {:ok, _} = Caching.invalidate_user(user_id)
    Caching.fetch_user(user_id)
  end
end
