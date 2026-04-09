defmodule RedisKatas.Security do
  @moduledoc """
  Redis security and ACL helpers.
  """

  @redis RedisKatas.Redis

  def acl_list do
    Redix.command(@redis, ["ACL", "LIST"])
  end

  def acl_whoami do
    Redix.command(@redis, ["ACL", "WHOAMI"])
  end

  def protected_mode do
    Redix.command(@redis, ["CONFIG", "GET", "protected-mode"])
  end

  def set_password(password) when is_binary(password) do
    Redix.command(@redis, ["CONFIG", "SET", "requirepass", password])
  end

  def clear_password do
    Redix.command(@redis, ["CONFIG", "SET", "requirepass", ""])
  end

  def acl_setuser(username, rules) when is_binary(username) and is_list(rules) do
    Redix.command(@redis, ["ACL", "SETUSER", username | rules])
  end

  def acl_deluser(username) when is_binary(username) do
    Redix.command(@redis, ["ACL", "DELUSER", username])
  end
end
