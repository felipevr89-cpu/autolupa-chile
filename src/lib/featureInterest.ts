import { supabase } from './supabase';
import { hasConsent } from './consent';

export type FeatureInterestEvent = 'view' | 'click' | 'yes' | 'no';

export const FEATURE_PRICE_LABEL = '$4.990 / 30 días';

const KEY_PREFIX = 'autolupa_feature_';

function alreadySent(key: string): boolean {
  try {
    if (window.sessionStorage.getItem(key) === '1') return true;
    window.sessionStorage.setItem(key, '1');
    return false;
  } catch {
    return false; // el servidor igual deduplica
  }
}

// Con consentimiento de analítica; view y click una vez por aviso y sesión (el servidor también deduplica). Nunca lanza.
export async function trackFeatureInterest(event: FeatureInterestEvent, listingId: string): Promise<void> {
  if (!supabase || !hasConsent('analytics')) return;
  if ((event === 'view' || event === 'click') && alreadySent(`${KEY_PREFIX}${event}_${listingId}`)) return;
  try {
    const { error } = await supabase.rpc('register_feature_interest', { p_event: event, p_listing_id: listingId });
    if (error) console.warn('register_feature_interest falló', error);
  } catch (reason) {
    console.warn('register_feature_interest falló', reason);
  }
}
