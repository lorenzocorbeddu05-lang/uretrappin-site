/* =========================================================
   PAGINA PRODOTTO — lettura di data/products.json in base al
   parametro ?id= nell'URL (product.html?id=1) e popolamento del
   template in product.html. id è 1-based, nello stesso ordine
   della lista in products.json (le foto di ogni prodotto sono invece
   elencate esplicitamente nel campo "photos", quindi i nomi file non
   devono per forza seguire l'ordine).

   Usa renderProductCard() definita in js/shop.js per la lista
   "Altri prodotti" — questo file va incluso DOPO shop.js.
   ========================================================= */

function setupProductThumbs(photos, name, mainPhotoEl, thumbsEl){
  thumbsEl.innerHTML = photos.map((src, i) => `
    <img src="${src}" alt="${name} ${i + 1}" class="${i === 0 ? 'active' : ''}" loading="lazy">
  `).join('');

  thumbsEl.querySelectorAll('img').forEach(thumb => {
    thumb.addEventListener('click', () => {
      mainPhotoEl.src = thumb.src;
      thumbsEl.querySelectorAll('img').forEach(t => t.classList.remove('active'));
      thumb.classList.add('active');
    });
  });
}

function setupProductAccordion(){
  document.querySelectorAll('.accordion-trigger').forEach(trigger => {
    trigger.addEventListener('click', () => {
      trigger.closest('.accordion-item').classList.toggle('open');
    });
  });
}

/* T-shirt e Long Sleeve hanno misure/foto diverse (capi diversi), da
   qui il campo "sizeGuideCategory" in data/products.json — Mesh Cap e
   Balaclava non hanno taglie quindi non compaiono qui (per loro tutto
   il blocco #sizeField, link compreso, resta nascosto). */
const SIZE_GUIDE_IMAGES = {
  tshirt: {
    table: 'assets/products/size-guide-tshirt-table.jpg',
    photo: 'assets/products/size-guide-tshirt-photo.jpg'
  },
  longsleeve: {
    table: 'assets/products/size-guide-longsleeve-table.jpg',
    photo: 'assets/products/size-guide-longsleeve-photo.jpg'
  }
};

/**
 * Imposta le due foto del lightbox (tabella + capo con le misure)
 * giuste per il prodotto in pagina — src vuoto di default in
 * product.html apposta, lo scrive sempre questa funzione.
 */
function updateSizeGuideImages(product){
  const tableImg = document.getElementById('sizeGuideTableImg');
  const photoImg = document.getElementById('sizeGuidePhotoImg');
  if (!tableImg || !photoImg) return;
  const guide = SIZE_GUIDE_IMAGES[product.sizeGuideCategory];
  if (!guide) return;
  tableImg.src = guide.table;
  photoImg.src = guide.photo;
}

/**
 * Lightbox "Guida alle taglie": un solo overlay condiviso da tutti i
 * prodotti con taglie, riusato cambiando semplicemente il src delle
 * due foto (vedi updateSizeGuideImages). Si apre cliccando
 * #sizeGuideLink, si chiude con la X, cliccando fuori dalla foto
 * (sullo sfondo scuro) o con Esc.
 */
function setupSizeGuideLightbox(){
  const link = document.getElementById('sizeGuideLink');
  const lightbox = document.getElementById('sizeGuideLightbox');
  const closeBtn = document.getElementById('sizeGuideClose');
  if (!link || !lightbox) return;

  const open = () => {
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
  };
  const close = () => {
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
  };

  link.addEventListener('click', open);
  if (closeBtn) closeBtn.addEventListener('click', close);
  // Click sullo sfondo (non sulla foto) chiude — sulla foto stessa no,
  // altrimenti diventerebbe impossibile guardarla da vicino cliccandoci.
  lightbox.addEventListener('click', event => {
    if (event.target === lightbox) close();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') close();
  });
}

/* ===== GOOGLE FORM "PAGA ALLA CONSEGNA" =====
   URL del form + ID dei due campi a scelta multipla (Capo da
   acquistare, Taglia), presi da un link "Modulo precompilato" generato
   una volta sola da Google Forms. Il valore passato in ogni entry.ID
   deve corrispondere ESATTAMENTE (stessa stringa) a una delle opzioni
   del campo nel form, altrimenti Google Forms lo ignora e lascia il
   campo vuoto — per questo ogni prodotto in data/products.json ha un
   campo "codLabel" con il testo esatto dell'opzione "Capo da
   acquistare" corrispondente. */
const COD_FORM_BASE = 'https://docs.google.com/forms/d/e/1FAIpQLScStdwj81nifp4x2Q7r-nHLb9FbIpHv0bsJsCET9aMKNkIcwQ/viewform';
const COD_ENTRY_CAPO = 'entry.1789331922';
const COD_ENTRY_TAGLIA = 'entry.1313420110';
// Testo esatto dell'opzione "Taglia" per i prodotti senza taglie
// (Balaclava, Mesh Cap) — deve combaciare con l'opzione nel form.
const COD_TAGLIA_STANDARD = 'Standard (Balaclava o Mesh Cap)';
// Taglie il cui testo nel form NON è la sigla nuda (product.sizes usa
// solo "XL", ma l'opzione nel form si chiama "XL (solo per T-Shirt)")
// — senza questa mappa il pre-fill fallisce in silenzio perché il
// valore non combacia esattamente con nessuna opzione.
const COD_TAGLIA_LABELS = {
  XL: 'XL (solo per T-Shirt)'
};

/**
 * Link al Google Form già compilato con il capo (e la taglia, se il
 * prodotto ne ha) scelti dal cliente — così chi risponde agli ordini
 * sa subito cosa spedire, senza doverlo ricavare da un campo libero.
 */
function buildCodFormUrl(product, size){
  const taglia = (product.sizes && product.sizes.length)
    ? (COD_TAGLIA_LABELS[size] || size)
    : COD_TAGLIA_STANDARD;
  const params = new URLSearchParams({ usp: 'pp_url' });
  params.set(COD_ENTRY_CAPO, product.codLabel);
  params.set(COD_ENTRY_TAGLIA, taglia);
  return `${COD_FORM_BASE}?${params.toString()}`;
}

/**
 * Elenco delle taglie di un prodotto con lo stato di ciascuna
 * (product.soldOutSizes in data/products.json — vuoto se nessuna
 * taglia è esaurita). Usato sia per popolare il <select> sia da
 * updateAvailability per sapere se la taglia scelta è disponibile.
 */
function isSizeSoldOut(product, size){
  return (product.soldOutSizes || []).includes(size);
}

/**
 * Rigenera le <option> del <select> taglia, segnando quelle esaurite
 * (testo diverso, restano comunque selezionabili — così chi guarda
 * vede che esistono ma non sono disponibili, invece di sparire dalla
 * lista). Richiamata anche al cambio lingua, perché "Esaurito"/"Sold
 * out" è tradotto: mantiene la taglia già scelta dall'utente.
 */
function renderSizeSelect(product, sizeSelect){
  const previous = sizeSelect.value;
  sizeSelect.innerHTML = product.sizes.map(s => {
    const label = isSizeSoldOut(product, s) ? `${s} — ${t('product.soldOut')}` : s;
    return `<option value="${s}">${label}</option>`;
  }).join('');
  if (product.sizes.includes(previous)) sizeSelect.value = previous;
}

/**
 * Aggiorna INSIEME il badge "Disponibile/Esaurito" sotto il prezzo e
 * il pulsante Acquista (testo, link, stato disabilitato) — devono
 * sempre dire la stessa cosa, quindi li calcola in un punto solo
 * invece di due funzioni separate che potrebbero disallinearsi.
 * "Esaurito" scatta se il prodotto intero non è disponibile, oppure
 * (per i prodotti con taglie) se lo è la taglia scelta al momento.
 * Richiamata al cambio taglia e al cambio lingua.
 */
function updateAvailability(product, sizeSelect, availabilityEl, buyButton, codButton){
  const hasSizes = product.sizes && product.sizes.length;
  const size = hasSizes ? sizeSelect.value : null;
  const soldOut = !product.available || (hasSizes && isSizeSoldOut(product, size));

  availabilityEl.dataset.i18n = soldOut ? 'product.soldOut' : 'product.available';
  availabilityEl.textContent = t(availabilityEl.dataset.i18n);
  availabilityEl.classList.toggle('is-soldout', soldOut);

  buyButton.href = hasSizes
    ? (product.stripeLinksBySize && product.stripeLinksBySize[size]) || '#'
    : product.stripeLink || '#';
  buyButton.classList.toggle('is-disabled', soldOut);
  buyButton.textContent = t(soldOut ? 'product.soldOut' : 'product.buy');

  // Il pulsante "Paga alla consegna" punta al Google Form già
  // precompilato con capo e taglia scelti (vedi buildCodFormUrl) —
  // stessa logica di disabilitazione del pulsante Stripe.
  if (codButton){
    codButton.href = buildCodFormUrl(product, size);
    codButton.classList.toggle('is-disabled', soldOut);
  }
}

/**
 * Aggiorna titolo e meta description in base al prodotto caricato —
 * l'HTML statico ha valori generici ("Prodotto — U'RE TRAPPIN'") per
 * chi non esegue JS, ma la maggior parte dei visitatori/anteprime
 * social vede questi, più utili.
 */
function updateProductMeta(product){
  document.title = `${product.name} — U'RE TRAPPIN'`;

  // isProductSoldOut è in js/shop.js (incluso prima di questo file).
  const metaStatus = t(isProductSoldOut(product) ? 'product.metaSoldOut' : 'product.metaAvailable');
  const description = `${product.name} (${product.variant}) — ${product.price}. ${metaStatus}`;
  const metaDescription = document.querySelector('meta[name="description"]');
  if (metaDescription) metaDescription.setAttribute('content', description);

  const ogTitle = document.querySelector('meta[property="og:title"]');
  if (ogTitle) ogTitle.setAttribute('content', `${product.name} — U'RE TRAPPIN'`);

  const ogDescription = document.querySelector('meta[property="og:description"]');
  if (ogDescription) ogDescription.setAttribute('content', description);

  // twitter:* seguono og:* (prima restavano sul testo generico anche
  // sulla pagina di un prodotto specifico — X/Twitter li legge al
  // posto di og:* quando entrambi sono presenti, quindi andavano
  // aggiornati anche questi).
  const twitterTitle = document.querySelector('meta[name="twitter:title"]');
  if (twitterTitle) twitterTitle.setAttribute('content', `${product.name} — U'RE TRAPPIN'`);

  const twitterDescription = document.querySelector('meta[name="twitter:description"]');
  if (twitterDescription) twitterDescription.setAttribute('content', description);

  // Assoluti apposta (non solo il percorso relativo): i crawler dei
  // social a volte non risolvono correttamente un URL relativo nei
  // meta tag, vedi anche i commenti in cima a index.html e alle altre
  // pagine su questo stesso punto.
  const ogImage = document.querySelector('meta[property="og:image"]');
  if (ogImage && product.photos[0]) ogImage.setAttribute('content', `https://uretrappin.com/${product.photos[0]}`);

  const twitterImage = document.querySelector('meta[name="twitter:image"]');
  if (twitterImage && product.photos[0]) twitterImage.setAttribute('content', `https://uretrappin.com/${product.photos[0]}`);

  const ogUrl = document.querySelector('meta[property="og:url"]');
  if (ogUrl) ogUrl.setAttribute('content', `https://uretrappin.com/product.html${location.search}`);
}

/* product.details è {it:[...], en:[...]} (non una singola lista, a
   differenza di nome/prezzo/foto che sono uguali in entrambe le lingue)
   — currentLang viene da js/common.js. Il fallback a .it copre il caso
   di un prodotto senza traduzione inglese ancora scritta. */
function renderProductDetails(product){
  const list = product.details[currentLang] || product.details.it;
  document.getElementById('productDetails').innerHTML = list.map(d => `<li>${d}</li>`).join('');
}

async function loadProductDetail(){
  const page = document.getElementById('productPage');
  if (!page) return;

  const id = Number(new URLSearchParams(location.search).get('id'));

  try {
    // t() (testi tradotti) è utilizzabile solo dopo che il dizionario è caricato
    await i18nReady;
    const response = await fetch('data/products.json');
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const products = await response.json();
    const product = products[id - 1];

    if (!product){
      page.innerHTML = '<p class="no-events" data-i18n="product.notFound">Prodotto non trovato.</p>';
      translate(page);
      return;
    }

    updateProductMeta(product);
    renderProductDetails(product);

    document.getElementById('productName').textContent = product.name;
    const priceEl = document.getElementById('productPrice');
priceEl.classList.toggle('has-discount', Boolean(product.originalPrice));

if (product.originalPrice) {
  priceEl.innerHTML =
    `<span class="current-price">${product.price}</span>` +
    `<span class="original-price">${product.originalPrice}</span>`;
} else {
  priceEl.textContent = product.price;
}

    const availabilityEl = document.getElementById('productAvailability');
    const mainPhotoEl = document.getElementById('productMainPhoto');
    mainPhotoEl.src = product.photos[0];
    mainPhotoEl.alt = product.name;
    setupProductThumbs(product.photos, product.name, mainPhotoEl, document.getElementById('productThumbs'));

    const sizeField = document.getElementById('sizeField');
    const sizeSelect = document.getElementById('sizeSelect');
    const buyButton = document.getElementById('buyButton');
    const codButton = document.getElementById('codButton');
    const washingField = document.getElementById('washingField');

    if (product.sizes && product.sizes.length){
      renderSizeSelect(product, sizeSelect);
      // Cambiando taglia possono cambiare sia il badge sopra il prezzo
      // che i pulsanti, quindi si aggiornano sempre insieme.
      sizeSelect.addEventListener('change', () => updateAvailability(product, sizeSelect, availabilityEl, buyButton, codButton));
    } else {
      sizeField.style.display = 'none';
    }
    // Solo sulle 2 T-shirt (data/products.json: "washingInstructions":
    // true) — non sui Long Sleeve né sugli accessori.
    if (washingField) washingField.style.display = product.washingInstructions ? '' : 'none';
    updateSizeGuideImages(product);
    updateAvailability(product, sizeSelect, availabilityEl, buyButton, codButton);

    // Testi che dipendono dalla lingua ("Esaurito"/"Sold out" compreso,
    // sia nel badge sopra sia nelle taglie e nei pulsanti): vanno
    // rigenerati se l'utente cambia lingua.
    document.addEventListener('langchange', () => {
      updateProductMeta(product);
      renderProductDetails(product);
      if (product.sizes && product.sizes.length) renderSizeSelect(product, sizeSelect);
      updateAvailability(product, sizeSelect, availabilityEl, buyButton, codButton);
    });

    setupProductAccordion();
    setupSizeGuideLightbox();

    const relatedGrid = document.getElementById('relatedProducts');
    if (relatedGrid){
      relatedGrid.innerHTML = products
        .map((p, i) => ({ product: p, cardId: i + 1 }))
        .filter(entry => entry.cardId !== id)
        .map(entry => renderProductCard(entry.product, entry.cardId))
        .join('');
      // Le card possono contenere "Esaurito" (data-i18n): senza questa
      // chiamata resterebbe in italiano anche con la lingua inglese.
      translate(relatedGrid);
    }
  } catch (err) {
    console.error('Errore nel caricamento di data/products.json:', err);
    page.innerHTML = '<p class="no-events" data-i18n="product.error">Impossibile caricare il prodotto al momento.</p>';
    translate(page);
  }
}

loadProductDetail();
