from .redis_client import get_client

def replication_info() -> str:
    r = get_client()
    return r.info("replication")

def role() -> list:
    r = get_client()
    return r.role()

def sentinel_masters() -> dict:
    r = get_client()
    try:
        return r.execute_command("SENTINEL", "MASTERS")
    except Exception as e:
        return {"error": f"Sentinel not configured: {e}"}
