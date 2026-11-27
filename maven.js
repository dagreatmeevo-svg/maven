// Maven’s gallery, language switch and Pro checkout.
(() => {
  const html = document.documentElement;
  const t = (ar, en) => (html.lang === 'en' ? en : ar);
  const { gsap } = window;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const demoDialog = document.querySelector('.demo-dialog');
  const demo = demoDialog.querySelector('video');
  const demoTitle = demoDialog.querySelector('h2');

  document.querySelectorAll('.reel-play').forEach((button) => {
    button.hidden = false;
    button.addEventListener('click', () => {
      const skill = button.closest('.skill');
      demoTitle.textContent = skill.querySelector('h3').textContent;
      demo.poster = skill.querySelector('.reel-video').src;
      demo.src = button.dataset.src;
      demoDialog.showModal();
      demo.play().catch(() => {});
    });
  });
  demoDialog.addEventListener('close', () => {
    demo.pause();
    demo.removeAttribute('src');
    demo.load();
  });

  document.querySelectorAll('.video[data-yt]').forEach((box) => {
    const link = box.querySelector('.video-play');
    link.addEventListener('click', (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const frame = document.createElement('iframe');
      frame.src = `https://www.youtube-nocookie.com/embed/${box.dataset.yt}?autoplay=1&rel=0`;
      frame.title = box.closest('.skill').querySelector('h3').textContent;
      frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      box.replaceChildren(frame);
      box.nextElementSibling.querySelector('.watch-on-youtube').hidden = false;
      frame.focus();
    });
  });

  const stage = document.querySelector('.cels');
  const frames = [...stage.querySelectorAll('.cel')];
  const artwork = frames.map((frame) => frame.querySelector('.cel-art'));
  const frameNames = [...document.querySelectorAll('[data-frame-name]')];
  const frameControls = document.querySelector('.stack-controls');
  const slots = [0, 1, 3, 2]; // front, next, hidden, previous
  const nextKey = () => html.dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
  let currentFrame = 0;
  let galleryMotion;
  const moveGallery = (configure) => {
    galleryMotion?.revert();
    galleryMotion = null;
    if (!gsap || reduceMotion.matches) return;
    galleryMotion = gsap.timeline({
      defaults: { duration: .38, ease: 'power3.out' },
      onComplete: () => {
        gsap.set(artwork, { clearProps: 'transform,opacity' });
        galleryMotion = null;
      },
    });
    configure(galleryMotion);
  };
  if (!location.hash && window.scrollY < 100) {
    moveGallery((motion) => {
      motion.from([artwork[1], artwork[3]], { y: 20, opacity: .45, stagger: .06 })
        .from(artwork[0], { y: -14, opacity: .65, rotationX: -18 }, .1);
    });
  }
  const showFrame = (step) => {
    currentFrame = (currentFrame + step + frames.length) % frames.length;
    frames.forEach((frame, index) => {
      const position = slots[(index - currentFrame + frames.length) % frames.length];
      frame.dataset.position = position;
      frameNames[index].hidden = position !== 0;
      frame.setAttribute('aria-hidden', String(position !== 0));
    });
    const direction = html.dir === 'rtl' ? -1 : 1;
    const sides = frames.filter((frame) => ['1', '2'].includes(frame.dataset.position))
      .map((frame) => frame.querySelector('.cel-art'));
    moveGallery((motion) => {
      motion.from(artwork[currentFrame], { x: step * direction * 18, opacity: .65, rotationX: -28, ease: 'steps(6)' })
        .from(sides, { y: 7, opacity: .7, stagger: .04 }, .05);
    });
  };
  reduceMotion.addEventListener('change', () => {
    if (!reduceMotion.matches) return;
    galleryMotion?.revert();
    galleryMotion = null;
  });
  frameControls.hidden = false;
  frameControls.querySelectorAll('button').forEach((button) => {
    button.addEventListener('click', () => showFrame(Number(button.dataset.step)));
  });
  frameControls.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    showFrame(event.key === nextKey() ? 1 : -1);
  });
  let swipe;
  stage.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'touch' && event.isPrimary) {
      swipe = { id: event.pointerId, x: event.clientX, y: event.clientY };
    }
  });
  stage.addEventListener('pointercancel', () => { swipe = null; });
  stage.addEventListener('pointerup', (event) => {
    if (swipe?.id !== event.pointerId) return;
    const dx = event.clientX - swipe.x;
    const dy = event.clientY - swipe.y;
    swipe = null;
    if (Math.abs(dx) < 38 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    showFrame(dx * (html.dir === 'rtl' ? 1 : -1) > 0 ? 1 : -1);
  });

  const languageButton = document.querySelector('.language-switch');
  const textNodes = [...document.querySelectorAll('[data-en]')];
  const labelNodes = [...document.querySelectorAll('[data-en-label]')];
  const altNodes = [...document.querySelectorAll('[data-en-alt]')];
  altNodes.forEach((el) => { el.dataset.arAlt = el.alt; });
  textNodes.forEach((el) => { el.dataset.ar = el.innerHTML; });
  labelNodes.forEach((el) => { el.dataset.arLabel = el.getAttribute('aria-label'); });
  const titles = { ar: document.title, en: 'Maven | Claude skills and Maven Pro' };

  const apply = (lang) => {
    const en = lang === 'en';
    html.lang = lang;
    html.dir = en ? 'ltr' : 'rtl';
    textNodes.forEach((el) => { el.innerHTML = en ? el.dataset.en : el.dataset.ar; });
    labelNodes.forEach((el) => el.setAttribute('aria-label', en ? el.dataset.enLabel : el.dataset.arLabel));
    altNodes.forEach((el) => { el.alt = en ? el.dataset.enAlt : el.dataset.arAlt; });
    document.querySelectorAll('.video iframe').forEach((frame) => { frame.title = frame.closest('.skill').querySelector('h3').textContent; });
    languageButton.lang = en ? 'ar' : 'en';
    document.title = titles[lang];
    try { localStorage.setItem('maven-lang', lang); } catch {}
  };

  let saved = null;
  try { saved = localStorage.getItem('maven-lang'); } catch {}
  if (saved === 'en') apply('en');

  // ---------------- Maven Pro ----------------
  // Subscribe -> the worker makes a Wayl link -> Wayl sends the buyer back with ?pro=return&ref=...
  // -> we confirm the payment and show the order code + a button that opens the bot.
  const local = /^(localhost|127.0.0.1)$/.test(location.hostname) && new URLSearchParams(location.search).get('api') === 'local';
  const api = local ? 'http://localhost:8787' : document.querySelector('meta[name="maven-api"]')?.content ||
    (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'http://localhost:8787' : '');
  const params = new URLSearchParams(location.search);
  const ownerKey = params.get('k');  // owner test checkouts before Wayl goes live

  const offer = document.querySelector('.offer');
  let until = Date.parse(offer.dataset.until);
  let price = '2$';
  let regularPrice = '';
  const priceFields = document.querySelectorAll('[data-price-usd]');
  const offerNote = document.querySelector('[data-offer-only]');
  const offerDate = offerNote.querySelector('[data-offer-date]');
  const countdown = offerNote.querySelector('.countdown');
  const digits = [...countdown.querySelectorAll('[data-count]')];
  const countdownFormats = {};
  for (const [lang, locale] of [['ar', 'ar-IQ-u-nu-arab'], ['en', 'en-GB']]) {
    countdownFormats[lang] = {
      date: new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', timeZone: 'Asia/Baghdad' }),
      number: new Intl.NumberFormat(locale, { minimumIntegerDigits: 2, useGrouping: false }),
    };
  }
  let countdownTimer;

  const tick = () => {
    const remaining = until - Date.now();
    if (remaining <= 0) {
      renderPrice();
      return;
    }
    const seconds = Math.ceil(remaining / 1000);
    const units = [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60];
    const number = countdownFormats[html.lang].number;
    digits.forEach((digit, index) => {
      const text = number.format(units[index]);
      if (digit.textContent !== text) digit.textContent = text;
    });
    if (!document.hidden) countdownTimer = setTimeout(tick, (remaining - 1) % 1000 + 1);
  };

  const renderPrice = () => {
    clearTimeout(countdownTimer);
    const showingOffer = Date.now() < until;
    const label = showingOffer ? price : regularPrice;
    const isDollar = label.endsWith('$');
    priceFields.forEach((field) => {
      field.hidden = !label;
      field.firstElementChild.textContent = isDollar ? label.slice(0, -1) : label;
      field.lastElementChild.textContent = isDollar ? '$' : '';
      field.classList.toggle('price-iqd', label.endsWith('IQD'));
    });
    offerNote.hidden = !showingOffer;
    if (!showingOffer) return;

    const date = countdownFormats[html.lang].date.format(until - 1);
    offerDate.textContent = t(`سعر الافتتاح لحد ${date}.`, `Launch price until ${date}.`);
    countdown.hidden = false;
    tick();
  };

  if (api) {
    fetch(`${api}/api/price`).then((response) => {
      if (!response.ok) throw new Error(response.status);
      return response.json();
    }).then((p) => {
      if (!Number.isFinite(p.iqd)) return;
      regularPrice = Number.isFinite(p.regularIqd) ? `${p.regularIqd.toLocaleString('en-US')} IQD` : '';
      until = Number(p.promoUntil) || 0;
      const label = p.usd ? `${p.usd}$` : `${p.iqd.toLocaleString('en-US')} IQD`;
      if (until) price = label;
      else regularPrice = label;
      renderPrice();
    }).catch(() => {});
  }
  renderPrice();
  document.addEventListener('visibilitychange', renderPrice);
  languageButton.addEventListener('click', () => {
    apply(html.lang === 'en' ? 'ar' : 'en');
    renderPrice();
  });

  const writeCopy = async (source) => {
    try {
      await navigator.clipboard.writeText(source.textContent);
      return true;
    } catch {
      const selection = window.getSelection();
      if (!selection) return false;
      const range = document.createRange();
      range.selectNodeContents(source);
      selection.removeAllRanges();
      selection.addRange(range);
      try {
        if (!document.execCommand('copy')) return false;
      } catch {
        return false;
      }
      selection.removeAllRanges();
      return true;
    }
  };
  document.querySelectorAll('[data-copy-target]').forEach((button) => {
    const source = document.getElementById(button.dataset.copyTarget);
    const label = button.querySelector('span');
    const status = button.closest('dialog, section').querySelector('[role="status"]');
    let reset;
    button.hidden = false;
    button.addEventListener('click', async () => {
      const copied = await writeCopy(source);
      clearTimeout(reset);
      status.textContent = copied ? t('تم النسخ.', 'Copied.') : t('حدد النص وانسخه يدوياً.', 'Select and copy the text.');
      button.toggleAttribute('data-copied', copied);
      label.textContent = copied ? t('تم النسخ', 'Copied') : t('حدد النص', 'Select text');
      reset = setTimeout(() => {
        button.removeAttribute('data-copied');
        label.textContent = t(label.dataset.ar, label.dataset.en);
        status.textContent = '';
      }, 2200);
    });
  });

  const buttons = [...document.querySelectorAll('.pro-subscribe')];
  // Lucian UX/UI Prompt #379 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#379
  const flame = document.querySelector('.subscribe-flame');
  const flameButton = flame.closest('button');
  const flameLayers = [[40, 126, 0, 1], [28, 88, 1.7, .8], [15, 48, 3.1, .55]];
  const flameProfile = [[.05, .6], [.19, .96], [.37, 1], [.55, .8], [.71, .52], [.85, .26]];
  const flamePaths = [...flame.querySelectorAll('path')];
  const drawFlame = (time) => flameLayers.forEach(([width, height, phase, sway], index) => {
    const shift = (fraction) => (
      Math.sin(time * 1.7 + phase) * .6 + Math.sin(time * 2.9 + phase * 2) * .4
    ) * height * .13 * sway * fraction ** 1.5;
    const right = [];
    const left = [];
    for (const [fraction, spread] of flameProfile) {
      const y = 138 - fraction * height;
      const x = spread * width;
      right.push([60 + x + shift(fraction) + Math.sin(time * 6.1 + fraction * 7 + phase) * width * .07 * fraction, y]);
      left.unshift([60 - x + shift(fraction) - Math.sin(time * 5.3 + fraction * 6 + phase + 2) * width * .07 * fraction, y]);
    }
    const tip = [60 + shift(1) + Math.sin(time * 4.3 + phase) * width * .12, 138 - height * (1 + Math.sin(time * 5.2 + phase) * .035)];
    const points = [[60, 138], ...right, tip, tip, ...left];
    const count = points.length;
    const curves = points.map((point, i) => {
      const prev = points[(i - 1 + count) % count];
      const next = points[(i + 1) % count];
      const after = points[(i + 2) % count];
      const firstControl = point.map((value, axis) => value + (next[axis] - prev[axis]) / 6);
      const secondControl = next.map((value, axis) => value - (after[axis] - point[axis]) / 6);
      return `C${[...firstControl, ...secondControl, ...next].map((value) => value.toFixed(1)).join(' ')}`;
    }).join('');
    flamePaths[index].setAttribute('d', `M60 138${curves}Z`);
  });
  let flameFrame;
  const animateFlame = () => {
    if (reduceMotion.matches) return;
    cancelAnimationFrame(flameFrame);
    const start = performance.now();
    const frame = (now) => {
      const time = Math.max(0, (now - start) / 1000);
      if (reduceMotion.matches || time >= 2.4) {
        drawFlame(0);
        return;
      }
      drawFlame(time);
      flameFrame = requestAnimationFrame(frame);
    };
    flameFrame = requestAnimationFrame(frame);
  };
  drawFlame(0);
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      animateFlame();
    }, { threshold: .5 });
    observer.observe(flameButton);
  }
  flameButton.addEventListener('pointerenter', (event) => { if (event.pointerType !== 'touch') animateFlame(); });
  flameButton.addEventListener('focus', () => { if (flameButton.matches(':focus-visible')) animateFlame(); });
  flameButton.addEventListener('click', animateFlame);

  // Lucian UX/UI Prompt #006 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#006
  const showSubscribeRipple = (button, event) => {
    if (reduceMotion.matches) return;
    const bounds = button.getBoundingClientRect();
    const width = button.offsetWidth;
    const height = button.offsetHeight;
    const scale = bounds.width / width || 1;
    const x = event.detail ? (event.clientX - bounds.left) / scale : width / 2;
    const y = event.detail ? (event.clientY - bounds.top) / scale : height / 2;
    const radius = Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
    const ripple = document.createElement('span');
    ripple.className = 'u006-ink';
    ripple.setAttribute('aria-hidden', 'true');
    ripple.style.left = `${x}px`;
    ripple.style.top = `${y}px`;
    ripple.style.setProperty('--ripple-scale', (radius / 10 + .4).toFixed(2));
    button.querySelector('.u006-ink')?.remove();
    button.append(ripple);
    setTimeout(() => ripple.remove(), 900);
  };
  const say = (btn, msg) => {
    const box = btn.parentElement.querySelector('.pro-status');
    box.hidden = !msg; box.innerHTML = msg || '';
  };
  const setCheckoutPending = (btn, pending) => {
    buttons.forEach((button) => { button.disabled = pending; });
    btn.setAttribute('aria-busy', String(pending));
    btn.querySelector('.subscribe-label').hidden = pending;
    btn.querySelector('.subscribe-wait').hidden = !pending;
  };
  window.addEventListener('pageshow', (event) => {
    if (!event.persisted) return;
    renderPrice();
    const pending = buttons.find((button) => button.getAttribute('aria-busy') === 'true');
    if (pending) setCheckoutPending(pending, false);
  });
  buttons.forEach((btn) => btn.addEventListener('click', async (event) => {
    if (!api) return;
    const wasFocused = document.activeElement === btn;
    showSubscribeRipple(btn, event);
    buttons.forEach((button) => say(button, ''));
    setCheckoutPending(btn, true);
    try {
      const r = await fetch(`${api}/api/checkout${ownerKey ? `?k=${encodeURIComponent(ownerKey)}` : ''}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ returnTo: location.origin + location.pathname }),
      });
      const data = await r.json().catch(() => ({}));
      if (r.status === 503) {
        say(btn, t('الاشتراك يفتح خلال أيام. تابع <a href="https://t.me/Maveniq" target="_blank" rel="noopener">قناة التيليجرام</a> حتى توصلك أول ما يفتح.',
          'Subscriptions open in a few days. Follow the <a href="https://t.me/Maveniq" target="_blank" rel="noopener">Telegram channel</a> to hear first.'));
      } else if (!r.ok || !data.url) {
        throw new Error(data.error || r.status);
      } else {
        try { localStorage.setItem('maven-pro-ref', data.ref); } catch {}
        location.href = data.url;
        return;
      }
    } catch (e) {
      console.error(e);
      say(btn, t('صفحة الدفع ما فتحت. جرّب مرة ثانية بعد دقيقة.', 'The payment page did not open. Try again in a minute.'));
    }
    setCheckoutPending(btn, false);
    if (wasFocused && document.activeElement === document.body) btn.focus({ preventScroll: true });
  }));

  // Back from Wayl
  let ref = params.get('ref') || params.get('referenceId');
  if (!ref && params.get('pro') === 'return') { try { ref = localStorage.getItem('maven-pro-ref'); } catch {} }
  const dialog = document.querySelector('.paid');
  if (!ref || !/^pro-[0-9a-f-]{36}$/.test(ref) || !api || !dialog) return;

  const state = (name) => {
    dialog.querySelectorAll('.paid-state').forEach((el) => {
      el.hidden = el.dataset.state !== name;
      if (!el.hidden) dialog.setAttribute('aria-labelledby', el.querySelector('h2').id);
    });
  };
  state('checking');
  dialog.showModal();
  dialog.addEventListener('close', () => history.replaceState(null, '', location.pathname + (ownerKey ? `?k=${encodeURIComponent(ownerKey)}` : '')));

  const codeEl = dialog.querySelector('[data-code]');

  let tries = 0;
  const poll = async () => {
    tries += 1;
    try {
      const o = await fetch(`${api}/api/order/${ref}`).then((r) => r.json());
      if (o.status === 'paid') {
        codeEl.textContent = o.code;
        dialog.querySelector('.paid-bot').href = o.bot;
        return state('paid');
      }
      if (o.status === 'failed') return state('failed');
      if (tries < 20) return setTimeout(poll, 3000);
    } catch (e) { console.error(e); }
    state('pending');
  };
  poll();
})();
