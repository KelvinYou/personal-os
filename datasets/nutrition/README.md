# Nutrition dataset — data quality notes

Structured source for the `docs/health/nutrition/` pages and for
`personal-os`'s `scripts/nutrition.py` query adapter. The shape is defined
by `schema.yaml` and checked with `npm run validate:nutrition`. The generated
foods page is rebuilt with `npm run generate:nutrition`.

## Known gaps and provenance

- **Older macro and price records remain unverified.** Many retain
  `source: "personal shopping records (Malaysia), unverified"`; their dates
  reflect the old table's edit date, not an independent product-label check.
  Newly added USDA records cite a FoodData Central ID and retrieval date.
- **Missing prices stay missing.** Pork cuts, lamb, papaya, sweet potato,
  cooked lentils, bok choy, colour-specific bell peppers, carrots, guava and
  drained bone-in sardines do not have a comparable Malaysian edible-weight
  purchase price. The Farm Fresh and Quaker exact-product nutrition rows added
  on 2026-09-29 also have no separately verified package price.
  A food without a price can be compared nutritionally but cannot win a
  ringgit-based ranking yet. Never substitute a guessed retail price.
- **Energy provenance varies.** `kcal_computed: true` marks older
  Atwater-derived values; `false` marks energy read from the cited USDA
  record. The two can differ because fibre is handled differently.
- **Basis must be read per row.** Brown/white rice and lentils use cooked
  weight; raw meat and vegetables use raw edible weight. Restaurant dishes
  such as salmon mentai sushi are not single foods with stable macros:
  salmon, rice, mayonnaise/sauce, and portion size vary independently.
- **Micronutrients can use a proxy.** Read `micronutrient_source` and
  `notes` before claiming a nutrient threshold is met. `skim_milk` now uses
  generic unfortified US skim milk (~125 mg calcium/100 ml), after the
  previous calcium-fortified proxy (204 mg/100 ml) was found unsuitable.
  A Malaysian carton can be higher or lower; see the full local-source audit
  in `docs/health/nutrition/local-label-audit-2026-09.md`.
- **Optional replacement foods need label and yield checks.** The canned
  sardine record is *oil-drained solids with edible bones*; tomato-sauce or
  boneless tins have different fat, sodium and calcium. USDA's common-guava
  record excludes the skin; a local seedless fruit eaten with skin can differ.
  Carrot values use trimmed edible weight. Store shelf prices for whole packs
  must not be treated as cost per 100 g edible without measuring the yield.
- **Iodine has not been researched for these foods.** An omitted
  `iodine_ug` is unknown, not zero. The same missing-versus-zero rule applies
  to every micronutrient. The adult reference file holds generic Daily
  Values, not age/sex-specific requirements; its 1.6 g omega-3 entry is an
  ALA reference and must not be used as a percent target for a total that
  mixes ALA with marine EPA/DHA.
- **`pack_price_myr`/`unit_cost_myr` mix string and float** in
  `prices/*.yaml` — an estimated value keeps the `~` prefix as a string
  (`"~15.00"`) so the estimate marker survives; exact values are floats.
  A future schema change could split this into a numeric value and a
  separate `is_estimate` boolean everywhere.
- **`meals/` removed (2026-08-24).** Structured meal-template records (with
  `slot`/ingredient/basis-conversion schema) are gone — replaced by narrative
  technique/pairing notes under `docs/health/nutrition/` (marinades, overnight
  oats combos, etc.), which don't need a structured catalog. The two
  never-resolved gaps this used to carry (`dinner_beef`/`dinner_canned_sardine`
  meal records referencing food ids that didn't exist yet) went away with it.
  `foods/` and `prices/` are unaffected — `nutrition.py food <id>` still works.
- **Food categories**: split into 7 files, not the 4 illustrative ones from
  the personal-os plan — `produce.yaml` and `supplements.yaml` were needed
  because vegetables and creatine/magnesium don't have protein/carb/fat
  macros and don't belong in `snacks.yaml`; `pantry.yaml` (2026-08-24) was
  split out of `snacks.yaml` for condiments/powders/oils (matcha, cocoa
  powder, black sesame powder/oil) that are used to season a meal, not eaten
  as a standalone snack. `frozen_blueberries` moved from `snacks.yaml` to
  `produce.yaml` (it's a fruit, not a nut/snack).
- **`glycemic_index` is a new, sparse field (2026-08-24)**, added only to
  foods where a published GI value exists and carb content is high enough to
  matter (grains, potato, frozen blueberries, dairy). Values are taken from
  public GI reference tables for the generic food (e.g. "boiled potato"),
  not lab-tested on this specific product — see each record's `gi_source`.
  Nuts/seeds/cocoa/dark-chocolate carbs are mostly fibre/fat-bound and don't
  have a conventionally-measured GI, so they're left blank rather than
  guessed — that's a gap, not an oversight.
- **MOH Healthier Choice limits for plain bread (December 2025), per 100 g:** fat ≤5 g, sodium ≤360 mg, total
  sugar ≤5 g, dietary fibre ≥6 g, plus one listed vitamin or mineral. Filled bread: fat ≤10 g, sodium ≤400 mg,
  sugar ≤7 g, fibre ≥3 g. A pack that meets the numbers does not necessarily carry the logo. Source:
  <https://myhcl.moh.gov.my/assets/doc/nutrient_criteria.pdf>, p. 4, read 2026-12-22.
- **Malaysian bread GI (Yusof et al. 2009, abstract read 2026-12-22).** Four commercial breads, 12 healthy
  adults, glucose = 100: multigrain 56, wholemeal with oatmeal 67, white 82, wholemeal 85. GI did not follow
  fibre content. The University of Sydney GI database (<https://glycemicindex.com/gi-search/>) attributes the
  white and wholemeal loaves to Gardenia and the other two to High 5. Recipes may have changed since, so no
  `products/bread.yaml` row carries a GI. 82 and 85 overlap within error; across that database (name filter)
  the medians are white 71 (56 rows) and wholemeal 68.5 (30 rows). Source: <https://pubmed.ncbi.nlm.nih.gov/18785052/>.
- **Cooking oils (Malaysian Dietary Guidelines 2020, table 9.1, read 2026-12-25).** Saturated fat in g per
  100 g edible fat: canola 7.4, sunflower 9.1, corn 14.2, soybean 14.8, olive 18.8, palm olein 42.4.
  These are oil-type reference values. Use the nutrition label for a specific pack or blend.
  WHO recommends replacing some dietary saturated fat with polyunsaturated fat.
  Sources: [Malaysia MOH, table 9.1](https://hq.moh.gov.my/nutrition/wp-content/uploads/2024/03/latest-01.Buku-MDG-2020_12Mac2024.pdf#page=175)
  and [WHO 2023, saturated fat recommendation 3](https://www.who.int/publications/i/item/9789240073630).
- **Olive oil grades (read 2026-12-25).** The International Olive Council defines extra virgin and virgin
  olive oils as mechanically or physically extracted oils. Their free acidity limits are 0.8 g and 2 g
  per 100 g respectively, alongside sensory and other criteria. The Council also defines the retail
  category made by blending refined olive oil with edible virgin olive oils. [IOC definitions](https://www.internationaloliveoil.org/olive-world/olive-oil/)
- **Nutri-Score for fats and oils (2023 update, read 2026-12-25).** The fats-and-oils algorithm uses energy from
  saturated fat and the ratio of saturated fat to total fat. Eligible olive and avocado oils contribute to
  the fruit, vegetable and legume component. [Santé publique France, tables 7–8](https://www.santepubliquefrance.fr/sites/default/files/rdd/document/FAQ-updatedAlgo-FR_V11.pdf#page=31)

## Branded packs and dated prices (added 2026-12-22)

- `products/*.yaml`: one record per branded pack, copied from its label. `market_prices/YYYY-MM.csv`:
  append-only shelf prices with store and date. Both came from the GR nutrition posts in
  `~/Documents/dev/social-lab`, which keeps each post's research, label photos and finished pages.
- **This dataset is the source, zero drift** (owner, 2026-12-22 and 2026-12-29). A new post pulls known packs from here
  with social-lab `scripts/research_sync.py pull` and adds new ones with `sync`; `sync <post> --correct` is the only way a
  post changes a number already here. Posts keep a copy in `research/labels.json` and `research/prices.csv`, and
  `make test` fails when a copy differs.
- Query: `scripts/nutrition.py product <id>`, `scripts/nutrition.py products [category]`.
- **`review_status` decides what may be quoted.** `unreviewed` and `machine_checked` rows need a look at
  the label or page before a public post uses them. Label photos that were
  kept: social-lab `data/posts/<post>/photos/labels/` and `data/research/library/`.
- `prices/` still feeds `nutrition.py food`; the newer generic prices in `market_prices/` (egg, chicken,
  tempeh, salmon, dory, kembung) have not replaced it.

### What the comparisons found

- Bread names do not show the flour: Gardenia Bran & Wheatgerm, Gardenia Sommerset, Massimo Wheat Germ, Massimo
  Seeded Barley and Lotus's Wheat Bran do not list wholemeal flour first. In both wheat germ loaves sugar is listed
  before the germ.
- Food Regulations 1985, reg. 74: wholemeal bread needs at least 60% wholemeal in its flour and the percentage on the
  label (read in the FAO copy; confirm against the latest amendment before quoting).
- Six Malaysian supermarket tofus have 4.6-11.3 g protein per 100 g on the label. USDA firm tofu (17.3 g,
  FDC 172475) must not be used for them.
- A first ingredient of milk solids or milk powder means the milk is reconstituted. Same-brand packs can
  differ: Farm Fresh Pure Fresh is fresh milk, Farm Fresh Full Cream 1000g starts with milk powder.
- Dutch Lady chocolate and strawberry UHT contain sucralose and steviol glycosides, so a low added-sugar
  figure does not mean unsweetened.
- Total sugar in plain milk and yogurt includes lactose; compare added sugar or the ingredient list.
- Kembung: about 60% of the whole fish is edible (PhilFCT G073); protein 20.6 g/100 g (FishBase mean).
- **Oat processing and GI (Tosh & Chu 2015, Br J Nutr 114:1256, PubMed 26330200, abstract read 2026-12-23).**
  Pooled GI: steel-cut 55, large-flake 53, quick-cooking 71, instant 75. Study averages, not tests of a
  particular Malaysian pack.
- **ZUS Coffee menu (2026-12-24, social-lab `gr-zus-menu-compare-2026-12-24/menu/drinks.json`).** zuscoffee.com
  (Malaysia) publishes no nutrition table; its menu page shows only five hero drinks. BBTea.sg copies the Singapore
  ZUS menu: 76 drinks with kcal per 100 ml and per M cup (480 ml) and the Singapore Nutri-Grade letter (A 3, B 6, C 46,
  D 21). Its kcal match the ZUS Malaysia and zuscoffee.ph figures (Spanish Latte 289 cold / 298 hot, Java Chip Frappe
  572). No sugar grams are published; third-party sugar numbers (MyNetDiary 42 g, a refractometer test of ~50 g added
  sugar for a 500 ml Iced Spanish Latte) are not official. BBTea scales every drink to 480 ml, so the two Espresso
  entries are not comparable cups. Menu rows are not packs, so they stay out of `products/`.
- **Congee and noodle soup, per bowl (2026-12-27, social-lab `gr-light-diet-2026-12-27`).** Hong Kong Centre for Food Safety
  lab values, Hong Kong samples, Annex V of <https://www.cfs.gov.hk/english/programme/programme_rafs/files/congee_rice_and_noodles_e.pdf>:
  plain congee 450 g has 140 kcal, 3.2 g protein, 130 mg sodium; congee with toppings 13-22 g protein but 1,100-1,500 mg sodium;
  wheat noodles in soup with beef or fish balls, wonton or brisket 2,500-3,100 mg with all the soup. Malaysian stalls were not measured.
- **马草蛋 / Ma Cao / Napier eggs (2026-12-24, social-lab `gr-macao-eggs-2026-12-24`).** A feed claim, not a breed. SA Macao
  is the only pack found with a panel, per 60 g egg with shell: 77.6 kcal, protein 6.8 g, fat 5.5 g, vitamin E 2.8 mg,
  vitamin A 101 mcg, selenium 40 mcg (2024 pack photo). It has no per-100 g column, so `products/egg.yaml` carries no
  macros for it. 5% Napier powder raised yolk lutein and beta-carotene (畜產研究 52(2), 2019); a cassava-Napier mix did not
  change yolk cholesterol against control (PMID 34890021). Abstracts only.
