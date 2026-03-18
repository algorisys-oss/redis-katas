# Exercise 10: Locks and Coordination

## Objective

Build a Redis-backed lock for coordination in a single Redis deployment.

## Prerequisites

- you understand TTLs and atomic commands
- you understand why concurrent work can conflict

## Technical explanation

This kata should cover:

- `SET NX EX`
- unique lock ownership tokens
- why unlocks must check ownership
- lease duration and expiration
- the limits of a simple lock

## Live coding

Create a `RedisKatas.Lock` module that:

1. acquires a lock with a unique token
2. runs a protected function
3. releases the lock only when the token still matches

## Validation

- only one caller acquires the lock at a time
- a stale owner cannot release another caller's lock
- tests cover success, contention, and expiration

## Failure modes and tradeoffs

- a lease can expire while work is still running
- process pauses can create false confidence
- a lock is coordination, not proof of correctness

## Stretch goal

Add lock renewal and discuss the new failure cases it introduces.
