import threading
import time
from .redis_client import get_client, create_client

def publish(channel: str, message: str) -> int:
    r = get_client()
    return r.publish(channel, message)

def subscribe_and_receive(channel: str, message: str) -> dict:
    subscriber = create_client()
    result = {"published": 0, "received": None}

    def listen():
        ps = subscriber.pubsub()
        ps.subscribe(channel)
        for msg in ps.listen():
            if msg["type"] == "message":
                result["received"] = msg["data"]
                break

    t = threading.Thread(target=listen, daemon=True)
    t.start()
    time.sleep(0.1)
    r = get_client()
    result["published"] = r.publish(channel, message)
    t.join(timeout=2)
    subscriber.close()
    return result

def stream_add(stream_key: str, fields: dict) -> str:
    r = get_client()
    return r.xadd(stream_key, fields)

def stream_read(stream_key: str, from_id: str = "0-0", count: int = 10) -> list:
    r = get_client()
    return r.xread({stream_key: from_id}, count=count)
