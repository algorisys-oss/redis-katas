# Exercise 14: Clustering and Sharding

## Objective

Learn how Redis scales beyond a single node and what cluster-aware clients must handle.

## Technical explanation

This kata should cover:

- hash slots
- sharding
- cluster-aware routing
- multi-key limitations
- data locality concerns

## Live coding

Connect to a Redis Cluster and:

1. inspect slot placement
2. route commands correctly
3. observe multi-key limitations across slots

## Validation

- commands reach the right node
- cluster behavior is observable
- limitations are explained in practical terms

## Stretch goal

Add a design note on structuring keys for better locality.

## Notes

Status: placeholder kata to be expanded.
