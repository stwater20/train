"""Inline, language-specific plates for the cab guide. Geometry is shared by all editions."""
from html import escape


def legend(x, y, text, align='middle', style=''):
    return f'<text x="{x}" y="{y}" text-anchor="{align}" class="{style}">{escape(text)}</text>'


def leader(points):
    x, y = points.split()[0].split(',')
    return f'<polyline points="{points}" class="leader"/><circle cx="{x}" cy="{y}" r="3.4" class="pin"/>'


def states(*frames):
    return ''.join(f'<g class="state s{i}">{f}</g>' for i, f in enumerate(frames))


def gauge(radius):
    # Five-unit ticks around a 240° dial. The diagrams and practice desk both use 0–120.
    return ''.join(f'<path d="M0 -{radius}v{10 if v%20==0 else 4}" transform="rotate({v*2-120})"/>'
                   for v in range(0,121,5))


def controller(t):
    ticks=''.join(f'<path d="M0 -95v{11 if i==0 else 6}" transform="rotate({i*7})"/>'
                  for i in range(-6,7))
    return f"""
    <path d="M72 174v-18l48-52h168l48 52v18Z" fill="#3b535e" stroke="#152e3a" stroke-width="2"/>
    <path d="M72 156l48-52h168l48 52Z" fill="#98adb2"/>
    <path d="M80 162h248M103 147l31-36h140l31 36Z" stroke="#c2d0ce" fill="#587078"/>
    <g transform="translate(204 148)">
      <path d="M-83 0A83 83 0 0 1 83 0Z" fill="url(#cab-metal)" stroke="#324c56" stroke-width="2"/>
      <path d="M-65 -54A85 85 0 0 1 65 -54" fill="none" stroke="#172e3a" stroke-width="14" stroke-linecap="round"/>
      <path d="M-58 -71A92 92 0 0 1 -12 -91" stroke="#ae5637" stroke-width="5" fill="none"/>
      <path d="M12 -91A92 92 0 0 1 58 -71" stroke="#167467" stroke-width="5" fill="none"/>
      <g stroke="#294957" stroke-width="2">{ticks}</g>
      <g class="lever">
        <rect x="-8" y="-117" width="16" height="119" rx="4" fill="url(#cab-chrome)" stroke="#142e39" stroke-width="2"/>
        <path d="M-49 -114v-12q0-6 6-6h86q6 0 6 6v12q0 6-6 6h-28l-6 10H-9l-6-10h-28q-6 0-6-6" fill="url(#cab-grip)" stroke="#102836" stroke-width="2"/>
        <path d="M-42 -127h84" stroke="#a6b9bb" stroke-width="2" stroke-linecap="round"/>
        <path d="M-7 -88h14l-7 12Z" fill="#ffb040"/>
      </g>
      <circle r="22" fill="#223946" stroke="#6e858c" stroke-width="3"/>
      {states(*(legend(0,6,s,style='light') for s in ['B6','N','P3']))}
    </g>
    {legend(16,91,t('煞車','Brake','制動'),'start')}{leader('142,92 108,101 16,101')}
    {legend(392,91,t('動力','Power','力行'),'end')}{leader('266,92 300,101 392,101')}
    {legend(204,196,t('主控制器','Controller','マスコン'))}
    """


def speed(t):
    nums=''.join(f'<g transform="rotate({v*2-120}) translate(0 -58) rotate({120-v*2})">{legend(0,5,str(v),style="tick")}</g>'
                 for v in range(0,121,20))
    return f"""
    <g transform="translate(107 104)">
      <circle r="92" fill="url(#cab-metal)" stroke="#263f4b" stroke-width="2"/>
      <circle r="86" fill="#162b36" stroke="#081d28" stroke-width="3"/>
      <path d="M0 -81A81 81 0 0 1 70 40.5" stroke="#de7951" stroke-width="4" fill="none"/>
      <g stroke="#e1ede6" stroke-width="1.5">{gauge(78)}</g>
      <path class="dial-hand" d="M-3 11L-1 -77H1L3 11Z" fill="#ffae40"/>
      <g stroke="#162b36" stroke-width="3" paint-order="stroke">{nums}</g>
      <circle r="7" fill="#95a8aa" stroke="#16212e" stroke-width="2"/>
      {states(*(legend(0,39,v,style='digits') for v in ['40','60','65']))}
      {legend(0,61,'km/h',style='tick')}
    </g>
    <g transform="translate(230 59)">
      <rect width="156" height="95" rx="8" fill="#455c66" stroke="#1d3441" stroke-width="2"/>
      <rect x="6" y="6" width="144" height="83" rx="5" fill="#112934"/>
      {legend(17,31,'ATP','start','tick')}<circle cx="130" cy="25" r="6" class="atp-lamp"/>
      {legend(18,69,'60','start','digits')}{legend(135,68,'km/h','end','tick')}
    </g>
    {leader('114,19 213,19 230,32 249,32')}{legend(390,37,t('本次速限','Speed limit','制限速度'),'end')}
    {legend(306,181,t('列車自動防護','Train protection','自動列車保護'))}
    """


def pressure(t):
    spokes=''.join(f'<path d="M0 -21V-44" transform="rotate({a})"/>' for a in range(0,360,45))
    return f"""
    <g transform="translate(315 107)">
      <circle r="65" fill="url(#cab-metal)" stroke="#233c47" stroke-width="3"/>
      <circle r="53" fill="#718890" stroke="#455f69" stroke-width="3"/>
      <g stroke="#aabdc1" stroke-width="7">{spokes}</g>
      <circle r="20" fill="#d6deda" stroke="#334e5b" stroke-width="3"/>
      <circle r="11" fill="#37515e"/>
    </g>
    <path d="M18 105h45" stroke="#283e48" stroke-width="14"/><path d="M18 105h45" stroke="#5399ba" stroke-width="8"/>
    <rect x="47" y="66" width="125" height="79" rx="7" fill="url(#cab-metal)" stroke="#263f4b" stroke-width="2"/>
    <rect x="57" y="76" width="105" height="59" rx="2" fill="#233f4e"/>
    <rect x="57" y="77" width="68" height="57" class="air"/>
    <g class="piston" stroke="#1d3943" stroke-width="2">
      <path d="M88 97H195V114H88Z" fill="url(#cab-metal)"/>
      <rect x="80" y="76" width="17" height="59" rx="3" fill="#c8d6d3"/>
      <path d="M199 69L218 75Q201 106 218 139L199 145Q179 105 199 69Z" fill="#e0a350"/>
    </g>
    {legend(22,25,t('壓縮空氣','Air','圧縮空気'),'start')}{leader('65,95 41,36 22,36')}
    {legend(198,25,t('煞車塊','Brake shoe','制輪子'))}<g class="piston">{leader('206,77 185,36 170,36')}</g>
    {legend(391,25,t('車輪','Wheel','車輪'),'end')}{leader('344,66 364,36 391,36')}
    <g class="piston">{leader('88,130 72,161 45,161')}</g>{legend(22,186,t('活塞','Piston','ピストン'),'start')}
    <rect x="130" y="177" width="132" height="10" rx="3" fill="#bbcace"/>
    <rect class="pressure-bar" x="130" y="177" width="132" height="10" rx="3" fill="#277897"/>
    {legend(116,187,'BC','end')}
    {states(*(legend(277,188,value+' kPa','start','mono') for value in ['0','88','264']))}
    """


def emergency(t):
    # The plotted lines use the same compressed 40 km/h demonstration as the practice desk.
    return f"""
    <g transform="translate(84 32)">
      <path d="M-60 91V79h120v12l-16 21h-88Z" stroke="#864711" stroke-width="2" fill="#be7422"/>
      <path d="M-60 79l17-20h86l17 20-17 20h-86Z" stroke="#9d5d1a" stroke-width="2" fill="#ffbd45"/>
      <ellipse cy="75" rx="36" ry="12" fill="#19303b"/>
      <g class="plunger">
        <path d="M-26 28V73Q0 85 26 73V28" fill="url(#cab-grip)" stroke="#142934" stroke-width="2"/>
        <path d="M-39 21v19C-39 59 39 59 39 40V21Z" fill="#af3028" stroke="#762e28" stroke-width="2"/>
        <ellipse cy="20" rx="39" ry="17" fill="#eb513f" stroke="#7e2828" stroke-width="2"/>
        <path d="M-29 16Q-16 6 9 10" stroke="#ffb79b" stroke-width="3" fill="none"/>
      </g>
      {legend(0,142,t('緊急煞車','Emergency','非常ブレーキ'))}
    </g>
    <path d="M201 43V153H389" fill="none" stroke="#38565e" stroke-width="2"/>
    <path d="M201 55H388M201 104H388M245 55V153M290 55V153M335 55V153M380 55V153" stroke="#91aaae" stroke-dasharray="3 4"/>
    {legend(201,30,'km/h','start')}{legend(190,61,'40','end')}{legend(190,157,'0','end')}
    {legend(388,30,t('時間（秒）','Time (s)','時間（秒）'),'end')}
    {states(*(f'<path d="M201 55L{x} 153" stroke="{c}" stroke-width="4" fill="none"/><circle cx="{x}" cy="153" r="5" fill="{c}"/>'+legend(x,181,sec,style='mono') for x,c,sec in [(374,'#2a6875','7.7'),(259,'#b56110','2.6'),(236,'#be422b','1.5')]))}
    """


def doors(t):
    def leaf(x,move):
        return f"""<g class="{move}">
          <rect x="{x}" y="48" width="59" height="114" rx="2" fill="url(#cab-metal)" stroke="#354e57" stroke-width="2"/>
          <rect x="{x+9}" y="59" width="41" height="55" rx="6" fill="#203e4c" stroke="#23333b" stroke-width="2"/>
          <path d="M{x+10} 103l28-43h10l-34 52h-4Z" fill="#3c616e"/>
          <path d="M{x+1} 131h57" stroke="#e77e2b" stroke-width="10"/>
        </g>"""
    return f"""
    <rect x="24" y="34" width="191" height="135" rx="8" fill="#ecede2" stroke="#384e5a" stroke-width="2"/>
    <path d="M25 131H214" stroke="#e77e2b" stroke-width="10"/>
    <rect x="58" y="45" width="124" height="117" rx="4" fill="#172e38"/>
    <path d="M60 121H180M60 137H180" stroke="#4a6970" stroke-width="12"/>
    {leaf(61,'left-door')}{leaf(120,'right-door')}
    <path d="M24 168H215M24 174H215" stroke="#465f66" stroke-width="4"/>
    <path d="M189 70H303" stroke="#335764" stroke-width="2" stroke-dasharray="5 5" fill="none"/>
    <rect x="243" y="35" width="142" height="135" rx="10" fill="#29444f" stroke="#0f2932" stroke-width="2"/>
    <rect x="250" y="42" width="128" height="121" rx="6" fill="#102b37"/>
    {legend(314,68,'DOOR',style='tick')}
    <circle cx="314" cy="103" r="24" fill="#60777d"/><circle cx="314" cy="103" r="19" class="pilot" stroke="#081f29" stroke-width="4"/>
    <path d="M306 98q3-7 12-6" fill="none" stroke="#fff" opacity=".65" stroke-width="3" stroke-linecap="round"/>
    {states(legend(314,149,t('未關妥','OPEN','開扉'),style='light'),legend(314,149,t('已關妥','CLOSED','戸閉'),style='light'))}
    """


def radio(t):
    holes=''.join(f'<circle cx="{i*7+41}" cy="{j*6+y}" r="1.7"/>' for y in [35,122] for i in range(4) for j in range(3))
    return f"""
    <path d="M52 135q-11 33 28 19t42-7" stroke="#192e38" stroke-width="6" fill="none"/>
    <rect x="23" y="19" width="122" height="131" rx="8" fill="url(#cab-metal)" stroke="#29434e" stroke-width="2"/>
    <path d="M38 25h28q6 0 6 6v22l-5 9v45l5 9v20q0 7-7 7H38q-7 0-7-7v-20l5-9V62l-5-9V31q0-6 7-6" fill="url(#cab-grip)" stroke="#172733" stroke-width="2"/>
    <g fill="#071a24">{holes}</g>
    <rect x="81" y="35" width="54" height="34" fill="#132d34" rx="4"/>
    {states(legend(108,58,'TX',style='light'),legend(108,58,'RX',style='light'))}
    <g fill="#263e48"><circle cx="93" cy="88" r="8"/><circle cx="121" cy="88" r="8"/><path d="M82 107h52v4H82Zm0 7h52v4H82Zm0 7h52v4H82Z"/></g>
    <path d="M151 76h105" stroke="#50808d" stroke-width="2" stroke-dasharray="4 4"/>
    <g class="tx-arrow"><path d="M165 76h69m-14-12l15 12-15 12" stroke="#b4510f" stroke-width="4" fill="none"/></g>
    <g stroke="#355560" stroke-width="3" fill="none">
      <path d="M326 38v64m-23 0 23-59 23 59m-37-18 23-14m4 13-22-13"/>
      <path d="M312 25q-12 12 0 25m28-25q12 12 0 25m-36-34q-20 21 0 43m44-43q20 21 0 43" stroke="#1d8278"/>
    </g>
    <circle cx="326" cy="37" r="6" fill="#c5681b"/>
    <path d="M269 99h112v53H269Z" fill="url(#cab-metal)" stroke="#29434e" stroke-width="2"/>
    <path d="M261 99h129M261 151h129" stroke="#223e4a" stroke-width="6"/>
    <path d="M279 121h91" stroke="#253f4c" stroke-width="17" stroke-dasharray="19 5"/>
    {legend(85,188,t('駕駛室','Cab','運転室'))}{legend(324,188,t('行控中心','Control','指令所'))}
    """


def wiper(t):
    drops=''.join(f'<path d="M{22+(i*73)%375} {22+(i*13)%103}l-3 7"/>' for i in range(52))
    return f"""
    <defs><clipPath id="cab-screen"><rect x="15" y="14" width="378" height="146" rx="13"/></clipPath>
      <mask id="wipe-area" maskUnits="userSpaceOnUse" x="0" y="0" width="408" height="164">
        <rect width="408" height="164" fill="white"/>
        <path class="cleared" d="M154 125L89 95A127 127 0 0 1 204 21V93A55 55 0 0 0 154 125Z"/>
        <path class="cleared right" d="M204 93V21A127 127 0 0 1 319 95L254 125A55 55 0 0 0 204 93Z"/>
      </mask>
    </defs>
    <g clip-path="url(#cab-screen)">
      <path fill="#b3d1db" d="M12 9h384v161H12Z"/>
      <path fill="#81aab4" d="M8 95l67-52 15 5 26-19 89 65 65-61 33 29 46-31 60 70v20H8Z"/>
      <path fill="#538577" d="M9 84l30-14 23 8 21-15 59 33 55-10 17 7 57-38 60 33 42-27 32 8v60H9Z"/>
      <path fill="#88a963" d="M8 103h392v60H8Z"/>
      <path fill="#706f65" d="M198 103h12l83 57H115Z"/>
      <path d="M146 160l55-57m7 0 55 57" stroke-width="4" stroke="#e8dfc8" fill="none"/>
      <g mask="url(#wipe-area)" stroke="#e4f5fb" stroke-width="2" stroke-linecap="round">{drops}</g>
      <path d="M154 125L89 95A127 127 0 0 1 319 95L254 125A55 55 0 0 0 154 125Z" fill="#9fd4f12a" stroke="#fffbdf" stroke-width="2" stroke-dasharray="6 5"/>
      <g class="blade" stroke-linecap="round"><path d="M204 148V29" stroke="#172d38" stroke-width="6"/><path d="M210 93V21" stroke="#29424d" stroke-width="9"/><path d="M208 93V21" stroke="#bfcccb" stroke-width="2"/></g>
    </g>
    <rect x="15" y="14" width="378" height="146" rx="13" fill="none" stroke="#203944" stroke-width="8"/>
    <circle cx="204" cy="148" r="9" fill="#647982" stroke="#192b37" stroke-width="4"/>
    {leader('204,148 223,185 242,185')}{legend(253,191,t('轉軸','Pivot','支点'),'start')}
    {legend(28,191,t('掃掠範圍','Wipe area','拭き取り範囲'),'start')}
    """


def signal(t):
    lamps=''.join(f'<circle cx="51" cy="{y}" r="16" class="lens aspect{i}"/><path d="M32 {y-10}q19-22 38 0" fill="none" stroke="#091e29" stroke-width="6" stroke-linecap="round"/>' for i,y in enumerate([46,91,136]))
    ties=''.join(f'<path d="M{x} 127v16"/>' for x in range(103,393,9))
    return f"""
    <path d="M51 148v38" stroke-width="12" stroke="#677e85"/>
    <rect x="21" y="13" width="60" height="156" rx="28" fill="#263e4a" stroke="#152935" stroke-width="3"/>{lamps}
    <path d="M27 188h48" stroke="#3b5562" stroke-width="7"/>
    {legend(247,28,t('前車位置','Train ahead','先行列車'))}
    {states(leader('342,57 323,39 247,39'),leader('246,57 246,39'),leader('150,57 169,39 247,39'))}
    <g stroke="#758c92" stroke-width="3">{ties}</g>
    <path d="M100 130h292m-292 10h292" stroke="#233f4b" stroke-width="3"/>
    <path d="M103 59v99M199 59v99M295 59v99M391 59v99" stroke="#748b92" stroke-width="1.5" stroke-dasharray="4 4"/>
    <g class="leading">
      <path d="M111 121V89q0-7 7-7h52q7 0 11 11l6 16v12Z" fill="#fffae9" stroke="#23414c" stroke-width="2"/>
      <path d="M113 110h72" stroke="#cf6820" stroke-width="6"/><path d="M118 91h11v11h-11zm17 0h11v11h-11zm18 0h7v14h-7zm14-2h10l6 14h-16Z" fill="#263e4a"/>
      <circle cx="126" cy="123" r="6" fill="#1a2e37"/><circle cx="171" cy="123" r="6" fill="#1a2e37"/>
      <path d="M114 65h66l-8-7m8 7-8 7" fill="none" stroke="#bc5311" stroke-width="3"/>
    </g>
    {''.join(legend(151+i*96,182,t(f'第 {i+1} 區',f'Block {i+1}',f'第{i+1}区間')) for i in range(3))}
    """


def materials():
    # Put these paint servers in one non-rendering SVG rather than repeating IDs on each plate.
    gradients = {
        'metal': ('#f0f2e9','#c7d3d1','#a5b8bb','#77909a'),
        'chrome': ('#57717d','#e7ede9','#9badb2','#38525e'),
        'grip': ('#506570','#293e4c','#0f2431','#29414a')
    }
    defs=''
    for name, colors in gradients.items():
        direction='x2="1" y2="0"' if name=='chrome' else 'x2="0" y2="1"'
        stops=''.join(f'<stop offset="{i/3:.2f}" stop-color="{color}"/>' for i,color in enumerate(colors))
        defs+=f'<linearGradient id="cab-{name}" {direction}>{stops}</linearGradient>'
    return f'<svg width="0" height="0" aria-hidden="true" class="paints"><defs>{defs}</defs></svg>'
