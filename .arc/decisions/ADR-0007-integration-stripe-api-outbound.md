---
id: ADR-0007
category: integration_surface
title: 'Integration: Stripe API (outbound)'
status: accepted
superseded_by: null
component_id: comp_web_api
rule: Payments go through Stripe, called outbound from the Web API.
evidence:
- type: human
  ref: 'Integrations: Stripe'
basis: stated
draft_key: integration_surface|stripe api|web api
---

## Context

Grounded in the person's words ("Integrations: Stripe").

## Decision

**Rule.** Payments go through Stripe, called outbound from the Web API.

Stripe API (outbound)

Applies to Web API.

## Revisit when

The external system or the way this system talks to it changes.

## Evidence

Basis: stated.
- human: Integrations: Stripe
