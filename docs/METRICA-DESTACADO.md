# Métrica del experimento "Destacar mi aviso" (puerta falsa)

Botón "Destacar mi aviso — $4.990 / 30 días" en `/mis-anuncios` (avisos activos). No cobra ni pide datos de pago:
abre un aviso honesto ("Estamos evaluando esta opción y aún no está disponible. No se cobra nada. ¿Te interesaría?") con "Sí, me interesa" / "No, gracias".
Eventos en `public.feature_interest_events` (`view`, `click`, `yes`, `no`); solo se guardan con consentimiento de
analítica y sin datos personales (solo el id del aviso y el id interno de usuario para deduplicar; no se guarda correo ni contacto). Migración: `supabase/migrations/202612010001_feature_interest.sql`.

**Meta (nota 2026-12-01, E1):** clics / vistos >= 8 % durante 4 semanas con >= 50 vendedores. Si < 3 %, el destacado no sirve por ahora.

Ejecutar en el SQL Editor de Supabase (rol de servicio) o como moderador:

```sql
select
  count(*) filter (where event = 'view')  as vistos,
  count(*) filter (where event = 'click') as clics,
  count(*) filter (where event = 'yes')   as interesados,
  count(*) filter (where event = 'no')    as no_interesados,
  round(100.0 * count(*) filter (where event = 'click') / nullif(count(*) filter (where event = 'view'), 0), 1) as pct_clic,
  round(100.0 * count(*) filter (where event = 'click') / nullif(count(*) filter (where event = 'view'), 0), 1) >= 8 as cumple_meta_8pct,
  count(distinct listing_id) filter (where event = 'view') as avisos_que_lo_vieron
from public.feature_interest_events
where created_at > now() - interval '28 days';
```

Cada evento es único por (usuario, aviso, tipo) gracias a la restricción en base. Un vendedor con varios avisos cuenta varias veces
(`avisos_que_lo_vieron` es la referencia más cercana a "vendedores"; para vendedores únicos usar `count(distinct user_id)`). Solo registra vendedores con sesión y dueños del aviso.
