defmodule RedisKatas.DataStructuresTest do
  use ExUnit.Case, async: false

  alias RedisKatas.DataStructures

  setup do
    assert {:ok, "OK"} = Redix.command(RedisKatas.Redis, ["FLUSHDB"])
    :ok
  end

  test "queue operations preserve expected order" do
    assert {:ok, 1} = DataStructures.push_recent_job("jobs", "job-1")
    assert {:ok, 2} = DataStructures.append_job("jobs", "job-2")
    assert {:ok, ["job-1", "job-2"]} = DataStructures.list_jobs("jobs")
    assert {:ok, "job-1"} = DataStructures.pop_next_job("jobs")
    assert {:ok, ["job-2"]} = DataStructures.list_jobs("jobs")
  end

  test "set operations keep unique members" do
    assert {:ok, 1} = DataStructures.add_tag("tags", "redis")
    assert {:ok, 0} = DataStructures.add_tag("tags", "redis")
    assert {:ok, 1} = DataStructures.add_tag("tags", "elixir")
    assert {:ok, ["elixir", "redis"]} = DataStructures.list_tags("tags")
    assert {:ok, true} = DataStructures.tag_member?("tags", "redis")
    assert {:ok, false} = DataStructures.tag_member?("tags", "phoenix")
  end

  test "sorted sets rank by score descending" do
    assert {:ok, 1} = DataStructures.record_score("leaderboard", "alice", 10)
    assert {:ok, 1} = DataStructures.record_score("leaderboard", "bob", 20)
    assert {:ok, ["bob", "20", "alice", "10"]} = DataStructures.top_scores("leaderboard", 2)
  end

  test "hashes store and fetch field-oriented profile data" do
    assert {:ok, 2} = DataStructures.profile_put("profile:42", %{name: "Rajesh", role: "student"})
    assert {:ok, "Rajesh"} = DataStructures.profile_get("profile:42", "name")
    assert {:ok, all} = DataStructures.profile_all("profile:42")
    assert Enum.sort(all) == ["Rajesh", "name", "role", "student"]
  end
end
