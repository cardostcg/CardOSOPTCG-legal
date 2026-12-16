-- 20261216074212_hero_candidates_fn.sql · replacement suggestions for a withheld hero card
-- STATUS: APPLIED to prod 2026-12-16 (version 20261216074212, Supabase connector). Written as 20261216120000.
--
-- Why: when the app withholds a hero card's price (stale at the source, or no catalog
-- price), the "Hero cards withheld" alarm should name ready replacements, so a swap is a
-- review, not a research job. The job's role can only read hero.prices(jsonb) for keys it
-- already knows; this returns the best candidates for one game.
--
-- Pick rule (the 12/13 swap rule): latest price on the latest capture day for the game,
-- not stale or quarantined on that day, price at least p_min, a catalog market price that
-- matches the latest price within 1 percent, and at least 4 different prices in 30 days.
-- Ordered by the number of different prices (most alive first), then price. Excludes the
-- keys passed in p_exclude (the current hand list). At most 10 rows.
--
-- Reads market data the app already shows: card name, set, price, 30 day move. SECURITY
-- DEFINER, owner postgres, search_path pinned, EXECUTE for hero_prices_ro only.
--
-- Drop: DROP FUNCTION IF EXISTS hero.candidates(text, numeric, jsonb, int);

CREATE OR REPLACE FUNCTION hero.candidates(
  p_game text,
  p_min numeric DEFAULT 1000,
  p_exclude jsonb DEFAULT '[]'::jsonb,
  p_limit int DEFAULT 3
)
RETURNS TABLE (
  game text,
  price_key text,
  variant text,
  source text,
  catalog_image_id text,
  card_name text,
  set_code text,
  price numeric,
  move_30d numeric,
  distinct_30 int,
  as_of date
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, pg_temp
AS $$
  WITH src AS (
    SELECT s.game, s.source FROM (VALUES ('OP', 'tcgplayer_en'), ('RB', 'tcgplayer_rb'), ('PW', 'tcgplayer_pw')) AS s(game, source)
    WHERE s.game = p_game
  ),
  last_day AS (
    SELECT max(h.snapshot_date) AS d
    FROM public.card_price_history h JOIN src ON h.source = src.source AND h.game = src.game
    WHERE h.snapshot_date >= current_date - 3
  ),
  hist AS (
    SELECT h.card_id, h.variant, h.snapshot_date, h.price,
           coalesce(h.stale, false) OR coalesce(h.quarantined, false) AS flagged
    FROM public.card_price_history h JOIN src ON h.source = src.source AND h.game = src.game
    WHERE h.snapshot_date >= (SELECT d FROM last_day) - 35
      AND h.snapshot_date <= (SELECT d FROM last_day)
  ),
  agg AS (
    SELECT card_id, variant,
           (array_agg(price ORDER BY snapshot_date DESC))[1] AS last_p,
           (array_agg(flagged ORDER BY snapshot_date DESC))[1] AS last_flagged,
           max(snapshot_date) AS last_d,
           count(DISTINCT price) FILTER (WHERE snapshot_date >= (SELECT d FROM last_day) - 30) AS d30,
           (array_agg(price ORDER BY abs((snapshot_date - ((SELECT d FROM last_day) - 30)))) FILTER (WHERE NOT flagged AND snapshot_date <= (SELECT d FROM last_day) - 25))[1] AS old_p
    FROM hist GROUP BY card_id, variant
  )
  SELECT src.game, a.card_id, a.variant, src.source,
         CASE WHEN src.game = 'OP' THEN a.card_id ELSE a.card_id || '_' || a.variant END,
         c.card_name, c.set_code, a.last_p,
         CASE WHEN a.old_p > 0 THEN round((a.last_p / a.old_p - 1) * 100, 1) END,
         a.d30::int, a.last_d
  FROM agg a
  CROSS JOIN src
  JOIN public.card_catalog c
    ON c.game = src.game
   AND c.card_image_id = CASE WHEN src.game = 'OP' THEN a.card_id ELSE a.card_id || '_' || a.variant END
  WHERE a.last_d = (SELECT d FROM last_day)
    AND NOT a.last_flagged
    AND a.last_p >= p_min
    AND c.market_price IS NOT NULL
    AND abs(c.market_price - a.last_p) <= a.last_p * 0.01
    AND a.d30 >= 4
    AND (src.game = 'OP' AND a.variant = 'base' OR src.game <> 'OP')
    AND NOT EXISTS (
      SELECT 1 FROM jsonb_array_elements_text(CASE WHEN jsonb_typeof(p_exclude) = 'array' THEN p_exclude ELSE '[]'::jsonb END) e(v)
      WHERE e.v = CASE WHEN src.game = 'OP' THEN a.card_id ELSE a.card_id || '_' || a.variant END
    )
  ORDER BY a.d30 DESC, a.last_p DESC
  LIMIT least(greatest(coalesce(p_limit, 3), 1), 10)
$$;

ALTER FUNCTION hero.candidates(text, numeric, jsonb, int) OWNER TO postgres;
REVOKE ALL ON FUNCTION hero.candidates(text, numeric, jsonb, int) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION hero.candidates(text, numeric, jsonb, int) TO hero_prices_ro;
