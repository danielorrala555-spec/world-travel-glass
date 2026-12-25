-- OPCIONAL: ejecutar una sola vez en Supabase (SQL Editor) para poder cambiar el tema desde el panel.
-- Después aparecerá el campo "tema" en Configuración general.
alter table public.configuracion add column if not exists tema text default 'pino';
