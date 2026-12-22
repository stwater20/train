"""Editorial cross-references for the Japanese fleet. IDs are Japanese Wikipedia page IDs."""
import json
from i18n import DATA

def read(key):
    return json.loads((DATA/f'japan_{key}.json').read_text())

# A class in the archive can have more than one route-specific profile.
# The second value is the actual game key, not an achievement or an unlock.
DRIVES={
    '3016911':[('e235','e235','yamanote')],
    '338723':[('e233chuo','e233chuo','chuo'),('e233keiyo','e233','keiyo')],
    '3442370':[('n700s','n700s','shinkansen')],
    '15217':[('kk1000','kk1000','keikyu'),('kk1000','kk1000','haneda')],
    '15215':[('kk2100','kk2100','keikyu')],
    '15218':[('kk600','kk600','keikyu')],
    '15231':[('kk800','kk800','keikyu')],
    '133058':[('enoden1000','e1000','enoden')],
    '229638':[('enoden300','e300','enoden')],
    '148414':[('enoden10','e10','enoden')],
    '429124':[('enoden500','e500','enoden')],
    '43995':[('k201','k201','keiyo')], '1067092':[('k205','k205','keiyo')], '26912':[('k209','k209','keiyo')]
}
ROUTES={
    'yamanote':('山手線','Yamanote','山手線'),
    'chuo':('中央線快速','Chūō Rapid','中央線快速'),
    'keiyo':('京葉線','Keiyō','京葉線'),
    'shinkansen':('東海道新幹線','Tōkaidō Shinkansen','東海道新幹線'),
    'keikyu':('京急本線','Keikyū Main Line','京急本線'),
    'haneda':('京急空港線','Keikyū Airport Line','京急空港線'),
    'enoden':('江之電','Enoden','江ノ電')
}
NAMES={
    'k201':('京葉線 201 系','Keiyō 201 series','京葉線 201系'),
    'k205':('京葉線 205 系','Keiyō 205 series','京葉線 205系'),
    'k209':('京葉線 209 系 500 番台','Keiyō 209-500','京葉線 209系500番台'),
    'e235':('山手線 E235 系 0 番台','Yamanote E235-0','山手線 E235系0番台'),
    'e233chuo':('中央線快速 E233 系 0 番台','Chūō Rapid E233-0','中央線快速 E233系0番台'),
    'e233keiyo':('京葉線 E233 系 5000 番台','Keiyō E233-5000','京葉線 E233系5000番台'),
    'n700s':('新幹線 N700S 系','N700S Shinkansen','新幹線 N700S系'),
    'kk1000':('京急新 1000 形','Keikyū New 1000','京急新1000形'),
    'kk2100':('京急 2100 形','Keikyū 2100','京急2100形'),
    'kk600':('京急 600 形（第三代）','Keikyū 600 (3rd generation)','京急600形（3代）'),
    'kk800':('京急 800 形（第二代）','Keikyū 800 (2nd generation)','京急800形（2代）'),
    'enoden1000':('江之電 1000 形','Enoden 1000','江ノ電1000形'),
    'enoden300':('江之電 300 形 305 編成','Enoden 300 · Set 305','江ノ電300形 305編成'),
    'enoden10':('江之電 10 形','Enoden 10','江ノ電10形'),
    'enoden500':('江之電 500 形（第二代）','Enoden 500 (2nd generation)','江ノ電500形（2代）')
}
ALIASES={
    '新幹線E5系':'はやぶさ 隼號 Hayabusa H5', '新幹線E6系':'こまち 小町號 Komachi',
    '新幹線E7系':'かがやき 光輝號 Kagayaki W7','新幹線E8系':'つばさ 翼號 Tsubasa',
    '新幹線E4系':'Max とき', '新幹線E1系':'Max','新幹線E956':'ALFA-X',
    '新幹線923':'Doctor Yellow 黃色醫生 ドクターイエロー', '新幹線E926':'East i',
    'TRAIN SUITE':'TRAIN SUITE 四季島 Shiki-shima','TWILIGHT EXPRESS':'TWILIGHT EXPRESS 瑞風 Mizukaze',
    'ななつ星':'ななつ星 七星 九州 Seven Stars','JR西日本285系':'Sunrise 日出 寢台 サンライズ 出雲 瀬戸',
    'JR九州883':'Sonic ソニック','JR九州885':'かもめ Kamome ソニック Sonic',
    'JR東日本E261':'サフィール踊り子 Saphir Odoriko', 'JR東日本E353':'梓 あずさ かいじ Azusa Kaiji',
    'JR東日本E26系':'カシオペア Cassiopeia 仙后座', '伊豆急2100':'リゾート21 Resort 21',
    'JR東日本E259':'成田特快 Narita Express NEX 成田エクスプレス',
    'JR西日本281':'Haruka はるか 關空特急','JR西日本271':'Haruka はるか 關空特急',
    '南海50000':'Rapi:t ラピート 關西機場','京成AE形':'Skyliner スカイライナー 成田機場',
    '小田急70000':'GSE Romancecar ロマンスカー 浪漫特快','東武N100':'SPACIA X スペーシア',
    '近鉄80000':'Hinotori ひのとり 火之鳥','近鉄50000':'Shimakaze しまかぜ 島風',
    '国鉄D51':'デゴイチ Degoichi','国鉄C62':'シロクニ','京急2100':'歌う電車 唱歌的電車',
    'JR東日本E233':'E233-0 E233-5000 5000番台','JR東日本209系':'209-500 500番台',
    '江ノ島鎌倉観光300形':'305編成','JR東日本E235':'E235-0'
}
KINDS={
    'ハイブリッド機関車':('混合動力機車','Hybrid locomotive','ハイブリッド機関車'),
    'ガソリン機関車':('汽油機車','Petrol locomotive','ガソリン機関車'),
    'リニア':('磁浮列車','Maglev','リニア'),
    '電車':('電車','Electric train','電車'),
    '地下鉄':('地下鐵','Subway','地下鉄'),
    '路面電車':('路面電車','Tram','路面電車'),
    '気動車':('內燃動車','Railcar / DMU','気動車'),
    '電気機関車':('電力機車','Electric locomotive','電気機関車'),
    'ディーゼル機関車':('柴油機車','Diesel locomotive','ディーゼル機関車'),
    '蒸気機関車':('蒸汽機車','Steam locomotive','蒸気機関車'),
    '客車':('客車','Coach','客車'),
    '貨車':('貨車','Wagon','貨車')
}
# Primary shelves are mutually exclusive. A railway name in the title identifies
# the family and is not a claim that every set still operates for that company.
SHELVES={
    'shinkansen':('新幹線','Shinkansen','新幹線'),
    'jr-hokkaido':('JR 北海道','JR Hokkaido','JR北海道'),
    'jr-east':('JR 東日本','JR East','JR東日本'),
    'jr-central':('JR 東海','JR Central','JR東海'),
    'jr-west':('JR 西日本','JR West','JR西日本'),
    'jr-shikoku':('JR 四國','JR Shikoku','JR四国'),
    'jr-kyushu':('JR 九州','JR Kyushu','JR九州'),
    'jr-freight':('JR 貨物','JR Freight','JR貨物'),
    'enoden':('江之電','Enoden','江ノ電'),
    'keikyu':('京急電鐵','Keikyu','京急'),
    'odakyu':('小田急電鐵','Odakyu','小田急'),
    'tobu':('東武鐵道','Tobu','東武'),
    'seibu':('西武鐵道','Seibu','西武'),
    'keisei':('京成電鐵','Keisei','京成'),
    'keio':('京王電鐵','Keio','京王'),
    'tokyu':('東急電鐵','Tokyu','東急'),
    'sotetsu':('相模鐵道','Sotetsu','相鉄'),
    'meitetsu':('名古屋鐵道','Meitetsu','名鉄'),
    'kintetsu':('近畿日本鐵道','Kintetsu','近鉄'),
    'hankyu':('阪急電鐵','Hankyu','阪急'),
    'hanshin':('阪神電車','Hanshin','阪神'),
    'nankai':('南海電鐵','Nankai','南海'),
    'keihan':('京阪電車','Keihan','京阪'),
    'nishitetsu':('西日本鐵道','Nishitetsu','西鉄'),
    'metro':('地下鐵','Subways','地下鉄'),
    'monorail':('單軌與新交通','Monorails & people movers','モノレール・新交通'),
    'trams':('路面電車','Streetcars','路面電車'),
    'regional':('地方鐵道與其他電車','Regional & other electric trains','地方鉄道・その他の電車'),
    'railcars':('地方鐵道內燃動車','Regional railcars','地方鉄道の気動車'),
    'jnr-emu':('國鐵電車','JNR electric trains','国鉄電車'),
    'jnr-dmu':('國鐵內燃動車','JNR diesel trains','国鉄気動車'),
    'steam':('蒸汽機車','Steam locomotives','蒸気機関車'),
    'electric':('電力機車','Electric locomotives','電気機関車'),
    'diesel':('柴油與汽油機車','Diesel & petrol locomotives','ディーゼル・ガソリン機関車'),
    'coaches':('客車與寢台車','Passenger & sleeping cars','客車・寝台車'),
    'wagons':('貨車','Freight wagons','貨車')
}
OPERATORS={k:n[2] for k,n in SHELVES.items() if k.startswith('jr-') or k in {
    'keikyu','odakyu','tobu','seibu','keisei','keio','tokyu','sotetsu','meitetsu','kintetsu',
    'hankyu','hanshin','nankai','keihan','nishitetsu'}}
def shelf(title,kind):
    if title=='TRAIN SUITE 四季島': return 'jr-east'
    if title=='TWILIGHT EXPRESS 瑞風': return 'jr-west'
    if title=='ななつ星 in 九州': return 'jr-kyushu'
    if title=='L0系' or title.startswith('新幹線'): return 'shinkansen'
    if title.startswith(('江ノ島','江之島')): return 'enoden'
    if 'モノレール' in title or title.startswith(('大阪市交通局100系','大阪市交通局200系','東京都交通局300形','東京都交通局320形','東京都交通局330形','東京臨海新交通','桃花台新交通','愛知高速交通','西武8500系','ゆりかもめ','神戸新交通','埼玉新都市交通','広島高速交通','大阪高速鉄道','北九州高速鉄道','山万','大阪モノレール','横浜新都市交通','横浜シーサイドライン')): return 'monorail'
    if kind=='路面電車' or title.startswith(('とさでん交通','万葉線','広島電鉄','京福電気鉄道モボ','富山地方鉄道9000形','長崎電気軌道','岡山電気軌道','熊本市交通局','鹿児島市交通局','函館市','阪堺電気軌道','土佐電気鉄道','都電','東京市電気局','筑豊電気鉄道')): return 'trams'
    if kind=='地下鉄' or title.startswith(('営団','東京メトロ','東京地下鉄','東京高速鉄道','大阪市高速電気軌道','Osaka Metro','仙台市交通局','横浜市交通局','福岡市交通局')): return 'metro'
    for k,op in OPERATORS.items():
        if title.startswith(op): return k
    if kind=='電車': return 'jnr-emu' if title.startswith('国鉄') else 'regional'
    if kind=='気動車': return 'jnr-dmu' if title.startswith('国鉄') else 'railcars'
    return {'ハイブリッド機関車':'diesel','ガソリン機関車':'diesel','蒸気機関車':'steam','電気機関車':'electric','ディーゼル機関車':'diesel','客車':'coaches','貨車':'wagons'}[kind]
