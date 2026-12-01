import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';

const rpc = vi.fn();
vi.mock('../lib/supabase', () => ({
  supabase: { rpc: (...args: unknown[]) => rpc(...args) },
  isSupabaseConfigured: true,
}));

import { FeatureListingButton } from '../components/Used/FeatureListingButton';
import { CONSENT_STORAGE_KEY } from '../lib/consent';
import { resetFeatureInterestSeen } from '../lib/featureInterest';

const events = () => rpc.mock.calls.map(([, args]) => args.p_event);

beforeEach(() => {
  window.localStorage.clear();
  rpc.mockReset();
  rpc.mockResolvedValue({ data: null, error: null });
  resetFeatureInterestSeen();
});

describe('FeatureListingButton (prueba de interés)', () => {
  it('registra vista, clic y respuesta, sin cobrar ni pedir pago', async () => {
    render(<FeatureListingButton listingId="abc" />);
    await userEvent.click(screen.getByRole('button', { name: /Destacar mi aviso — \$4\.990 \/ 30 días/ }));
    expect(screen.getByText(/Estamos preparando esta opción/)).toBeTruthy();
    expect(screen.queryByText(/tarjeta|pago/i)).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Sí' }));
    expect(events()).toEqual(['view', 'click', 'yes']);
    expect(rpc.mock.calls.every(([name, args]) => name === 'register_feature_interest' && args.p_listing_id === 'abc')).toBe(true);
  });

  it('registra "no" y cuenta la vista una sola vez por aviso', async () => {
    const { unmount } = render(<FeatureListingButton listingId="abc" />);
    unmount();
    render(<FeatureListingButton listingId="abc" />);
    await userEvent.click(screen.getByRole('button', { name: /Destacar mi aviso/ }));
    await userEvent.click(screen.getByRole('button', { name: 'No' }));
    expect(events()).toEqual(['view', 'click', 'no']);
  });

  it('sin consentimiento de analítica no registra nada', async () => {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify({ analytics: false, ads: false, version: 1, decidedAt: '2026-12-01' }));
    render(<FeatureListingButton listingId="abc" />);
    await userEvent.click(screen.getByRole('button', { name: /Destacar mi aviso/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Sí' }));
    expect(rpc).not.toHaveBeenCalled();
  });
});
