require("./env");

const { createClient } = require("@supabase/supabase-js");

// Key names
const supabaseUrl = process.env.SUPABASE_URL?.trim();
const supabaseKey = (
  process.env.SUPABASE_PUBLISHABLE_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  process.env.SUPABASE_SECRET_KEY ||
  ""
).trim();
const supabaseServiceRoleKey = (
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SECRET_KEY ||
  ""
).trim();

const hasSupabaseCredentials = Boolean(supabaseUrl && supabaseKey);

// Server clients keep no session
const serverOptions = { auth: { persistSession: false, autoRefreshToken: false } };

const supabaseAdminClient = hasSupabaseCredentials
  ? createClient(supabaseUrl, supabaseServiceRoleKey || supabaseKey, serverOptions)
  : null;

const supabaseAuthClient = hasSupabaseCredentials
  ? createClient(supabaseUrl, supabaseKey, serverOptions)
  : null;

// One client per sign-in, so sessions never mix
function sessionClient() {
  return hasSupabaseCredentials ? createClient(supabaseUrl, supabaseKey, serverOptions) : null;
}

module.exports = {
  supabaseUrl,
  supabaseKey,
  supabaseServiceRoleKey,
  hasSupabaseCredentials,
  supabaseAdminClient,
  supabaseAuthClient,
  sessionClient,
};
