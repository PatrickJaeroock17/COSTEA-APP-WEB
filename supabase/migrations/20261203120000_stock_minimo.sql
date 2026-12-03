-- Costea · Feria: stock mínimo por insumo, en su unidad base. 0 = sin mínimo definido.
alter table public.materials
  add column stock_minimo numeric not null default 0 check (stock_minimo >= 0);
