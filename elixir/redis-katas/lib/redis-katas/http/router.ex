defmodule RedisKatas.Http.Router do
  use Plug.Router

  alias RedisKatas.Playground

  plug :match
  plug :set_cors_headers

  plug Plug.Parsers,
    parsers: [:json],
    pass: ["application/json"],
    json_decoder: Jason

  plug :dispatch

  options _ do
    send_resp(conn, 204, "")
  end

  get "/api/health" do
    respond_json(conn, 200, %{status: "ok"})
  end

  post "/api/playground/run" do
    %{"slug" => slug, "demo_id" => demo_id} = conn.body_params

    case Playground.run_demo(slug, demo_id) do
      {:ok, payload} -> respond_json(conn, 200, payload)
      {:error, message} -> respond_json(conn, 404, %{error: message})
    end
  end

  post "/api/playground/reset" do
    %{"slug" => slug} = conn.body_params

    {:ok, payload} = Playground.reset(slug)
    respond_json(conn, 200, payload)
  end

  match _ do
    respond_json(conn, 404, %{error: "not found"})
  end

  defp respond_json(conn, status, payload) do
    body = Jason.encode!(payload)

    conn
    |> put_resp_content_type("application/json")
    |> send_resp(status, body)
  end

  defp set_cors_headers(conn, _opts) do
    conn
    |> Plug.Conn.put_resp_header("access-control-allow-origin", "*")
    |> Plug.Conn.put_resp_header("access-control-allow-methods", "GET,POST,OPTIONS")
    |> Plug.Conn.put_resp_header("access-control-allow-headers", "content-type")
  end
end
