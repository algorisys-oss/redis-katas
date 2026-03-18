# Exercise 12: Reliability Under Failure

## Objective

Make failure handling a first-class part of the Redis learning path.

## Prerequisites

- you understand retries and stateful workflows
- you are comfortable simulating failure conditions

## Technical explanation

This kata should cover:

- process crashes
- network interruptions
- retries
- idempotency
- duplicate work and recovery behavior

## Live coding

Create a `RedisKatas.Reliability` exercise that:

1. starts a workflow
2. fails partway through
3. retries safely or demonstrates why it cannot
4. records what state must be checked before retrying

## Validation

- failures are simulated intentionally
- retry behavior is observable
- the exercise teaches when idempotency keys are necessary

## Failure modes and tradeoffs

- retries can make side effects worse without safeguards
- exactly-once thinking often hides real system behavior
- failure testing needs to be deliberate, not accidental

## Stretch goal

Add an idempotency-key flow and show how it reduces duplicate work.
