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
import { trackFeatureInterest } from '../lib/featureInterest';

const events = () => rpc.mock.calls.map(([, args]) => args.p_event);

beforeEach(() => {
  window.localStorage.clear();
  rpc.mockReset();
  rpc.mockResolvedValue({ data: null, error: null });
  window.sessionStorage.clear();
});

describe('FeatureListingButton (prueba de interés)', () => {
  it('registra vista, clic y respuesta, sin cobrar ni pedir pago', async () => {
    render(<FeatureListingButton listingId="abc" />);
    await userEvent.click(screen.getByRole('button', { name: /Destacar mi aviso — \$4\.990 \/ 30 días/ }));
    expect(screen.getByText(/aún no está disponible. No se cobra nada/)).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Sí, me interesa' }));
    expect(screen.queryByText(/tarjeta|pago/i)).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Sí, me interesa' }));
    expect(events()).toEqual(['view', 'click', 'yes']);
    expect(rpc.mock.calls.every(([name, args]) => name === 'register_feature_interest' && args.p_listing_id === 'abc')).toBe(true);
  });

  it('registra "no" y cuenta la vista una sola vez por aviso', async () => {
    const { unmount } = render(<FeatureListingButton listingId="abc" />);
    unmount();
    render(<FeatureListingButton listingId="abc" />);
    await userEvent.click(screen.getByRole('button', { name: /Destacar mi aviso/ }));
    await userEvent.click(screen.getByRole('button', { name: 'No, gracias' }));
    expect(events()).toEqual(['view', 'click', 'no']);
  });

  it('sin consentimiento de analítica no registra nada', async () => {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify({ analytics: false, ads: false, version: 1, decidedAt: '2026-12-01' }));
    render(<FeatureListingButton listingId="abc" />);
    await userEvent.click(screen.getByRole('button', { name: /Destacar mi aviso/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Sí, me interesa' }));
    expect(rpc).not.toHaveBeenCalled();
  });

  it('no repite click ni view en la misma sesión', async () => {
    await trackFeatureInterest('click', 'abc');
    await trackFeatureInterest('click', 'abc');
    await trackFeatureInterest('view', 'abc');
    await trackFeatureInterest('view', 'abc');
    expect(events()).toEqual(['click', 'view']);
  });

  it('registra el error del rpc con console.warn y no rompe', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    rpc.mockResolvedValue({ data: null, error: { message: 'boom' } });
    await expect(trackFeatureInterest('yes', 'abc')).resolves.toBeUndefined();
    expect(warn).toHaveBeenCalledWith(expect.any(String), { message: 'boom' });
    warn.mockRestore();
  });
});
