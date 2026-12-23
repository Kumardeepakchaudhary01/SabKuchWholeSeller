-- Applied by CI or local setup as the PostgreSQL superuser after the empty database exists.

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sabkuch_migrator') THEN
    CREATE ROLE sabkuch_migrator LOGIN PASSWORD 'local_dev_only_change_me' NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sabkuch_api') THEN
    CREATE ROLE sabkuch_api LOGIN PASSWORD 'local_dev_only_change_me' NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sabkuch_worker') THEN
    CREATE ROLE sabkuch_worker LOGIN PASSWORD 'local_dev_only_change_me' NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS;
  END IF;
END
$$;

GRANT CONNECT ON DATABASE sabkuch TO sabkuch_migrator, sabkuch_api, sabkuch_worker;
GRANT CREATE ON DATABASE sabkuch TO sabkuch_migrator;
GRANT CREATE, USAGE ON SCHEMA public TO sabkuch_migrator;
ALTER ROLE sabkuch_migrator SET search_path TO public, platform;
ALTER ROLE sabkuch_api SET search_path TO public, platform;
ALTER ROLE sabkuch_worker SET search_path TO public, platform;
