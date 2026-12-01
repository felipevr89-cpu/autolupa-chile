# Métrica del experimento "Destacar mi aviso" (puerta falsa)

Botón "Destacar mi aviso — $4.990 / 30 días" en `/mis-anuncios` (avisos activos). No cobra ni pide datos de pago:
abre un aviso honesto "Estamos preparando esta opción. ¿Quieres que te avisemos cuando esté lista?" (Sí / No).
Eventos en `public.feature_interest_events` (`view`, `click`, `yes`, `no`); solo se guardan con consentimiento de
analítica y sin datos personales (únicamente el id del aviso). Migración: `supabase/migrations/202612010001_feature_interest.sql`.

**Meta (nota 2026-12-01, E1):** clics / vistos >= 8 % durante 4 semanas con >= 50 vendedores. Si < 3 %, el destacado no sirve por ahora.

Ejecutar en el SQL Editor de Supabase (rol de servicio) o como moderador:

```sql
select
  count(*) filter (where event = 'view')  as vistos,
  count(*) filter (where event = 'click') as clics,
  count(*) filter (where event = 'yes')   as quieren_aviso,
  count(*) filter (where event = 'no')    as no_quieren,
  round(100.0 * count(*) filter (where event = 'click') / nullif(count(*) filter (where event = 'view'), 0), 1) as pct_clic,
  round(100.0 * count(*) filter (where event = 'click') / nullif(count(*) filter (where event = 'view'), 0), 1) >= 8 as cumple_meta_8pct,
  count(distinct listing_id) filter (where event = 'view') as avisos_que_lo_vieron
from public.feature_interest_events
where created_at > now() - interval '28 days';
```

Limitación: `view` se registra una vez por aviso y sesión del navegador, así que un vendedor con varios avisos o sesiones cuenta varias veces
(`avisos_que_lo_vieron` es la referencia más cercana a "vendedores").
