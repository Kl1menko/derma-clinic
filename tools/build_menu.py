#!/usr/bin/env python3
"""Генерує мегаменю «Послуги» з src/services.json і вставляє його в index.html
між маркерами <!-- mega:start --> та <!-- mega:end -->.
Запуск: python3 tools/build_menu.py
"""
import json
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
data = json.loads((ROOT / 'src' / 'services.json').read_text())


def plural(n: int) -> str:
    if n % 10 == 1 and n % 100 != 11:
        return f'{n} послуга'
    if 2 <= n % 10 <= 4 and not 12 <= n % 100 <= 14:
        return f'{n} послуги'
    return f'{n} послуг'


tabs, panels = [], []
for i, g in enumerate(data['groups']):
    active = ' is-active' if i == 0 else ''
    tabs.append(
        f'''              <li><a href="/services_group/{g["slug"]}/" class="mega__tab{active}" data-mega-tab="{g["slug"]}">
                <span class="mega__tab-name">{escape(g["name"])}</span>
                <span class="mega__tab-count">{plural(g["count"])}</span>
              </a></li>''')
    cols = []
    for sub in g['sub']:
        items = '\n'.join(
            f'                    <li><a href="/services/{slug}/">{escape(name)}</a></li>'
            for slug, name in sub['items'])
        cols.append(f'''                <div class="mega__sub">
                  <p class="mega__sub-title">{escape(sub["name"])}</p>
                  <ul>
{items}
                  </ul>
                </div>''')
    hidden = '' if i == 0 else ' hidden'
    panels.append(f'''              <div class="mega__panel" data-mega-panel="{g["slug"]}"{hidden}>
                <div class="mega__panel-head">
                  <p class="mega__panel-title">{escape(g["name"])}</p>
                  <a href="/services_group/{g["slug"]}/" class="link-arrow">Усі послуги напряму <svg class="ic"><use href="#i-arrow"/></svg></a>
                </div>
                <div class="mega__subs">
{chr(10).join(cols)}
                </div>
              </div>''')

mega = f'''<!-- mega:start -->
        <div class="mega" id="mega">
          <div class="container mega__inner">
            <ul class="mega__tabs">
{chr(10).join(tabs)}
            </ul>
            <div class="mega__panels">
{chr(10).join(panels)}
            </div>
            <div class="mega__side">
              <a href="/services/smas-lifting/" class="mega__feature">
                <img src="assets/img/svc-smas.webp" alt="" width="800" height="600" loading="lazy">
                <span class="mega__feature-body">
                  <small>Флагманська процедура</small>
                  SMAS-ліфтинг Ultraformer
                </span>
              </a>
              <a href="#picker" class="mega__link"><svg class="ic"><use href="#i-spark"/></svg>Підібрати процедуру</a>
              <a href="/gifts/" class="mega__link"><svg class="ic"><use href="#i-gift"/></svg>Подарункові сертифікати</a>
            </div>
          </div>
        </div>
        <!-- mega:end -->'''

# ---------- мобільне меню ----------
m_groups = []
for g in data['groups']:
    subs = []
    for sub in g['sub']:
        items = '\n'.join(
            f'              <li><a href="/services/{slug}/">{escape(name)}</a></li>'
            for slug, name in sub['items'])
        subs.append(f'''          <div class="mm-sub">
            <p class="mm-sub__title">{escape(sub["name"])}</p>
            <ul>
{items}
            </ul>
          </div>''')
    m_groups.append(f'''      <details class="mm-group" name="mm-group">
        <summary>
          <span class="mm-group__name">{escape(g["name"])}</span>
          <span class="mm-group__count">{g["count"]}</span>
          <span class="mm-group__icon" aria-hidden="true"></span>
        </summary>
        <div class="mm-group__body">
{chr(10).join(subs)}
          <a href="/services_group/{g["slug"]}/" class="mm-group__all">Усі послуги напряму <svg class="ic"><use href="#i-arrow"/></svg></a>
        </div>
      </details>''')

mmenu = f'''<!-- mmenu:start -->
<div class="mmenu" id="mmenu" aria-label="Меню" hidden>
  <div class="mmenu__scroll">
    <p class="mm-label">Послуги</p>
    <div class="mm-groups">
{chr(10).join(m_groups)}
    </div>

    <a href="/services/smas-lifting/" class="mm-feature">
      <img src="assets/img/svc-smas.webp" alt="" width="800" height="600" loading="lazy">
      <span><small>Флагманська процедура</small>SMAS-ліфтинг Ultraformer</span>
      <svg class="ic"><use href="#i-arrow-up"/></svg>
    </a>

    <nav class="mm-links" aria-label="Розділи">
      <a href="/tciny/">Ціни</a>
      <a href="#results">До і після</a>
      <a href="#team">Лікарі</a>
      <a href="#picker">Підбір процедури</a>
      <a href="/category/blog/">Блог</a>
      <a href="/shop/">Магазин</a>
      <a href="/gifts/">Сертифікати</a>
      <a href="/contacts/">Контакти</a>
    </nav>

    <div class="mm-contact">
      <a href="tel:+380939366446" class="mm-contact__phone">+38 093 93 66 446</a>
      <p>Львів, вул. Тернопільська 15<br>Пн–Сб 9:00–21:00 · Нд 11:00–18:00</p>
      <div class="mm-contact__social">
        <a href="https://www.instagram.com/dermlinecentre/" target="_blank" rel="noopener" aria-label="Instagram"><svg class="ic"><use href="#i-ig"/></svg></a>
        <a href="https://t.me/dermlinecentre" target="_blank" rel="noopener" aria-label="Telegram"><svg class="ic"><use href="#i-tg"/></svg></a>
        <a href="viber://chat?number=+380939366446" aria-label="Viber"><svg class="ic"><use href="#i-viber"/></svg></a>
        <a href="https://www.facebook.com/dermlinecentre/" target="_blank" rel="noopener" aria-label="Facebook"><svg class="ic"><use href="#i-fb"/></svg></a>
        <nav class="lang lang--m" aria-label="Мова"><a href="/" class="is-active">UA</a><a href="/ru/">RU</a></nav>
      </div>
    </div>
  </div>

  <div class="mmenu__cta">
    <button class="btn btn--primary btn--lg" data-book>Записатись</button>
  </div>
</div>
<!-- mmenu:end -->'''

p = ROOT / 'index.html'
s = p.read_text()
if '<!-- mmenu:start -->' in s:
    a = s.index('<!-- mmenu:start -->')
    b = s.index('<!-- mmenu:end -->') + len('<!-- mmenu:end -->')
else:  # перший запуск: замінюємо старе мобільне меню
    a = s.index('<div class="mmenu" id="mmenu"')
    b = s.index('<nav class="lang lang--m"', a)
    b = s.index('</div>\n</div>', b) + len('</div>\n</div>')
s = s[:a] + mmenu + s[b:]
if '<!-- mega:start -->' in s:
    a = s.index('<!-- mega:start -->')
    b = s.index('<!-- mega:end -->') + len('<!-- mega:end -->')
else:  # перший запуск: замінюємо старе меню
    a = s.index('<div class="mega" id="mega">')
    b = s.index('<div class="mega__aside">', a)
    for _ in range(3):
        b = s.index('</div>', b + 6)
    b += len('</div>')
s = s[:a] + mega + s[b:]
p.write_text(s)
print('✓ меню оновлено в index.html')
