# Exercise 14: Clustering and Sharding

## Objective

Learn how Redis distributes data across multiple nodes and what this changes for clients.

## Prerequisites

- you understand key design and single-node access patterns
- you can run cluster-aware Redis services in Docker

## Technical explanation

This kata should cover:

- hash slots
- cluster-aware routing
- re-sharding concepts
- multi-key limitations across slots
- designing keys for locality

## Live coding

Create a `RedisKatas.Cluster` exercise that:

1. inspects how keys map to slots
2. demonstrates a cluster-aware command path
3. shows a multi-key limitation
4. documents how to design around it

## Validation

- slot behavior is visible
- the exercise explains why some key combinations fail
- the client requirements are clearly documented

## Failure modes and tradeoffs

- cluster scaling changes which commands stay convenient
- key design matters more when locality affects correctness
- topology changes can surprise naive clients

## Stretch goal

Add a small example using hash tags to keep related keys together.
