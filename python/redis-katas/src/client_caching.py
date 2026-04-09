from .redis_client import get_client

def tracking_info() -> dict:
    r = get_client()
    try:
        return r.execute_command("CLIENT", "TRACKINGINFO")
    except Exception as e:
        return {"error": f"Tracking not available: {e}"}

def client_id() -> int:
    r = get_client()
    return r.execute_command("CLIENT", "ID")

def enable_tracking() -> dict:
    r = get_client()
    try:
        return r.execute_command("CLIENT", "TRACKING", "ON")
    except Exception as e:
        return {"error": f"Tracking not available: {e}"}

def disable_tracking() -> dict:
    r = get_client()
    try:
        return r.execute_command("CLIENT", "TRACKING", "OFF")
    except Exception as e:
        return {"error": f"Tracking not available: {e}"}
