defmodule RedisKatasTest do
  use ExUnit.Case
  doctest RedisKatas

  test "module can issue a redis ping through the shared client" do
    assert {:ok, "PONG"} = RedisKatas.ping()
  end

  test "root module delegates basic set/get operations" do
    assert {:ok, "OK"} = RedisKatas.set("root:greeting", "hello")
    assert {:ok, "hello"} = RedisKatas.get("root:greeting")
  end
end
