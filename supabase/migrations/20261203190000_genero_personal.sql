-- Género del trabajador: solo elige la versión de su avatar ilustrado. Opcional.
alter table public.employees
  add column gender text check (gender in ('hombre', 'mujer'));
