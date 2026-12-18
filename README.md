# Time to Hand

Suchmaschine, die Produkte danach sortiert, **wann man sie in der Hand hält**: im Laden um die Ecke (Bestand, Weg, Öffnungszeiten) oder online (Lieferzeit, Bestellschluss). Start als Affiliate-Suche, Pilotstadt Aachen.

Dieses Repository enthält das MVP-Grundgerüst. Es läuft vollständig mit **Testdaten** (fiktive Läden in Aachen). Echte Anbindungen (Shopify POS, Affiliate-Feeds, Routing-API) kommen später hinter dieselben Schnittstellen.

![Ergebnisliste mit Testdaten](docs/ergebnisse.png)

## Schnellstart

```bash
npm install
cp .env.example .env.local
npm run dev            # http://localhost:3000
npm test
```

Ohne weitere Einrichtung nutzt die App die Testdaten aus dem Code (`DATA_SOURCE=fixtures`). Die Uhr steht per `DEMO_NOW` auf Fr., 18.12.2026, 14:20, passend zu den Wireframes.

### Mit Postgres/PostGIS

```bash
npm run db:up          # startet postgis/postgis:16 per Docker
npm run db:migrate
npm run db:seed        # schreibt die Testdaten Aachen in die DB
# in .env.local: DATA_SOURCE=postgres
npm run dev
```

Der Integrationstest gegen die Datenbank läuft mit `TEST_DATABASE_URL=postgres://tth:tth@localhost:5432/time_to_hand npm test`.

## Aufbau

| Pfad | Inhalt |
| --- | --- |
| `src/lib/time-to-hand/` | Rechenwerk: Abholzeit im Laden (`store-pickup.ts`), Lieferzeit online (`online-delivery.ts`), Sortierung und Filter (`rank.ts`), Zeitzonen-Helfer |
| `src/lib/sources/types.ts` | Schnittstellen zu den Datenquellen: `LocalInventorySource`, `OnlineOfferSource`, `TravelTimeProvider` |
| `src/lib/sources/fixtures/aachen.ts` | Testdaten: 4 Läden, 5 Online-Shops, 8 Produkte, Bestand je Farbe, Versandoptionen |
| `src/lib/sources/fixture-source.ts` | Datenquelle aus den Testdaten im Code |
| `src/lib/sources/postgres-source.ts` | Datenquelle aus Postgres, Umkreissuche mit PostGIS |
| `src/lib/sources/estimated-travel.ts` | Geschätzte Fahrzeiten (Luftlinie × Umwegfaktor), bis eine Routing-API angebunden ist |
| `src/lib/sources/index.ts` | Stellt die Datenquellen je nach `DATA_SOURCE` zusammen. Hier kommen später Shopify POS und Affiliate-Feeds dazu |
| `src/app/` | Next.js: Startseite, Ergebnisliste (`/suche`), JSON-API (`/api/search`) |
| `db/migrations/` | SQL-Schema |
| `scripts/` | Migration und Seed |

## So wird die Zeit gerechnet

**Laden:** Ankunft = jetzt + Weg (je Verkehrsmittel). Hat der Laden bei Ankunft offen und bleibt er lange genug offen (Ladenschluss ≥ Ankunft + Zeit im Laden, Standard 4 Min.), ist das Produkt dann in der Hand. Sonst zählt das nächste passende Öffnungsfenster (auch mit Mittagspause, über Sonntage hinweg).

**Online:** Je Versandoption gilt der nächste Versandtag, dessen Bestellschluss noch nicht vorbei ist.
- Kurier: Bestellung + Kurierzeit
- Same Day: Ende des Zeitfensters am Versandtag
- Paket: Ende des Zustellfensters nach n Zustelltagen (Sonntag wird übersprungen)

Sortiert wird nach der spätesten Zustellung bzw. der Abholzeit. Der Endpreis enthält die Versandkosten.

Noch offen: Feiertage, echte Routing-Zeiten, Live-Bestand aus Shopify POS, Affiliate-Feeds, Produktabgleich über GTIN, Händler- und Produktseite.

## API

`GET /api/search?q=Handyhülle+iPhone+14&mode=walk&sort=time&deadline=today&way=all`

Parameter: `q` (Pflicht), `mode` (`walk`, `bike`, `transit`, `car`), `sort` (`time`, `price`, `rating`), `deadline` (`1h`, `today`, `tomorrow`, `any`), `way` (`all`, `pickup`, `delivery`), `color`, `maxPrice` (Euro), `minRating`, `open=1`, `lat`/`lng` (Standort, sonst Elisenbrunnen).
