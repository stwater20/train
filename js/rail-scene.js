/* 出發大廳的路線動畫。圖層座標沿用各張海報的原始畫布，手機、桌面共用同一個裁切。 */
'use strict';

// Additional bodywork in the departure animation. Mount each piece on
// the moving train, before applying weather, shadows and headlight bloom.
const lobbyFittings={
  tamsui:[596,210,54,28,'157'],
  airport:[602,196,31,24,'501'],
  keikyu:[631,201,92,28,'501-1'],
  haneda:[1224,356,138,41,'501-1'],
  // The valley scenes share the 540 × 180 coordinate system below.
  taroko:[331,93,22,8.8,'1012'],
  emu900:[338,97,16,7.8,'900'],
  chu:'grille',emu500:'inlet',puyuma:'crew-door'
};
function lobbyFitting(key,variant){
  return lobbyFittings[key==='hualien'?variant:key];
}

// 主圖和天氣選單的縮圖共用畫稿。繪製不推進時間，以便暫停和靜態預覽。
function railArtwork(image,key,variant,finish){
  const w=image.naturalWidth,h=image.naturalHeight;
  let ctx;
  const {sin,cos,PI}=Math, tau=2*PI;
  const rand=i=>{const x=sin(i*83.183+43)*18497.1;return x-Math.floor(x);};
  const cycle=(x,n)=>x-n*Math.floor(x/n);
  const fade=x=>Math.min(1,Math.max(0,x));
  const ease=x=>1-(1-fade(x))**3;
  // panes 每列是車窗帶左右端的 x、上緣 y、下緣 y、立柱傾斜量及各扇玻璃的左右界。
  // 車身、玻璃與燈具共用軌道消失點。電桿與花叢不隨車身位移。
  // windshield 為雨滴與倒影的範圍，glass 為實際玻璃輪廓。燈暈可另指定長寬比及旋轉角度。
  const masks={
    enoden:{
      rail:[1140,222,.054],
      moon:[439,62], lamps:[[550,286,11],[698,286,11]],windshield:[520,117,210,115],
      panes:[
        [780,961,152,197,230,240,0,[780,806,817,828,841,859,865,883,890,904,912,926,936,941,951,959]],
        [975,1140,197,228,242,247,0,[975,983,989,997,1003,1010,1015,1019,1025,1029,1034,1039,1043,1046,1058,1061,1066,1070,1073,1077,1080,1084,1088,1092,1096,1100,1104,1107,1111,1114,1118,1121,1125,1128,1131,1134,1137,1140]]
      ],
      body:'M516 319V137Q517 100 569 94L637 86V78L673 76L679 86L747 90L805 87L860 105L864 126L973 162L986 175L1144 224V254L922 338L783 384L744 399H580L569 373L532 365L530 321Z',
      glass:'M522 135Q524 125 561 118V226H522Z M567 140H670V225H567Z M675 114Q726 116 729 130V226H675Z',
      front:'M910 414L924 376L980 343L993 306L1048 284L1069 267L1100 250L1140 249L1151 225L1254 215V414Z',
      sky:[0,505,122]
    },
    n700st:{
      camera:[1100,456,.018],windshield:[1039,345,211,92],moon:[427,111],sky:[0,535,192],
      lamps:[[870,506,6,1.32,-.4],[888,499,6,1.32,-.4],[1095,510,7,1.28,-.3],[1119,503,7,1.28,-.3]],
      panes:[
        [1345,1478,401,405,436,427,0,[1345,1353,1364,1373,1382,1389,1397,1403,1410,1416,1421,1427,1433,1438,1443,1447,1452,1456,1460,1464,1468,1471,1475,1478]],
        [1506,1577,405,406,425,420,0,[1506,1509,1512,1515,1518,1521,1523,1526,1528,1531,1533,1536,1538,1541,1542,1545,1547,1550,1551,1554,1556,1558,1560,1562,1564,1566,1568,1570,1572,1574]]
      ],
      body:'M745 608Q745 556 854 504L1002 443Q1040 423 1089 377Q1154 319 1308 344L1672 401V435L1270 580Q1073 692 913 690Q747 691 745 608Z',
      glass:'M1040 428Q1074 392 1113 365C1147 341 1230 340 1247 376Q1191 441 1047 432Z'
    },
    thsr:{
      // 1672 × 941。車尾延伸到畫面右緣，整幅緩推，避免平移車體時露出第二層車窗。
      camera:[1120,441,.018],windshield:[966,320,273,89],moon:[427,111],sky:[0,535,192],
      lamps:[[957,449,7],[972,453,7],[1111,455,8],[1135,451,8]],
      panes:[
        [1337,1439,388,396,441,430,1,[1337,1343,1353,1366,1373,1384,1391,1401,1407,1414,1420,1426,1432,1438]],
        [1470,1524,398,402,428,424,.5,[1471,1473,1477,1481,1485,1488,1491,1495,1498,1501,1504,1506,1509,1513,1515,1518,1520,1523]],
        [1540,1575,405,407,422,420,0,[1540,1542,1544,1546,1548,1550,1552,1554,1555,1557,1558,1560,1561,1563,1565,1567,1569,1571,1572,1574]]
      ],
      body:'M862 573Q863 540 898 492Q959 363 1036 306Q1120 254 1256 287L1672 401V447L1235 635Q1145 688 917 655Q864 646 862 573Z',
      glass:'M970 402Q989 366 1019 335C1040 319 1172 318 1216 337L1189 398Q1166 412 979 405Z M1199 395L1222 341Q1234 349 1236 359Q1217 385 1199 395Z'
    },
    hualien:{
      // The nose, wheels and their contact shadow move together. Keep the catenary
      // and rails fixed in relation to the rest of the valley.
      camera:[1540,414,.023], windshield:[1277,268,250,85],
      moon:[975,98], lamps:[[1327,241,9],[1481,240,9]], lowLight:[[1366,405,7],[1437,405,7]],
      panes:[
        [1570,1581,293,295,361,363,0,[1570,1581]],
        [1621,1720,307,331,390,397,0,[1621,1626,1633,1638,1665,1690,1699,1719]],
        [1736,1810,320,351,398,405,0,[1736,1741,1747,1751]],
        [1769,1810,346,356,401,403,0,[1769,1785,1793,1809]],
        [1823,1889,345,366,406,411,0,[1823,1826,1832,1835,1879,1882,1886,1888]],
        [1844,1871,361,367,406,409,0,[1844,1855,1862,1870]],
        [1898,2058,373,401,410,419,0,[1898,1907,1912,1919,1927,1931,1940,1946,1950,1956,1963,1966,1974,1980,1983,1987,1995,1997,2004,2008,2011,2014,2023,2026,2030,2033,2042,2045,2048,2051]]
      ],
      body:'M1249 265Q1254 218 1310 211L1329 209L1348 185L1412 182L1516 184L1577 213L1583 225L1633 226L1690 246L1707 271L1752 272L1798 289L1811 305L1844 307L1880 322L1890 339L2061 383V457L1542 592L1307 586Q1252 580 1249 265Z',
      glass:'M1278 278Q1278 271 1287 271L1519 269Q1528 269 1524 281L1507 343Q1504 349 1499 349L1300 351Q1293 350 1291 341Z',
      sky:[294,1182,209]
    },
    haneda:{
      rail:[2170,421,.041], windshield:[1010,195,355,142], sky:[0,530,324], moon:[843,107],
      lamps:[[1046,182,19],[1339,167,22]],
      panes:[
        [1468,1813,225,309,354,384,0,[1468,1482,1496,1507,1536,1586,1593,1638,1658,1665,1673,1680,1697,1724,1730,1760,1773,1777,1782,1786,1797,1812]],
        [1829,2074,319,385,385,409,1,[1829,1842,1850,1853,1858,1861,1869,1884,1887,1899,1906,1909,1913,1916,1921,1931,1934,1943,1958,1966,1976,1982,1991,1997,2000,2006,2015,2022,2025,2029,2041,2047,2050,2056,2063,2067,2069,2073]]
      ],
      body:'M991 406Q993 269 1006 181Q1011 144 1042 131Q1112 105 1243 100V94H1261V86L1287 81L1335 99L1381 95L1383 90L1406 89L1411 95H1438L1567 151L1571 178L1622 175L1643 179L1700 204L1706 227L1734 236L1756 232L1789 236L1794 247L1878 275L1881 287L1925 301L1929 310L2078 376V454L1487 606L1404 624Q1376 637 1342 617L1198 616L1161 629L1124 628L1115 609L1050 605Q1027 602 1024 578L1005 494H998Z',
      glass:'M1017 213L1120 205L1111 334L1011 335Z M1136 204L1222 200L1216 331L1129 333Z M1237 199L1362 198L1357 330L1231 331Z',
      litDetails:'M1087 156L1275 146V181L1087 189Z',
      front:'M2074 340H2172V473H2074Z'
    },
    yamanote:{
      rail:[2280,409,.04], windshield:[935,176,335,145], sky:[75,508,239], moon:[645,94],
      lamps:[[970,162,20],[1243,141,22]],
      panes:[
        [1412,1857,229,310,341,376,-2,[1412,1428,1445,1458,1493,1539,1544,1573,1596,1607,1619,1628,1651,1681,1686,1709,1728,1734,1744,1751,1768,1787,1791,1806,1819,1824,1831,1836,1849,1856]],
        [1876,2172,316,366,377,395,-1,[1876,1884,1889,1896,1906,1910,1916,1920,1932,1944,1947,1958,1969,1972,1978,1981,1989,2000,2003,2012,2020,2023,2027,2030,2038,2046,2049,2056,2066,2069,2072,2075,2081,2086,2089,2093,2101,2111,2119,2123,2129,2141,2146,2152,2157,2167]]
      ],
      body:'M909 401L913 184Q916 123 966 116L1229 90Q1263 87 1281 100L1429 146L1432 136H1450L1457 143L1491 144L1601 183L1605 201L1645 213V205L1683 206L1742 225L1745 237L1788 238L1825 247L1830 258L1868 255L1936 280L1981 290L1985 299L2011 300L2070 314L2074 320L2172 344V455L1451 565Q1421 580 1398 572L1353 578Q1315 596 1297 578L1226 595L1018 586L960 558Q948 555 930 462Q909 449 909 401Z',
      glass:'M938 199L1268 176L1266 310L936 319Z',
      litDetails:'M1048 137L1157 129V167L1048 175Z'
    },
    chuo:{
      rail:[2220,408,.042], windshield:[1041,192,326,120], sky:[250,888,171], moon:[806,79],
      lamps:[[1092,171,10],[1337,163,10]],
      panes:[
        [1496,1830,239,289,350,370,-1,[1496,1506,1520,1530,1564,1589,1596,1636,1659,1667,1676,1683,1706,1719,1725,1752,1772,1777,1784,1790,1807,1817,1821,1827]],
        [1848,2094,295,345,370,383,0,[1848,1854,1857,1862,1875,1879,1884,1887,1898,1909,1913,1921,1932,1936,1940,1943,1949,1956,1959,1966,1976,1979,1982,1985,1989,1995,1998,2003,2011,2014,2017,2020,2025,2030,2033,2037,2045,2049,2053,2058,2063,2068,2071,2075,2079,2085,2089,2093]]
      ],
      body:'M1015 394Q1013 289 1036 178Q1043 146 1074 138Q1119 124 1192 119L1198 109L1239 106L1246 115L1254 110H1271V115L1352 119V109H1349Q1349 93 1362 93Q1375 94 1374 110H1370V122L1402 134Q1457 119 1502 129L1596 155L1600 184L1680 207L1726 205L1797 225L1802 236L1844 230L1929 262L1935 275L1977 285L2097 330V431L1504 590L1413 611Q1385 626 1357 612H1184Q1156 624 1140 603L1069 597Q1059 595 1055 564L1044 507L1034 505Z',
      glass:'M1052 204L1366 194L1352 306L1042 310Z',
      litDetails:'M1141 156L1282 150V180L1141 186Z',
      front:'M2095 296H2172V481H2095Z'
    },
    shinkansen:{
      rail:[2270,421,.046], windshield:[1157,190,355,107], sky:[630,1000,241], moon:[783,86],
      lamps:[[862,404,11,3.1,-.39],[1078,389,13,3.85,-.26]],
      panes:[
        [1701,1960,280,337,337,363,2,[1701,1716,1734,1747,1765,1776,1792,1803,1817,1826,1839,1847,1860,1867,1878,1884,1895,1900,1910,1915,1924,1929,1937,1941,1949,1952,1958,1961]],
        [2017,2127,348,371,371,384,1,[2017,2020,2023,2026,2029,2032,2035,2037,2040,2042,2045,2047,2050,2052,2055,2057,2060,2062,2064,2066,2068,2070,2072,2074,2094,2096,2098,2100,2102,2104,2106,2108,2110,2112,2114,2116,2118,2120,2122,2124]]
      ],
      body:'M717 504Q721 457 818 403Q888 363 1104 319Q1133 313 1160 277Q1212 216 1276 190Q1311 171 1385 160Q1531 136 1646 181L2172 378V418L1611 536L1430 568Q1408 585 1342 581L1003 594Q724 582 717 504Z',
      glass:'M1158 294Q1223 220 1303 200Q1340 192 1422 192L1339 278Q1210 300 1158 294Z M1364 273Q1402 216 1439 195L1475 199L1455 255Z M1463 254L1481 201L1511 204Q1496 244 1463 254Z',
      litDetails:'M817 426Q841 400 916 385L849 417Z M993 416Q1056 373 1182 365L1142 385Z'
    },
    alishan:{
      rail:[1180,257,.046],windshield:[570,74,182,58],
      lamps:[[550,224,13],[708,222,13],[656,46,4]],
      panes:[
        [933,1015,190,211,236,244,0,[933,938,947,960,966,977,983,992,997,1005,1010,1015]],
        [1039,1182,217,239,248,253,0,[1039,1043,1048,1054,1058,1064,1068,1074,1078,1083,1087,1091,1109,1114,1118,1122,1126,1130,1134,1138,1142,1146,1150,1153,1164,1168,1172,1176]]
      ],
      body:'M498 302L500 263L496 253L504 161L511 155H528L535 130L557 129L550 81Q553 54 644 48L652 35L668 43L682 43V26L693 26V44Q761 41 802 78L825 92L827 131L887 153Q915 155 921 175L954 175L1160 219L1183 225V262L1110 298L754 391L505 376Z',
      glass:'M574 87L644 77L647 128H572Z M677 76L749 76L751 125L679 129Z',
      sky:[0,361,144]
    },
    tamsui:{
      rail:[1250,203,.047],
      moon:[409,43], lamps:[[534,250,10],[709,250,10]],windshield:[484,74,278,125],
      panes:[
        [841,1018,119,166,196,206,3,[841,849,860,867,889,914,931,938,944,950,963,980,993,996,1002,1006,1010,1016]],
        [1031,1243,173,194,207,209,1,[1031,1035,1039,1043,1051,1060,1066,1069,1073,1076,1081,1087,1091,1094,1098,1101,1111,1114,1119,1124,1130,1134,1138,1143,1148,1151,1156,1160,1166,1170,1176,1180,1185,1189,1194,1198,1202,1206,1211,1214,1218,1221,1225,1228,1233,1236,1240,1243]]
      ],
      body:'M468 310V210L486 73Q489 50 513 44Q624 -6 745 35L865 83L977 128L1114 169L1254 188V224L815 350L762 382H570L557 369L520 367L513 351L476 344Z',
      glass:'M486 181L499 83Q500 74 515 74H552L550 194H498Z M585 86H654V193H585Z M688 74H751L760 177Q757 194 734 194H688Z',
      sky:[0,477,112]
    },
    airport:{
      rail:[1245,222,.05],
      moon:[402,72], lamps:[[525,246,10],[703,246,10]],windshield:[488,55,261,146],
      panes:[
        [820,981,126,167,195,208,3,[820,829,837,843,863,886,895,913,923,938,948,952,957,961,971,978]],
        [999,1216,175,216,210,226,0,[999,1005,1011,1014,1018,1021,1028,1037,1042,1049,1054,1060,1066,1069,1072,1075,1090,1093,1097,1101,1106,1110,1114,1120,1123,1126,1131,1134,1145,1149,1153,1156,1160,1163,1167,1170,1174,1177,1186,1189,1193,1196,1200,1203,1207,1210,1213,1216]]
      ],
      body:'M468 250Q466 160 494 72Q511 24 607 18Q702 10 753 41L839 72L852 85L984 136L1124 185L1221 209V245L818 357L751 389H559L541 369L504 365L479 350Z',
      glass:'M486 184L502 97Q508 68 564 49L550 210Z M606 108H634V181H606Z M689 50Q743 65 743 100L746 180L680 210Z'
    },
    keiyo:{
      rail:[1210,217,.044],windshield:[496,80,238,80],
      moon:[416,69], lamps:[[531,61,7],[714,56,7]],
      panes:[
        [830,1048,114,183,206,216,0,[831,837,842,848,871,882,884,895,912,916,920,924,936,950,961,964,967,970,975,984,994,997,1001,1004,1010,1016,1022,1029,1034,1038,1042,1046]],
        [1060,1210,187,207,217,220,0,[1067,1070,1076,1080,1086,1090,1096,1100,1105,1109,1114,1118,1124,1128,1131,1134,1148,1151,1156,1159,1164,1168,1173,1176,1180,1183,1187,1190,1196,1199]]
      ],
      body:'M477 226L485 65Q487 32 581 31L664 24L748 33L813 52L822 68L950 122L1063 165L1216 205V236L1041 283L743 389L523 393L494 382L493 316L483 265Z',
      glass:'M498 86L733 81L723 151L498 158Z',
      front:'M1049 120H1064V315H1049Z M1136 130H1144V263H1136Z',
      sky:[0,474,105]
    },
    keikyu:{
      rail:[1170,254,.044],windshield:[476,80,260,113],
      moon:[395,63], lamps:[[524,69,13],[706,62,13]],
      panes:[
        [794,975,117,180,207,231,0,[794,801,812,816,822,826,848,861,865,881,885,898,910,914,919,923,938,947,950,961,970,974]],
        [986,1167,185,231,234,248,0,[986,990,998,1005,1007,1012,1018,1022,1031,1037,1039,1043,1056,1060,1062,1065,1080,1085,1094,1098,1100,1103,1110,1114,1121,1125,1130,1134,1140,1144,1150,1154,1160,1163]]
      ],
      body:'M457 306L465 111Q468 45 497 41Q555 20 614 24L693 21L732 29L778 51L846 68L871 99L914 125L1103 211L1167 232V268L814 374L744 388H509L472 368L466 311Z',
      glass:'M478 94L542 89L537 187L478 190Z M556 89L731 82L727 185L555 192Z',
      front:'M1142 184H1192V285H1142Z',
      sky:[194,453,71]
    },
    pingxi:{
      rail:[1276,440,.036], windshield:[1340,275,264,97],
      moon:[1327,61], lamps:[[1382,258,9],[1566,258,9]],
      panes:[[1274,1321,383,270,433,428,0,[1275,1279,1281,1285,1288,1293,1297,1303,1306,1311,1315,1320]]],
      body:'M1273 472L1273 382L1322 267V250Q1322 218 1383 217V209L1417 174H1519L1553 207V217Q1620 220 1620 245V512L1616 561L1593 587H1358L1326 556Z',
      glass:'M1340 284H1418V372H1340Z M1455 275H1491V370H1455Z M1529 284H1604V372H1529Z',
      heavens:'M1152 0H1660L1636 118L1550 162L1401 164L1352 207L1322 225L1291 312L1261 378L1224 256L1179 215Z'
    }
  };
  const line=masks[key==='thsr'&&variant==='n700st'?variant:key];
  if(!line) return null;
  let sky,scenery,flowers,weather;
  const cache=new Map();
  function path(d){
    if(!cache.has(d)) cache.set(d,new Path2D(d));
    return cache.get(d);
  }
  function outside(d){
    const shape=new Path2D(path(d));
    shape.rect(-w,-h,3*w,3*h);
    return shape;
  }
  const outsideTrain=outside(line.body),behindPoles=line.front&&outside(line.front);
  function paint(d,color){ctx.fillStyle=color;ctx.fill(path(d));}
  function layer(width,height,draw){
    const el=document.createElement('canvas');
    el.width=width;el.height=height;
    draw(el.getContext('2d'));
    return el;
  }
  function wash(c,x,y,r,ink){
    const fill=c.createRadialGradient(x,y,0,x,y,r);
    fill.addColorStop(0,ink);fill.addColorStop(1,'rgba(255,255,255,0)');
    c.fillStyle=fill;c.fillRect(x-r,y-r,r*2,r*2);
  }
  // 車體、前景和天空共用環境光。真正的光源（車燈、室內燈、街燈）在這一層之後繪製。
  const light={
    night: ['#212657','#4d68a4','#273b62','#0b1333a6','#67395b4d','#00183361',1],
    dusk:  ['#855b9b','#ffab64','#83486e','#4b225936','#ff652f66','#35183554',.58],
    golden:['#96a9d2','#ffdb85','#d78755','#51437413','#ff9f383f','#6b25241f',.14],
    first: ['#3d4676','#e9a09e','#494372','#1a1d5d88','#f97c774d','#192d5366',.8],
    dawn:  ['#45477e','#fda065','#434968','#2d1d6266','#ff914b40','#261c434d',.8],
    mist:  ['#abbfc4','#cedcd8','#8ca2a4','#a4b6c670','#dae6e77a','#73a4ae50',.3],
    showers:['#75abcf','#c2d8dc','#84a9ce','#4975972d','#f8c88a23','#175a8726',.19],
    rain:  ['#758fa1','#acc5d5','#567391','#3d627e63','#aec8cd4d','#0f354b40',.44]
  };
  function atmosphere(){
    const colors=light[weather];
    if(!colors) return;
    ctx.save();
    if(weather==='rain'||weather==='mist'){
      ctx.globalCompositeOperation='saturation';
      ctx.fillStyle='#808080a6';ctx.fillRect(0,0,w,h);
    }
    for(const i of [0,3]){
      ctx.globalCompositeOperation=i?'screen':'multiply';
      const g=ctx.createLinearGradient(0,0,0,h);
      g.addColorStop(0,colors[i]);g.addColorStop(.47,colors[i+1]);g.addColorStop(1,colors[i+2]);
      ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    }
    const [x,y]=line.moon||[58,126];
    const scale=h/414;
    if(line.heavens)ctx.clip(path(line.heavens));
    if(weather==='night'){
      ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
      wash(ctx,0,0,98,'#92bff58a');wash(ctx,0,0,34,'#fbdb9b72');
      ctx.fillStyle='#fff6d8';ctx.beginPath();ctx.arc(0,0,15,0,tau);ctx.fill();
      ctx.restore();
      for(let i=0;i<42;i++){
        ctx.fillStyle=i%4?'#d5ecff80':'#ffefd7';
        ctx.fillRect(x+scale*(rand(i)*218-180),rand(i+31)*y*1.4,scale,scale);
      }
    }else if(['golden','dusk','first','dawn'].includes(weather)){
      wash(ctx,x-30*scale,(key==='alishan'?127:148)*scale,178*scale,weather==='golden'?'#ffcf75a6':'#ff915287');
    }
    ctx.restore();
  }

  function lamp(x,y,r){
    const halo=ctx.createRadialGradient(x,y,0,x,y,5*r);
    halo.addColorStop(0,'#fff');halo.addColorStop(.14,'#fffee3');
    halo.addColorStop(.21,'#ffc96ea6');halo.addColorStop(.44,'#ff982f52');
    halo.addColorStop(1,'#ff992400');
    ctx.fillStyle=halo;ctx.fillRect(x-5*r,y-5*r,10*r,10*r);
  }
  function droplets(t,x,y,width,height){
    const count=window.railFX?.level===0?48:128;
    for(let i=0;i<count;i++){
      const p=cycle(t/(2.5+rand(i)*6)+rand(i+31),1);
      const tail=i%5===0;
      const r=(.65+rand(i+63)*1.4)*width/245;
      const dx=x+rand(i+97)*width+sin(6*p+i)*r;
      const dy=y+height*(tail?p:rand(i+51)+.07*p*p);
      ctx.globalAlpha=fade(p*8)*fade((1-p)*8);
      if(tail){
        ctx.fillStyle='#c9e8f447';ctx.fillRect(dx-r*.35,dy-11*r,r*.7,r*11);
      }
      ctx.fillStyle='#122531a8';ctx.beginPath();ctx.ellipse(dx,dy,r,r*1.2,0,0,tau);ctx.fill();
      ctx.fillStyle='#f0fcffcf';ctx.fillRect(dx-r*.6,dy,r*1.2,r*.6);
    }
  }

  // 把斜向的側窗投影成一條水平帶。日間的倒影和夜間的燈管都限制在窗框以內。
  const windowRows=line.panes.map(([left,right,top,end,bottom,low,lean,edges])=>{
    const slope=(end-top)/(right-left),skew=lean/(bottom-top);
    const panes=new Path2D();
    for(let i=0;i<edges.length;i+=2){
      const x=edges[i]-left, width=edges[i+1]-edges[i];
      const height=bottom-top+(low-end-bottom+top)*(x+width/2)/(right-left);
      if(key==='thsr'&&panes.roundRect)panes.roundRect(x,0,width,height,width*.45);
      else panes.rect(x,0,width,height);
    }
    return {left,top,width:right-left,height:bottom-top,slope,skew,panes};
  });
  function windows(t,strength){
    for(const {left,top,width,height,slope,skew,panes} of windowRows){
      ctx.save();ctx.transform(1,slope,skew,1,left,top);
      ctx.clip(panes);
      if(strength){
        const cabin=ctx.createLinearGradient(0,0,0,height);
        cabin.addColorStop(0,'#a94f21');cabin.addColorStop(.2,'#ffca71');
        cabin.addColorStop(.64,'#f08c36a0');cabin.addColorStop(1,'#48202b51');
        ctx.globalAlpha=strength;ctx.fillStyle=cabin;ctx.fillRect(0,0,width,height);
        ctx.fillStyle='#fffad0';ctx.fillRect(0,height*.13,width,3);
        ctx.fillStyle='#461e284f';
        for(let j=9;j<width;j+=17)ctx.fillRect(j,8,2,height);
      }
      ctx.globalAlpha=(.18-.1*strength)*(key==='thsr' ? .35 : 1);
      ctx.transform(1,0,-.44,1,cycle(t*53,165),0);
      for(let j=-165;j<width+70;j+=165){
        ctx.fillStyle='#e3f8ff';ctx.fillRect(j,0,27,120);ctx.fillRect(j+33,0,6,120);
        ctx.fillStyle='#162635';ctx.fillRect(j+102,0,8,120);
      }
      ctx.restore();
    }
  }
  // 行先牌和燈罩跟隨同一個透視變換。編號、字距和安裝位置依各線畫稿設定。
  const panel={
    hualien:[1371,227,65,24,-.006,-.02,'往玉里','#ffd28a'],
    airport:[595,46,62,20,-.01,-.06,'老街溪','#a8efa1'],
    tamsui:[501,80,50,21,-.02,-.09,'淡水','#ffad74'],
    keiyo:[561,48,121,26,-.045,0,'各駅停車  蘇我','#e1f0ff'],
    keikyu:[562,52,116,26,-.035,-.02,'普通  浦賀','#fff0d9']
  }[key];
  const destination=panel&&layer(panel[2],panel[3],c=>{
    const [,,width,height,,,label,color]=panel;
    const glass=c.createLinearGradient(0,0,0,height);
    glass.addColorStop(0,'#132133');glass.addColorStop(1,'#26384a');
    c.fillStyle=glass;c.fillRect(0,0,width,height);
    c.textAlign='center';c.textBaseline='middle';
    c.font='bold '+Math.floor(height*.75)+'px "PingFang TC", "Noto Sans TC", sans-serif';
    c.fillStyle=color;c.fillText(label,width/2,height*.55,width-6);
    c.fillStyle='#11223844';
    for(let i=1;i<height;i+=2)c.fillRect(0,i,width,.7);
  });
  function coachLight(t){
    const strength=light[weather]?.[6]||0;
    ctx.save();
    if(behindPoles)ctx.clip(behindPoles,'evenodd');
    followTrain(t);
    if(destination){
      ctx.save();ctx.transform(1,panel[4],panel[5],1,panel[0],panel[1]);
      ctx.drawImage(destination,0,0);ctx.restore();
    }
    windows(t,key==='thsr'?strength*.55:strength);
    if(weather==='rain'){
      ctx.save();ctx.clip(path(line.glass));
      droplets(t,...line.windshield);
      ctx.restore();
    }
    if(strength){
      if(line.litDetails){
        ctx.save();ctx.clip(path(line.litDetails));
        ctx.globalAlpha=strength;
        ctx.drawImage(image,0,0);
        ctx.restore();
      }
      ctx.globalCompositeOperation='screen';
      ctx.globalAlpha=key==='thsr'?strength*.64:Math.min(1,strength+.35);
      for(const [x,y,r,stretch=1,angle=0] of line.lamps){
        ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(stretch,1);
        lamp(0,0,r);ctx.restore();
      }
      if(line.lowLight&&strength>=.4){
        ctx.globalAlpha=Math.min(.9,strength+.12);
        for(const [x,y,r] of line.lowLight)lamp(x,y,r);
      }
    }
    ctx.restore();
  }
  function skyLayer([x,end,bottom]){
    const width=end-x;
    return layer(width,bottom,c=>{
      c.drawImage(image,-x,0);
      c.globalCompositeOperation='destination-in';
      const shade=c.createLinearGradient(0,0,0,bottom);
      shade.addColorStop(0,'black');shade.addColorStop(.52,'black');shade.addColorStop(1,'transparent');
      c.fillStyle=shade;c.fillRect(0,0,width,bottom);
      const edge=c.createLinearGradient(0,0,width,0);
      for(const i of [0,.12,.84,1])edge.addColorStop(i,i===0||i===1?'transparent':'black');
      c.fillStyle=edge;c.fillRect(0,0,width,bottom);
    });
  }
  function clouds(t){
    const [x,end]=line.sky;
    const p=cycle(t,30)/30;
    ctx.save();
    ctx.globalAlpha=1-ease((p-.69)/.31);
    ctx.drawImage(sky,x-p*(end-x)*.18,0);
    ctx.restore();
  }

  function treeLine(){
    return layer(540,92,c=>{
      for(let i=-10;i<190;i++){
        const j=cycle(i,180);
        const y=48+12*sin(j*PI/10)+8*cos(j*PI/6)+16*rand(j);
        c.fillStyle=rand(j)>.65?'#143442':'#0a2936';
        c.fillRect(i*3,y,8,92-y);
        c.beginPath();c.ellipse(i*3+4,y,7,10,rand(j+3),0,tau);c.fill();
      }
    });
  }
  // 近景跟車。列車沿各線透視軸靠近後，鏡頭跟上車頭。玻璃裡的遠山、樹梢和電桿以不同速度經過。
  function followTrain(t){
    if(!line.rail)return;
    const [vx,vy,advance]=line.rail;
    const zoom=1+advance*ease(t/7);
    const suspension=ease(t/3)*(sin(t*2.54)*.64+sin(t*5.3)*.31);
    ctx.translate(vx,vy+suspension);
    ctx.scale(zoom,zoom);
    ctx.translate(-vx,-vy);
  }
  const fitting=lobbyFitting(key,variant);
  function equipment(){
    if(!fitting)return;
    ctx.save();
    if(fitting==='crew-door'){
      // Recessed access door with a narrow window and two waist stripes.
      const body=ctx.createLinearGradient(387,0,425,0);
      body.addColorStop(0,'#e2e1e6');body.addColorStop(.4,'#cbcdd5');body.addColorStop(1,'#c3c6d0');
      paint('M388 96L399 94V71L423 79V111L408 111L405 122H397L388 120Z',body);
      paint('M388 96L400 94V95L388 97Z M407 74L423 79V80L407 75Z','#f4f4ff55');
      paint('M400 65L407 67L407 122L400 123Z','#68697b');
      paint('M400.5 65.8L406.5 67.4V121.4L400.5 122.4Z','#d8dce3');
      paint('M402 72L405 73V92L402 91Z','#18354d');
      paint('M402.5 73L404 74V90H402.5Z','#40638a');
      paint('M402 97H405V98H402Z M400 99H401V102H400Z M400 114H401V117H400Z','#5d6571');
      paint('M388 116L399 113V115ZM399 117L391 119L399 118Z','#be3343');
    }else if(fitting==='grille'||fitting==='inlet'){
      const steel=fitting==='inlet';
      const vents=steel?[[449.5,104,6.1,11.5]]:[[396.7,89,5.6,13.1],[451,98,3.3,9.2]];
      for(const [x,y,w,h] of vents){
        ctx.fillStyle=steel?'#343c4c':'#843318';ctx.fillRect(x,y,w,h);
        for(let i=0;i<9;i++){
          ctx.fillStyle=steel?'#747982':'#c25b32';ctx.fillRect(x+.3,y+h*i/9,w-.6,h*.067);
          ctx.fillStyle=steel?'#cfc9be':'#ec925b';ctx.fillRect(x+.3,y+h*i/9,w-.6,h*.024);
        }
      }
    }else{
      const [x,y,width,height,number]=fitting;
      ctx.translate(x,y);ctx.scale(width/100,height/40);
      const enamel=ctx.createLinearGradient(0,0,0,40);
      enamel.addColorStop(0,'#f8f7ec');enamel.addColorStop(1,'#acb6c2');
      ctx.fillStyle='#525967';ctx.fillRect(0,0,100,40);
      ctx.fillStyle=enamel;ctx.fillRect(1.5,1.5,97,37);
      const panel=ctx.createLinearGradient(0,0,15,40);
      panel.addColorStop(0,'#485466');panel.addColorStop(1,'#202b39');
      ctx.fillStyle=panel;ctx.fillRect(4,4,92,32);
      ctx.font='bold 25px sans-serif';ctx.fillStyle='#f7f6e9';ctx.textAlign='center';
      ctx.textBaseline='middle';ctx.fillText(number,50,21,73);
      for(const a of [8,92])ctx.fillRect(a-1,19,2,2);
    }
    ctx.restore();
  }
  function train(t){
    // 車頂設備向前移時，用旁邊的天空補回露出的背景，避免留下第二根天線。
    if(key==='chuo'){
      ctx.drawImage(image,1314,90,30,33,1347,90,30,33);
      ctx.drawImage(image,1425,84,28,33,1572,149,28,33);
    }else if(key==='haneda'){
      ctx.drawImage(image,1568,116,30,36,1541,140,30,36);
    }else if(key==='yamanote'){
      ctx.drawImage(image,1608,166,32,31,1573,173,32,31);
    }
    ctx.save();followTrain(t);
    ctx.clip(path(line.body));
    if(line.rail)ctx.drawImage(image,0,0);
    equipment();
    if(key==='keiyo'){
      // 把立在高架橋邊的電桿留在固定圖層。
      ctx.drawImage(image,1037,154,11,127,1049,156,15,127);
      ctx.drawImage(image,1128,174,6,94,1136,175,8,94);
    }
    // 過樹蔭時，陰影由車頭移向後方車廂。邊緣很寬，避免產生閃光。
    const daylight=['morning','clear','golden','dusk'].includes(weather);
    if(daylight){
      const span=w*.23, x=w*(.22+cycle(t*.093,1)*1.12);
      const shade=ctx.createLinearGradient(x,0,x+span,span*.33);
      for(const [p,a] of [[0,0],[.24,.12],[.3,.16],[.53,.09],[.69,.14],[1,0]]){
        shade.addColorStop(p,'rgba(10,38,68,'+a+')');
      }
      if(key==='thsr')ctx.globalAlpha=.3;
      ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
    }
    // The illustration sizes and cab positions vary by route. Reflect the
    // horizon in the local coordinates of the actual windscreen, not the poster.
    ctx.save();
    ctx.clip(path(line.glass));
    const [left,top,width,height]=line.windshield;
    ctx.transform(width/320,0,0,height/144,left,top);
    const tier=window.railFX?.level??1, dark=light[weather]?.[6]||0;
    const express=key==='thsr'||key==='shinkansen';
    if(!express&&tier>0){
      // Drift over a single patch of sky so a visible seam never crosses the glass.
      ctx.globalAlpha=.16*(1-dark);
      ctx.drawImage(scenery||image,122+65*sin(t*.22),0,306,133,0,0,320,144);
      const dx=cycle(t*59,540);
      ctx.globalAlpha=.24;
      ctx.drawImage(trees,dx-540,52);ctx.drawImage(trees,dx,52);
      if(tier===2&&key!=='alishan'&&key!=='pingxi'){
        ctx.save();
        ctx.transform(1,0,-.13,1,cycle(t*101,550)-100,0);
        ctx.fillStyle='#0e3444';
        ctx.fillRect(0,0,4,144);ctx.fillRect(-54,45,96,2);
        ctx.restore();
      }
    }
    // Long curved windscreens already include a painted reflection. Keep
    // the moving sky soft and let low sunlight warm the horizon only.
    if(daylight||weather==='first'||weather==='dawn'){
      const x=cycle(t*40,600)-180;
      const glow=ctx.createLinearGradient(x,0,x+109,58);
      const tint=dark?'#ffdd98':'#c7ebff';
      glow.addColorStop(0,tint+'00');glow.addColorStop(.48,tint);glow.addColorStop(1,tint+'00');
      ctx.globalAlpha=express?.075:.135;
      ctx.fillStyle=glow;ctx.fillRect(0,0,320,144);
    }
    ctx.globalAlpha=express?.52:1;
    const seal=ctx.createLinearGradient(0,0,0,144);
    seal.addColorStop(0,'#06162975');seal.addColorStop(.13,'#05132400');
    seal.addColorStop(.58,weather==='night'?'#6d8abe13':'#dcefff1b');
    seal.addColorStop(1,'#0417342b');
    ctx.fillStyle=seal;ctx.fillRect(0,0,320,144);
    ctx.restore();
    ctx.restore();
    if(line.front){
      ctx.save();ctx.clip(path(line.front));ctx.drawImage(image,0,0);ctx.restore();
    }
  }

  // 水面波紋隨景深放大。幾道浪依序推向消波塊，碎成水花。
  function water(t,left,right,top,depth){
    ctx.save();
    ctx.lineCap='round';
    const ripples=window.railFX?.level===0?48:115;
    for(let i=0;i<ripples;i++){
      const d=rand(13+i);
      const x=left+cycle(rand(i+73)*(right-left)+t*(3+9*d),right-left);
      const y=top+d*depth+1.4*sin(2*t+i);
      const half=2+d*(5+16*rand(i+4));
      ctx.strokeStyle=i%4?'#fffdea':'#1b6599';
      ctx.lineWidth=.45+d*1.4;
      ctx.globalAlpha=(.32+.2*sin(t*1.9+i))*fade((right-x)/24);
      ctx.beginPath();ctx.moveTo(x-half,y+.7);
      ctx.quadraticCurveTo(x,y-1,x+half,y);ctx.stroke();
    }
    if(weather==='rain'){
      ctx.strokeStyle='#f5fdff';ctx.lineWidth=.9;
      for(let i=0;i<45;i++){
        const p=cycle(t*1.3+rand(i+18),1),size=(.2+p)*7;
        const x=left+(right-left)*rand(i+22),y=top+depth*rand(i+71);
        ctx.globalAlpha=.62*(1-p);ctx.beginPath();
        ctx.ellipse(x,y,size,size*.21,0,0,tau);ctx.stroke();
      }
    }
    ctx.restore();
  }
  function surf(t){
    ctx.save();
    ctx.clip(path('M0 292L510 276V304L456 314L392 343L345 382L245 408H0Z'));
    for(let j=0;j<3;j++){
      const k=cycle(t/7+j/3,1), y=298+89*k;
      ctx.globalAlpha=sin(k*PI)*.72;
      ctx.beginPath();
      for(let i=0;i<85;i++){
        const x=i*7+22*k;
        const py=y-((x-200)**2)*.00057+2*sin(i*.58-t*2)+2*sin(i*.19+t)+rand(i)*2;
        ctx.lineTo(x,py);
        ctx.fillStyle='#fffef6';
        ctx.fillRect(x-3,py+2+rand(i+30)*6,1+rand(i+75)*9,1.4);
        ctx.fillRect(x,py-2*rand(i+17),2+rand(i)*7,rand(i)*4);
      }
      ctx.strokeStyle='#207e9e75';ctx.lineWidth=6;ctx.stroke();
      ctx.strokeStyle='#fffef6';ctx.lineWidth=2.6;ctx.stroke();
    }
    ctx.restore();
    for(const [x,y,delay] of [[472,310,1],[407,332,0],[368,358,.4]]){
      const p=cycle(t+delay,7/3)*3/7;
      const size=sin(PI*p);
      ctx.save();ctx.translate(x,y);ctx.globalAlpha=size*.84;
      wash(ctx,1,-size*4,17*size+.1,'#fff');
      ctx.fillStyle='#fff';
      for(let i=0;i<24;i++){
        const px=(rand(i)-.48)*p*45;
        const py=-(9+rand(i+10)*21)*4*p*(1-p);
        ctx.beginPath();ctx.arc(px,py,.6+rand(i)*1.2,0,tau);ctx.fill();
      }
      ctx.restore();
    }
  }
  function boat(t,x,y,scale,ferry){
    ctx.save();ctx.translate(x,y+sin(t*2)*.85);ctx.scale(scale,scale);
    ctx.fillStyle='#fffceb';
    for(let i=0;i<21;i++){
      ctx.globalAlpha=.72*(1-i/21);
      ctx.fillRect(-16-i*3,1+i*.23+sin(t*4+i),7+4*cos(i+t*3),1.2);
      ctx.fillRect(-11-i*2,3+i*.42+sin(t*3+i),5,1);
    }
    ctx.globalAlpha=1;
    ctx.rotate(.035*sin(t*2+.5));
    if(ferry){
      paint('M-38 -8L42 -11L33 0H-33Z','#294c67');
      paint('M-38 -8L41 -11L39 -7L-36 -4Z M-28 -10V-19H13L23 -10Z M-11 -19L-8 -25H4L11 -19Z','#fff3dc');
      paint('M-30 -21H14L18 -18H-30Z M-39 -5L39 -8L36 -5L-35 -2Z','#bd433c');
      ctx.fillStyle='#25556e';
      for(let j=0;j<6;j++)ctx.fillRect(j*7-26,-17,5,5);
    }else{
      paint('M-23 -6L24 -7L15 0H-15Z','#2e546b');
      paint('M-24 -6L24 -8L21 -5L-21 -3Z M0 -5V-54H1.3V-5Z','#f5edd5');
      paint('M-2 -51Q-6 -29 -20 -10L-2 -12ZM3 -43L19 -12L3 -11Z','#fffef5');
      paint('M-3 -47L-3 -11L-11 -10Z M3 -42V-11L6 -12Z','#cee3eb');
      if(key==='enoden')paint('M-6 -37L-2 -37V-32H-8Z M-10 -28L-2 -28V-24H-13Z M3 -34L8 -34L10 -30H3Z','#d86d45');
      paint('M-2 -54H-12L-2 -50ZM5 -30L11 -26L6 -25Z','#d6824f');
    }
    ctx.restore();
  }

  // 近景植物先繪成小圖層；花與葉繞各自的枝梗擺動。
  function blossom(type){
    return layer(174,170,c=>{
      c.translate(87,85);
      const blue=type==='blue', gold=type==='gold';
      if(blue){
        for(let i=0;i<6;i++){
          c.rotate(1.04);
          c.fillStyle=i%2?'#608725':'#246437';
          c.fill(new Path2D('M6 0Q37 -46 81 -25Q62 14 6 0'));
          c.strokeStyle='#92b447';c.lineWidth=2;c.stroke(new Path2D('M9 0L76 -24'));
        }
      }
      const palette=blue?['#243d92','#3455bd','#5984de','#90b8fb','#b4cfff','#e3ebff']:
        gold?['#d88422','#f29717','#ffc214','#ffdc4c','#fff093','#fffadc']:
             ['#ad4666','#dc718b','#ff9cb3','#ffbfcc','#ffdae3','#fff6ee'];
      const count=blue?57:1;
      for(let j=0;j<count;j++){
        const a=2.4*j,r=blue?52*Math.sqrt(1-j/count):0;
        c.save();c.translate(cos(a)*r,sin(a)*r*.86);
        const shade=blue?Math.floor(1.3+.6*rand(j+71)-.016*sin(a)*r):2;
        const petals=blue?4:gold?9:5;
        const petal=blue?'M0 0Q-8 -4 -6 -11Q1 -16 6 -10Q7 -5 0 0':
          'M0 2Q-31 -35 -13 -53L0 -49L10 -56Q31 -41 0 2';
        for(let k=0;k<petals;k++){
          c.rotate(tau/petals);
          const n=shade+Math.floor(rand(j*17+k)*3);
          c.fillStyle=palette[n];c.fill(new Path2D(petal));
          c.fillStyle=palette[Math.min(5,n+1)];
          c.fill(new Path2D(blue?'M-5 -10Q-1 -15 6 -10L3 -9Z':'M-14 -48L-1 -46L9 -52L2 -26Z'));
        }
        c.fillStyle=gold?'#c57112':'#ffe498';c.beginPath();c.arc(0,0,blue?2:11,0,tau);c.fill();
        if(!blue)for(let k=0;k<15;k++){
          c.rotate(2.4);c.fillStyle=k%2?'#fff0a1':'#ffcb41';c.fillRect(k*.9,0,3,3);
        }
        c.restore();
      }
    });
  }
  function blossoms(t,points){
    points.forEach(([x,y,size,angle],i)=>{
      const swing=.075*sin(t*2.1+i*.8)+.047*sin(t*3.5+i);
      ctx.save();ctx.translate(x,y+size);ctx.rotate(angle+swing);ctx.scale(size/87,size/87);
      ctx.drawImage(flowers,-87,-172);ctx.restore();
    });
  }
  function reeds(t,x,y,scale){
    ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
    for(let i=0;i<36;i++){
      const base=rand(i)*372, height=27+rand(101+i)*72;
      const wind=.5+.15*sin(t*2.4+i*.24)+.075*sin(t*3.8+base*.012);
      const tip=base+wind*height;
      ctx.fillStyle=['#6f962d','#a3b432','#ced755','#73872b'][i%4];
      ctx.beginPath();ctx.moveTo(base,0);ctx.quadraticCurveTo(base+8,-height*.82,tip,-height);
      ctx.quadraticCurveTo(base+13,-height*.68,base+5,0);ctx.fill();
      if(i%5===0){
        ctx.save();ctx.translate(tip,-height);ctx.rotate(wind-.68);
        paint('M-8 7Q5 -17 52 -18Q22 -14 -8 7','#fff3ce');
        paint('M0 4Q20 -10 43 -11Q25 -6 0 4','#ecc48e');ctx.restore();
      }
    }
    ctx.restore();
  }
  function inWind(t,petal){
    const f=w/1254;
    const falling=petal||key==='yamanote';
    ctx.save();ctx.scale(f,f);
    for(let i=0;i<(petal?22:11);i++){
      const k=cycle(t/(5+5*rand(i))+rand(i+5),1);
      const front=i%3===1;
      const x=1150-720*rand(i+43)-k*(front?325:195)+29*sin(11*k+i);
      const y=falling?-13+474*k+19*cos(10*k+i):411-85*sin(k*PI)+36*cos(i+9*k);
      const scale=(front?1.2:.66)*(.55+rand(i+44)*.7);
      ctx.save();
      ctx.globalAlpha=fade(8*k)*fade((1-k)*8)*.96;
      ctx.translate(x,y);ctx.rotate(i+k*9);ctx.scale(scale,scale*cos(i+k*14));
      if(petal){
        paint('M-7 1Q-4 -6 5 -4L4 -1L7 -1Q6 6 -7 1','#ffb2c3');
        paint('M-7 1Q-4 -6 5 -4L4 -1Z','#ffe5df');
      }else if(key==='yamanote'){
        paint('M-9 -2Q-3 0 6 -6L7 -1L5 0L7 2L4 7Q-3 1 -9 -2','#9bb439');
        paint('M-7 -1Q-2 -1 5 -6L6 -1L4 0L5 3Z','#e3e572');
      }else{
        paint('M-9 0Q0 -8 10 0Q0 6 -9 0','#9bba3e');
        paint('M-9 0Q0 -8 10 0Z','#e4e683');
      }
      ctx.restore();
    }
    ctx.restore();
  }
  function gulls(t,waterfront){
    const f=w/1254;
    ctx.save();ctx.scale(f,f);
    const p=cycle(t+5,22)/22;
    ctx.globalAlpha=fade(9*p)*fade((1-p)*7);
    for(let i=0;i<4;i++){
      const x=740-562*p+50*sin(4*i);
      const y=(waterfront?115:205)-84*sin(PI*p)+i*10+6*sin(2*t+i);
      const wing=sin(t*5+2*i)*(.5+.5*cos(t*1.5+i));
      ctx.save();ctx.translate(x,y);ctx.scale(1.24-i*.16,1.24-i*.16);
      ctx.lineWidth=1.3;ctx.strokeStyle='#48607f';
      ctx.beginPath();ctx.moveTo(-14,-4+9*wing);
      ctx.quadraticCurveTo(-7,-7+3*wing,0,0);ctx.quadraticCurveTo(4,-5-2*wing,14,-5+7*wing);
      ctx.lineTo(2,2);ctx.closePath();ctx.stroke();ctx.fillStyle='#fff9e9';ctx.fill();
      ctx.fillStyle='#e4a341';ctx.fillRect(-6,0,4,1);ctx.restore();
    }
    ctx.restore();
  }
  function hillFog(t){
    ctx.save();ctx.scale(1,.25);
    for(let i=0;i<15;i++){
      const x=cycle(i*61+t*(8+3*rand(i)),805)-174;
      const y=888+rand(i+8)*268+26*sin(.4*t+i);
      wash(ctx,x,y,116+50*rand(i+9),'rgba(253,245,236,.38)');
    }
    ctx.restore();
  }
  function jets(t){
    if(key==='haneda'){
      // 從車後往海面上空爬升。機身和傾斜的機翼保留畫稿的輪廓。
      const p=cycle(t+5.7,29)/29;
      ctx.save();
      ctx.clip(outsideTrain,'evenodd');
      ctx.translate(1156-1275*p,279-338*p);
      const scale=1.12-.32*p;
      ctx.scale(scale,scale);ctx.translate(-661,-147);
      ctx.clip(path('M575 126Q581 114 605 123L656 140L713 127H722L676 147L706 157L733 140H741L733 160H750L731 166L740 170H714L701 168L686 165L658 159L661 165H650L644 160H630L622 166L624 158L618 157L620 148L598 142L592 144L590 139Q577 134 575 126Z'));
      ctx.drawImage(image,0,0);ctx.restore();
      return;
    }
    // 桃園機場原畫中的飛機，起飛時從車頂後方進入畫面。
    const p=cycle(t+2.9,13)/13;
    ctx.save();
    ctx.translate(736+670*p,112-129*p);
    ctx.rotate(-.03*p);ctx.scale(-.51-.56*p,.51+.56*p);
    ctx.translate(-187,-72);
    ctx.clip(path('M100 45Q100 38 125 43L191 67L251 59H262L215 72L243 81L266 67H274L261 89L285 91L262 94L269 100H253L200 90L188 93L180 84L160 85L148 80V73L121 60L118 67L113 65L112 57Z'));
    ctx.drawImage(image,0,0);ctx.restore();
  }
  function prepareAirport(){
    // 以相鄰的晴空作為飛機後方的遠景，邊緣漸淡。
    const [x,y,width,height,sx,sy,sw,sh]=key==='haneda'
      ?[546,98,231,98,546,14,231,98]
      :[67,25,249,86,91,3,215,34];
    const skyPatch=layer(width,height,c=>{
      c.drawImage(image,sx,sy,sw,sh,0,0,width,height);
      c.globalCompositeOperation='destination-in';
      for(const fade of [c.createLinearGradient(0,0,width,0),c.createLinearGradient(0,0,0,height)]){
        fade.addColorStop(0,'transparent');fade.addColorStop(.12,'black');
        fade.addColorStop(.92,'black');fade.addColorStop(1,'transparent');
        c.fillStyle=fade;c.fillRect(0,0,width,height);
      }
    });
    return layer(w,h,c=>{
      c.drawImage(image,0,0);
      c.drawImage(skyPatch,x,y);
    });
  }
  function traffic(t){
    for(let j=0;j<7;j++){
      const x=cycle(49*t+j*81,502);
      ctx.save();ctx.translate(x,216-x*.028);ctx.rotate(-.028);
      ctx.fillStyle=['#fff6e2','#db803a','#e8eff4'][j%3];ctx.fillRect(0,-6,14,6);
      ctx.fillStyle='#466b89';ctx.fillRect(1,-5,9,3);ctx.fillRect(11,-5,2,3);ctx.restore();
    }
  }

  // 岸上的燈固定在地標，水上的碎光則隨各處的浪往前移。
  function reflections(t,x,y,length,color){
    ctx.fillStyle=color;
    for(let i=0;i<19;i++){
      const f=i/19,phase=6*f+t*1.7+x;
      const span=(1+rand(i+13)*6)*(1+f);
      const dx=(2+f*8)*sin(phase)*cos(2*phase+i);
      const dy=f*length+sin(phase*.75+i)*1.25;
      ctx.fillRect(x+dx-span/2,y+dy,span,1+f*.64);
    }
  }
  function settlement(x,y,width,rows,n,rise=0){
    for(let j=0;j<n;j++){
      const k=rand(j+17),dx=x+width*k,dy=y-rise*k-4*Math.floor(rand(j+195)*rows);
      ctx.fillStyle=['#ffb36e','#ffe7ab','#96daf2','#ffd486'][j%4];
      ctx.fillRect(dx,dy,1+rand(j+7)*2.5,1.4);
    }
  }
  function bayWheel(t,lit){
    ctx.save();ctx.translate(248,166);ctx.scale(.858,1);
    ctx.strokeStyle=lit?'#fc93be':'#8a515d';ctx.lineWidth=1.3;
    ctx.beginPath();ctx.arc(0,0,60,0,tau);ctx.stroke();
    for(let i=0;i<36;i++){
      const a=t*.073+tau*i/36;
      const x=61*cos(a),y=61*sin(a);
      if(i%3===0){
        ctx.beginPath();ctx.moveTo(4*cos(a),4*sin(a));ctx.lineTo(x,y);ctx.stroke();
      }
      // 吊艙保持水平，只有和輪緣的接點繞軸旋轉。
      ctx.fillStyle=lit?(i%3?'#ff86b9':'#ffd9af'):'#ae4b46';
      ctx.beginPath();ctx.arc(x,y,3,0,tau);ctx.fill();
      ctx.fillStyle=lit?'#ffe7b4':'#ffe3cc';ctx.fillRect(x-1.8,y-1.4,3.6,1.6);
    }
    ctx.restore();
  }
  // 十分的天燈從屋簷間升起，越高越小。雨天不放。
  function skyLanterns(t,lit){
    ctx.save();ctx.clip(path(line.heavens));
    for(let i=0;i<11;i++){
      const k=cycle(t/(24+rand(i)*17)+rand(i+21),1);
      const x=1234+rand(i+47)*347+15*sin(k*9+i),y=310-350*k,r=(15-8*k)*(.7+.5*rand(i+5));
      if(lit)wash(ctx,x,y+r*.4,r*3.4,'#ff9a3f8f');
      const paper=ctx.createLinearGradient(0,y+r*1.2,0,y-r*1.2);
      paper.addColorStop(0,'#fff0b8');paper.addColorStop(.45,['#ff9d4d','#ff7a5a','#ffc061'][i%3]);paper.addColorStop(1,['#d9603a','#c94a48','#e08a3c'][i%3]);
      ctx.fillStyle=paper;ctx.beginPath();
      ctx.moveTo(x-r*.55,y+r*1.15);ctx.quadraticCurveTo(x-r*1.25,y-r*.5,x-r*.55,y-r*1.1);
      ctx.quadraticCurveTo(x,y-r*1.45,x+r*.55,y-r*1.1);ctx.quadraticCurveTo(x+r*1.25,y-r*.5,x+r*.55,y+r*1.15);
      ctx.closePath();ctx.fill();
    }
    ctx.restore();
  }
  function localLights(t){
    if(!['night','dusk','first','golden'].includes(weather))return;
    ctx.save();
    const view=ctx.getTransform();
    followTrain(t);
    ctx.clip(outsideTrain,'evenodd');
    ctx.setTransform(view);
    ctx.globalCompositeOperation='screen';
    ctx.globalAlpha=light[weather][6];
    if(key==='pingxi'){
      for(const [x,y,r] of [[821,470,170],[1040,463,120],[1206,447,68],[1678,453,87],[1892,425,152],[2110,398,175]])wash(ctx,x,y,r,'#ffb35780');
      for(const [x,y,r] of [[397,311,41],[661,343,29],[882,363,23],[1000,376,17],[1048,384,14],
        [1098,393,11],[1134,400,10],[1164,406,8],[1190,411,7],[1213,415,6],[1657,426,6],[1679,417,9],
        [1714,408,9],[1835,397,13],[1925,385,16],[2032,367,21],[2114,346,23]])wash(ctx,x,y,r*2.1,'#ff5428d9');
      ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
      skyLanterns(t,true);
    }else if(key==='enoden'){
      settlement(135,256,335,3,110);
      lamp(263,201,3.5);
      for(const x of [263,340,391,457]){
        lamp(x,253,2.8);
        reflections(t,x,261,x>420?38:61,x===391?'#92d3ffc2':'#ffb25bcb');
      }
      settlement(1136,148,43,6,11,22);
    }else if(key==='tamsui'){
      settlement(242,210,196,4,57,7);settlement(1057,129,43,6,17,9);
      settlement(1118,155,133,5,28,12);
      ctx.strokeStyle='#ff926a';ctx.lineWidth=2.3;
      ctx.stroke(path('M69 218Q124 130 184 216M203 214Q300 85 401 207'));
      for(let j=0;j<20;j++){
        const p=j/19;
        lamp(203+p*198,214-7*p-248*p*(1-p),1.8);
      }
      for(let j=0;j<7;j++){
        const x=cycle(49*t+j*81,502)+14;
        lamp(x,214-x*.028,1.65);
      }
      for(const x of [193,260,334,406])reflections(t,x,284,49,'#ffac71ae');
    }else if(key==='keiyo'){
      for(const x of [54,88,167,316,376,422,459])settlement(x-10,213,19,x===422?15:8,28);
      settlement(165,245,299,2,86);
      bayWheel(t,true);
      for(const x of [230,269,337,422])reflections(t,x,251,51,x>310?'#ffc165b8':'#ff83c1c4');
    }else if(key==='hualien'){
      settlement(389,451,739,2,94,23);
      for(const [x,y] of [[497,495],[520,489],[730,500],[751,498],[755,497],[862,505],[874,505],[991,482]]){
        lamp(x,y,3.7);
      }
    }else if(key==='airport'){
      settlement(85,251,350,4,126);
      for(let j=0;j<32;j++)lamp(65+j*12,277,.97);
      ctx.fillStyle='#ffda98';ctx.fillRect(343,172,34,2);
      lamp(361,158,2.5);
    }else if(key==='haneda'){
      settlement(41,417,931,5,129);
      for(let j=0;j<47;j++)lamp(65+j*20,431,1.45);
      ctx.fillStyle='#ffda98';ctx.fillRect(667,330,25,3);
      lamp(681,314,3.5);
      for(const x of [420,539,680,792,890])reflections(t,x,450,74,'#ffc87ed4');
    }else if(key==='chuo'){
      settlement(181,332,92,31,48);settlement(733,305,78,21,34);
      settlement(450,340,50,11,17);settlement(604,356,86,12,30);
      ctx.strokeStyle='#ffcf76';ctx.lineWidth=1.8;
      ctx.stroke(path('M336 391Q461 311 607 400'));
      for(let j=0;j<12;j++)lamp(360+j*21,416-j*.37,1.75);
      for(const x of [416,476,521])reflections(t,x,487,108,'#ffc677cd');
    }else if(key==='yamanote'){
      settlement(354,388,173,6,47);settlement(569,377,124,7,48);
      ctx.strokeStyle='#a5dfff';ctx.lineWidth=2.7;
      ctx.stroke(path('M532 367L545 249L561 364M546 247V145'));
      for(const y of [140,202,239,247])lamp(546,y,3);
    }else if(key==='shinkansen'){
      for(const [x,y,width,rows] of [[102,338,49,19],[390,358,48,16],[648,359,59,22],[885,346,85,21],[989,326,51,9]]){
        settlement(x,y,width,rows,rows*2);
      }
      wash(ctx,510,279,125,'#ff6b244f');
      ctx.strokeStyle='#ff992e';ctx.lineWidth=3.8;
      ctx.stroke(path('M446 393Q496 346 510 56Q523 332 571 396M482 268H538M470 354H549'));
      for(const y of [32,126,263,278])lamp(510,y,4.6);
    }else if(key==='keikyu'){
      settlement(318,198,31,30,49);settlement(393,206,26,13,26);
      settlement(336,245,98,3,45);
      wash(ctx,1155,140,22,'#ff3724ca');
      ctx.fillStyle='#ff4434';ctx.beginPath();ctx.arc(1155,140,8,0,tau);ctx.fill();
      reflections(t,406,252,15,'#ffbf728c');
    }
    ctx.restore();
  }

  // Keep the reflections inside the irrigation channels. Long bands of light
  // travel at different speeds so the surface never blinks on and off.
  function valleySun(t){
    if(weather==='rain'||weather==='mist'||weather==='night')return;
    ctx.save();
    const warm=['golden','dusk','first','dawn'].includes(weather);
    ctx.globalCompositeOperation='screen';
    ctx.globalAlpha=warm ? .52 : .24;
    ctx.clip(path('M327 566L1026 527L904 542L532 566Z M361 607L767 578L692 592L455 603Z M438 524L672 517L658 523L496 529Z'));
    const sheen=ctx.createLinearGradient(490,0,958,0);
    sheen.addColorStop(0,'#fffffc00');
    sheen.addColorStop(.43+.15*sin(t*.5),warm?'#ffc66f':'#faf9da');
    sheen.addColorStop(1,'#fffffc00');
    ctx.fillStyle=sheen;
    ctx.fillRect(410,515,570,93);
    ctx.restore();
  }
  function landscape(t){
    ctx.drawImage(scenery||image,0,0);
    if(sky) clouds(t);
    const clear=!['night','rain','mist'].includes(weather);
    switch(key){
      case 'enoden':
        water(t,115,507,264,57);surf(t);
        boat(t,cycle(362+t*11,590),286,.75,false);
        boat(t,cycle(135+t*7,590),271,.44,false);
        if(clear)gulls(t,true);
        break;
      case 'alishan':
        hillFog(t);
        if(weather==='mist'){
          ctx.save();ctx.translate(198,-192);ctx.scale(1.7,1.74);hillFog(t*.82);ctx.restore();
          ctx.save();ctx.translate(-68,-20);ctx.scale(1.7,1.52);hillFog(t+11);ctx.restore();
        }
        break;
      case 'tamsui':
        traffic(t);water(t,82,469,285,44);
        boat(t,cycle(328+t*18,605)-20,314,.9,true);
        break;
      case 'keiyo':
        bayWheel(t,false);
        water(t,116,475,258,45);
        boat(t,cycle(359+t*11,610),287,.8,false);
        if(clear)gulls(t,true);
        break;
      case 'keikyu':
        water(t,345,455,254,14);
        boat(t,310+cycle(t*11+85,200),263,.39,true);
        break;
      case 'haneda':
        ctx.save();ctx.clip(path('M0 448H989V505L773 551L617 601L315 642L0 660Z'));
        water(t,0,992,450,205);ctx.restore();
        jets(t);
        break;
      case 'chuo':
        ctx.save();ctx.clip(path('M0 654L396 491L400 471H520L827 632L365 724H0Z'));
        water(t,10,816,476,240);ctx.restore();
        break;
      case 'airport': jets(t);break;
      case 'pingxi': if(!['rain','mist','showers'].includes(weather))skyLanterns(t,false);break;
      case 'hualien': valleySun(t);if(clear)gulls(t,false);break;
      case 'thsr': if(clear)gulls(t,false);break;
    }
    train(t);
    if(key==='enoden')blossoms(t,[[953,401,58,-.22],[1040,357,54,.32],[1189,317,65,.25]]);
    if(key==='hualien'){
      reeds(t,610,744,1.02);reeds(t,1840,745,1.09);
    }
    if(key==='haneda'||key==='shinkansen')reeds(t,1758,743,1.16);
    if(key==='alishan'||key==='keikyu'||key==='chuo'){
      if(key==='alishan')blossoms(t,[[1016,393,40,.48],[1091,379,42,-.24],[1163,357,47,.32]]);
      inWind(t,true);
    }else if(key!=='keiyo'&&key!=='thsr') inWind(t,false);
  }

  function rain(t){
    ctx.save();ctx.strokeStyle='#e2f2ff88';ctx.lineWidth=1.15;
    ctx.beginPath();
    const count=window.railFX?.level===0?110:300;
    for(let i=0;i<count;i++){
      const speed=h*(.95+rand(i)*.62);
      const x=cycle(rand(i+3)*w-t*speed*.27,w+16);
      const y=cycle(rand(i+13)*h+t*speed,h+30)-30;
      const len=6+18*rand(i+6);
      ctx.moveTo(x,y);ctx.lineTo(x-len*.27,y+len);
    }
    ctx.stroke();ctx.restore();
  }

  // Match the independent valley illustrations. Light and window coordinates
  // use a 540 × 180 proof; sky and river motion stay clear of foreground wires.
  if(key==='hualien'&&image.src.includes('/art/depot/')){
    const stock={
      puyuma:{lights:[[316,51],[374,51]],glass:'M298 63Q343 58 386 63L381 79L362 84H312L295 78Z',
        sky:[45,268,41],river:[52,199,133,10]},
      ppush:{lights:[[337,56],[344,56]],glass:'M304 65H337L337 81H301Z M343 65H378L376 81H343Z',
        sky:[13,265,38],river:[45,178,117,17]},
      emu3000:{lights:[[337,52],[344,52]],glass:'M312 62Q337 57 368 61L355 84H319Z',
        sky:[3,234,38],river:[9,121,143,18]},
      taroko:{lights:[[342,43],[352,43]],glass:'M313 56H385L380 84H304Z'},
      chu:{lights:[[342,45],[349,45]],glass:'M306 54H342V69H303Z M350 54H386V69H349Z',
        sky:[146,282,34]},
      emu500:{lights:[[330,40],[341,40]],glass:'M296 60H316V90H296Z M359 59H381V90H359Z'},
      emu900:{lights:[[327,53],[373,53]],glass:'M315 63H382L379 86H315Z'}
    }[variant];
    if(!stock)return null;
    const unit=w/540;
    if(stock.sky){
      line.sky=stock.sky.map(v=>Math.round(v*unit));
      sky=skyLayer(line.sky);
      line.moon=[248*unit,19*unit];
    }else line.heavens='M0 0Z';
    const glass=path(stock.glass),river=stock.river?.map(v=>v*unit);
    return function(target,env,t){
      ctx=target;weather=env;
      ctx.save();
      ctx.drawImage(image,0,0);
      ctx.save();ctx.scale(unit,unit);equipment();ctx.restore();
      if(stock.sky)clouds(t);
      if(river)water(t,...river);
      const strength=light[env]?.[6]||0;
      if(variant==='puyuma'&&strength<.4&&env!=='showers'){
        ctx.save();ctx.translate(w*.133,0);ctx.scale(.62,.62);gulls(t,true);ctx.restore();
      }
      atmosphere();
      ctx.save();ctx.scale(unit,unit);
      ctx.save();ctx.clip(glass);
      if(env==='rain'||env==='showers'){
        droplets(t,288,52,102,40);
      }else{
        wash(ctx,338+47*sin(t*.29),64,35,'#c4eaff38');
      }
      ctx.restore();
      ctx.globalCompositeOperation='screen';
      if(strength){
        ctx.globalAlpha=Math.min(.94,strength+.12);
        for(const [x,y] of stock.lights)lamp(x,y,2.75);
        ctx.globalAlpha=1;
      }
      if(variant==='emu500'){
        // The two lamps alternate; keep the light and its reflection local.
        const x=33+6*Math.tanh(sin(5*t)*3);
        wash(ctx,x,85,10,'#ff370087');
        wash(ctx,x,142,12,'#fc502c45');
      }else if(variant==='emu900'){
        wash(ctx,176,138,7,'#47fb8566');
        wash(ctx,242,80,4,'#47fb8566');
      }else if(variant==='taroko'){
        wash(ctx,224+22*sin(t*.27),61,59,'#fff6b927');
      }else if(variant==='chu'){
        wash(ctx,249,106,33,'#fda4584d');
      }else if(!strength){
        wash(ctx,184+41*sin(t*.25),90,106,'#ffefb627');
      }
      ctx.restore();
      if(env==='rain'||env==='showers')rain(t);
      ctx.restore();ctx=null;
    };
  }
  const trees=key==='thsr'?null:treeLine();
  if(line.sky)sky=skyLayer(line.sky);
  if(key==='airport'||key==='haneda')scenery=prepareAirport();
  if(key==='enoden')flowers=blossom('blue');
  if(key==='alishan')flowers=blossom('pink');
  let landscapeView;
  const overlay=finish?.({key,variant,w,h,outsideTrain,body:path(line.body),glass:path(line.glass),
    windshield:line.windshield,lamps:line.lamps,scenery(c){c.setTransform(landscapeView);}});
  return function draw(target,env,time){
    ctx=target;
    weather=env;
    if(line.camera){
      const [x,y,zoom]=line.camera, d=zoom*ease(time/7);
      ctx.save();
      ctx.transform(1+d,0,0,1+d,-x*d,-y*d);
    }
    landscape(time);
    atmosphere();
    localLights(time);
    coachLight(time);
    // Clip against the moving train first, then return to the scenery for fixed landmarks.
    if(overlay){
      landscapeView=ctx.getTransform();
      ctx.save();followTrain(time);overlay(ctx,time);ctx.restore();
    }
    if(weather==='rain') rain(time);
    if(weather==='showers'){
      ctx.save();
      const shade=ctx.createLinearGradient(0,0,image.naturalWidth,0);
      shade.addColorStop(0,'#ffe6a94a');shade.addColorStop(1,'#364c6345');
      ctx.fillStyle=shade;ctx.fillRect(0,0,image.naturalWidth,image.naturalHeight);
      ctx.globalAlpha=.46;
      rain(time);
      ctx.restore();
    }
    if(line.camera)ctx.restore();
    ctx=null;
  };
}

function createRailScene(root,key,finish){
  const image=root.querySelector('img'),canvas=root.querySelector('canvas');
  const ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx||typeof Path2D==='undefined'||typeof IntersectionObserver==='undefined')return null;
  // 一張海報只用一個時鐘。離開畫面或暫停時凍結，回來時接續原來的位置。
  let time=0,last=0,paused=true,inView=false,draw,painted;
  const visible=new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;last=0;});
  visible.observe(root);
  // Paint at the displayed pixel density instead of having the compositor
  // skip most of the source pixels when a painting fits a phone.
  let resizePending=true;
  const fit=typeof ResizeObserver!=='undefined'
    ?new ResizeObserver(()=>{resizePending=true;}):null;
  fit?.observe(root);
  function tick(now){
    if(!inView||document.hidden||!image.complete||!image.naturalWidth) return;
    const env=root.parentNode.dataset.env;
    if(paused&&painted===env&&!resizePending) return;
    const fx=window.railFX;
    if(!paused)fx?.sample(now,'poster');
    if(!draw){
      draw=railArtwork(image,key,root.dataset.train,finish);
      if(!draw){visible.disconnect();return;}
    }
    if(resizePending){
      resizePending=false;
      const w=image.naturalWidth,h=image.naturalHeight;
      const k=fit?Math.min(1,Math.min(2,devicePixelRatio)*Math.max(root.clientWidth/w,root.clientHeight/h)):1;
      const width=Math.max(1,Math.round(w*k)),height=Math.max(1,Math.round(h*k));
      if(canvas.width!==width||canvas.height!==height){
        canvas.width=width;canvas.height=height;
        last=0;
      }
      ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
      if(fit)ctx.imageSmoothingQuality='high';
    }
    const fps=fx?.level===0?15:30;
    if(last&&now-last<1000/fps-1&&env===painted) return;
    if(last) time+=Math.min(now-last,100)/1000;
    last=paused?0:now;
    draw(ctx,env,time);
    painted=env;
    if(canvas.hidden){root.classList.remove('warming');canvas.hidden=false;}
  }
  function previews(panel){
    if(!image.complete){
      image.addEventListener('load',()=>previews(panel),{once:true});
      return;
    }
    if(!image.naturalWidth||!panel.isConnected)return;
    // 直接畫在小畫布上，無須複製或暫時改動正在播放的主圖。
    const cards=panel.querySelectorAll('[data-env] canvas');
    if(!cards.length)return;
    try{
      const render=draw||railArtwork(image,key,root.dataset.train);
      if(!render)return;
      for(const card of cards){
        const c=card.getContext('2d',{alpha:false});
        if(!c)return;
        const scale=card.height/image.naturalHeight;
        const center={hualien:.61,haneda:.57,chuo:.57,shinkansen:.55,pingxi:.641}[key]||.51;
        c.setTransform(scale,0,0,scale,card.width/2-center*scale*image.naturalWidth,0);
        render(c,card.parentNode.dataset.env,5);
      }
      for(const card of cards)card.hidden=false;
    }catch(error){
      console.warn('Weather previews unavailable',error);
    }
  }
  function dispose(){
    visible.disconnect();fit?.disconnect();
    canvas.hidden=true;
    canvas.width=canvas.height=0;
  }
  return {tick,dispose,previews,pause(on){paused=on;last=0;}};
}
