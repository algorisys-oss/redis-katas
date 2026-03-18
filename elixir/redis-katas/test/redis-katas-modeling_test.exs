defmodule RedisKatas.ModelingTest do
  use ExUnit.Case, async: false

  alias RedisKatas.Modeling

  setup do
    assert {:ok, "OK"} = Redix.command(RedisKatas.Redis, ["FLUSHDB"])
    :ok
  end

  test "store_session writes the session hash, index, and ttl" do
    attrs = %{user_id: "42", status: "active"}

    assert {:ok, "session:abc"} = Modeling.store_session("abc", attrs, 60)
    assert {:ok, fields} = Modeling.fetch_session("abc")
    assert Enum.sort(fields) == ["42", "abc", "active", "session_id", "status", "user_id"]

    assert {:ok, ["session:abc"]} = Modeling.fetch_user_sessions("42")
    assert {:ok, ttl} = Modeling.session_ttl("abc")
    assert ttl in 1..60
  end

  test "delete_session removes the session and its supporting index" do
    assert {:ok, "session:abc"} =
             Modeling.store_session("abc", %{user_id: "42", status: "active"}, 60)

    assert {:ok, 1} = Modeling.delete_session("abc", "42")
    assert {:ok, []} = Modeling.fetch_user_sessions("42")
    assert {:ok, []} = Modeling.fetch_session("abc")
  end
end
