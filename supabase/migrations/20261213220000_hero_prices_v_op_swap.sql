-- 20261213220000_hero_prices_v_op_swap.sql · hero card swap, One Piece
-- STATUS: written 2026-12-13, applied after the PR that changes hero/cards.json merges.
-- Rename this file to the version prod records once applied (AGENTS.md migrations rule).
--
-- Why: since 12/09 the three One Piece hero prints (ST01-012_p3, OP05-119_p8,
-- EB04-061_p2) are stale_frozen every night: optcgapi has not re-scraped them in weeks
-- or months, so the app withholds their price. They are replaced, in the same hand-list
-- slots, by One Piece prints whose price moves and was scraped 2026-12-13:
--   OP11-118_p2 Monkey.D.Luffy (Manga)          1138.56, 9 distinct prices in 30 days
--   EB05-010_p2 Nico Robin (Super Leader Alt)   1283.12, 14 distinct prices in 30 days
--   OP17-022_p2 Shanks (Manga)                  1250.54, 7 distinct prices in 30 days
-- Riftbound and Palworld rows are unchanged. Owner, security_invoker = false and the
-- grants (hero_prices_ro SELECT only; anon, authenticated, PUBLIC none) are kept by
-- CREATE OR REPLACE VIEW; they are re-stated below anyway.

CREATE OR REPLACE VIEW hero.prices_v
WITH (security_invoker = false)
AS
WITH keys (hero_key, game, price_key, variant, source, catalog_image_id) AS (
  VALUES
    ('OP11-118',  'OP', 'OP11-118_p2',  'base',      'tcgplayer_en', 'OP11-118_p2'),
    ('EB05-010',  'OP', 'EB05-010_p2',  'base',      'tcgplayer_en', 'EB05-010_p2'),
    ('OP17-022',  'OP', 'OP17-022_p2',  'base',      'tcgplayer_en', 'OP17-022_p2'),
    ('OGN-299',   'RB', 'OGN-299',      'signature', 'tcgplayer_rb', 'OGN-299_signature'),
    ('OGN-303',   'RB', 'OGN-303',      'signature', 'tcgplayer_rb', 'OGN-303_signature'),
    ('VEN-189',   'RB', 'VEN-189',      'signature', 'tcgplayer_rb', 'VEN-189_signature'),
    ('SFD-227',   'RB', 'SFD-227',      'signature', 'tcgplayer_rb', 'SFD-227_signature'),
    ('EBP01-001', 'PW', 'PW-EBP01-001', 'ssp',       'tcgplayer_pw', 'PW-EBP01-001_ssp'),
    ('EBP01-049', 'PW', 'PW-EBP01-049', 'ssp',       'tcgplayer_pw', 'PW-EBP01-049_ssp'),
    ('EBP01-025', 'PW', 'PW-EBP01-025', 'ssp',       'tcgplayer_pw', 'PW-EBP01-025_ssp')
)
SELECT
  k.hero_key,
  k.price_key,
  k.source,
  k.variant,
  h.snapshot_date,
  h.price,
  h.quarantined,
  h.stale,
  c.market_price
FROM keys k
JOIN public.card_price_history h
  ON h.card_id = k.price_key
 AND h.variant = k.variant
 AND h.source  = k.source
 AND h.game    = k.game
LEFT JOIN public.card_catalog c
  ON c.game = k.game
 AND c.card_image_id = k.catalog_image_id
WHERE h.snapshot_date >= current_date - 40;

ALTER VIEW hero.prices_v OWNER TO postgres;
REVOKE ALL ON hero.prices_v FROM PUBLIC, anon, authenticated;
GRANT SELECT ON hero.prices_v TO hero_prices_ro;
