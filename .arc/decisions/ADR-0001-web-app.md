---
id: ADR-0001
category: component
title: Web App
status: accepted
superseded_by: null
component_id: comp_web_app
responsibility: Browser UI of the web application, built with Next.js and React in
  TypeScript; calls the Web API over REST.
kind: web_ui
split_reason: A browser client is a different runtime from the API.
talks_to:
- component_id: comp_web_api
  interaction: sync
  evidence: 'API style: REST'
rule: The Web App reaches data only through the Web API, never the database directly.
evidence:
- type: human
  ref: want to build web application; TypeScript; React; Next.js
basis: stated
draft_key: components|web app
---

## Context

Kept separate because A browser client is a different runtime from the API.

Grounded in the person's words ("want to build web application; TypeScript; React; Next.js").

## Decision

**Rule.** The Web App reaches data only through the Web API, never the database directly.

Browser UI of the web application, built with Next.js and React in TypeScript; calls the Web API over REST.

## Talks to

- **Web API** (sync) — API style: REST

## Alternatives considered

The draft recorded none for this component.

## Consequences

The draft recorded none for this component.

## Revisit when

The reason it is kept separate no longer holds (A browser client is a different runtime from the API).

## Evidence

Basis: stated.
- human: want to build web application; TypeScript; React; Next.js
