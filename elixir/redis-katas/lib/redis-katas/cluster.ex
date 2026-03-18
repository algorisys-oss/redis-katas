defmodule RedisKatas.Cluster do
  @moduledoc """
  Cluster-oriented helpers and local slot calculations.
  """

  import Bitwise

  @redis RedisKatas.Redis

  def cluster_info do
    case Redix.command(@redis, ["CLUSTER", "INFO"]) do
      {:ok, result} -> {:ok, result}
      {:error, error} -> {:ok, {:unavailable, Exception.message(error)}}
    end
  end

  def keyslot(key) when is_binary(key) do
    {:ok, rem(crc16(hashtag(key)), 16_384)}
  end

  defp hashtag(key) do
    case Regex.run(~r/\{([^}]+)\}/, key) do
      [_, tag] when tag != "" -> tag
      _ -> key
    end
  end

  defp crc16(string) do
    string
    |> :erlang.binary_to_list()
    |> Enum.reduce(0, fn byte, crc ->
      crc = bxor(crc, bsl(byte, 8))

      Enum.reduce(1..8, crc, fn _, acc ->
        if band(acc, 0x8000) != 0 do
          band(bxor(bsl(acc, 1), 0x1021), 0xFFFF)
        else
          band(bsl(acc, 1), 0xFFFF)
        end
      end)
    end)
  end
end
