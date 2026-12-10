---
id: ADR-0003
category: component
title: Relational Database
status: accepted
superseded_by: null
component_id: comp_relational_database
responsibility: Primary datastore for application data; runs on PostgreSQL on AWS.
kind: managed_service
split_reason: A backing datastore the owner named; holds confidential business data.
rule: Application data is stored in PostgreSQL, written only by the Web API.
evidence:
- type: human
  ref: 'Datastore(s): PostgreSQL'
basis: stated
draft_key: components|relational database
---

## Context

Kept separate because A backing datastore the owner named; holds confidential business data.

Grounded in the person's words ("Datastore(s): PostgreSQL").

## Decision

**Rule.** Application data is stored in PostgreSQL, written only by the Web API.

Primary datastore for application data; runs on PostgreSQL on AWS.

## Alternatives considered

The draft recorded none for this component.

## Consequences

The draft recorded none for this component.

## Revisit when

The reason it is kept separate no longer holds (A backing datastore the owner named; holds confidential business data).

## Evidence

Basis: stated.
- human: Datastore(s): PostgreSQL
