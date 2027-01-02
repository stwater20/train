"""Multiplayer links for the home game shelf and live map."""
ASSETS = ('<link rel="stylesheet" href="/css/play-entry.css?v=2027010404">'
          '<script defer src="/js/play-entry.js?v=2027010321"></script>')


def home(lang):
    mode, model, roam = {
        'zh': ('多人連線', ('N 規鐵道', '和朋友一起鋪軌，開自己的列車。'),
               ('鐵道漫遊', '混入月台人群，找出藏在旅客裡的真人。')),
        'en': ('Multiplayer · In Chinese', ('N Gauge Railway', 'Lay track with friends and drive your own train.'),
               ('Railway Roam', 'Blend into the crowd and spot the other players on the platform.')),
        'ja': ('マルチプレイ・中国語版', ('Nゲージ鉄道', '友達と線路をつなぎ、自分の列車を走らせよう。'),
               ('鉄道漫遊', 'ホームの人混みにまぎれて、ほかのプレイヤーを探そう。')),
    }[lang]
    prefix = '' if lang == 'zh' else '/' + lang
    return '\n'.join(f'''<a class="play-mode" href="{target}" hreflang="{language}" data-language="{lang}">
        <div><img alt="" loading="lazy" decoding="async" width="640" height="300" src="/art/lobby/{art}.jpg"></div>
        <span><strong>{title}</strong><small>{description}</small>
          <em class="play-meta">{mode}<i class="play-presence"></i></em></span></a>'''
        for target, language, art, (title, description) in (
            (prefix + '/n-gauge/', 'zh-Hant' if lang == 'zh' else lang, 'n-gauge', model),
            ('/live/play/#roam', 'zh-Hant', 'roam', roam)))


def entry(lang):
    title, description, mode, action = {
        'zh': ('鐵道漫遊', '一起拼軌開車，或混入人群找真人', '多人連線', '進站'),
        'en': ('Railway Roam', 'Build tracks, drive trains or blend in and spot real players.', 'Multiplayer · In Chinese', 'Enter'),
        'ja': ('鉄道漫遊', '線路をつないで運転。人混みでプレイヤーを探そう', 'マルチプレイ・中国語版', '入る'),
    }[lang]
    return f'''<a class="play-entry" href="/live/play/" hreflang="zh-Hant" data-language="{lang}">
        <svg viewBox="0 0 96 84" width="96" height="84" aria-hidden="true">
          <circle cx="45" cy="41" r="38" fill="#30746f"/>
          <circle cx="64" cy="24" r="12" fill="#ffcb75"/>
          <path d="m41 42 19-17 7 6 6-5 10 12v12H41" fill="#89c4a5"/>
          <path d="m61 43 17-10 9 9v7H61" fill="#418b80"/>
          <g stroke-linecap="round">
            <path d="M17 72h44M10 79h58" stroke="#69b3a0" stroke-width="3"/>
            <path d="m26 64-13 16m36-16 13 16" stroke="#fff3d8" stroke-width="4"/>
            <path d="M18 56h39v10l-5 3H23l-5-3Z" fill="#102e39"/>
            <path d="M13 28Q13 9 37 9t24 19v28q0 6-6 6H19q-6 0-6-6Z" fill="#fff3d8"/>
            <path d="M13 37q24 16 48 0v19q0 6-6 6H19q-6 0-6-6Z" fill="#fa7833"/>
            <path d="M14 43q23 15 46 0" stroke="#ffd685" stroke-width="2" fill="none"/>
            <rect x="27" y="13" width="20" height="5" rx="2.5" fill="#fa7833"/>
            <rect x="17" y="21" width="18" height="16" rx="4" fill="#153d50"/>
            <rect x="39" y="21" width="18" height="16" rx="4" fill="#153d50"/>
            <path d="m21 31 6-6m14 6 6-6" stroke="#548493" stroke-width="3"/>
            <circle cx="22" cy="54" r="3" fill="#fff5c8"/>
            <circle cx="52" cy="54" r="3" fill="#fff5c8"/>
            <path d="M33 61h8" stroke="#713d31" stroke-width="5"/>
            <path d="m75 65 14 14" stroke="#123945" stroke-width="10"/>
            <path d="m75 65 14 14" stroke="#f69b48" stroke-width="7"/>
            <circle cx="66" cy="54" r="18" fill="#a0eee0" stroke="#123945" stroke-width="6"/>
            <circle cx="66" cy="54" r="17" fill="none" stroke="#ffcf74" stroke-width="4"/>
            <circle cx="66" cy="51" r="5" fill="#164553"/>
            <path d="M56 64a10 9 0 0 1 20 0q-10 9-20 0" fill="#164553"/>
            <path d="M55 51q1-5 6-7" stroke="#fff" stroke-width="3" fill="none"/>
          </g>
        </svg>
        <span class="play-copy"><strong>{title}</strong><small>{description}</small>
          <span class="play-meta">{mode}<span class="play-presence"></span></span></span>
        <b>{action} <span aria-hidden="true">→</span></b></a>'''
