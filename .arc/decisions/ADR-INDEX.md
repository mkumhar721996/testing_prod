# ADR Index

One line per decision — the rule, not the reasoning. Read the full ADR (`.arc/decisions/ADR-NNNN-*.md`) for context and rationale.

## Accepted — binding rules

| ADR | Category | Status | Rule |
|---|---|---|---|
| ADR-0001 | component | accepted | The Web App reaches data only through the Web API, never the database directly. |
| ADR-0002 | component | accepted | All business logic and database access live in the Web API, exposed as REST. |
| ADR-0003 | component | accepted | Application data is stored in PostgreSQL, written only by the Web API. |
| ADR-0004 | component | accepted | Stripe is called only from the Web API. |
| ADR-0005 | nfr | accepted | The main user journey is available at least 99.5% of each month. |
| ADR-0006 | deployment_target | accepted | Every deployable runs as a container on AWS in eu-west-2, in Dev and Stage environments, and data stays in the UK region. |
| ADR-0007 | integration_surface | accepted | Payments go through Stripe, called outbound from the Web API. |
| ADR-0008 | cross_cutting | accepted | Pipelines run on Jenkins and each change passes unit, integration and end-to-end tests. |
