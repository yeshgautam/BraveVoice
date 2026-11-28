// The Supabase client — BraveVoice's cloud backend (Postgres + Auth + Row-Level Security).
// The publishable key is PUBLIC by design (safe to ship); the database's RLS policies are what
// actually protect the data. Never put the SECRET key in the app.

import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://jmouynnhniuyboyauzmd.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_S8e_7TVN7KzxapTyRlshgg_Pk4OgdSO';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

/** Accounts (therapist/parent) have no email — we map username → a synthetic email for Supabase
 *  Auth. The address is never shown or used for mail; it's just how Auth keys the account. */
export const emailForUsername = (username: string) => `${username.trim().toLowerCase()}@users.bravevoice.app`;
