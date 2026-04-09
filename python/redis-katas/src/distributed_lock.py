from .redis_client import get_client

def acquire_quorum(key: str, token: str, ttl_seconds: int, nodes: list[str]) -> dict:
    r = get_client()
    results = []
    for node in nodes:
        node_key = f"{node}:lock:{key}"
        ok = r.set(node_key, token, nx=True, ex=ttl_seconds)
        results.append({"node": node, "acquired": ok is True})
    quorum = sum(1 for res in results if res["acquired"])
    return {"results": results, "quorum": quorum, "acquired": quorum > len(nodes) // 2}

def release_all(key: str, nodes: list[str]) -> list[int]:
    r = get_client()
    return [r.delete(f"{node}:lock:{key}") for node in nodes]
