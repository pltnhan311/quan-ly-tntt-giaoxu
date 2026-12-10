import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.86.0';

// Soft delete / restore of a staff account.
//   active = false (default): hide the catechist and ban the login. Nothing is deleted.
//   active = true: restore the catechist and lift the ban.

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const BAN_FOREVER = '876000h'; // about 100 years

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  );

  try {
    if (req.method !== 'POST') {
      throw new HttpError(405, 'Method not allowed');
    }

    // --- Only a logged-in, active admin may do this ---
    const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '').trim();
    if (!token) throw new HttpError(401, 'Missing authorization');

    const { data: caller, error: callerError } = await supabase.auth.getUser(token);
    if (callerError || !caller?.user) throw new HttpError(401, 'Invalid or expired session');

    const { data: isAdmin, error: adminError } = await supabase.rpc('has_role', {
      _user_id: caller.user.id,
      _role: 'admin',
    });
    if (adminError) {
      console.error('Role lookup error:', adminError);
      throw new HttpError(500, 'Could not verify permissions');
    }
    if (!isAdmin) throw new HttpError(403, 'Only admins can do this');

    // --- Validate input ---
    let body: Record<string, unknown>;
    try {
      body = await req.json();
    } catch {
      throw new HttpError(400, 'Invalid JSON body');
    }

    const userId = typeof body.user_id === 'string' ? body.user_id : '';
    if (!UUID_PATTERN.test(userId)) throw new HttpError(400, 'Invalid user_id');
    const active = body.active === true;

    if (!active) {
      if (userId === caller.user.id) {
        throw new HttpError(400, 'You cannot deactivate your own account');
      }

      // Never remove the last remaining active admin.
      const { data: adminRoles, error: adminsError } = await supabase
        .from('user_roles')
        .select('user_id')
        .eq('role', 'admin')
        .neq('user_id', userId);
      if (adminsError) throw new HttpError(500, 'Could not check admins');

      let otherActiveAdmins = 0;
      for (const row of adminRoles ?? []) {
        const { data: stillActive } = await supabase.rpc('has_role', {
          _user_id: row.user_id,
          _role: 'admin',
        });
        if (stillActive) otherActiveAdmins++;
      }
      const { data: targetIsAdmin } = await supabase
        .from('user_roles')
        .select('id')
        .eq('user_id', userId)
        .eq('role', 'admin')
        .limit(1)
        .maybeSingle();
      if (targetIsAdmin && otherActiveAdmins === 0) {
        throw new HttpError(400, 'Cannot deactivate the last active admin');
      }
    }

    // --- Apply ---
    const { data: updated, error: updateError } = await supabase
      .from('catechists')
      .update({ is_active: active })
      .eq('user_id', userId)
      .select('id');
    if (updateError) {
      console.error('Catechist update error:', updateError);
      throw new HttpError(400, updateError.message);
    }
    if (!updated || updated.length === 0) {
      throw new HttpError(404, 'User not found');
    }

    const { error: banError } = await supabase.auth.admin.updateUserById(userId, {
      ban_duration: active ? 'none' : BAN_FOREVER,
    });
    if (banError) {
      console.error('Ban update error:', banError);
      // Undo the catechist change so the two stay consistent.
      await supabase.from('catechists').update({ is_active: !active }).eq('user_id', userId);
      throw new HttpError(500, 'Could not update the login');
    }

    return jsonResponse({ success: true, user_id: userId, is_active: active });
  } catch (error) {
    const status = error instanceof HttpError ? error.status : 500;
    const message = error instanceof HttpError ? error.message : 'Internal error';
    if (!(error instanceof HttpError)) console.error('Error in deactivate-user:', error);
    return jsonResponse({ error: message }, status);
  }
});
