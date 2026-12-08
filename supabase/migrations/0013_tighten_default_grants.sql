-- Supabase gives anon and authenticated every table privilege by default,
-- including TRUNCATE, REFERENCES and TRIGGER on every public table. PostgREST
-- never uses them and RLS doesn't cover TRUNCATE, so they are a standing risk
-- for no benefit. Take them away, now and for tables made later.
-- (Roadmap section 4, P3; 2026-12-08.)

revoke truncate, references, trigger on all tables in schema public from anon, authenticated;

alter default privileges in schema public
  revoke truncate, references, trigger on tables from anon, authenticated;
