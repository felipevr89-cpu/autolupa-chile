import { supabase } from './supabase';
import { hasConsent } from './consent';

export type FeatureInterestEvent = 'view' | 'click' | 'yes' | 'no';

export const FEATURE_PRICE_LABEL = '$4.990 / 30 días';

const seen = new Set<string>();

// Con consentimiento de analítica; `view` se cuenta una vez por aviso y sesión de página. Nunca lanza.
export async function trackFeatureInterest(event: FeatureInterestEvent, listingId: string): Promise<void> {
  if (!supabase || !hasConsent('analytics')) return;
  if (event === 'view') {
    if (seen.has(listingId)) return;
    seen.add(listingId);
  }
  try {
    await supabase.rpc('register_feature_interest', { p_event: event, p_listing_id: listingId });
  } catch {
    return;
  }
}

export function resetFeatureInterestSeen() {
  seen.clear();
}
