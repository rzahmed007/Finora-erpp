import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
};

function normalizeMobileToE164(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('+')) {
    return `+${trimmed.slice(1).replace(/\D/g, '')}`;
  }
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length === 10) {
    return `+91${digits}`;
  }
  return `+${digits}`;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Missing Authorization header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    // Verify caller
    const callerClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const {
      data: { user: caller },
      error: callerError,
    } = await callerClient.auth.getUser();

    if (callerError || !caller) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body = await req.json();
    const fullName = String(body.fullName || '').trim();
    const mobileNumber = normalizeMobileToE164(String(body.mobileNumber || ''));
    const password = String(body.password || '');

    if (!fullName || mobileNumber.length < 8 || password.length < 6) {
      return new Response(
        JSON.stringify({
          error:
            'Full name, valid mobile number, and password (min 6 chars) are required.',
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const adminClient = createClient(supabaseUrl, supabaseServiceKey);

    // Prevent a Home User from creating sub-users
    const { data: membership } = await adminClient
      .from('home_users')
      .select('id')
      .eq('member_user_id', caller.id)
      .eq('status', 'active')
      .maybeSingle();

    if (membership) {
      return new Response(
        JSON.stringify({ error: 'Only the Home account owner can add users.' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create auth user via Supabase Auth Admin API (password is hashed by Supabase Auth)
    const { data: created, error: createError } =
      await adminClient.auth.admin.createUser({
        phone: mobileNumber,
        password,
        phone_confirm: true,
        user_metadata: {
          full_name: fullName,
          mobile_number: mobileNumber,
          invited_by: caller.id,
        },
      });

    if (createError || !created.user) {
      return new Response(
        JSON.stringify({
          error: createError?.message || 'Failed to create user account.',
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const memberUserId = created.user.id;

    // Ensure 'home' module access only
    await adminClient
      .from('user_module_access')
      .upsert(
        { user_id: memberUserId, module_type: 'home', granted_by: caller.id },
        { onConflict: 'user_id,module_type' }
      );

    // Link in home_users
    const { data: homeUser, error: linkError } = await adminClient
      .from('home_users')
      .insert({
        owner_id: caller.id,
        member_user_id: memberUserId,
        full_name: fullName,
        mobile_number: mobileNumber,
        status: 'active',
      })
      .select('*')
      .single();

    if (linkError) {
      return new Response(JSON.stringify({ error: linkError.message }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ homeUser }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({
        error: err instanceof Error ? err.message : 'Unexpected error',
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
