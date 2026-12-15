# -*- coding: utf-8 -*-
"""產生網站 icon：玻璃質感的車頭正面，背景是黃昏天空、山稜線與往前延伸的軌道。

輸出：
  icons/icon.svg              圓角版（網頁 favicon、載入畫面、介紹卡）
  icons/icon-192.png / 512    圓角、透明角（manifest 的 any）
  icons/icon-maskable-512.png 滿版（manifest 的 maskable；車頭落在 80% 安全區內）
  icons/apple-touch-icon.png  滿版 180×180（iOS 會自己裁圓角）
  icons/favicon-32.png        圓角 32×32（不支援 SVG favicon 的瀏覽器）

需要 rsvg-convert（brew install librsvg）。執行：python3 tools/make_icons.py
"""
import os, subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'icons')

BODY = 'M302 300Q302 190 412 190H612Q722 190 722 300L762 740Q766 790 716 790H308Q258 790 262 740Z'

DEFS = f'''<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" stop-color="#101a46"/><stop offset=".34" stop-color="#34398a"/><stop offset=".5" stop-color="#b0567e"/><stop offset=".6" stop-color="#ff8f52"/></linearGradient>
<radialGradient id="sun" cx="512" cy="560" r="470" gradientUnits="userSpaceOnUse">
<stop offset="0" stop-color="#ffe2a6"/><stop offset=".3" stop-color="#ffa04d" stop-opacity=".75"/><stop offset="1" stop-color="#ff6a3d" stop-opacity="0"/></radialGradient>
<linearGradient id="ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#241c3c"/><stop offset="1" stop-color="#070914"/></linearGradient>
<linearGradient id="rail" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffcf9a" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity=".95"/></linearGradient>
<linearGradient id="tint" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".55" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#fff" stop-opacity=".2"/></linearGradient>
<linearGradient id="rim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".45" stop-color="#fff" stop-opacity=".18"/><stop offset="1" stop-color="#ffd7a0" stop-opacity=".7"/></linearGradient>
<linearGradient id="wind" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a1033" stop-opacity=".92"/><stop offset="1" stop-color="#22306a" stop-opacity=".78"/></linearGradient>
<linearGradient id="stripe" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff7a3d"/><stop offset=".5" stop-color="#ffc24d"/><stop offset="1" stop-color="#ff7a3d"/></linearGradient>
<radialGradient id="lamp"><stop offset="0" stop-color="#fffdf4"/><stop offset=".28" stop-color="#fff2c4"/><stop offset=".55" stop-color="#ffc46a" stop-opacity=".55"/><stop offset="1" stop-color="#ff9a3d" stop-opacity="0"/></radialGradient>
<filter id="frost" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="26"/><feColorMatrix type="saturate" values="1.7"/></filter>
<filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="14"/></filter>
<clipPath id="body"><path d="{BODY}"/></clipPath>'''

SCENE = '''<g id="scene">
<rect width="1024" height="1024" fill="url(#sky)"/>
<circle cx="512" cy="560" r="470" fill="url(#sun)"/>
<path d="M0 610V548L120 500L210 534L330 452L430 520L512 488L610 540L720 446L840 520L930 490L1024 530V610Z" fill="#3a2f63" opacity=".85"/>
<path d="M0 610V580L150 552L280 586L420 560L560 590L700 556L860 584L1024 566V610Z" fill="#2a2147"/>
<rect y="610" width="1024" height="414" fill="url(#ground)"/>
<path d="M352 790L330 806H694L672 790Z" fill="#000" opacity=".25"/>
<g fill="#4a3b5e" opacity=".9"><path d="M356 812H668L676 824H348Z"/><path d="M322 860H702L714 878H310Z"/><path d="M276 924H748L766 950H258Z"/><path d="M214 1008H810L826 1024H198Z"/></g>
<path d="M368 790H380L162 1024H122Z M644 790H656L902 1024H862Z" fill="url(#rail)"/>
</g>'''

TRAIN = f'''<ellipse cx="512" cy="796" rx="300" ry="30" fill="#000" opacity=".5" filter="url(#soft)"/>
<g clip-path="url(#body)"><use href="#scene" filter="url(#frost)"/><rect width="1024" height="1024" fill="url(#tint)"/>
<rect x="250" y="566" width="524" height="26" fill="url(#stripe)" opacity=".95"/></g>
<path d="M330 304Q334 254 384 254H640Q690 254 694 304L710 498Q712 528 682 528H342Q312 528 314 498Z" fill="url(#wind)"/>
<path d="M566 254H646L486 528H406Z" fill="#fff" opacity=".1"/><path d="M664 270L686 300L540 528H514Z" fill="#fff" opacity=".07"/>
<rect x="404" y="276" width="216" height="42" rx="12" fill="#ffb23e"/>
<g fill="#7a4a10" opacity=".55"><rect x="428" y="289" width="34" height="16" rx="4"/><rect x="474" y="289" width="34" height="16" rx="4"/><rect x="520" y="289" width="76" height="16" rx="4"/></g>
<rect x="452" y="704" width="120" height="40" rx="14" fill="#0a0d1e" opacity=".45"/>
<circle cx="362" cy="648" r="110" fill="url(#lamp)" opacity=".9"/><circle cx="662" cy="648" r="110" fill="url(#lamp)" opacity=".9"/>
<circle cx="362" cy="648" r="30" fill="#fffef8"/><circle cx="662" cy="648" r="30" fill="#fffef8"/>
<path d="{BODY}" fill="none" stroke="url(#rim)" stroke-width="9"/>
<path d="M330 214Q360 204 412 204H612Q664 204 694 214" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="6" stroke-linecap="round"/>'''


def svg(rounded):
    clip = ''
    frame = ''
    if rounded:
        clip = '<clipPath id="sq"><rect width="1024" height="1024" rx="230"/></clipPath>'
        frame = ('<linearGradient id="edge" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".45"/>'
                 '<stop offset=".5" stop-color="#fff" stop-opacity=".06"/><stop offset="1" stop-color="#fff" stop-opacity=".22"/></linearGradient>')
    body = SCENE + TRAIN
    if rounded:
        body = f'<g clip-path="url(#sq)">{body}</g><rect x="4" y="4" width="1016" height="1016" rx="226" fill="none" stroke="url(#edge)" stroke-width="8"/>'
    return (f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 1024 1024">'
            f'<defs>{DEFS}{clip}{frame}</defs>{body}</svg>\n')


def png(svg_path, out, size):
    subprocess.run(['rsvg-convert', '-w', str(size), '-h', str(size), '-o', os.path.join(OUT, out), svg_path], check=True)


def main():
    os.makedirs(OUT, exist_ok=True)
    rounded = os.path.join(OUT, 'icon.svg')
    full = os.path.join(OUT, '.icon-full.svg')
    open(rounded, 'w').write(svg(True))
    open(full, 'w').write(svg(False))
    png(rounded, 'icon-192.png', 192)
    png(rounded, 'icon-512.png', 512)
    png(rounded, 'favicon-32.png', 32)
    png(full, 'icon-maskable-512.png', 512)
    png(full, 'apple-touch-icon.png', 180)
    os.remove(full)
    print('icons written to', OUT)


if __name__ == '__main__':
    main()
