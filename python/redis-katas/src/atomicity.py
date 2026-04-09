import threading
import time
from .redis_client import get_client, create_client

def naive_race_condition() -> dict:
    r = get_client()
    r.set("inventory:item-1", "10")
    trace = []

    def worker(client_num):
        c = create_client()
        value = c.get("inventory:item-1")
        time.sleep(0.025)
        next_val = int(value) - 1
        c.set("inventory:item-1", str(next_val))
        trace.append(f"client-{client_num} read {value} and wrote {next_val}")
        c.close()

    threads = [threading.Thread(target=worker, args=(i,)) for i in [1, 2]]
    for t in threads:
        t.start()
    for t in threads:
        t.join()

    final = r.get("inventory:item-1")
    return {"trace": trace, "final_value": final}

def watch_conflict() -> dict:
    r = get_client()
    r.set("inventory:item-1", "2")

    watcher = create_client()
    contender = create_client()
    try:
        with watcher.pipeline() as pipe:
            pipe.watch("inventory:item-1")
            watched_value = pipe.get("inventory:item-1")
            conflict = contender.decr("inventory:item-1")
            pipe.multi()
            pipe.decr("inventory:item-1")
            try:
                exec_result = pipe.execute()
            except Exception:
                exec_result = None
        return {
            "watched_value": watched_value,
            "conflict": conflict,
            "exec_result": exec_result,
        }
    finally:
        watcher.close()
        contender.close()
