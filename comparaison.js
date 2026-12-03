// MON RAYON
// Recherche, comparaison et optimisation des courses

let cmpSelected = '';
let cmpQuery = '';


// ======================================================
// PAGE PRINCIPALE
// ======================================================

function comparisonPage() {
    return `
        <h1>Où acheter moins cher ?</h1>

        <p class="muted">
            Retrouvez les prix de vos produits dans vos magasins.
        </p>

        <label for="cmpSearch">Rechercher un produit</label>

        <input id="cmpSearch"
               class="search"
               type="search"
               placeholder="Ex. Thon, Pim's, shampoing…"
               value="${esc(cmpQuery)}"
               oninput="cmpSearchChanged(this.value)"
               autocomplete="off">

        <div id="cmpResults" class="stack"></div>

        <div id="cmpProduct" style="margin-top:16px"></div>

        <h2>Ma liste de courses</h2>

        <p class="muted">
            Recherchez un produit ci-dessus et ajoutez-le à votre liste.
        </p>

        <div id="cmpBasket" class="stack"></div>

        <div id="cmpTotals"></div>
    `;
}


function renderComparison() {
    cmpRenderSearch();
    cmpRenderProduct();
    cmpRenderBasket();
}


// ======================================================
// RECHERCHE DE PRODUITS
// ======================================================

function cmpSearchChanged(value) {
    cmpQuery = value;
    cmpSelected = '';

    cmpRenderSearch();
    cmpRenderProduct();
}


function cmpRenderSearch() {
    const el = $('cmpResults');

    if (!el) return;

    const q = norm(cmpQuery);

    // Si la recherche est vide, afficher seulement l'historique
    if (!q) {
        const recent = (db.compareHistory || [])
            .map(food)
            .filter(Boolean)
            .slice(0, 5);

        el.innerHTML = recent.length
            ? `
                <div class="row">
                    <small>Recherches récentes</small>

                    <button class="text"
                            onclick="cmpClearHistory()">
                        Effacer
                    </button>
                </div>

                ${recent.map(cmpSearchCard).join('')}
            `
            : '';

        return;
    }

    // Masquer les suggestions lorsqu'un produit est sélectionné
    if (
        cmpSelected &&
        food(cmpSelected) &&
        norm(food(cmpSelected).name) === q
    ) {
        el.innerHTML = '';
        return;
    }

    const matches = db.foods.filter(f =>
        norm(f.name + ' ' + f.category).includes(q)
    );

    el.innerHTML = matches.length
        ? matches.slice(0, 8).map(cmpSearchCard).join('') +
          (
              matches.length > 8
                  ? '<small>Affinez votre recherche pour voir les autres résultats.</small>'
                  : ''
          )
        : empty('Aucun produit trouvé dans votre bibliothèque.');
}


function cmpSearchCard(f) {
    return `
        <button class="choice food"
                onclick="cmpChoose('${esc(f.id)}')">

            ${thumb(f)}

            <div class="spacer">
                <b>${esc(f.name)}</b>

                <small>
                    ${esc(f.category)} ·
                    ${records(f.id).length} relevé(s)
                </small>
            </div>

            <span aria-hidden="true">›</span>

        </button>
    `;
}


function cmpClearHistory() {
    db.compareHistory = [];

    save();
    cmpRenderSearch();
}


function cmpChoose(id) {
    const f = food(id);

    if (!f) return;

    cmpSelected = id;
    cmpQuery = f.name;

    db.compareHistory = [
        id,
        ...(db.compareHistory || []).filter(x => x !== id)
    ].slice(0, 5);

    save();

    if ($('cmpSearch')) {
        $('cmpSearch').value = f.name;
    }

    cmpRenderSearch();
    cmpRenderProduct();
}


// ======================================================
// COMPARAISON INDIVIDUELLE
// ======================================================

function cmpPriceCard(p, highlight, amount) {
    return `
        <div class="card">

            <div class="row" style="flex-wrap:wrap">

                <b>${esc(p.store)}</b>

                <span class="price">
                    ${money(amount)}
                </span>

            </div>

            <small>
                ${esc(p.brand || 'Marque non renseignée')}
                · ${p.qty} ${esc(p.unit)}
                (${esc(p.basis || 'Net')})
                · ${p.packs || 1} article(s)
                · Prix relevé : ${money(p.price)}

                <br>

                ${money(packrate(p))}/boîte
                · ${money(rate(p))}/${esc(unit(p))}
                · ${esc(p.date)}
            </small>

            ${
                highlight
                    ? '<br><span class="tag">Meilleur prix relevé</span>'
                    : ''
            }

        </div>
    `;
}


function cmpRenderProduct() {
    const el = $('cmpProduct');

    if (!el) return;

    const f = food(cmpSelected);

    if (!f) {
        el.innerHTML = '';
        return;
    }

    const groups = new Map();

    const byPack = f.mode === 'pack';

    for (const p of latest(f.id)) {

        const key = byPack
            ? 'Par boîte / paquet'
            : unit(p) + ' · ' + (p.basis || 'Net');

        if (!groups.has(key)) {
            groups.set(key, []);
        }

        groups.get(key).push(p);
    }

    const cards = [...groups].map(([key, prices]) => {

        prices.sort((a, b) => modeRate(a) - modeRate(b));

        return `
            <div class="stack">

                <small>${esc(key)}</small>

                ${prices.map((p, i) =>
                    cmpPriceCard(p, i === 0, modeRate(p))
                ).join('')}

            </div>
        `;

    }).join('');

    el.innerHTML = `
        <div class="stack">

            <div class="row" style="flex-wrap:wrap">

                <div class="food">

                    ${thumb(f)}

                    <div>
                        <b>${esc(f.name)}</b>
                        <br>
                        <small>${esc(f.category)}</small>
                    </div>

                </div>

                <button onclick="cmpAdd('${esc(f.id)}')">

                    ${
                        db.basket.includes(f.id)
                            ? '✓ Dans ma liste'
                            : '＋ Liste de courses'
                    }

                </button>

            </div>

            <div class="row" style="flex-wrap:wrap">

                <button class="${byPack ? 'secondary' : ''}"
                        onclick="cmpMode('${esc(f.id)}','weight')">
                    Au kg / L / pièce
                </button>

                <button class="${byPack ? '' : 'secondary'}"
                        onclick="cmpMode('${esc(f.id)}','pack')">
                    Par boîte / paquet
                </button>

            </div>

            ${
                byPack
                    ? '<small>Vérifiez que les formats des boîtes sont similaires.</small>'
                    : '<small>Les poids nets et égouttés sont comparés séparément.</small>'
            }

            ${cards || empty('Aucun prix enregistré pour ce produit.')}

            <button class="text"
                    onclick="detail('${esc(f.id)}')">
                Voir la fiche et l’historique des prix →
            </button>

        </div>
    `;
}


function cmpMode(id, mode) {
    const f = food(id);

    if (!f) return;

    f.mode = mode;

    save();
    cmpRenderProduct();
}


// ======================================================
// UNITÉS ET QUANTITÉS DE LA LISTE DE COURSES
// ======================================================

function cmpOptions(f) {

    const result = [
        {
            key: 'pack',
            label: 'boîte(s) / paquet(s)'
        }
    ];

    const seen = new Set();

    for (const p of latest(f.id)) {

        const u = unit(p);
        const basis = p.basis || 'Net';

        if (u === 'pièce') continue;

        const key = u + '|' + basis;

        if (!seen.has(key)) {

            seen.add(key);

            result.push({
                key,
                label: u + ' (' + basis.toLowerCase() + ')'
            });
        }
    }

    return result;
}


function cmpConfig(f) {

    const options = cmpOptions(f);

    const old = db.basketConfig?.[f.id];

    const key =
        old && options.some(o => o.key === old.key)
            ? old.key
            : (
                f.mode !== 'pack' && options.length > 1
                    ? options[1].key
                    : 'pack'
            );

    let qty = Number(old?.qty);

    if (!Number.isFinite(qty) || qty <= 0) {
        qty = 1;
    }

    if (key === 'pack') {
        qty = Math.max(1, Math.ceil(qty));
    }

    return { key, qty };
}


// ======================================================
// GESTION DE LA LISTE DE COURSES
// ======================================================

function cmpAdd(id) {

    const f = food(id);

    if (!f) return;

    if (!db.basket.includes(id)) {

        db.basket.push(id);

        db.basketConfig = db.basketConfig || {};

        db.basketConfig[id] = cmpConfig(f);

        save();

        toast('Produit ajouté à votre liste');
    }

    cmpRenderProduct();
    cmpRenderBasket();
}


function cmpRemove(id) {

    db.basket = db.basket.filter(x => x !== id);

    if (db.basketConfig) {
        delete db.basketConfig[id];
    }

    save();

    cmpRenderProduct();
    cmpRenderBasket();
}


function cmpUpdate(id, key, quantity) {

    const f = food(id);

    if (!f || !cmpOptions(f).some(o => o.key === key)) {
        return;
    }

    const qty = Number(quantity);

    if (
        !Number.isFinite(qty) ||
        qty <= 0 ||
        (key === 'pack' && !Number.isInteger(qty))
    ) {
        toast('Indiquez une quantité positive (entière pour les boîtes).');

        cmpRenderBasket();
        return;
    }

    db.basketConfig = db.basketConfig || {};

    db.basketConfig[id] = { key, qty };

    save();

    cmpRenderBasket();
}


// ======================================================
// CALCUL DES MEILLEURS PRIX PAR MAGASIN
// ======================================================

function cmpOffers(f, config) {

    const perStore = new Map();

    for (const p of latest(f.id)) {

        if (!db.stores.includes(p.store)) continue;

        if (
            config.key !== 'pack' &&
            config.key !== unit(p) + '|' + (p.basis || 'Net')
        ) {
            continue;
        }

        const amount = (
            config.key === 'pack'
                ? packrate(p)
                : rate(p)
        ) * config.qty;

        if (!Number.isFinite(amount) || amount < 0) {
            continue;
        }

        const cents = Math.round(amount * 100);

        const previous = perStore.get(p.store);

        if (!previous || cents < previous.cents) {
            perStore.set(p.store, { p, cents });
        }
    }

    return [...perStore.values()].sort(
        (a, b) =>
            a.cents - b.cents ||
            a.p.store.localeCompare(b.p.store, 'fr')
    );
}


function cmpBasketItems() {

    return [...new Set(db.basket)]
        .map(food)
        .filter(Boolean)
        .map(f => {

            const config = cmpConfig(f);

            return {
                f,
                config,
                offers: cmpOffers(f, config)
            };
        });
}


// ======================================================
// AFFICHAGE DE LA LISTE DE COURSES
// ======================================================

function cmpRenderBasket() {

    const el = $('cmpBasket');

    if (!el) return;

    const items = cmpBasketItems();

    el.innerHTML = items.length
        ? items.map(({ f, config, offers }) => `

            <article class="card stack">

                <div class="row">

                    <b>${esc(f.name)}</b>

                    <button class="text danger"
                            onclick="cmpRemove('${esc(f.id)}')"
                            aria-label="Retirer ${esc(f.name)}">
                        × Retirer
                    </button>

                </div>

                <div class="two">

                    <div>

                        <label>Quantité souhaitée</label>

                        <input id="cmpQty-${esc(f.id)}"
                               type="number"
                               min="${config.key === 'pack' ? '1' : '0.001'}"
                               step="${config.key === 'pack' ? '1' : 'any'}"
                               value="${config.qty}"
                               onchange="cmpUpdate(
                                   '${esc(f.id)}',
                                   $('cmpUnit-${esc(f.id)}').value,
                                   this.value
                               )">

                    </div>

                    <div>

                        <label>Unité</label>

                        <select id="cmpUnit-${esc(f.id)}"
                                onchange="cmpUpdate(
                                    '${esc(f.id)}',
                                    this.value,
                                    1
                                )">

                            ${cmpOptions(f).map(o => `
                                <option value="${esc(o.key)}"
                                    ${o.key === config.key ? 'selected' : ''}>

                                    ${esc(o.label)}

                                </option>
                            `).join('')}

                        </select>

                    </div>

                </div>

                ${
                    offers.length
                        ? `
                            <div class="row" style="flex-wrap:wrap">

                                <small>
                                    Meilleur magasin :
                                    ${esc(offers[0].p.store)}
                                </small>

                                <b class="price">
                                    ${money(offers[0].cents / 100)}
                                </b>

                            </div>

                            <details>

                                <summary>
                                    Comparer les magasins (${offers.length})
                                </summary>

                                <div class="stack" style="margin-top:10px">

                                    ${offers.map((o, i) =>
                                        cmpPriceCard(
                                            o.p,
                                            i === 0,
                                            o.cents / 100
                                        )
                                    ).join('')}

                                </div>

                            </details>
                        `
                        : '<small>Aucun prix comparable pour cette quantité.</small>'
                }

            </article>

        `).join('')
        : empty('Votre liste est vide.');

    cmpRenderTotals(items);
}


// ======================================================
// OPTIMISATION DU PANIER
// ======================================================

function cmpPlans(items) {

    // OPTION 1 : tout acheter dans un seul magasin

    const stores = db.stores.map(store => {

        const found = items.map(i => ({
            f: i.f,
            offer: i.offers.find(o => o.p.store === store)
        }));

        return {

            store,

            missing: found
                .filter(x => !x.offer)
                .map(x => x.f.name),

            cents: found.reduce(
                (sum, x) => sum + (x.offer?.cents || 0),
                0
            )
        };

    }).sort(
        (a, b) =>
            a.missing.length - b.missing.length ||
            a.cents - b.cents ||
            a.store.localeCompare(b.store, 'fr')
    );


    // OPTION 2 : répartir les achats dans plusieurs magasins

    const groups = new Map();

    const missing = [];

    let total = 0;

    for (const item of items) {

        if (!item.offers.length) {

            missing.push(item.f.name);
            continue;
        }

        // À prix égal, privilégier un magasin déjà sélectionné

        const min = item.offers[0].cents;

        const o = item.offers.find(
            x => x.cents === min && groups.has(x.p.store)
        ) || item.offers[0];

        if (!groups.has(o.p.store)) {
            groups.set(o.p.store, []);
        }

        groups.get(o.p.store).push({
            name: item.f.name,
            config: item.config,
            offer: o
        });

        total += o.cents;
    }

    return {
        stores,
        groups,
        missing,
        total
    };
}


// ======================================================
// AFFICHAGE DES RÉSULTATS FINAUX
// ======================================================

function cmpRenderTotals(items) {

    const el = $('cmpTotals');

    if (!el) return;

    if (!items.length) {

        el.innerHTML = '';
        return;
    }

    const {
        stores,
        groups,
        missing,
        total
    } = cmpPlans(items);

    const complete = stores.filter(s => !s.missing.length);

    const best = complete[0];

    const partial = stores.filter(
        s => s.missing.length && s.missing.length < items.length
    );

    el.innerHTML = `

        <h2>Où faire mes courses ?</h2>

        <p class="muted">
            Estimations à partir des derniers prix enregistrés.
            Quantités au poids calculées au prorata ;
            promotions par lot, formats indivisibles,
            frais de trajet et stocks réels non pris en compte.
        </p>

        <div class="grid">

            <section class="card stack">

                <div class="eyebrow">Option 1</div>

                <h2 style="margin:0">Un seul magasin</h2>

                ${
                    best
                        ? `
                            <b>${esc(best.store)}</b>

                            <strong class="price" style="font-size:26px">
                                ${money(best.cents / 100)}
                            </strong>

                            <small>
                                Panier complet · ${items.length} produit(s)
                            </small>
                        `
                        : `
                            <p>
                                Aucun magasin ne dispose de relevés
                                comparables pour toute votre liste.
                            </p>
                        `
                }

                ${complete.slice(1).map(s => `

                    <div class="row">
                        <span>${esc(s.store)}</span>
                        <b>${money(s.cents / 100)}</b>
                    </div>

                `).join('')}

                ${
                    partial.length
                        ? `
                            <details>

                                <summary>
                                    Magasins avec prix manquants
                                </summary>

                                ${partial.map(s => `

                                    <p>
                                        <b>${esc(s.store)}</b>

                                        <br>

                                        <small>
                                            Relevés disponibles :
                                            ${items.length - s.missing.length}/${items.length}

                                            <br>

                                            Manque :
                                            ${esc(s.missing.join(', '))}
                                        </small>
                                    </p>

                                `).join('')}

                            </details>
                        `
                        : ''
                }

            </section>


            <section class="card stack">

                <div class="eyebrow">Option 2</div>

                <h2 style="margin:0">Plusieurs magasins</h2>

                ${
                    missing.length
                        ? `
                            <p>
                                Panier incomplet :
                                ${esc(missing.join(', '))}
                                sans prix comparable.
                            </p>
                        `
                        : ''
                }

                ${
                    groups.size
                        ? `
                            <strong class="price" style="font-size:26px">
                                ${money(total / 100)}
                            </strong>

                            <small>
                                ${groups.size} magasin(s) ·
                                ${missing.length ? 'total partiel' : 'panier complet'}
                            </small>
                        `
                        : '<p>Aucun prix disponible.</p>'
                }

                ${[...groups].map(([store, rows]) => `

                    <div>

                        <div class="row">

                            <b>${esc(store)}</b>

                            <b>
                                ${money(
                                    rows.reduce(
                                        (s, r) => s + r.offer.cents,
                                        0
                                    ) / 100
                                )}
                            </b>

                        </div>

                        ${rows.map(r => `

                            <div class="row">

                                <small>

                                    ${esc(r.name)}
                                    · ${r.config.qty}

                                    ${esc(
                                        r.config.key === 'pack'
                                            ? 'boîte(s)'
                                            : r.config.key.split('|')[0]
                                    )}

                                </small>

                                <small>
                                    ${money(r.offer.cents / 100)}
                                </small>

                            </div>

                        `).join('')}

                    </div>

                `).join('')}

                ${
                    best && !missing.length
                        ? `
                            <span class="tag">

                                Économie estimée :
                                ${money((best.cents - total) / 100)}

                            </span>
                        `
                        : ''
                }

            </section>

        </div>
    `;
}