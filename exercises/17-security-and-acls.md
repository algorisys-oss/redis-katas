# Exercise 17: Security and ACLs

[← Capstone Scenarios](16-capstone-scenarios.md) | [Next: Client-Side Caching →](18-client-side-caching.md)

## Objective

Lock Redis down so it can survive being on a real network. Understand authentication, the ACL system introduced in Redis 6, and the operational habits that prevent the most common Redis incidents.

## Why this matters

A default Redis install with no password and `bind 0.0.0.0` is one of the most-exploited misconfigurations on the internet. Search engines and worms scan port 6379 continuously. The classic incident pattern:

1. Developer exposes Redis on a cloud VM "just for testing"
2. An attacker connects, runs `CONFIG SET dir /var/spool/cron/crontabs`, then `CONFIG SET dbfilename root`, then `SAVE` — Redis writes a crontab file owned by `redis`, the OS runs it, and the box is compromised
3. Or: `FLUSHALL` and a ransom note in a single key

This kata teaches the defenses that block all of those.

## Prerequisites

- Redis is running through Docker Compose
- you understand `CONFIG GET`/`CONFIG SET` from kata 06

## Technical explanation

### Layer 1 — network exposure

Redis decides who can connect *before* it asks for credentials.

- `bind 127.0.0.1 -::1` — only listen on loopback. **The right default for development.** Docker Compose maps `127.0.0.1:6379` by default but the in-container Redis still binds all interfaces; rely on the host firewall and the compose port mapping
- `bind 0.0.0.0` — listen on all interfaces. Only acceptable when combined with a firewall, ACLs, and TLS
- `protected-mode yes` (default since Redis 3.2) — if Redis is bound to a non-loopback address **and** has no password set **and** has no ACL users, it refuses connections from non-loopback clients with a clear error. This is a guardrail, not a substitute for real auth

### Layer 2 — authentication

#### Legacy password (`requirepass`)

Pre-Redis 6 and still supported:

```
CONFIG SET requirepass "a-long-random-string"
AUTH a-long-random-string
```

Every connection must `AUTH` before issuing commands. Single shared password — no per-user controls.

#### ACL users (Redis 6+)

The ACL system replaces `requirepass` with named users, each with their own password(s), allowed commands, allowed key patterns, and allowed pub/sub channels.

```
ACL WHOAMI                                 # who am I currently authenticated as?
ACL LIST                                   # show all users and their rules
ACL GETUSER default                        # inspect a single user
ACL SETUSER alice on >alice-secret ~cache:* +get +set +del
ACL DELUSER alice
ACL CAT                                    # list command categories
ACL CAT read                               # list commands in the "read" category
ACL WHOAMI                                 # confirm switch after AUTH alice alice-secret
```

ACL rule grammar (one rule per token, applied in order):

| Token | Meaning |
|-------|---------|
| `on` / `off` | enable/disable the user |
| `>password` | add a plaintext password |
| `<password` | remove a password |
| `nopass` | allow login with any password (dangerous; only for `default`) |
| `~pattern` | allow keys matching this glob pattern (`~*` = all keys) |
| `&pattern` | allow pub/sub channels matching this pattern |
| `+command` | allow a command |
| `-command` | deny a command |
| `+@category` | allow a command category (`@read`, `@write`, `@admin`, `@dangerous`, …) |
| `-@all` | deny everything (good baseline; then `+` what you need) |
| `allcommands` | shortcut for `+@all` |
| `allkeys` | shortcut for `~*` |
| `resetkeys` / `resetchannels` / `reset` | wipe accumulated rules |

A safe least-privilege user looks like:

```
ACL SETUSER worker on >worker-secret resetkeys ~jobs:* ~processing:* -@all +@read +@write +brpop +lmove
```

This user can only touch `jobs:*` and `processing:*` keys, can read and write, and can use the two specific blocking commands the worker needs — nothing else.

#### Persisting ACLs

`ACL SETUSER` only updates the in-memory ACL list. To persist:

- `ACL SAVE` — write the current ACLs to the `aclfile` configured in `redis.conf` (requires `aclfile /etc/redis/users.acl` to be set; the file lives outside `redis.conf` so it can have stricter permissions)
- without an ACL file, ACLs live only in `redis.conf` directives and are lost on restart unless you `CONFIG REWRITE`

### Layer 3 — dangerous commands

Some commands are dangerous even for authenticated users. Production deployments often disable or rename them:

- `FLUSHALL`, `FLUSHDB` — wipe the database
- `KEYS` — blocks the server
- `CONFIG` — can change `dir`, `dbfilename`, etc. (see incident pattern above)
- `DEBUG` — can stall the server (`DEBUG SLEEP`) or crash it
- `SHUTDOWN` — stops Redis
- `SCRIPT`, `EVAL` — can run arbitrary Lua
- `MODULE LOAD` — can load arbitrary native code

Two ways to neutralize:

1. **ACL deny** (preferred): `ACL SETUSER default -@dangerous -flushall -flushdb -config -debug -shutdown`
2. **Rename via redis.conf**: `rename-command FLUSHALL "FLUSHALL_a8f3e2"` — the command still exists but only callers who know the random name can use it. Set to empty string to disable entirely: `rename-command CONFIG ""`

### Layer 4 — TLS

Redis 6+ ships with built-in TLS support (compiled in by default in the official images). Enable with:

```
tls-port 6380
port 0                                     # disable plaintext entirely
tls-cert-file /etc/redis/tls/redis.crt
tls-key-file /etc/redis/tls/redis.key
tls-ca-cert-file /etc/redis/tls/ca.crt
tls-auth-clients yes                       # require client cert
```

Then connect with:

```bash
redis-cli --tls --cert client.crt --key client.key --cacert ca.crt -h redis.internal -p 6380
```

For development on a private network, TLS is overkill; for anything crossing a network you don't control, it is non-negotiable.

## Live coding

### Set a password and re-authenticate

```bash
docker exec -it redis-katas-redis redis-cli

127.0.0.1:6379> CONFIG SET requirepass "kata17-secret"
OK
127.0.0.1:6379> PING
(error) NOAUTH Authentication required.
127.0.0.1:6379> AUTH kata17-secret
OK
127.0.0.1:6379> PING
PONG
127.0.0.1:6379> CONFIG SET requirepass ""
OK
```

> The setting is in-memory. Restart the container and the password disappears unless you persist it (`CONFIG REWRITE` or bake it into a mounted `redis.conf`).

### Create a least-privilege ACL user

```bash
docker exec -it redis-katas-redis redis-cli

127.0.0.1:6379> ACL SETUSER worker on >worker-secret resetkeys ~jobs:* -@all +@read +@write +brpop
OK
127.0.0.1:6379> ACL LIST
1) "user default on nopass ~* &* +@all"
2) "user worker on #... ~jobs:* resetchannels -@all +@read +@write +brpop"
127.0.0.1:6379> AUTH worker worker-secret
OK
127.0.0.1:6379> SET jobs:queue:1 "ok"
OK
127.0.0.1:6379> SET other:key "no"
(error) NOPERM No permissions to access a key
127.0.0.1:6379> FLUSHDB
(error) NOPERM No permissions to run the 'flushdb' command
127.0.0.1:6379> AUTH default ""
OK
127.0.0.1:6379> ACL DELUSER worker
(integer) 1
```

Both the key restriction (`~jobs:*`) and the command denial (`-@all` then re-allow only `@read`/`@write`/`brpop`) are enforced before the command runs.

### Elixir

```elixir
RedisKatas.Security.acl_list()
RedisKatas.Security.acl_whoami()
RedisKatas.Security.protected_mode()
RedisKatas.Security.set_password("kata17-secret")
RedisKatas.Security.clear_password()
RedisKatas.Security.acl_setuser("worker", ["on", ">worker-secret", "resetkeys", "~jobs:*", "-@all", "+@read", "+@write"])
RedisKatas.Security.acl_deluser("worker")
```

### Node.js

In a Node REPL (`node --import tsx --input-type=module` from `nodejs/redis-katas/`):

```ts
import * as security from "./src/security.js";
await security.aclList();
await security.aclWhoami();
await security.protectedMode();
await security.setPassword("kata17-secret");
await security.clearPassword();
await security.aclSetUser("worker", "on", ">worker-secret", "resetkeys", "~jobs:*", "-@all", "+@read", "+@write");
await security.aclDelUser("worker");
```

### Python

```python
from src import security

security.acl_list()
security.acl_whoami()
security.protected_mode()
security.set_password("kata17-secret")
security.clear_password()
security.acl_setuser("worker", "on", ">worker-secret", "resetkeys", "~jobs:*", "-@all", "+@read", "+@write")
security.acl_deluser("worker")
```

### Verify protected-mode behavior

```bash
docker exec -it redis-katas-redis redis-cli CONFIG GET protected-mode
# 1) "protected-mode"
# 2) "yes"
```

Leave this on. The error message it produces when triggered is itself a clue ("Connections from outside loopback rejected because protected-mode is on, no bind, no requirepass") — friendlier than silently exposing the server.

## Validation

- the unauthenticated client is rejected after `requirepass` is set
- the `worker` user can read and write `jobs:*` keys but is denied on other keys and on `FLUSHDB`
- restarting the container loses these settings (proves you must persist them)

## Failure modes and tradeoffs

- **`requirepass` lives in memory** — `CONFIG SET requirepass` is not durable across restarts unless you also `CONFIG REWRITE` (which requires the server to know its config file path) or mount a custom `redis.conf`
- **The `default` user starts as `nopass on ~* &* +@all`** — explicitly disable it (`ACL SETUSER default off`) or remove its passwordless flag (`ACL SETUSER default resetpass`) once you have other users
- **ACLs are not encrypted on the wire** — without TLS, anyone sniffing the network sees passwords during `AUTH`
- **`MULTI`/`EXEC` and Lua scripts** are checked against ACL permissions for each command they touch — a transaction containing a denied command fails at queue time, not execution
- **Renaming dangerous commands** breaks any tool that calls them by name (including monitoring agents and your own clients) — coordinate before deploying
- **`MODULE LOAD` is the most dangerous command in Redis** because modules run native code in the server process. Always `ACL SETUSER default -module` in production
- ACL changes do not interrupt **already-connected clients**; they keep their existing permissions until they reconnect or `AUTH` again. Use `CLIENT KILL USER username` to force reconnect after a permission change

## Stretch goal

Mount a custom `redis.conf` into the Redis container that sets `requirepass`, defines an `aclfile`, and disables `MODULE LOAD`. Verify the settings survive a `docker compose restart redis`.

---

[← Capstone Scenarios](16-capstone-scenarios.md) | [Next: Client-Side Caching →](18-client-side-caching.md)
