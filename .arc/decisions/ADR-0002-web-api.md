---
id: ADR-0002
category: component
title: Web API
status: accepted
superseded_by: null
component_id: comp_web_api
responsibility: REST API holding the business logic and the only writer of the database;
  TypeScript, containerised as its own service separate from the Next.js app.
kind: api_service
split_reason: Separate deployable server runtime, confirmed by the owner, serving
  REST to the UI and calling Stripe.
talks_to:
- component_id: comp_relational_database
  interaction: sync
  evidence: 'Datastore(s): PostgreSQL'
- component_id: comp_stripe_api
  interaction: sync
  evidence: 'Integrations: Stripe'
rule: All business logic and database access live in the Web API, exposed as REST.
evidence:
- type: human
  ref: 'Accepted: Separate API service (as drafted)'
basis: stated
draft_key: components|web api
---

## Context

Kept separate because Separate deployable server runtime, confirmed by the owner, serving REST to the UI and calling Stripe.

Grounded in the person's words ("Accepted: Separate API service (as drafted)").

## Decision

**Rule.** All business logic and database access live in the Web API, exposed as REST.

REST API holding the business logic and the only writer of the database; TypeScript, containerised as its own service separate from the Next.js app.

## Talks to

- **Relational Database** (sync) — Datastore(s): PostgreSQL
- **Stripe API** (sync) — Integrations: Stripe

## Alternatives considered

The draft recorded none for this component.

## Consequences

The draft recorded none for this component.

## Revisit when

The reason it is kept separate no longer holds (Separate deployable server runtime, confirmed by the owner, serving REST to the UI and calling Stripe).

## Evidence

Basis: stated.
- human: Accepted: Separate API service (as drafted)
