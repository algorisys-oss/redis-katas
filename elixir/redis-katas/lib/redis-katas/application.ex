defmodule RedisKatas.Application do
  # See https://hexdocs.pm/elixir/Application.html
  # for more information on OTP Applications
  @moduledoc false

  use Application

  @impl true
  def start(_type, _args) do
    children = [
      {Redix, {redis_url(), [name: RedisKatas.Redis]}},
      {Bandit, plug: RedisKatas.Http.Router, scheme: :http, port: api_port()}
    ]

    opts = [strategy: :one_for_one, name: RedisKatas.Supervisor]
    Supervisor.start_link(children, opts)
  end

  defp redis_url do
    System.get_env("REDIS_URL", "redis://localhost:6379/0")
  end

  defp api_port do
    System.get_env("PORT", "4000") |> String.to_integer()
  end
end
