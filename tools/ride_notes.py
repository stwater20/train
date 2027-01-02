"""Render the playable route's illustrated driving notes into the static page."""
from html import escape
from route_briefings import BRIEFINGS
from trip_briefings import TRIP_PRACTICE


def notes(key, lang, name, stops, trip=None):
    i = ('zh', 'en', 'ja').index(lang)
    heading = ('駕駛筆記', 'Driving notes', '運転ノート')[i]
    views = ('遊戲實拍', 'Game views', 'ゲーム画面')[i]
    outside = ('車外', 'Trackside', '車外')[i]
    cab = ('駕駛席', 'Cab', '運転席')[i]
    next_stop = escape(stops[1])
    approach = (f'接近{next_stop}站', f'Approaching {next_stop}', f'{next_stop}駅に進入')[i]
    name = escape(name)
    label = f'{name} · {views}'
    practice = ('試著這樣開', 'Try this run', '運転に挑戦')[i]
    if trip:
        # Use the playable distance between stops, including trips whose
        # starting station is not at kilometre zero on the whole line.
        column = 1 if lang == 'en' else 0
        legs = []
        for a, b in zip(trip['stations'], trip['stations'][1:]):
            distance = (b[2] - a[2]) / 1000
            start, end = escape(a[column]), escape(b[column])
            legs.append(f'<li><span>{start} – {end}</span><b>{distance:g} km</b></li>')
        distances = ('模擬站距', 'Distances in the game', 'ゲーム内の駅間距離')[i]
        if trip.get('network'):
            legs_km=[(b[2]-a[2])/1000 for a,b in zip(trip['stations'],trip['stations'][1:])]
            j=legs_km.index(min(legs_km))
            a,b=stops[j:j+2]
            km=f'{legs_km[j]:g}'
            hint=(f'從{a}到{b}是 {km} 公里。試試不使用緊急煞車，在{b}的停車標前後一公尺內停穩。',
                  f'Practise the {km} km from {a} to {b}. Stop within one metre of the marker at {b} without using the emergency brake.',
                  f'{a}から{b}までの{km} kmで練習。非常ブレーキを使わず、{b}の停止位置の前後1 m以内に止めてみましょう。')[i]
        else:
            hint=TRIP_PRACTICE[key][i]
        entries = [(practice, f'<p>{escape(hint)}</p>'),
                   (distances, '<ol>' + ''.join(legs) + '</ol>')]
    else:
        titles = [('沿途看什麼', 'What to look for', '車窓の見どころ')[i], practice,
                  ('看懂儀表', 'Reading the cab', '計器の見方')[i]]
        entries = [(title, f'<p>{escape(text[i])}</p>') for title, text in zip(titles, BRIEFINGS[key])]
    sections = ''.join(f'<div><h3>{title}</h3>{body}</div>' for title, body in entries)
    film_url = f'/art/rides/film-{key}.webp'
    cab_url = f'/art/rides/cab-{key}.webp'
    return f'''<section class="ride-book">
      <h2 class="hall-title">{name} · {heading}</h2>
      <div class="ride-spread">
        <figure>
          <img width="880" height="495" loading="lazy" decoding="async" fetchpriority="low" src="{film_url}" alt="{label} · {outside}">
          <figcaption><span>{views}</span>
            <a href="{film_url}" data-alt="{label} · {outside}">{outside}</a>
            <a href="{cab_url}" data-alt="{label} · {cab} · {approach}" data-caption="{approach}">{cab}</a>
          </figcaption>
        </figure>
        <div class="ride-entries">{sections}</div>
      </div>
    </section>'''
