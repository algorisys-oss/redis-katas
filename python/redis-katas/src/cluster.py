from .redis_client import get_client

def cluster_info() -> dict:
    r = get_client()
    try:
        return r.execute_command("CLUSTER", "INFO")
    except Exception as e:
        return {"error": f"Cluster mode not enabled: {e}"}

def keyslot(key: str) -> int:
    """Calculate the Redis cluster hash slot for a key (local, no server needed)."""
    import binascii
    # Extract hash tag
    start = key.find("{")
    if start != -1:
        end = key.find("}", start + 1)
        if end != -1 and end != start + 1:
            key = key[start + 1:end]
    return binascii.crc_hqx(key.encode(), 0) % 16384
