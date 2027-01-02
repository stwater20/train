"""Reference specifications for the gallery. Never used as driving physics."""
import re
from bisect import bisect_right

from model_talents import TALENTS

# Page anchors point to the relevant table, not to third-party art.
SOURCES = {
    'traction': 'https://www.railway.gov.tw/tra-tip-web/tip/file/60f8c07d-9b70-49eb-8987-d52ea3493388#page=135',
    'lounge': 'https://www.railway.gov.tw/tra-tip-web/tip/file/a98d26ac-a185-4ff4-a63d-99a9c0eb813b#page=73',
    'shay': 'https://afrch.forest.gov.tw/all-news/0065063',
    'greenCars': 'https://media.jreast.co.jp/articles/1543',
    'sanyo': 'https://www.westjr.co.jp/company/info/issue/data/pdf/data2025_15.pdf#page=4',
    'smile': 'https://www.trsc.com.tw/train/tran-58acf70656aec',
    'ride': 'https://www.ttsb.gov.tw/media/4606/0410臺鐵第3198次車屏山巷平交道重大鐵道事故事實資料報告.pdf#page=43',
    'local': 'https://www.railway.gov.tw/tra-tip-web/tip/file/60f8c07d-9b70-49eb-8987-d52ea3493388#page=136',
    'green': 'https://www.twarchitect.org.tw/works/通勤列車-emu900/',
    'ic': 'https://www.rb.gov.tw/zh-TW/main/main_71/main_80/main_87/main_89/',
    'seat': 'https://tip.railway.gov.tw/tra-tip-web/tip/tip00C/tipC21/view?subCode=8ae4cac3756b7b41017572737d1a1704',
    'coach': 'https://www.travel-taiwan-rail.idv.tw/Taiwan_trains/page/Chukuang.htm',
    'pp': 'https://alive.businessweekly.com.tw/single/Index/ARTL000034410',
    'dr': 'https://hsu042.pixnet.net/blog/posts/16095034631',
    'mountain': 'https://www.ttsb.gov.tw/media/7136/112年鐵道紀錄裝置普查報告.pdf?mediaDL=true#page=6',
    'steam': 'https://www.ttsb.gov.tw/media/5888/1015阿里山林業鐵路及文化資產管理處第664次車本線70k處重大鐵道事故調查報告.pdf#page=75',
    'hinoki': 'https://www.trsc.com.tw/train/tran-58ab997330474',
    'first': 'https://www.thsrc.com.tw/Corp/e5d9a893-ea05-4ff7-80e6-cc71c46d2fb4/assets/64932fb1-fa17-4237-8bb4-938ea8815ec7.pdf#page=3',
    'new': 'https://www.cna.com.tw/news/ahel/202607290163.aspx',
    'trial': 'https://www.thsrc.com.tw/ArticleContent/24faa7c1-69ab-4e9c-9cf8-e1a176480ab6',
    'metro': 'https://www.metro.taipei/cp.aspx?n=CCF30033E6ED8008&s=405306CC7ACD137B',
    'axles': 'https://www.dorts.ntpc.gov.tw/admin/Content/upload/file/20211005/d117abce-8087-46f1-85e3-f3244ff190b8.pdf#page=5',
    'circle': 'https://www.ntmetro.com.tw/basic/?node=10012',
    'lrt': 'https://www.ntmetro.com.tw/basic/?mode=detail&node=19',
    'klrt': 'https://mtbu.kcg.gov.tw/FAQs/C004600?PageType=1&id=1219760a-85b0-468f-bb46-8129ff76238f',
    'urbos': 'https://kcginfo.kcg.gov.tw/Upload/MediaBook/45/PDF/KH%20STYL%20S02.pdf#page=14',
    'klrtFloor': 'https://takao.kcg.gov.tw/article/3107',
    'airSeats': 'https://www-u.tymetro.com.tw/tymetro-new/tw/_pages/travel-guide/introduce.html',
    'airExpress': 'https://www.travel-taiwan-rail.idv.tw/MRT/train/03Tao_train.htm',
    'enoden': 'https://yukinet-express.com/railway/enoden.html',
    'sea1': 'https://www.enoden.co.jp/fan/museum/vehicle/1000/',
    'sea3': 'https://enoden.co.jp/fan/museum/vehicle/300/',
    'sea10': 'https://www.enoden.co.jp/fan/museum/vehicle/10/',
    'sea5': 'https://www.enoden.co.jp/fan/museum/vehicle/500/',
    'jr': 'https://openjicareport.jica.go.jp/pdf/12305538_02.pdf#page=16',
    'chuo': 'https://railf.jp/news/2019/05/24/200000.html',
    'red': 'https://www.itreni.net/jnrkeishikipage/ec/ece233/jrece233_5000.html',
    'sky': 'https://www.kanorail.com/201/201kei.htm',
    'steel': 'https://www5b.biglobe.ne.jp/~t-rail/series205/data.htm',
    'keiyo': 'https://www.uraken.net/rail/alltrain/uratetsu205.html',
    'wide': 'https://www.itreni.net/jnrkeishikipage/ec/ec209/jrec209_500.html',
    'top': 'https://www.jreast.co.jp/order/procurement/pdf/2023_list-of-rollingstock.pdf#page=2',
    'keikyu': 'https://www.keikyu.co.jp/ride/train/',
    'retired': 'https://www.keikyu.co.jp/company/pdf/handbook2017-2018_all.pdf#page=16',
    'shinkansen': 'https://company.jr-central.co.jp/ir/factsheets/_pdf/factsheets2024-02-01.pdf#page=4',
    'icSeats': 'https://www.cna.com.tw/news/ahel/202308020235.aspx',
    'forestGuest': 'https://afrch.forest.gov.tw/AllNews/0079549',
    'drTech': 'https://transport-museum.nat.gov.tw/railway/home.jsp?class_serno=&dataserno=201604040007&id=87&mcustomize=cultural_relic_view.jsp',
    'chuSpeed': 'https://transport-museum.nat.gov.tw/railway/home.jsp?class_serno=&dataserno=201608010012&id=68&mcustomize=cultural_relic_view.jsp',
    'k201': 'https://www.uraken.net/rail/alltrain/uratetsu201.html',
    'metroStat': 'https://www-ws.gov.taipei/001/Upload/405/relfile/18288/7592/14817e25-db08-4131-8a28-0e151dc30faf.pdf#page=127',
}

SPEED = {
    'service': ('最高營運速度', 'Top service speed', '営業最高速度'),
    'test': ('已達試車速度', 'Test milestone', '試験走行実績'),
    'vehicle': ('車輛最高速度', 'Vehicle maximum', '車両最高速度'),
    'design': ('設計最高速度', 'Design maximum', '設計最高速度'),
    'coach': ('客車最高速度', 'Coach maximum', '客車最高速度'),
    'line': ('路線最高速度', 'Line maximum', '路線最高速度'),
    'mountain': ('山線營運時速', 'Mountain service ≈', '山岳区間の目安'),
    'steam': ('蒸汽列車速限', 'Steam speed limit', '蒸気列車の制限速度'),
    'tokaido': ('東海道營運上限', 'Tōkaidō maximum', '東海道の営業最高速度'),
}

# The scope is part of the value. Standing passengers are included only for
# capacity figures. A sample car is never multiplied by the game's car count.
LOAD = {
    'train': ('全列定員', 'Train capacity', '編成定員'),
    'seats': ('全列座位', 'Train seating', '編成座席数'),
    'oldSeats': ('原編組座位', 'Original seating', '旧編成の座席数'),
    'coachSeats': ('10500 型每輛', 'Per 10500 coach', '10500形1両'),
    'railcarSeats': ('單輛座位例', 'Sample car seats', '1両の座席例'),
    'cypress': ('檜木客車每輛', 'Per cypress coach', 'ヒノキ客車1両'),
    'cypressSeats': ('檜木客車每輛', 'Per cypress coach', 'ヒノキ客車1両'),
    'density': ('全列約載客量', 'Est. total load', '編成定員の目安'),
    'pair': ('兩輛一組定員', 'Per 2-car unit', '2両1編成の定員'),
    'middle': ('中間車定員例', 'Sample middle car', '中間車の定員例'),
    'stainless': ('不鏽鋼中間車', 'Steel middle car', 'ステンレス中間車'),
    'accessible': ('設廁所中間車', 'Middle car with WC', 'トイレ付中間車'),
    'batch': ('2021 年版座位', '2021 set seating', '2021年仕様の座席'),
}
DETAILS = {
    'seatCount': ('全列座位數', 'Seats per train', '編成座席数'),
    'seatsPerPair': ('兩輛一組座位數', 'Seats per pair', '2両の座席数'),
    'coachSeats': ('客車每輛座位數', 'Seats per coach', '客車1両の座席数'),
    'middleSeats': ('中間車座位例', 'Seats in sample car', '中間車の座席例'),
    'endCar': ('先頭車定員例', 'End car capacity', '先頭車の定員例'),
    'rated': ('額定出力', 'Rated power', '定格出力'),
    'both': ('兩端機車合計出力', 'Both power cars', '両端機関車の合計出力'),
    'motor': ('單具馬達出力', 'Power per motor', '主電動機1基の出力'),
    'traction': ('牽引馬達數', 'Traction motors', '主電動機の数'),
    'wheelchair': ('第六車輪椅席', 'Wheelchair spaces in car 6', '6号車の車いすスペース'),
    'business': ('騰雲座艙席次', 'Business class seats', 'ビジネスクラス座席数'),
    'tilt': ('最大傾角', 'Maximum tilt', '最大傾斜角'),
    'loco': ('機車重量', 'Locomotive mass', '機関車重量'),
    'tare': ('空車全列重量', 'Empty train mass', '空車編成重量'),
    'trainMass': ('編組重量', 'Train mass', '編成重量'),
    'emergency': ('備援電池自走里程', 'Emergency battery range', '蓄電池の自走距離'),
    'offWire': ('無架空線路段上限', 'Off-wire speed limit', '無架線区間の最高速度'),
    'lowFloor': ('低地板比例', 'Low-floor share', '低床率'),
    'greenCars': ('雙層綠色車廂數', 'Double-deck Green cars', '2階建てグリーン車の数'),
    'acceleration': ('加速度', 'Acceleration', '加速度'),
    'sanyo': ('山陽新幹線營運上限', 'San’yō service maximum', '山陽新幹線の営業最高速度'),
}
SEATED = {'seats', 'oldSeats', 'coachSeats', 'railcarSeats', 'cypressSeats', 'batch'}

# km/h, speed basis, passenger/seat count, scope, references, feature and value.
# 5 standing passengers/m² for Taipei Metro. Both airport trains use the
# same design-capacity table. Keikyu full sets have two end cars.
SPECS = {
    'emu800': (130, 'service', 1262, 'train', 'smile ride', 'seatCount', '352'),
    'emu500': (110, 'vehicle', 240, 'oldSeats', 'local', 'rated', '2,000 kW'),
    'emu900': (130, 'service', 436, 'seats', 'green', 'wheelchair', '8'),
    'emu3000': (130, 'service', 538, 'seats', 'ic icSeats lounge', 'business', '30'),
    'puyuma': (130, 'service', 372, 'seats', 'ic seat', 'tilt', '2°'),
    'taroko': (130, 'service', 376, 'seats', 'ic seat', 'tilt', '5°'),
    'chu': (110, 'coach', 52, 'coachSeats', 'chuSpeed coach traction', 'rated', '2,800 kW'),
    'ppush': (130, 'service', 568, 'oldSeats', 'ic pp traction', 'both', '4,400 kW'),
    'dr1000': (110, 'vehicle', 46, 'railcarSeats', 'drTech dr', 'rated', '385 hp'),
    'dl': ('18–25', 'mountain', 82, 'cypress', 'mountain hinoki', 'loco', '25 t'),
    'sl31': (18, 'steam', 36, 'cypressSeats', 'steam hinoki forestGuest shay', 'loco', '28 t'),
    'hinoki': ('18–25', 'mountain', 82, 'cypress', 'mountain hinoki', 'coachSeats', '36'),
    't700': (300, 'service', 977, 'seats', 'first new ic', 'tare', '503 t'),
    'n700st': (300, 'test', 975, 'seats', 'trial new', 'emergency', '≈ 10 km'),
    'c301': (80, 'service', 1672, 'density', 'metro metroStat', 'seatCount', '352'),
    'c321': (80, 'service', 1672, 'density', 'metro metroStat', 'seatCount', '352'),
    'c370': (80, 'vehicle', 386, 'density', 'metro metroStat', 'seatCount', '84'),
    'c371': (80, 'service', 1672, 'density', 'metro metroStat', 'seatCount', '308'),
    'c381': (80, 'service', 1672, 'density', 'metro metroStat', 'seatCount', '318'),
    'medium': (80, 'service', 650, 'train', 'circle axles', 'traction', '16'),
    'ap1000': (100, 'service', 822, 'train', 'ic airExpress airSeats', 'seatCount', '188'),
    'ap2000': (100, 'service', 444, 'train', 'ic airExpress airSeats', 'seatCount', '184'),
    'danhai': (70, 'service', 265, 'train', 'lrt', 'offWire', '50 km/h'),
    'ankeng': (70, 'service', 265, 'train', 'lrt', 'lowFloor', '100%'),
    'urbos': (50, 'line', 250, 'train', 'klrt urbos klrtFloor', 'lowFloor', '100%'),
    'e1000': (45, 'line', 150, 'pair', 'enoden sea1', 'seatsPerPair', '69'),
    'e300': (45, 'line', 150, 'pair', 'enoden sea3', 'seatsPerPair', '69'),
    'e10': (45, 'line', 144, 'pair', 'enoden sea10', 'seatsPerPair', '53'),
    'e500': (45, 'line', 143, 'pair', 'enoden sea5', 'seatsPerPair', '57'),
    'e235': (120, 'design', 1724, 'train', 'jr', 'trainMass', '340.8 t'),
    'e233chuo': (120, 'design', 155, 'accessible', 'jr chuo greenCars', 'greenCars', '2'),
    'e233': (120, 'design', 160, 'middle', 'jr red', 'middleSeats', '54'),
    'k201': (100, 'service', 144, 'middle', 'k201 sky', 'endCar', '136'),
    'k205': (110, 'vehicle', 144, 'middle', 'keiyo steel', 'motor', '120 kW'),
    'k209': (110, 'vehicle', 162, 'middle', 'top wide', 'middleSeats', '54'),
    'kk1000': (130, 'vehicle', '126–130', 'stainless', 'keikyu', 'acceleration', '0.97 m/s²'),
    'kk2100': (130, 'vehicle', 2 * 111 + 6 * 120, 'train', 'keikyu', 'acceleration', '0.97 m/s²'),
    'kk600': (130, 'vehicle', 2 * 118 + 6 * 128, 'train', 'keikyu', 'acceleration', '0.92 m/s²'),
    'kk800': (100, 'vehicle', 2 * 138 + 4 * 144, 'train', 'retired', 'acceleration', '0.97 m/s²'),
    'n700s': (285, 'tokaido', 1319, 'batch', 'shinkansen sanyo', 'sanyo', '300 km/h'),
}


# Inclusive lower bounds for B, A and EX. These are display conventions
# for the gallery, not manufacturer ratings. They are fixed across editions
# so changing the filter or adding another train cannot change a grade.
SPEED_CUTS = (80, 120, 250)  # km/h
CAR_SEATS = (40, 50, 60)
CAR_CAPACITY = (100, 140, 160)
TRAIN_SEATS = (300, 500, 900)
TRAIN_CAPACITY = (600, 1000, 1500)
PAIR_CAPACITY = (120, 140, 150)
LOAD_CUTS = {
    'train': TRAIN_CAPACITY, 'density': TRAIN_CAPACITY,
    'seats': TRAIN_SEATS, 'oldSeats': TRAIN_SEATS, 'batch': TRAIN_SEATS,
    'coachSeats': CAR_SEATS, 'railcarSeats': CAR_SEATS, 'cypressSeats': CAR_SEATS,
    'middle': CAR_CAPACITY, 'stainless': CAR_CAPACITY, 'accessible': CAR_CAPACITY,
    'cypress': CAR_CAPACITY, 'pair': PAIR_CAPACITY,
}
DETAIL_CUTS = {
    'seatCount': TRAIN_SEATS, 'seatsPerPair': (45, 55, 65),
    'coachSeats': CAR_SEATS, 'middleSeats': CAR_SEATS, 'endCar': CAR_CAPACITY,
    'rated': (1000, 2000, 4000), 'both': (2000, 4000, 6000),  # kW
    'motor': (100, 150, 200), 'traction': (8, 16, 24),
    'wheelchair': (2, 4, 8), 'business': (12, 24, 48), 'tilt': (1, 2, 5),
    'loco': (20, 40, 80), 'tare': (200, 350, 500), 'trainMass': (200, 350, 500),
    'emergency': (1, 5, 10), 'offWire': SPEED_CUTS, 'sanyo': SPEED_CUTS,
    'lowFloor': (50, 75, 100), 'greenCars': (1, 2, 4), 'acceleration': (.6, .9, 1.2),
}


def rating(raw, cuts):
    # Keep the published range, approximation and units on the page. Read
    # only the upper endpoint for the grade and never infer missing counts.
    text = str(raw).replace(',', '').split('–')[-1]
    match = re.fullmatch(r'(?:≈ )?(\d+(?:\.\d+)?)(?:°|%| t| kW| hp| km| km/h| m/s²)?', text)
    if not match:
        raise ValueError(f'Unrecognised model specification {raw!r}')
    return dict(grade=('C', 'B', 'A', 'EX')[bisect_right(cuts, float(match[1]))], cuts=cuts)


def profile(key, index):
    speed, basis, load, scope, refs, measure, value = SPECS[key]
    title, skill, story = TALENTS[key][index]
    unit = ('席', 'seats', '席') if scope in SEATED else ('人', 'people', '人')
    # The railcar's engine is quoted in horsepower, not in kW.
    feature = (300, 600, 1000) if measure == 'rated' and value.endswith(' hp') else DETAIL_CUTS[measure]
    return dict(title=title, skill=skill, story=story, speed=speed, speedLabel=SPEED[basis][index],
                load=load, loadLabel=LOAD[scope][index], unit=unit[index], scope=scope,
                detailLabel=DETAILS[measure][index], detail=value,
                ratings=dict(speed=rating(speed, SPEED_CUTS), load=rating(load, LOAD_CUTS[scope]),
                             detail=rating(value, feature)),
                sources=[SOURCES[ref] for ref in refs.split()])
