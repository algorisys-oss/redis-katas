defmodule RedisKatas.FundamentalsTest do
  use ExUnit.Case, async: false

  alias RedisKatas.Fundamentals

  setup do
    assert {:ok, "OK"} = Redix.command(RedisKatas.Redis, ["FLUSHDB"])
    :ok
  end

  test "set and get round-trip a string value" do
    assert {:ok, "OK"} = Fundamentals.set("greeting", "hello")
    assert {:ok, "hello"} = Fundamentals.get("greeting")
  end

  test "incr returns the incremented integer value" do
    assert {:ok, 1} = Fundamentals.incr("visits")
    assert {:ok, 2} = Fundamentals.incr("visits")
  end

  test "set_with_ttl stores a value with an expiration" do
    assert {:ok, "OK"} = Fundamentals.set_with_ttl("flash", "soon-gone", 5)
    assert {:ok, "soon-gone"} = Fundamentals.get("flash")
    assert {:ok, ttl} = Fundamentals.ttl("flash")
    assert ttl in 1..5
  end

  test "delete removes a key" do
    assert {:ok, "OK"} = Fundamentals.set("temporary", "value")
    assert {:ok, 1} = Fundamentals.delete("temporary")
    assert {:ok, nil} = Fundamentals.get("temporary")
  end
end
