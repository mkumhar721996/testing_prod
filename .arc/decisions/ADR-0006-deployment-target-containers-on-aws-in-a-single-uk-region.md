---
id: ADR-0006
category: deployment_target
title: 'Deployment target: Containers on AWS in a single UK region (eu-west-2)'
status: accepted
superseded_by: null
component_id: null
rule: Every deployable runs as a container on AWS in eu-west-2, in Dev and Stage environments,
  and data stays in the UK region.
decision: Containers on AWS in a single UK region (eu-west-2), with Dev and Stage
  environments.
evidence:
- type: human
  ref: 'Accepted: UK region only (eu-west-2); drop US residency'
basis: stated
draft_key: deployment_target|
---

## Context

Grounded in the person's words ("Accepted: UK region only (eu-west-2); drop US residency").

## Decision

**Rule.** Every deployable runs as a container on AWS in eu-west-2, in Dev and Stage environments, and data stays in the UK region.

Containers on AWS in a single UK region (eu-west-2), with Dev and Stage environments.

## Revisit when

The deployment target or its hosting constraints change.

## Evidence

Basis: stated.
- human: Accepted: UK region only (eu-west-2); drop US residency
