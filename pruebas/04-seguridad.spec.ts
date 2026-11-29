// Seguridad de la base de datos (sin navegador): lo que un usuario NO debe poder hacer
// aunque se salte la app. Usa las llaves públicas de .env.local.
import { expect, test } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { CLAVE, correoPrueba } from "./ayudantes";

const URL_SB = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const LLAVE = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

async function usuario(quien: string): Promise<[SupabaseClient, string]> {
  const sb = createClient(URL_SB, LLAVE, { auth: { persistSession: false } });
  const { data, error } = await sb.auth.signUp({ email: correoPrueba(quien), password: CLAVE });
  if (error) throw error;
  return [sb, data.user!.id];
}

test.describe("reglas de seguridad", () => {
  test.skip(!URL_SB || !LLAVE, "Faltan las variables de Supabase en .env.local");

  test("un jugador no puede subirse de nivel ni ver hojas ajenas", async () => {
    const [a] = await usuario("seg.a");
    const [b] = await usuario("seg.b");
    const creado = await a.from("characters").insert({ name: "Tramposo", level: 10, experience: 99999 }).select("id, level, experience").single();
    expect(creado.data).toMatchObject({ level: 1, experience: 0 });
    const subir = await a.from("characters").update({ level: 5 }).eq("id", creado.data!.id);
    expect(subir.error?.message).toContain("Solo el DM");
    const ajena = await b.from("characters").select("id").eq("id", creado.data!.id);
    expect(ajena.data).toEqual([]);
  });

  test("solo el DM da XP, y el nivel sigue la tabla oficial", async () => {
    const [dm] = await usuario("seg.dm");
    const [j, jId] = await usuario("seg.j");
    const sala = (await dm.rpc("create_campaign", { p_name: "Seguridad" })).data;
    await j.rpc("join_campaign", { p_code: sala.code });
    const pj = (await j.from("characters").insert({ name: "Novata" }).select("id").single()).data!;
    await j.from("campaign_members").update({ character_id: pj.id }).eq("campaign_id", sala.id).eq("user_id", jId);

    const trampa = await j.rpc("dm_dar_xp", { p_campaign: sala.id, p_character: pj.id, p_xp: 5000 });
    expect(trampa.error).toBeTruthy();
    const ok = await dm.rpc("dm_dar_xp", { p_campaign: sala.id, p_character: pj.id, p_xp: 350 });
    expect(ok.data?.[0]).toMatchObject({ nivel: 2, experiencia: 350 });
    // El DM ve la hoja pero no la puede cambiar.
    expect((await dm.from("characters").select("id").eq("id", pj.id)).data).toHaveLength(1);
    expect((await dm.from("characters").update({ hp_current: 1 }).eq("id", pj.id).select("id")).data).toEqual([]);
    await dm.from("campaigns").delete().eq("id", sala.id);
  });

  test("nadie de fuera lee ni escribe en una sala", async () => {
    const [dm, dmId] = await usuario("seg.dm2");
    const [fuera, fueraId] = await usuario("seg.fuera");
    const sala = (await dm.rpc("create_campaign", { p_name: "Privada" })).data;
    await dm.from("messages").insert({ campaign_id: sala.id, user_id: dmId, author_name: "DM", body: "secreto" });
    expect((await fuera.from("messages").select("id").eq("campaign_id", sala.id)).data).toEqual([]);
    expect((await fuera.from("messages").insert({ campaign_id: sala.id, user_id: fueraId, author_name: "X", body: "hola" })).error).toBeTruthy();
    expect((await fuera.from("rolls").insert({ campaign_id: sala.id, user_id: fueraId, character_name: "X", label: "x", detail: "", total: 1 })).error).toBeTruthy();
    await dm.from("campaigns").delete().eq("id", sala.id);
  });
});
