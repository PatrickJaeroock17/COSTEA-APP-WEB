// Fotos del personal: solo los miembros ven y solo owner/editor escriben en la carpeta de su restaurante.
import { beforeAll, describe, expect, it } from "vitest";
import { createDb, uid } from "./db";

const A = uid(121);
const B = uid(122);
let t: Awaited<ReturnType<typeof createDb>>;
let ra: string;

const upload = "insert into storage.objects (bucket_id, name) values ('employee-photos', $1)";

beforeAll(async () => {
  t = await createDb();
  await t.signUp(A, { name: "Ana", restaurant: "El Puerto" });
  await t.signUp(B, { name: "Beto", restaurant: "Otro" });
  [{ id: ra }] = await t.as<{ id: string }>(A, "select id from restaurants");
}, 60_000);

describe("bucket employee-photos", () => {
  it("es privado y limitado a 1 MB", async () => {
    const { rows } = await t.db.query("select public, file_size_limit::int as limite from storage.buckets where id = 'employee-photos'");
    expect(rows).toEqual([{ public: false, limite: 1048576 }]);
  });

  it("el dueño sube y ve; otro restaurante no ve, no sube ni borra", async () => {
    await t.as(A, upload, [`${ra}/1-1.webp`]);
    expect(await t.as(A, "select name from storage.objects")).toHaveLength(1);
    expect(await t.as(B, "select name from storage.objects")).toHaveLength(0);
    expect((await t.fails(B, upload, [`${ra}/2-1.webp`]))?.code).toBe("42501");
    await t.as(B, "delete from storage.objects");
    expect(await t.as(A, "select name from storage.objects")).toHaveLength(1);
  });

  it("rechaza una carpeta que no es un restaurante", async () => {
    expect(await t.fails(A, upload, ["otra/1.webp"])).not.toBeNull();
  });
});
