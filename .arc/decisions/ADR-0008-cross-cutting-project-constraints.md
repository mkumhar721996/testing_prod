---
id: ADR-0008
category: cross_cutting
title: 'Cross-cutting: Project constraints'
status: accepted
superseded_by: null
component_id: null
rule: Pipelines run on Jenkins and each change passes unit, integration and end-to-end
  tests.
decision: 'No authentication yet (stated by the owner).

  Expected scale: under 1,000 users.

  Data is confidential business data.

  CI/CD on Jenkins; monorepo.

  Tests: unit, integration and end-to-end.

  Data residency: UK only (eu-west-2); US residency dropped by the owner.'
evidence:
- type: human
  ref: 'Accepted: UK region only (eu-west-2); drop US residency'
basis: stated
draft_key: cross_cutting_concerns|project constraints
---

## Context

Grounded in the person's words ("Accepted: UK region only (eu-west-2); drop US residency").

## Decision

**Rule.** Pipelines run on Jenkins and each change passes unit, integration and end-to-end tests.

No authentication yet (stated by the owner).
Expected scale: under 1,000 users.
Data is confidential business data.
CI/CD on Jenkins; monorepo.
Tests: unit, integration and end-to-end.
Data residency: UK only (eu-west-2); US residency dropped by the owner.

## Revisit when

What this decision rests on, named under Evidence, changes.

## Evidence

Basis: stated.
- human: Accepted: UK region only (eu-west-2); drop US residency
