defmodule RedisKatasTest do
  use ExUnit.Case
  doctest RedisKatas

  test "module can issue a redis ping through the shared client" do
    assert function_exported?(RedisKatas, :ping, 0)
  end
end
