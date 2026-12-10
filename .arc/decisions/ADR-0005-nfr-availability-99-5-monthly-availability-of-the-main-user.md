---
id: ADR-0005
category: nfr
title: "NFR: Availability \u2014 99.5% monthly availability of the main user journey\
  \ under under 1,000 users"
status: accepted
superseded_by: null
dimension: Availability
metric: Successful user journeys (sign-in-free page load and API call) over a month
threshold: 99.5% monthly availability of the main user journey under under 1,000 users
component_id: null
needs_dedicated_tracking: true
rule: The main user journey is available at least 99.5% of each month.
evidence:
- type: human
  ref: 'Availability target: 99.5%; scale under 1,000 users'
basis: stated
draft_key: nfrs|availability|
---

## Context

Grounded in the person's words ("Availability target: 99.5%; scale under 1,000 users").

## Decision

**Rule.** The main user journey is available at least 99.5% of each month.

Successful user journeys (sign-in-free page load and API call) over a month: 99.5% monthly availability of the main user journey under under 1,000 users

## Revisit when

The requirement or its threshold changes.

## Evidence

Basis: stated.
- human: Availability target: 99.5%; scale under 1,000 users
