(() => {
  const params = new URLSearchParams(location.search);
  const page = document.querySelector('[data-receipt]');
  const readStored = (storage, key) => {
    try { return window[storage].getItem(key); } catch { return null; }
  };
  // Wayl may append /?referenceId=… to the last value of our original return query.
  const orderRef = (value) => value?.match(/^(pro-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})(?=$|\/(?:\?|$))/i)?.[1].toLowerCase();
  const returnedRef = orderRef(params.get('ref')) || orderRef(params.get('referenceId'));
  const hasReturnedRef = params.has('ref') || params.has('referenceId');

  if (!page) {
    // Existing Wayl links still return to the homepage.
    if (params.get('pro') === 'return' || returnedRef) {
      const receipt = new URL('receipt.html', location.href);
      if (returnedRef) receipt.searchParams.set('ref', returnedRef);
      else if (hasReturnedRef) receipt.searchParams.set('ref', '');
      if (params.get('api') === 'local') receipt.searchParams.set('api', 'local');
      location.replace(receipt.href);
    }
    return;
  }

  const html = document.documentElement;
  const text = [...document.querySelectorAll('[data-en]')];
  const language = document.querySelector('.language-switch');
  const copyStatus = page.querySelector('.paid-copy-status');
  text.forEach((element) => { element.dataset.ar = element.textContent; });
  const applyLanguage = (lang) => {
    html.lang = lang;
    html.dir = lang === 'en' ? 'ltr' : 'rtl';
    language.lang = lang === 'en' ? 'ar' : 'en';
    document.title = lang === 'en' ? 'Payment receipt | Maven Pro' : 'وصل الدفع | ماڤن برو';
    text.forEach((element) => { element.textContent = element.dataset[lang]; });
    copyStatus.hidden = true;
    try { localStorage.setItem('maven-lang', lang); } catch {}
  };
  applyLanguage(readStored('localStorage', 'maven-lang') === 'en' ? 'en' : 'ar');
  language.addEventListener('click', () => applyLanguage(html.lang === 'en' ? 'ar' : 'en'));

  const sections = [...page.querySelectorAll('[data-state]')];
  const showState = (name) => {
    for (const section of sections) {
      section.hidden = section.dataset.state !== name;
      if (!section.hidden) section.querySelector('h1').focus({ preventScroll: true });
    }
  };
  const storedRef = () => orderRef(readStored('sessionStorage', 'maven-pro-ref')) || orderRef(readStored('localStorage', 'maven-pro-ref'));
  const ref = returnedRef || (!hasReturnedRef ? storedRef() : null);
  if (!ref) {
    showState('missing');
    return;
  }

  const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) &&
    (params.get('api') === 'local' || readStored('localStorage', 'maven-pro-local-api') === 'true');
  const api = local ? 'http://localhost:8787' : document.querySelector('meta[name="maven-api"]').content;
  const canonical = new URL(location.pathname, location.origin);
  canonical.searchParams.set('ref', ref);
  if (local) canonical.searchParams.set('api', 'local');
  history.replaceState(null, '', canonical);

  const code = page.querySelector('[data-code]');
  page.querySelector('.paid-copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(code.textContent);
      copyStatus.textContent = html.lang === 'en' ? 'Code copied.' : 'تم نسخ الكود.';
    } catch {
      window.getSelection()?.selectAllChildren(code);
      copyStatus.textContent = html.lang === 'en' ? 'Copy the selected code.' : 'انسخ الكود المحدد.';
    }
    copyStatus.hidden = false;
  });

  async function checkPayment() {
    showState('checking');
    const deadline = Date.now() + 60_000;
    const poll = async () => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8_000);
      try {
        const response = await fetch(`${api}/api/order/${ref}`, {
          cache: 'no-store', signal: controller.signal,
        });
        if (!response.ok) throw new Error(`Order status ${response.status}`);
        const order = await response.json();
        if (order.status === 'paid') {
          if (order.claimed) return showState('claimed');
          if (/^MP-[0-9A-F]{8}$/.test(order.code)) {
            code.textContent = order.code;
            return showState('paid');
          }
        }
        if (order.status === 'failed') return showState('failed');
      } catch {
        // A brief network or payment-provider error can clear before the next check.
      } finally {
        clearTimeout(timeout);
      }
      if (Date.now() < deadline) setTimeout(poll, 3_000);
      else showState('pending');
    };
    await poll();
  }

  page.querySelector('[data-retry]').addEventListener('click', checkPayment);
  checkPayment();
})();
