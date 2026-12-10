-- Costea · Costeo ABC (versión mínima): un gasto puede repartirse según los minutos que cada plato
-- dedica a una actividad de su receta (recipe_work.operations).
--   · Nueva base 'activity'; la columna `activity` es obligatoria con esa base y nula con las demás.
--   · La actividad es texto libre: el motor la compara sin mayúsculas, tildes ni espacios sobrantes.
--   · Aditiva: ningún gasto existente cambia.

alter table public.cost_concepts
  add column activity text,
  drop constraint cost_concepts_basis_ck,
  add constraint cost_concepts_basis_ck check (basis in ('equivalent', 'mod', 'sales', 'activity')),
  add constraint cost_concepts_activity_ck check (
    case
      when basis = 'activity' then activity is not null and char_length(btrim(activity)) between 1 and 180
      else activity is null
    end
  );
