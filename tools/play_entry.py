"""Shared link to the Traditional Chinese multiplayer game."""
ASSETS = ('<link rel="stylesheet" href="/css/play-entry.css?v=2026123102">'
          '<script defer src="/js/play-entry.js?v=2026123181"></script>')

def entry(lang):
    title, description, action = {
        'zh': ('列車大亂鬥', '多人連線 · 穿越三節車廂送便當', '上車'),
        'en': ('Bento Express', 'Multiplayer · Game in Chinese', 'Play'),
        'ja': ('駅弁エクスプレス', 'マルチプレイ・中国語版', '乗る'),
    }[lang]
    return f'''<a class="play-entry" href="/live/play/" hreflang="zh-Hant" data-language="{lang}">
        <svg viewBox="0 0 68 58" width="60" height="52" aria-hidden="true">
          <g transform="rotate(-9 34 29)">
            <rect x="4" y="17" width="58" height="37" rx="9" fill="#a84322"/>
            <rect x="4" y="13" width="58" height="36" rx="9" fill="#f18645"/>
            <rect x="8" y="17" width="50" height="27" rx="6" fill="#fff4d6"/>
            <rect x="11" y="19" width="19" height="22" rx="5" fill="#b74f1f"/>
            <path d="M15 24h11m-11 6h11m-11 6h11" stroke="#ffb65e" stroke-width="3" stroke-linecap="round"/>
            <circle cx="44" cy="30" r="6" fill="#de5034"/>
            <path d="M30 38q1-10 10-4l-2 8h-8M48 20q8-4 7 6l-6-1" fill="#65a44f"/>
            <path d="M16 10l46-7M20 12l44-4" stroke="#ffdc91" stroke-width="2.5" stroke-linecap="round"/>
          </g>
        </svg>
        <span><strong>{title}</strong><small>{description}</small></span>
        <b>{action} <span aria-hidden="true">→</span></b></a>'''
