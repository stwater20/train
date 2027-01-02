const paint=(body,accent,roof)=>({body,accent,roof});
export const collectionBoxes=[
  {name:'東海岸',id:'E 27',route:'花蓮 ─ 玉里',subtitle:'越過山海交界，迎接太平洋的第一道光。',
    livery:paint(0xfff1ce,0xca4327,0x606971),cars:['electric','coach','coach','coach']},
  {name:'潮汐號',id:'E 52',route:'追分 ─ 白沙屯',subtitle:'藍綠色的車影，沿著西海岸追逐晚霞。',
    livery:paint(0x11757e,0xf6d687,0x364758),cars:['electric','coach','coach','container','coach']},
  {name:'金穗號',id:'D 61',route:'池上 ─ 關山',subtitle:'載著收成穿過縱谷，稻穗在風裡翻成金浪。',
    livery:paint(0xe87b28,0xffe8ae,0x354655),cars:['diesel','container','tank','container','coach']},
  {name:'山嵐號',id:'S 16',route:'竹崎 ─ 奮起湖',subtitle:'小小的蒸汽機車，穿行在雲霧和杉林之間。',
    livery:paint(0x24483f,0xe6ae54,0x202d36),cars:['steam','coach','coach','tank']}
];
