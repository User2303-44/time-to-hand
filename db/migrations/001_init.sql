-- Grundschema für Time to Hand (MVP).
-- Läden mit Standort (PostGIS), Öffnungszeiten, Bestand je Farbe,
-- Online-Angebote mit Versandoptionen und Bestellschluss.

CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE merchants (
  id             text PRIMARY KEY,
  type           text NOT NULL CHECK (type IN ('store', 'online')),
  name           text NOT NULL,
  logo           text NOT NULL,
  rating         numeric(2,1) NOT NULL DEFAULT 0,
  review_count   integer NOT NULL DEFAULT 0,
  return_policy  text NOT NULL DEFAULT '',
  website        text
);

CREATE TABLE stores (
  id                text PRIMARY KEY,
  merchant_id       text NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
  name              text NOT NULL,
  address           text NOT NULL,
  location          geography(Point, 4326) NOT NULL,
  timezone          text NOT NULL DEFAULT 'Europe/Berlin',
  handling_minutes  integer NOT NULL DEFAULT 4,
  -- Woher der Bestand kommt: 'fixtures', später 'shopify-pos', 'merchant-app', ...
  inventory_source  text NOT NULL DEFAULT 'fixtures'
);
CREATE INDEX stores_location_idx ON stores USING gist (location);

CREATE TABLE opening_hours (
  store_id  text NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  weekday   smallint NOT NULL CHECK (weekday BETWEEN 0 AND 6), -- 0 = Sonntag
  opens     time NOT NULL,
  closes    time NOT NULL,
  PRIMARY KEY (store_id, weekday, opens)
);

CREATE TABLE products (
  id           text PRIMARY KEY,
  title        text NOT NULL,
  category     text NOT NULL,
  -- Normalisierter Suchtext (Titel + Stichwörter, Synonyme aufgelöst), siehe src/lib/sources/search-text.ts
  search_text  text NOT NULL
);

CREATE TABLE store_inventory (
  store_id     text NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  product_id   text NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  color        text NOT NULL,
  quantity     integer NOT NULL CHECK (quantity >= 0),
  price_cents  integer NOT NULL,
  updated_at   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (store_id, product_id, color)
);

CREATE TABLE shipping_options (
  id                  text PRIMARY KEY,
  merchant_id         text NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
  label               text NOT NULL,
  kind                text NOT NULL CHECK (kind IN ('courier', 'same_day', 'parcel')),
  cutoff              time NOT NULL,
  ship_weekdays       smallint[] NOT NULL,
  courier_minutes     integer,
  transit_days        integer,
  delivery_weekdays   smallint[],
  window_start        time,
  window_end          time,
  cost_cents          integer NOT NULL DEFAULT 0
);

CREATE TABLE online_offers (
  id           text PRIMARY KEY,
  merchant_id  text NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
  product_id   text NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  price_cents  integer NOT NULL,
  colors       text[] NOT NULL DEFAULT '{}',
  url          text NOT NULL,
  timezone     text NOT NULL DEFAULT 'Europe/Berlin',
  source       text NOT NULL DEFAULT 'fixtures'
);

CREATE TABLE online_offer_shipping (
  offer_id            text NOT NULL REFERENCES online_offers(id) ON DELETE CASCADE,
  shipping_option_id  text NOT NULL REFERENCES shipping_options(id) ON DELETE CASCADE,
  PRIMARY KEY (offer_id, shipping_option_id)
);
