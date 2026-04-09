from .redis_client import get_client

def acl_list() -> list[str]:
    r = get_client()
    return r.execute_command("ACL", "LIST")

def acl_whoami() -> str:
    r = get_client()
    return r.execute_command("ACL", "WHOAMI")

def protected_mode() -> dict:
    r = get_client()
    return r.config_get("protected-mode")

def set_password(password: str) -> bool:
    r = get_client()
    return r.config_set("requirepass", password)

def clear_password() -> bool:
    r = get_client()
    return r.config_set("requirepass", "")

def acl_setuser(username: str, *rules: str) -> str:
    r = get_client()
    return r.execute_command("ACL", "SETUSER", username, *rules)

def acl_deluser(username: str) -> int:
    r = get_client()
    return r.execute_command("ACL", "DELUSER", username)
