// pti-ack : accuse de reception depuis le lien SMS (sans session).
// Jeton unique imprevisible, expirant (24 h), lie a un seul envoi.
// Aucun effet au simple chargement du lien : la page exige un clic explicite.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

Deno.serve(async (req) => {
  try {
    const { token } = await req.json();
    if (!token || typeof token !== 'string' || token.length < 20 || token.length > 80) {
      return new Response(JSON.stringify({ error: 'invalide' }), { status: 400 });
    }
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const now = new Date().toISOString();
    const { data: al } = await admin.from('pti_alertes').select('id, pris_en_charge_le, token_expire_le').eq('token', token).maybeSingle();
    if (!al) return new Response(JSON.stringify({ error: 'introuvable' }), { status: 404 });
    if (al.pris_en_charge_le) return new Response(JSON.stringify({ ok: true, deja: al.pris_en_charge_le }));
    if (al.token_expire_le && al.token_expire_le < now) return new Response(JSON.stringify({ error: 'expire' }), { status: 410 });
    await admin.from('pti_alertes').update({ statut: 'pris_en_charge', pris_en_charge_le: now }).eq('id', al.id);
    return new Response(JSON.stringify({ ok: true, at: now }));
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), { status: 500 });
  }
});
