import { redis } from "./redis.js";

export async function aclList(): Promise<string[]> {
  return redis.call("ACL", "LIST") as Promise<string[]>;
}

export async function aclWhoami(): Promise<string> {
  return redis.call("ACL", "WHOAMI") as Promise<string>;
}

export async function protectedMode(): Promise<string[]> {
  return redis.config("GET", "protected-mode") as unknown as Promise<string[]>;
}

export async function setPassword(password: string): Promise<string> {
  return redis.config("SET", "requirepass", password) as unknown as Promise<string>;
}

export async function clearPassword(): Promise<string> {
  return redis.config("SET", "requirepass", "") as unknown as Promise<string>;
}

export async function aclSetUser(username: string, ...rules: string[]): Promise<string> {
  return redis.call("ACL", "SETUSER", username, ...rules) as Promise<string>;
}

export async function aclDelUser(username: string): Promise<number> {
  return redis.call("ACL", "DELUSER", username) as Promise<number>;
}
