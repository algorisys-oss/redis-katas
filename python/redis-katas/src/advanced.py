from .redis_client import get_client

def pipeline(commands: list[list[str]]) -> list:
    r = get_client()
    pipe = r.pipeline(transaction=False)
    for cmd in commands:
        getattr(pipe, cmd[0].lower())(*cmd[1:])
    return pipe.execute()

def hyperloglog_add(key: str, *elements: str) -> int:
    r = get_client()
    return r.pfadd(key, *elements)

def hyperloglog_count(key: str) -> int:
    r = get_client()
    return r.pfcount(key)

def set_bit(key: str, offset: int, value: int) -> int:
    r = get_client()
    return r.setbit(key, offset, value)

def get_bit(key: str, offset: int) -> int:
    r = get_client()
    return r.getbit(key, offset)
