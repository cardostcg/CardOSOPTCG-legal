-- 20261216040505_hero_prices_fn.sql · hero prices by key list, so a hero swap is one PR
-- STATUS: APPLIED to prod 2026-12-16 (version 20261216040505, Supabase connector). Written
-- as 20261215200000. Additive: the job uses it once this PR's hero-prices.mjs merges.
--
-- Why: hero.prices_v hard-codes the ten hero keys. Every swap of a hero card needed this
-- view re-created in step with the hero/cards.json PR; on 12/13 the PR merged first and
-- the job failed until the view caught up on 12/14. With this function the job passes the
-- keys from hero/cards.json, so a swap is the cards.json PR alone.
--
-- What it can read: daily price rows (last 40 days) and the catalog market price for at
-- most 20 keys per call, only from tcgplayer_en, tcgplayer_rb and tcgplayer_pw (never a
-- *_low source). That is market data the app already shows. SECURITY DEFINER, owner
-- postgres, search_path pinned. EXECUTE for hero_prices_ro only; PUBLIC, anon and
-- authenticated get nothing. hero.prices_v stays as it is; the job falls back to it when
-- this function is missing.
--
-- Drop: DROP FUNCTION IF EXISTS hero.prices(jsonb);

CREATE OR REPLACE FUNCTION hero.prices(p_keys jsonb)
RETURNS TABLE (
  hero_key text,
  price_key text,
  source text,
  variant text,
  snapshot_date date,
  price numeric,
  quarantined boolean,
  stale boolean,
  market_price numeric
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, pg_temp
AS $$
  WITH k AS (
    SELECT *
    FROM jsonb_to_recordset(
      CASE WHEN jsonb_typeof(p_keys) = 'array' AND jsonb_array_length(p_keys) <= 20
           THEN p_keys ELSE '[]'::jsonb END
    ) AS x(hero_key text, game text, price_key text, variant text, source text, catalog_image_id text)
    WHERE x.source IN ('tcgplayer_en', 'tcgplayer_rb', 'tcgplayer_pw')
      AND x.game IN ('OP', 'RB', 'PW')
  )
  SELECT k.hero_key, k.price_key, k.source, k.variant,
         h.snapshot_date, h.price, h.quarantined, h.stale, c.market_price
  FROM k
  JOIN public.card_price_history h
    ON h.card_id = k.price_key
   AND h.variant = k.variant
   AND h.source  = k.source
   AND h.game    = k.game
  LEFT JOIN public.card_catalog c
    ON c.game = k.game
   AND c.card_image_id = k.catalog_image_id
  WHERE h.snapshot_date >= current_date - 40
$$;

ALTER FUNCTION hero.prices(jsonb) OWNER TO postgres;
REVOKE ALL ON FUNCTION hero.prices(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION hero.prices(jsonb) TO hero_prices_ro;
