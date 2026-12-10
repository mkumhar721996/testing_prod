---
id: ADR-0004
category: component
title: Stripe API
status: accepted
superseded_by: null
component_id: comp_stripe_api
responsibility: Payment provider hosted by Stripe; the project only calls it.
kind: managed_service
split_reason: A provider hosts it; the project neither builds nor runs it.
rule: Stripe is called only from the Web API.
evidence:
- type: human
  ref: 'Integrations: Stripe'
basis: stated
draft_key: components|stripe api
---

## Context

Kept separate because A provider hosts it; the project neither builds nor runs it.

Grounded in the person's words ("Integrations: Stripe").

## Decision

**Rule.** Stripe is called only from the Web API.

Payment provider hosted by Stripe; the project only calls it.

## Alternatives considered

The draft recorded none for this component.

## Consequences

The draft recorded none for this component.

## Revisit when

The reason it is kept separate no longer holds (A provider hosts it; the project neither builds nor runs it).

## Evidence

Basis: stated.
- human: Integrations: Stripe
