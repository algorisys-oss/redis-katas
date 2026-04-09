from .redis_client import get_client

def inspect_persistence() -> dict:
    r = get_client()
    return {
        "appendonly": r.config_get("appendonly"),
        "save": r.config_get("save"),
    }

def save_snapshot() -> dict:
    r = get_client()
    r.set("persisted:key", "hello")
    before = r.lastsave()
    r.save()
    after = r.lastsave()
    return {"before": str(before), "after": str(after)}
