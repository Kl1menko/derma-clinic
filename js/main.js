/* Dermline — головна сторінка. Без залежностей. */
(() => {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ---------- Шапка: прозора над hero, суцільна після прокрутки ---------- */
  const header = $('#header');

  /* ---------- Hero ---------- */
  const hero = $('.hero5');
  header.classList.add('on-light'); // світла сторінка — темний текст шапки

  const onScroll = () => {
    // шапка прозора, поки фото розкрите; суцільна — після hero
    const limit = hero ? hero.offsetHeight - window.innerHeight * 0.6 : 80;
    header.classList.toggle('is-solid', window.scrollY > limit);
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Hero: «вікно» розкривається під час прокрутки ---------- */
  if (hero) {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const intro = $('[data-h5-intro]', hero);
    const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
    const ease = t => 1 - Math.pow(1 - t, 3);
    const lerp = (a, b, t) => a + (b - a) * t;
    let start = {}, ticking = false;

    const measure = () => {
      const vw = window.innerWidth, vh = hero.firstElementChild.clientHeight;
      const mobile = vw <= 760;
      const w0 = mobile ? vw - 32 : Math.min(1040, vw - 160);
      const introBottom = intro.offsetTop + intro.offsetHeight;
      start = {
        x: (vw - w0) / 2,
        t: Math.min(introBottom + (mobile ? 24 : 40), vh - 140),
        b: mobile ? 16 : 28,
        r: mobile ? 22 : 32,
        vh,
      };
      // зсув фото вниз, щоб у закритому віконці була середина кадру (верх закритий маскою)
      start.shift = start.t * 0.62;
    };

    const render = () => {
      ticking = false;
      const track = hero.offsetHeight - start.vh;
      const raw = reduce ? 0 : clamp(-hero.getBoundingClientRect().top / track);
      const p = ease(clamp(raw / 0.62));            // розкриття
      const q = clamp((raw - 0.5) / 0.3);           // поява інформації
      const s = hero.style;
      s.setProperty('--t', `${lerp(start.t, 0, p)}px`);
      s.setProperty('--x', `${lerp(start.x, 0, p)}px`);
      s.setProperty('--b', `${lerp(start.b, 0, p)}px`);
      s.setProperty('--r', `${lerp(start.r, 0, p)}px`);
      s.setProperty('--zoom', lerp(1.18, 1, p).toFixed(4));
      // у закритому віконці показуємо середину кадру, а не підлогу
      s.setProperty('--img-y', `${lerp(start.shift, 0, p)}px`);
      s.setProperty('--veil', clamp(p * 1.4 - 0.2).toFixed(3));
      s.setProperty('--intro-y', `${-p * 90}px`);
      s.setProperty('--intro-o', clamp(1 - p * 1.8).toFixed(3));
      s.setProperty('--over-o', q.toFixed(3));
      s.setProperty('--over-y', `${(1 - q) * 30}px`);
      s.setProperty('--hint-o', clamp(1 - raw * 6).toFixed(3));
      hero.classList.toggle('is-open', q > 0.5);
      intro.style.pointerEvents = p > 0.4 ? 'none' : '';
    };
    const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(render); } };
    measure(); render();
    window.addEventListener('scroll', req, { passive: true });
    window.addEventListener('resize', () => { measure(); render(); });
    document.fonts && document.fonts.ready.then(() => { measure(); render(); });
  }

  /* ---------- Мобільне меню ---------- */
  const burger = $('.burger');
  const mmenu = $('#mmenu');
  if (burger && mmenu) {
    const setMenu = open => {
      mmenu.hidden = !open;
      burger.setAttribute('aria-expanded', open);
      document.body.classList.toggle('menu-open', open);
    };
    burger.addEventListener('click', () => setMenu(mmenu.hidden));
    $$('a, [data-book]', mmenu).forEach(a => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

    // напрями: відкритий лише один (запасний варіант для браузерів без <details name>)
    const groups = $$('.mm-group', mmenu);
    groups.forEach(d => d.addEventListener('toggle', () => {
      if (!d.open) return;
      groups.forEach(o => { if (o !== d) o.open = false; });
      const box = $('.mmenu__scroll', mmenu);
      setTimeout(() => {
        const top = d.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - 8;
        box.scrollTo({ top, behavior: 'smooth' });
      }, 60);
    }));
  }

  /* ---------- Мегаменю: hover + клік + Esc ---------- */
  const mega = $('.nav__item--mega');
  if (mega) {
    const btn = $('.nav__link', mega);
    let t;
    const set = (open) => {
      mega.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', open);
    };
    mega.addEventListener('mouseenter', () => { clearTimeout(t); set(true); });
    mega.addEventListener('mouseleave', () => { t = setTimeout(() => set(false), 160); });
    btn.addEventListener('click', () => set(!mega.classList.contains('is-open')));
    $$('a', mega).forEach(a => a.addEventListener('click', () => set(false)));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
    document.addEventListener('click', e => { if (!mega.contains(e.target)) set(false); });

    // напрями зліва: наведення/фокус показує послуги напряму праворуч
    const tabs = $$('[data-mega-tab]', mega);
    const showTab = slug => {
      tabs.forEach(t => t.classList.toggle('is-active', t.dataset.megaTab === slug));
      $$('[data-mega-panel]', mega).forEach(p => (p.hidden = p.dataset.megaPanel !== slug));
    };
    tabs.forEach(t => {
      t.addEventListener('mouseenter', () => showTab(t.dataset.megaTab));
      t.addEventListener('focus', () => showTab(t.dataset.megaTab));
    });
  }

  /* ---------- До/після: жести на фото ----------
     Прозорий range на все фото лишається лише для клавіатури: на телефоні він
     забирав свайп, а в iOS реагував тільки на сам «бігунок». Вказівником керуємо тут:
     миша — тягнути будь-де; палець — тягнути біля лінії, тап переносить лінію,
     горизонтальний свайп деінде гортає (якщо є opts.swipe), вертикальний — прокрутка. */
  const clampPct = v => Math.max(0, Math.min(100, v));
  const setPos = (frame, range, v) => {
    v = clampPct(v);
    frame.style.setProperty('--pos', v + '%');
    range.value = Math.round(v);
  };
  const pctAt = (frame, x) => {
    const r = frame.getBoundingClientRect();
    return (x - r.left) / r.width * 100;
  };
  const compareGestures = (frame, range, opts = {}) => {
    const isActive = opts.isActive || (() => true);
    let g = null;
    range.addEventListener('input', () => setPos(frame, range, +range.value));
    frame.addEventListener('pointerdown', e => {
      if (e.button > 0) return;
      opts.onStart && opts.onStart();
      const active = isActive();
      const r = frame.getBoundingClientRect();
      const lineX = r.left + r.width * (+range.value / 100);
      g = {
        x0: e.clientX, y0: e.clientY, t0: e.timeStamp, active,
        nearLine: Math.abs(e.clientX - lineX) < 40,
        mode: active && e.pointerType === 'mouse' ? 'compare' : 'pending',
      };
      frame.setPointerCapture(e.pointerId);
      if (e.pointerType === 'mouse') e.preventDefault(); // без виділення й перетягування картинки
      if (g.mode === 'compare') setPos(frame, range, pctAt(frame, e.clientX));
    });
    frame.addEventListener('pointermove', e => {
      if (!g) return;
      const dx = e.clientX - g.x0, dy = e.clientY - g.y0;
      if (g.mode === 'pending') {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        if (Math.abs(dy) > Math.abs(dx)) { g = null; return; } // це прокрутка сторінки
        g.mode = g.active && (g.nearLine || !opts.swipe) ? 'compare' : opts.swipe ? 'swipe' : null;
        if (!g.mode) { g = null; return; }
      }
      if (g.mode === 'compare') setPos(frame, range, pctAt(frame, e.clientX));
      else opts.swipe.move(dx);
    });
    const end = e => {
      if (!g) return;
      const dx = e.clientX - g.x0;
      if (g.mode === 'swipe') {
        opts.swipe.end(e.type === 'pointerup' ? dx : 0, dx / Math.max(1, e.timeStamp - g.t0));
      } else if (g.mode === 'pending' && e.type === 'pointerup') { // тап
        if (!g.active) opts.onTap && opts.onTap();
        else {
          frame.classList.add('is-snap');
          setPos(frame, range, pctAt(frame, e.clientX));
          setTimeout(() => frame.classList.remove('is-snap'), 350);
        }
      }
      g = null;
    };
    frame.addEventListener('pointerup', end);
    frame.addEventListener('pointercancel', end);
  };

  /* ---------- Окремий слайдер до/після (сторінка послуги) ---------- */
  $$('.ba--solo').forEach(s => compareGestures($('.ba__frame', s), $('.ba__range', s)));

  /* ---------- Сторінка послуги: активний розділ + мобільна панель запису ---------- */
  const tabs = $('[data-svc-tabs]');
  if (tabs && 'IntersectionObserver' in window) {
    const links = $$('a', tabs);
    const secs = links.map(a => $(a.getAttribute('href'))).filter(Boolean);
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (!en.isIntersecting) return;
      const strip = links[0].parentElement;
      links.forEach(a => {
        const on = a.getAttribute('href') === '#' + en.target.id;
        a.classList.toggle('is-active', on);
        // прокручуємо ЛИШЕ стрічку вкладок (scrollIntoView смикав усю сторінку)
        if (on && strip.scrollWidth > strip.clientWidth) {
          strip.scrollTo({ left: a.offsetLeft - (strip.clientWidth - a.offsetWidth) / 2, behavior: 'smooth' });
        }
      });
    }), { rootMargin: '-45% 0px -50% 0px' });
    secs.forEach(s => io.observe(s));
  }
  const bar = $('[data-svc-bar]');
  if (bar) {
    const heroEl = $('.sv-hero');
    const toggleBar = () => {
      const past = heroEl.getBoundingClientRect().bottom < 0;
      const atForm = $('#booking').getBoundingClientRect().top < window.innerHeight;
      bar.classList.toggle('is-on', past && !atForm);
    };
    toggleBar();
    window.addEventListener('scroll', toggleBar, { passive: true });
  }

  /* ---------- Результати до/після ---------- */
  const results = $('[data-results]');
  if (results) {
    const track = $('[data-results-track]', results);
    const slides = $$('[data-ba]', results);
    const count = $('[data-results-count]', results);
    // на телефоні починаємо з першого фото, на ПК — із середнього
    const mobile = matchMedia('(max-width: 760px)');
    let active = mobile.matches ? 0 : Math.floor(slides.length / 2);
    let base = 0; // зсув стрічки для поточного слайда

    // підказка на фото (видно на мобільному до першого дотику)
    slides.forEach(s => $('.ba__frame', s).insertAdjacentHTML('beforeend',
      '<span class="ba__hint" aria-hidden="true"><svg class="ic" style="transform:scaleX(-1)"><use href="#i-arrow"/></svg>Потягніть, щоб порівняти<svg class="ic"><use href="#i-arrow"/></svg></span>'));

    // крапки (видно на мобільному)
    const dots = document.createElement('div');
    dots.className = 'results__dots';
    dots.innerHTML = slides.map((_, i) =>
      `<button type="button" aria-label="Результат ${i + 1}"></button>`).join('');
    count.after(dots);
    const dotBtns = $$('button', dots);
    dotBtns.forEach((b, i) => b.addEventListener('click', () => go(i)));

    // значення змінних можуть бути у vw: parseFloat('84vw') дав би 84 «пікселі»,
    // тож переводимо в пікселі через браузер
    const probe = document.createElement('div');
    probe.style.cssText = 'position:absolute;visibility:hidden;height:0;pointer-events:none';
    results.append(probe);
    const px = name => { probe.style.width = `var(${name})`; return probe.getBoundingClientRect().width; };

    const layout = () => {
      const wA = px('--w-active');
      const wS = px('--w-side');
      const gap = px('--gap');
      const center = active * (wS + gap) + wA / 2;
      const W = results.clientWidth;
      base = W / 2 - center;
      if (mobile.matches) {
        // крайні фото притискаємо до країв, щоб не було порожнечі збоку
        const pad = 20, total = (slides.length - 1) * (wS + gap) + wA;
        base = Math.min(pad, Math.max(W - pad - total, base));
      }
      track.classList.remove('is-dragging');
      results.scrollLeft = 0; // старі браузери без overflow: clip могли прокрутити контейнер
      track.style.transform = `translateX(${base}px)`;
      slides.forEach((s, idx) => {
        s.classList.toggle('is-active', idx === active);
        $('.ba__range', s).tabIndex = idx === active ? 0 : -1;
        $('.ba__caption', s).tabIndex = idx === active ? 0 : -1;
      });
      dotBtns.forEach((b, i) => b.setAttribute('aria-current', i === active));
      count.textContent = `${active + 1} / ${slides.length}`;
    };
    const go = (idx) => { active = Math.max(0, Math.min(slides.length - 1, idx)); layout(); };

    const swipe = {
      move: dx => {
        const edge = (active === 0 && dx > 0) || (active === slides.length - 1 && dx < 0);
        track.classList.add('is-dragging');
        track.style.transform = `translateX(${base + dx * (edge ? 0.3 : 1)}px)`;
      },
      end: (dx, v) => {
        const dir = Math.abs(dx) > 50 || Math.abs(v) > 0.4 ? -Math.sign(dx) : 0;
        go(active + dir);
      },
    };
    slides.forEach((s, idx) => compareGestures($('.ba__frame', s), $('.ba__range', s), {
      isActive: () => idx === active,
      onTap: () => go(idx),
      onStart: () => results.classList.add('is-touched'),
      swipe,
    }));
    $$('[data-results-dir]', results).forEach(b =>
      b.addEventListener('click', () => go(active + Number(b.dataset.resultsDir))));
    window.addEventListener('resize', layout);
    layout();
    // фото слайдера поза екраном по горизонталі: вантажимо всі, коли секція близько
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(([en]) => {
        if (!en.isIntersecting) return;
        $$('img', results).forEach(img => (img.loading = 'eager'));
        io.disconnect();
        // підказка «лінію можна тягнути» — коли секція вже на екрані
        new IntersectionObserver(([v], o) => {
          if (v.isIntersecting) { results.classList.add('is-seen'); o.disconnect(); }
        }, { threshold: 0.5 }).observe(results);
      }, { rootMargin: '600px 0px' });
      io.observe(results);
    }
  }

  /* ---------- Підбір процедури ---------- */
  const P = {
    chystka: ['Чистка обличчя', '/services/chystka-oblychchya/'],
    piling: ['Хімічний пілінг', '/services/ximichnyj-pilinh/'],
    dmk: ['Догляд DMK', '/services/doglyad-dmk/'],
    guinot: ['Догляд Guinot', '/services/guinot/'],
    casmara: ['Догляд Casmara', '/services/casmara/'],
    meso: ['Мезотерапія', '/services/mesoterapia/'],
    mesopeel: ['Мезопіл', '/services/mesopeel/'],
    plasma: ['Плазмотерапія', '/services/plasmotherapia-endoret/'],
    ipl: ['Фотоомолодження IPL', '/services/ipl/'],
    hydra: ['Hydrafacial', '/services/hydrafacial/'],
    pigment: ['Лазерне видалення пігментації', '/services/vydalennja-pigmentacii/'],
    co2: ['Лазерне фракційне шліфування', '/services/laserne-shlifuvannya/'],
    rf: ['RF-ліфтинг', '/services/rf-lifting/'],
    bio: ['Біоревіталізація', '/services/biorevitalisation/'],
    smas: ['SMAS-ліфтинг', '/services/smas-lifting/'],
    botox: ['Ботулінотерапія', '/services/botox/'],
    contour: ['Контурна пластика', '/services/konturna-plastyka/'],
    aptos: ['Нитки APTOS', '/services/aptos/'],
    lipofil: ['Ліпофілінг', '/services/lipofilling/'],
    enzymes: ['Ферменти', '/services/fermenty/'],
    lipolysis: ['Лазерний ліполіз', '/services/laser-liposaction/'],
    crio: ['Кріоліполіз Crio T-Shok', '/services/crio-t-shok/'],
    vessels: ['Лазерне видалення судин', '/services/vydalennya-sudyn/'],
    subcision: ['Субцизія', '/services/likuvannya-rubtsiv/'],
    massage: ['Масаж', '/services/masage/'],
    wrap: ['Обгортання', '/services/obhortanya/'],
    endo: ['Ендосфера терапія', '/services/endosphera-therapia/'],
    nanoepil: ['Наноепіляція', '/services/doglyad-dmk/'],
    laserepil: ['Лазерна епіляція', '/services/laser-epilation/'],
  };
  const ZONES = {
    face: [
      ['Висипання, жирність шкіри, широкі пори', 'chystka piling dmk meso mesopeel plasma ipl hydra'],
      ['Нерівний тон шкіри, пігментація', 'piling guinot casmara meso mesopeel plasma pigment co2 ipl'],
      ['Дряблість шкіри', 'casmara dmk guinot rf bio meso mesopeel plasma co2 smas ipl'],
      ['Зморшки', 'botox contour co2 aptos smas'],
      ['Підтяжка обличчя', 'guinot rf contour aptos smas lipofil'],
      ['Темні кола під очима', 'guinot meso plasma contour lipofil pigment'],
      ['Друге підборіддя', 'meso enzymes smas aptos lipolysis crio'],
      ['Розширені судини, почервоніння, судинні зірочки', 'meso dmk botox vessels'],
      ['Сухість шкіри', 'guinot casmara meso plasma bio hydra'],
    ],
    body: [
      ['Рубці', 'enzymes plasma botox co2 subcision lipofil'],
      ['Підвищена пітливість (обличчя, долоні, підпахви)', 'botox'],
      ['Розтяжки', 'enzymes plasma co2'],
      ['Целюліт, дряблість шкіри', 'massage wrap endo meso enzymes lipolysis crio'],
      ['Локальні жирові відкладення', 'endo meso enzymes lipolysis crio'],
    ],
    hair: [
      ['Випадіння волосся, лупа, свербіж голови', 'meso plasma'],
      ['Небажане волосся', 'nanoepil laserepil'],
    ],
  };

  const concernsEl = $('[data-concerns]');
  const procsEl = $('[data-procs]');
  const titleEl = $('[data-concern-title]');
  let currentConcern = '';

  const showConcern = (zone, idx) => {
    const [title, keys] = ZONES[zone][idx];
    currentConcern = title;
    $$('.concern', concernsEl).forEach((b, i) => {
      b.classList.toggle('is-active', i === idx);
      b.setAttribute('aria-pressed', i === idx);
    });
    titleEl.textContent = title;
    procsEl.innerHTML = keys.split(' ').map((k, i) => {
      const [name, href] = P[k];
      return `<li style="animation-delay:${i * 35}ms"><a class="proc" href="${href}"><span>${name}</span><span class="proc__go"><svg class="ic"><use href="#i-arrow"/></svg></span></a></li>`;
    }).join('');
  };
  const showZone = (zone) => {
    $$('.tabs__btn').forEach(b => {
      const on = b.dataset.zone === zone;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on);
    });
    concernsEl.innerHTML = ZONES[zone].map(([t], i) =>
      `<li><button class="concern" type="button" data-i="${i}" aria-pressed="false">${t}</button></li>`).join('');
    $$('.concern', concernsEl).forEach(b => b.addEventListener('click', () => {
      showConcern(zone, Number(b.dataset.i));
      // на телефоні результат під списком: якщо його не видно — плавно підводимо
      const res = $('.picker__result');
      if (matchMedia('(max-width: 760px)').matches && res.getBoundingClientRect().top > innerHeight * 0.6) {
        res.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }));
    showConcern(zone, 0);
  };
  if (concernsEl) {
    $$('.tabs__btn').forEach(b => b.addEventListener('click', () => showZone(b.dataset.zone)));
    showZone('face');
  }

  /* ---------- Каруселі (команда, відгуки) ---------- */
  $$('[data-carousel]').forEach(car => {
    const nav = $(`[data-carousel-nav="${car.dataset.carousel}"]`);
    if (!nav) return;
    const [prev, next] = $$('button', nav);
    const step = () => {
      const item = car.firstElementChild;
      return item.getBoundingClientRect().width + parseFloat(getComputedStyle(car).columnGap || 20);
    };
    const update = () => {
      prev.disabled = car.scrollLeft < 4;
      next.disabled = car.scrollLeft + car.clientWidth >= car.scrollWidth - 4;
    };
    prev.addEventListener('click', () => car.scrollBy({ left: -step(), behavior: 'smooth' }));
    next.addEventListener('click', () => car.scrollBy({ left: step(), behavior: 'smooth' }));
    car.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  });

  /* ---------- Відгуки: «Читати повністю» ---------- */
  $$('[data-clamp]').forEach(el => {
    el.classList.add('is-clamped');
    if (el.scrollHeight - el.clientHeight < 4) { el.classList.remove('is-clamped'); return; }
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'review__more';
    b.setAttribute('aria-expanded', 'false');
    b.textContent = 'Читати повністю';
    b.addEventListener('click', () => {
      const clamped = el.classList.toggle('is-clamped');
      b.textContent = clamped ? 'Читати повністю' : 'Згорнути';
      b.setAttribute('aria-expanded', !clamped);
    });
    el.after(b);
  });

  /* ---------- Модалка запису ---------- */
  const modal = $('#book-modal');
  $$('[data-book]').forEach(b => b.addEventListener('click', () => {
    resetForm(modal);
    // що саме записуємо: послуга з кнопки (data-service) або проблема з підбору
    const service = b.dataset.service || (b.closest('#picker') ? currentConcern : '');
    const label = $('[data-service-label]', modal);
    $('[data-service-field]', modal).value = service;
    label.hidden = !service;
    if (service) label.textContent = `Запит: ${service}`;
    modal.showModal();
    setTimeout(() => $('input[name="name"]', modal).focus(), 50);
  }));
  $$('dialog').forEach(d => {
    $$('[data-close]', d).forEach(b => b.addEventListener('click', () => d.close()));
    d.addEventListener('click', e => { if (e.target === d) d.close(); }); // клік по фону
  });

  /* ---------- Форми ---------- */
  const phoneOk = v => v.replace(/\D/g, '').length >= 10;
  function resetForm(scope) {
    const f = $('[data-form]', scope);
    const ok = $('.form__success', scope);
    if (!f) return;
    f.hidden = false; ok.hidden = true; f.reset();
    $$('.field', f).forEach(x => x.classList.remove('is-invalid'));
  }
  $$('[data-form]').forEach(f => {
    const tel = $('input[type="tel"]', f);
    tel.addEventListener('focus', () => { if (!tel.value) tel.value = '+380 '; });
    f.addEventListener('submit', e => {
      e.preventDefault();
      const name = $('input[name="name"]', f);
      const bad = [];
      if (!name.value.trim()) bad.push(name);
      if (!phoneOk(tel.value)) bad.push(tel);
      $$('.field', f).forEach(x => x.classList.remove('is-invalid'));
      bad.forEach(i => i.closest('.field').classList.add('is-invalid'));
      if (bad.length) { bad[0].focus(); return; }

      // TODO: підключити відправку (CRM / Telegram-бот / пошта)
      const data = Object.fromEntries(new FormData(f));
      console.info('Заявка:', data);

      f.hidden = true;
      f.nextElementSibling.hidden = false;
    });
  });

  /* ---------- Плаваючі контакти ---------- */
  const fab = $('[data-fab]');
  if (fab) {
    const btn = $('.fab__btn', fab);
    btn.addEventListener('click', () => {
      const open = fab.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', open);
    });
    document.addEventListener('click', e => {
      if (!fab.contains(e.target)) { fab.classList.remove('is-open'); btn.setAttribute('aria-expanded', false); }
    });
  }

  /* ---------- Лайтбокс інтер'єру ---------- */
  const lb = $('#lightbox');
  if (lb) {
    const photos = [29, 53, 37, 8, 32, 66, 1, 42, 36, 97, 11, 82, 40, 101, 86, 77]
      .map(n => `assets/img/int-${n}.webp`);
    const img = $('.lightbox__img', lb);
    const cnt = $('[data-lb-count]', lb);
    let cur = 0;
    const show = i => {
      cur = (i + photos.length) % photos.length;
      img.src = photos[cur];
      img.alt = `Інтер'єр клініки Dermline, фото ${cur + 1}`;
      cnt.textContent = `${cur + 1} / ${photos.length}`;
    };
    $$('[data-gallery-open]').forEach(b => b.addEventListener('click', () => {
      show(Number(b.dataset.galleryOpen)); lb.showModal();
    }));
    $$('[data-lb]', lb).forEach(b => b.addEventListener('click', () => show(cur + Number(b.dataset.lb))));
    lb.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') show(cur + 1);
      if (e.key === 'ArrowLeft') show(cur - 1);
    });
  }

  /* ---------- Плавна поява секцій ---------- */
  if ('IntersectionObserver' in window) {
    const els = $$('.section__head, .cats, .picker, .bento, .perks, .gallery, .carousel, .booking, .sv-list, .sv-who__list, .sv-steps, .menu, .acc, .sv-related');
    els.forEach(el => el.classList.add('reveal'));
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
    }), { rootMargin: '0px 0px -10% 0px' });
    els.forEach(el => io.observe(el));
  }
})();
