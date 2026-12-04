#!/usr/bin/env python3
"""Збирає сторінки послуг.

- Шапка, меню й футер беруться з index.html (тож завжди однакові з головною).
- Вміст: src/services/<slug>.html → services/<slug>/index.html.
- Для послуг із src/services.json, які ще не мають власного вмісту,
  генерується заглушка за шаблоном smas-lifting (з noindex).

Метадані сторінки — у коментарі на першому рядку файлу вмісту:
<!-- title: ... | robots: noindex | description: ... -->

Запуск: python3 tools/build_services.py
"""
import json
import re
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TEMPLATE = 'smas-lifting'

src = (ROOT / 'index.html').read_text()
head = src[:src.index('<body>')]
head = re.sub(r'\s*<link rel="preload" as="image"[^>]*>', '', head)
top = src[src.index('<body>'):src.index('<main>')]
foot = src[src.index('<!-- ============ Футер'):]


def absolutize(html: str) -> str:
    """Відносні шляхи головної → абсолютні (сторінки лежать у /services/<slug>/)."""
    for a, b in [('href="css/', 'href="/css/'), ('src="js/', 'src="/js/'),
                 ('src="assets/', 'src="/assets/'), ('href="assets/', 'href="/assets/')]:
        html = html.replace(a, b)
    for anchor in ['#results', '#team', '#picker', '#services']:
        html = html.replace(f'href="{anchor}"', f'href="/{anchor}"')
    return html


def stub(name: str, group: dict) -> str:
    """Заглушка: макет SMAS-ліфтингу з назвою та напрямом цієї послуги."""
    t = (ROOT / 'src' / 'services' / f'{TEMPLATE}.html').read_text().split('\n', 1)[1]
    n, gn = escape(name), escape(group['name'])
    for a, b in [
        ('<a href="/services_group/oblychchya/">Косметологія обличчя</a>',
         f'<a href="/services_group/{group["slug"]}/">{gn}</a>'),
        ('<span aria-current="page">SMAS-ліфтинг</span>', f'<span aria-current="page">{n}</span>'),
        ('<span class="sv-hero__kicker">Ультразвуковий</span>\n      SMAS-ліфтинг Ultraformer',
         f'<span class="sv-hero__kicker">{gn}</span>\n      {n}'),
        ('data-service="SMAS-ліфтинг Ultraformer"', f'data-service="{n}"'),
        ('name="service" value="SMAS-ліфтинг Ultraformer"', f'name="service" value="{n}"'),
        ('Записатись на SMAS-ліфтинг', 'Записатись на консультацію'),
        ('<small>SMAS-ліфтинг</small>', f'<small>{n}</small>'),
    ]:
        assert a in t, f'у шаблоні не знайдено: {a[:60]}'
        t = t.replace(a, b)
    meta = (f'<!-- title: {n} у Львові | Dermline | robots: noindex | '
            f'description: {n} у Львові — центр естетичної косметології та дерматології Dermline. '
            f'Запис: +38 (093) 93 66 446. -->\n'
            f'<!-- ЗАГЛУШКА: вміст скопійовано з шаблону «{TEMPLATE}» — замінити реальним описом і цінами -->\n')
    return meta + t


# каталог послуг: slug → (назва, напрям)
data = json.loads((ROOT / 'src' / 'services.json').read_text())
groups = {g['slug']: g for g in data['groups']}
catalog = {}
for g in data['groups']:
    for sub in g['sub']:
        for slug, name in sub['items']:
            catalog.setdefault(slug, (name, g))
for slug, name, gslug in data['extra']:
    catalog.setdefault(slug, (name, groups[gslug]))

pages = {f.stem: f.read_text() for f in (ROOT / 'src' / 'services').glob('*.html')}
stubs = 0
for slug, (name, g) in catalog.items():
    if slug not in pages:
        pages[slug] = stub(name, g)
        stubs += 1

for slug in sorted(pages):
    body = pages[slug]
    # роздільник полів — « | ключ:», тож «|» усередині значення дозволений
    meta = dict(re.findall(r'(\w+):\s*(.*?)\s*(?=\|\s*\w+:|-->)', body.split('\n', 1)[0]))
    h = head
    if 'title' in meta:
        h = re.sub(r'<title>.*?</title>', f'<title>{meta["title"]}</title>', h, flags=re.S)
    if 'description' in meta:
        h = re.sub(r'<meta name="description" content="[^"]*">',
                   f'<meta name="description" content="{meta["description"]}">', h)
    if 'robots' in meta:
        h = h.replace('<meta name="viewport"',
                      f'<meta name="robots" content="{meta["robots"]}">\n  <meta name="viewport"')
    out = ROOT / 'services' / slug / 'index.html'
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(absolutize(h + top + body + '\n\n' + foot))

print(f'✓ зібрано {len(pages)} сторінок послуг (з них заглушок: {stubs})')
