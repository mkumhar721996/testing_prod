CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS departments (
  id   integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL UNIQUE
);

INSERT INTO departments (name) VALUES
  ('Customer support'), ('Engineering'), ('Finance'), ('People')
ON CONFLICT (name) DO NOTHING;

CREATE SEQUENCE IF NOT EXISTS employee_number_seq;

CREATE TABLE IF NOT EXISTS employees (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_number integer NOT NULL UNIQUE DEFAULT nextval('employee_number_seq'),
  name            text NOT NULL,
  work_email      text NOT NULL,
  work_phone      text,
  job_title       text NOT NULL,
  department_id   integer NOT NULL REFERENCES departments (id),
  -- Nullable only so the seeded root employee can exist; the API requires it on create.
  manager_id      uuid REFERENCES employees (id),
  start_date      date NOT NULL,
  status          text NOT NULL DEFAULT 'Active',
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  updated_by      text
);

CREATE UNIQUE INDEX IF NOT EXISTS employees_work_email_lower_idx ON employees (lower(work_email));
