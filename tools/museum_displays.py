"""Interactive illustrations accompanying the three Taiwan railway documents."""
from html import escape

from history_features import FEATURES


def turntable():
    # Each radial track points to the bridge pivot. The 12 bays span 99 degrees.
    tracks = ''
    for number in range(1, 13):
        angle = (number - 6.5) * 8.25
        tracks += f'''<g data-bay="{number}" transform="rotate({angle} 180 184)">
          <path d="M169 17 L191 17 L187 83 H173 Z" class="shed"/>
          <rect x="174" y="42" width="12" height="34" rx="2" fill="#203c42"/>
          <path d="M177 56V134 M183 56V134" stroke="#9facaa" stroke-width="2"/>
          <text x="180" y="35">{number}</text></g>'''
    return f'''<svg viewBox="0 0 360 248" aria-hidden="true" class="depot">
      <circle cx="180" cy="184" r="51" fill="#213d43" stroke="#e3ba7e" stroke-width="3"/>
      <path d="M177 235V248M183 235V248" stroke="#9facaa" stroke-width="2"/>
      {tracks}
      <g class="bridge" style="transform:rotate(-4.125deg)">
        <rect x="167" y="134" width="26" height="100" fill="#976844" rx="2"/>
        <path d="M177 134V234M183 134V234" stroke="#fff6cc" stroke-width="2"/>
        <rect x="170" y="149" width="20" height="70" rx="4" fill="#101d25"/>
        <rect x="174" y="153" width="12" height="44" rx="5" fill="#526468"/>
        <circle cx="180" cy="161" r="6" fill="#172126" stroke="#ddb678" stroke-width="2"/>
        <rect x="168" y="195" width="24" height="18" rx="2" fill="#d5784a"/>
        <path d="M173 146L180 138L187 146Z" fill="#ffdd85"/>
      </g></svg>
      <div class="depot-controls" hidden>
        <label for="siding">股道</label><output for="siding">6</output>
        <input id="siding" min="1" max="12" value="6" type="range">
        <button type="button" id="reverse">掉頭 180°</button>
      </div>'''


def fare_card():
    # A simplified transcription. Keep the original language of the inscriptions.
    return '''<div class="fare-paper" aria-hidden="true" data-original translate="no">
        <div class="fare-face"><b>87. 1. 14</b><span>臺灣鐵路局</span><strong>復 興</strong>
          <div>苑 裡　站<br>　至　<br>後 龍　站</div>
          <em>半價</em><small>限當日當次車有效</small>
          <div>票價 <del>18</del> 元</div><b class="overprint">21</b>
        </div>
        <div class="fare-back" hidden><b>1660</b><strong>復興號 102 次<br>10:27 開</strong><b>1660</b></div>
      </div>''' + switcher('票面示意','正面','背面')


def switcher(name, first, second):
    return f'''<div class="view-choice" role="group" aria-label="{name}" hidden>
       <button type="button" aria-pressed="true">{first}</button>
       <button type="button" aria-pressed="false">{second}</button></div>'''


def east_line():
    return '''<svg class="rail-change" aria-hidden="true" viewBox="0 0 360 252">
      <defs><pattern id="sleepers" x="40" width="80" height="12" patternUnits="userSpaceOnUse">
        <path d="M5 0H75" stroke="#77918a" stroke-width="7"/></pattern></defs>
      <rect x="40" y="12" width="80" height="226" fill="url(#sleepers)"/>
      <path d="M56 10V126M104 10V126" stroke="#fff2d6" stroke-width="5"/>
      <path class="south" d="M56 126V242M104 126V242" stroke-width="5"/>
      <path d="M42 27H118 M42 126H118 M42 225H118" stroke="#193c42" stroke-width="13"/>
      <path d="M42 27H118 M42 126H118 M42 225H118" stroke="#c5dcd2" stroke-width="6"/>
      <g fill="#ffdd95"><circle cx="80" cy="27" r="8"/><circle cx="80" cy="126" r="8"/><circle cx="80" cy="225" r="8"/></g>
      <text x="138" y="33">花蓮新站</text><text x="138" y="132">吉安</text><text x="138" y="231">臺東</text>
      <text x="138" y="84" class="measure">1,067 mm</text>
      <text x="138" y="183" class="measure old-gauge">762 mm</text>
      <text x="138" y="183" class="measure new-gauge">1,067 mm</text>
      </svg>''' + switcher('花東線軌距','1980 年換車','1982 年拓寬後')


def special_exhibition(refs):
    exhibits = {
        'roundhouse': ('彰化車庫',turntable,'拖動滑桿選股道，按「掉頭」看金色箭頭換方向。','1922'),
        'ticket': ('復興號硬票',fare_card,'依館藏硬票重繪的示意圖。翻面找出發時間和流水號。','1948'),
        'gauge': ('吉安換車',east_line,'切換年代，比較吉安以南兩條鋼軌的間距。圖中省略沿線小站。','1982'),
    }
    nav, content = '', ''
    for key,(name,graphic,hint,year) in exhibits.items():
        item=FEATURES[key]
        nav+=f'<a href="#{key}">{name}</a>'
        paragraphs=''.join(f'<h4>{escape(heading)}</h4><p>{escape(text)}</p>' for heading,text in item['sections'])
        content+=f'''<article id="{key}" class="feature">
          <header><h3>{item['title']}</h3><p>{item['intro']}</p></header>
          <figure><div class="display-case">{graphic()}</div><figcaption>{hint}</figcaption></figure>
          <div class="feature-body">{paragraphs}
            <details><summary>史料出處</summary>{refs(item['sources'])}</details>
            <a href="#year-{year}">{year}　<span>對照歷史年表</span></a>
          </div></article>'''
    return f'''<section id="features"><div class="eyebrow">SPECIAL EXHIBITION</div><h2>鐵道現場的三個謎題</h2>
        <nav aria-label="選擇互動專題">{nav}</nav>{content}</section>'''
