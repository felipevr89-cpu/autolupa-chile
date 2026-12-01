import { useEffect, useState } from 'react';
import { FEATURE_PRICE_LABEL, trackFeatureInterest } from '../../lib/featureInterest';

// Prueba de interés: no cobra ni pide datos de pago.
export function FeatureListingButton({ listingId }: { listingId: string }) {
  const [step, setStep] = useState<'idle' | 'ask' | 'done'>('idle');

  useEffect(() => { trackFeatureInterest('view', listingId); }, [listingId]);

  if (step === 'done') {
    return <p role="status" className="text-xs text-gray-600 dark:text-gray-300 max-w-48">¡Gracias! Tomamos nota de tu respuesta.</p>;
  }
  if (step === 'ask') {
    const answer = (event: 'yes' | 'no') => { trackFeatureInterest(event, listingId); setStep('done'); };
    return (
      <div role="group" aria-label="Destacar mi aviso" className="text-xs text-gray-700 dark:text-gray-300 max-w-52 space-y-2">
        <p>Estamos preparando esta opción. ¿Quieres que te avisemos cuando esté lista?</p>
        <div className="flex gap-2">
          <button type="button" onClick={() => answer('yes')} className="px-3 py-1.5 rounded-lg bg-blue-600 text-white font-semibold">Sí</button>
          <button type="button" onClick={() => answer('no')} className="px-3 py-1.5 rounded-lg border border-gray-300 dark:border-gray-600 font-semibold">No</button>
        </div>
      </div>
    );
  }
  return (
    <button
      type="button"
      onClick={() => { trackFeatureInterest('click', listingId); setStep('ask'); }}
      className="px-3 py-2 rounded-lg border border-amber-500 text-amber-700 dark:text-amber-300 text-sm font-semibold"
    >
      Destacar mi aviso — {FEATURE_PRICE_LABEL}
    </button>
  );
}
