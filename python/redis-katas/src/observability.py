from .redis_client import get_client

def memory_info() -> str:
    r = get_client()
    return r.info("memory")

def keyspace_info() -> str:
    r = get_client()
    return r.info("keyspace")

def slowlog_get(count: int = 5) -> list:
    r = get_client()
    return r.slowlog_get(count)

def slowlog_reset() -> bool:
    r = get_client()
    return r.slowlog_reset()
