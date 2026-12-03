-- Fotos del personal: ruta en la tabla y bucket privado (son fotos de personas).
-- Ruta de cada archivo: <restaurant_id>/<employee_id>-<marca de tiempo>.webp

alter table public.employees
  add column photo_path text check (char_length(photo_path) <= 300);

-- Límite de 1 MB; la app achica la foto antes de subirla.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('employee-photos', 'employee-photos', false, 1048576, array['image/webp', 'image/jpeg', 'image/png']);

create policy "fotos personal: ver miembros" on storage.objects for select to authenticated
  using (bucket_id = 'employee-photos' and public.is_member(((storage.foldername(name))[1])::uuid));

create policy "fotos personal: subir editores" on storage.objects for insert to authenticated
  with check (bucket_id = 'employee-photos' and public.can_edit(((storage.foldername(name))[1])::uuid));

create policy "fotos personal: cambiar editores" on storage.objects for update to authenticated
  using (bucket_id = 'employee-photos' and public.can_edit(((storage.foldername(name))[1])::uuid));

create policy "fotos personal: borrar editores" on storage.objects for delete to authenticated
  using (bucket_id = 'employee-photos' and public.can_edit(((storage.foldername(name))[1])::uuid));
