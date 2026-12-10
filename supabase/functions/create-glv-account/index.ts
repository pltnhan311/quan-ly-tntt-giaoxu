import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.86.0';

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

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const optionalText = (value: unknown, field: string, max: number): string | null => {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string' || value.length > max) {
    throw new HttpError(400, `Invalid ${field}`);
  }
  return value.trim() || null;
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  let createdUserId: string | null = null;
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const supabase = createClient(supabaseUrl, supabaseServiceKey);

  try {
    if (req.method !== 'POST') {
      throw new HttpError(405, 'Method not allowed');
    }

    // --- Only a logged-in admin may create accounts ---
    const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '').trim();
    if (!token) {
      throw new HttpError(401, 'Missing authorization');
    }

    // The public anon key is not a user token, so getUser() rejects it.
    const { data: caller, error: callerError } = await supabase.auth.getUser(token);
    if (callerError || !caller?.user) {
      throw new HttpError(401, 'Invalid or expired session');
    }

    const { data: adminRole, error: roleLookupError } = await supabase
      .from('user_roles')
      .select('id')
      .eq('user_id', caller.user.id)
      .eq('role', 'admin')
      .limit(1)
      .maybeSingle();

    if (roleLookupError) {
      console.error('Role lookup error:', roleLookupError);
      throw new HttpError(500, 'Could not verify permissions');
    }
    if (!adminRole) {
      throw new HttpError(403, 'Only admins can create accounts');
    }

    // --- Validate input ---
    let body: Record<string, unknown>;
    try {
      body = await req.json();
    } catch {
      throw new HttpError(400, 'Invalid JSON body');
    }

    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!name || name.length > 200) throw new HttpError(400, 'Invalid name');
    if (!email || email.length > 254 || !EMAIL_PATTERN.test(email)) {
      throw new HttpError(400, 'Invalid email');
    }
    if (password.length < 6 || password.length > 72) {
      throw new HttpError(400, 'Password must be 6-72 characters');
    }

    const phone = optionalText(body.phone, 'phone', 30);
    const baptismName = optionalText(body.baptism_name, 'baptism_name', 100);
    const address = optionalText(body.address, 'address', 500);

    // --- Create the account ---
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { name },
    });

    if (authError) {
      console.error('Auth creation error:', authError);
      throw new HttpError(400, authError.message);
    }
    createdUserId = authData.user.id;

    const { data: catechist, error: catechistError } = await supabase
      .from('catechists')
      .insert({
        user_id: createdUserId,
        name,
        email,
        phone,
        baptism_name: baptismName,
        address,
        is_active: true,
      })
      .select('id')
      .single();

    if (catechistError) {
      console.error('Catechist creation error:', catechistError);
      throw new HttpError(400, catechistError.message);
    }

    const { error: roleError } = await supabase
      .from('user_roles')
      .insert({ user_id: createdUserId, role: 'glv' });

    if (roleError) {
      console.error('Role creation error:', roleError);
      throw new HttpError(400, roleError.message);
    }

    createdUserId = null; // success, nothing to roll back

    return jsonResponse({
      success: true,
      user_id: authData.user.id,
      catechist: { id: catechist.id },
    });
  } catch (error) {
    // Roll back a half-created account so it does not linger without a role.
    if (createdUserId) {
      await supabase.from('catechists').delete().eq('user_id', createdUserId);
      await supabase.from('user_roles').delete().eq('user_id', createdUserId);
      const { error: rollbackError } = await supabase.auth.admin.deleteUser(createdUserId);
      if (rollbackError) console.error('Rollback error:', rollbackError);
    }

    const status = error instanceof HttpError ? error.status : 500;
    const message = error instanceof HttpError ? error.message : 'Internal error';
    if (!(error instanceof HttpError)) console.error('Error in create-glv-account:', error);
    return jsonResponse({ error: message }, status);
  }
});
