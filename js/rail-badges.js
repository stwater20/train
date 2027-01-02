/* Die-struck railway pins. The drawings are language independent, with a
   separate die for destinations, proficiency, service, comedy and Train Zero. */
window.railBadge = (() => {
  'use strict';
  const ink='#112d3c', navy='#214564', teal='#197774', green='#26604e', jade='#78c59b',
    sky='#81cfd3', milk='#fff4d8', gold='#ffc55c', brass='#bf733a', red='#e54e37',
    pink='#f39c91', lilac='#9573b3', blue='#307aa1', aqua='#64f1dd', black='#171f33';
  const p=(d,f,s='none',w=2)=>'<path d="'+d+'" fill="'+f+'" stroke="'+s+'" stroke-width="'+w+'"/>',
    l=(d,s=ink,w=2)=>p(d,'none',s,w),
    c=(x,y,r,f,s='none',w=2)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'" stroke="'+s+'" stroke-width="'+w+'"/>',
    box=(x,y,w,h,r,f,s='none',sw=2)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+f+'" stroke="'+s+'" stroke-width="'+sw+'"/>',
    g=(transform,body)=>'<g transform="'+transform+'">'+body+'</g>',
    at=(x,y,s,body)=>g('translate('+x+' '+y+') scale('+s+')',body),
    turn=(n,body)=>g('rotate('+n+' 48 48)',body),
    repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join(''),
    burst=(x,y,size,f=gold)=>at(x,y,size/10,p('M0 -11 Q2 -2 9 0 Q2 2 0 11 Q-2 2 -9 0 Q-2 -2 0 -11Z',f)),
    star=(x,y,s,f=gold)=>at(x,y,s/10,p('M0 -10L3 -3 10 -3 5 2 6 9 0 6 -6 9 -5 2 -10 -3 -3 -3Z',f)),
    cloud=(x,y,s,f=milk)=>at(x,y,s,p('M-15 0Q-14 -5 -8 -4C-6 -14 5 -13 7 -5Q12 -6 15 0Z',f)),
    rays=(x,y,f)=>at(x,y,1,repeat(12,i=>g('rotate('+i*30+')',p('M-1 0L-8 -59H8L1 0Z',f)))),
    ground=(h,f)=>box(0,h,96,96-h,0,f),
    pine=(x,y,s,f=green)=>at(x,y,s,p('M0 -29L-7 -16H-4L-10 -7H-6L-12 0H12L6 -7H10L4 -16H7Z',f)),
    aircraft=(x,y,s,a=-42)=>at(x,y,s,g('rotate('+a+')',p('M25 0Q24 -3 19 -3H9L-3 -20H-8L-3 -3L-15 -2L-20 -8H-24L-21 0L-24 8H-20L-15 2L-3 3L-8 20H-3L9 3H19Q24 3 25 0Z',milk,ink,1.6))),
    flower=(x,y,s)=>at(x,y,s,repeat(5,i=>g('rotate('+(72*i)+')',p('M0 0Q-14 -11 -4 -18L0 -15L4 -18Q14 -11 0 0',pink,milk,1.6)))+c(0,0,4,gold,brass)),
    rails=l('M4 71H92M7 77H89',gold,1.8)+l('M17 74H79',ink,3.5);
  // Broad colour bands let the rolling stock read at list size.
  const local=(color,body=milk,x=31,y=45)=>at(x,y,1,
    p('M0 22V9Q0 0 10 0H75V23H0Z',body,ink,2.2)+l('M1 16H67',color,6)+
    p('M3 13L4 8Q5 4 9 4H16V13Z',ink)+l('M20 2V21',ink,1.5)+
    repeat(4,i=>box(23+10*i,5,8,7,1,ink))+c(8,23,3,ink)+c(30,23,3,ink)+c(4,17,1.5,milk))+at(0,y-45,1,rails);
  const cab=(color,body=milk)=>p('M30 67L15 83H26L38 67M66 67L81 83H70L58 67',gold,ink)+
    p('M34 26H62L57 20H39Z',sky,ink)+box(23,26,50,44,10,body,ink,3)+box(26,30,44,24,6,ink)+
    l('M25 55H71',color,6)+box(39,32,18,3,1,gold)+box(30,37,36,13,2,navy)+
    p('M31 50L44 37H51L38 50ZM50 50L63 37H66L53 50Z',blue)+l('M48 37V50',ink)+
    box(29,59,10,5,2,milk,ink)+box(57,59,10,5,2,milk,ink)+box(41,66,14,6,2,ink);
  const swift=(stripe,thsr)=>p(thsr?'M8 65Q13 60 27 57C34 55 36 43 55 43H94V69H8Z':'M6 65Q9 60 31 57C46 55 45 43 62 43H94V69H6Z',milk,ink,2.5)+
    p(thsr?'M33 57Q43 44 55 46L51 54Z':'M43 56Q53 43 63 46L59 53Z',ink)+
    p(thsr?'M9 64Q34 57 52 57H90V62H58L9 67Z':'M8 65Q47 60 65 60H90V64H59L8 67Z',stripe)+
    box(thsr?57:65,49,6,6,1,ink)+box(thsr?67:75,49,6,6,1,ink)+rails;
  // TEMU1000: paired lamps in the forehead and a low orange arc.
  const taroko=p('M17 60L65 44H81L39 63Z',milk,ink)+p('M18 53L62 39H70L65 48L18 57Z',ink)+
    l('M17 59L64 48','#f18a2a',3)+p('M35 37Q36 26 44 26H69Q76 26 77 37V53Q75 71 66 72H46Q36 71 35 53Z',milk,ink,2.5)+
    box(39,30,34,16,4,ink)+box(41,35,30,9,1,navy)+c(53,32,2,gold)+c(59,32,2,gold)+
    p('M40 48H48L51 53H44ZM72 48H64L61 53H68Z',ink)+l('M38 57Q55 68 74 57','#f18a2a',3)+rails;
  const ridges=p('M0 59L24 29L38 42L49 34L62 45L77 26L95 56V86H0Z',teal)+
    p('M0 45L28 55L46 49L60 55L77 42L96 53V82H0Z',green);
  const island=p('M0 56L11 55L21 45L26 45L28 41H39L46 46L60 51L67 48L78 53H96V62H0Z',green)+
    p('M30 43L32 29H36L38 43M29 26H39V30H29Z',milk,ink,1.6)+ground(54,teal)+
    l('M12 59H23M18 64H35M55 59H72M65 65H84',sky);
  const town=p('M0 65V43H19V30H27V42H33V36H41V46H52V36H60V42H67V24H74V39H91V65Z',blue)+
    l('M22 35H24M22 40H24M69 30H71M69 35H71',gold,2);
  const lantern=(x,y,s)=>at(x,y,s,p('M-8 -10Q0 -16 8 -10Q12 -4 5 9H-5Q-12 -4 -8 -10Z',red,gold)+
    p('M-2 -9Q0 -11 2 -9L1 7H-1Z',gold)+l('M-4 10H4',milk,2));
  const wheel=at(40,37,1,c(0,0,19,sky,navy)+repeat(8,i=>g('rotate('+(45*i)+')',l('M0 0V-17',milk)+c(0,-19,3,i%2?red:gold,navy,1)))+
    l('M-11 27L0 0L11 27',navy,3)+c(0,0,4,red,navy,1));
  const tokyoTower=l('M48 15V31',red,3)+p('M46 24H50Q53 48 67 62H57Q48 43 39 62H29Q43 48 46 24Z',red,ink)+
    l('M43 40H53M40 47H56',milk,3)+box(39,31,18,5,1,gold,ink);
  const wave=p('M0 74C36 72 26 37 50 33C73 27 86 51 62 56Q67 45 56 46C42 50 53 76 96 57V96H0Z',blue,navy)+
    p('M31 55C44 16 87 33 69 53L62 56L65 49L59 51L58 45L47 50L49 43Z',milk)+
    l('M25 69Q36 67 42 54M38 73L43 66M57 69L72 71',sky,3)+c(52,26,3,milk)+c(43,30,2,milk)+c(63,61,2,milk);
  const scenes={
    first:[sky,c(53,31,14,gold)+ridges+ground(55,gold)+l('M12 61L37 56M18 66L49 56',green)+local(blue,milk,34)],
    pingxi:[navy,c(63,24,6,milk)+ridges+lantern(39,30,1.15)+lantern(61,42,.6)+local(gold,red,23,47)],
    zhushan:[sky,c(58,34,13,milk)+ridges+pine(26,56,1.35,ink)+pine(44,57,.86,green)+local(milk,red,38)],
    enoshima:[sky,c(60,30,10,gold)+island+local(milk,teal,42)],
    tamsui:[pink,c(52,35,15,milk)+p('M0 52L25 36L44 48L61 42L96 53V70H0Z',lilac)+ground(51,teal)+
      p('M13 53H39L34 57H19ZM24 34V51H15ZM26 39L35 51H26Z',milk)+local(red,milk,41)],
    airport:[lilac,cloud(24,43,.8)+cloud(71,30,.75)+aircraft(44,31,.86,-24)+ground(56,navy)+local(lilac,milk,20,47)],
    keiyo:[milk,wheel+ground(51,blue)+local(red,milk,31,46)],
    keikyu:[pink,c(47,31,16,gold)+town+ground(59,navy)+cab(milk,red)],
    haneda:[sky,c(52,41,17,gold)+p('M58 56V32L53 27V22H73V27L68 32V56Z',milk,ink)+l('M56 26H70',blue,4)+
      aircraft(32,36,.78,-45)+local(milk,red,31,48)],
    yamanote:[milk,c(44,37,19,'#a7c84e')+c(44,37,11,milk)+town+local('#a7c84e',milk,20,46)],
    chuo:[gold,town+ground(49,teal)+p('M0 65H96V85H76Q65 65 54 85H48Q35 65 20 85H0Z',red,ink)+local('#ff752e',milk,23,39)],
    shinkansen:[sky,c(64,30,11,red)+p('M-5 64L34 22H42L79 64Z',blue)+p('M20 38L34 22H42L56 38L42 33L37 37L32 33Z',milk)+swift(navy,false)],
    thsr:[milk,c(57,33,15,gold)+ridges+swift('#f37026',true)],
    sunrise:[pink,rays(47,43,gold)+c(47,43,19,milk)+p('M0 28L25 46L42 51L65 33L93 50V90H0Z',lilac)+
      p('M0 41L34 60L68 48L96 51V90H0Z',teal)+pine(20,73,1.35,ink)+pine(36,76,.9,ink)+local(milk,red,46,50)],
    fengtian:[sky,cloud(47,32,1)+ridges+ground(53,gold)+l('M3 75L44 54M22 78L51 54M62 78L58 54',brass,3)+
      l('M26 68Q40 38 23 26',milk,3)+repeat(4,i=>at(25+1.3*i,28+6*i,1,p('M0 0Q-10 -8 -10 -1L0 4Q9 -1 9 -8Q4 -9 0 0',gold,green,1)))+local(blue,milk,45)],
    komagome:[sky,town+flower(38,33,1.18)+flower(65,25,.62)+local('#a7c84e',milk,24,48)],
    yellow:[blue,rays(48,43,sky)+cab(milk,gold)],
    taroko:[sky,ridges+taroko],
    planeover:[blue,cloud(19,49,1)+cloud(70,38,1.16)+aircraft(48,37,.98,-84)+local(milk,red,20,56)],
    night:[navy,c(39,31,15,gold)+c(45,25,13,navy)+burst(60,29,6,milk)+burst(28,18,3,milk)+town+local(gold,teal,27,47)],
    goldenrun:[red,c(47,41,22,gold)+ridges+local(gold,navy,24,46)],
    firstrun:[lilac,c(38,41,17,pink)+town+local(milk,blue,21,48)+burst(58,26,8,milk)],
    overtake:[sky,local(milk,red,30,18)+local(milk,red,13,47)+l('M15 34H25M9 29H19',milk,2.5)],
    airLink:[blue,cloud(29,33,.85)+cloud(65,69,1.1)+turn(-18,
      box(16,30,64,36,5,milk,ink,3)+box(20,34,38,28,2,teal)+aircraft(39,48,.72,-24)+
      l('M62 31V35M62 41V45M62 51V55M62 61V65',ink)+l('M68 38H73M68 43H73M68 54H73M68 58H73',brass,3))],
    bulletPair:[sky,c(42,27,11,gold)+at(10,-8,.82,swift('#f37026',true))+ground(52,teal)+
      g('translate(86 13) scale(-.84 .84)',swift(navy,false))],
    mountainPair:[navy,c(58,25,7,milk)+ridges+pine(24,69,1.3,ink)+pine(41,74,1.66,ink)+
      lantern(35,30,1)+lantern(62,44,.72)+local(milk,red,47,53)],
    tokyoPass:[milk,c(48,35,20,gold)+town+tokyoTower+ground(61,ink)+l('M6 56H30L49 75H90','#a7c84e',5)+
      l('M6 65H39L48 56H90','#ff823d',5)+l('M5 74H33L42 65H90',red,5)+c(39,65,6,milk,ink)+c(67,56,4,milk,ink)],
    coastPass:[sky,c(34,27,11,gold)+ridges+ground(55,teal)+wave]
  };
  // Stencil numerals and the S rank are drawn too, so metrics do not depend
  // on the installed fonts, system language or the page's typography.
  const digits={
    0:'M-3 -10H3L6 -7V7L3 10H-3L-6 7V-7Z',1:'M-4 -6L2 -10V10M-4 10H6',
    3:'M-6 -10H3L6 -7V-3L3 0H-2M3 0L6 3V7L3 10H-6',7:'M-6 -10H6L-2 10'
  };
  const number=(n,x,y,s,f=milk)=>at(x,y,s,repeat(n.length,i=>at(19*(i-(n.length-1)/2),0,1,l(digits[n[i]],f,4.5))));
  const wreath=p('M36 75Q22 74 20 66Q26 64 36 75M24 62Q15 62 15 51Q23 55 24 62M17 49Q10 39 18 33Q21 38 17 49M60 75Q74 74 76 66Q70 64 60 75M72 62Q81 62 81 51Q73 55 72 62M79 49Q86 39 78 33Q75 38 79 49',gold);
  const grade=p('M67 36H56L53 32H40L37 35V40L59 45L66 51V63L59 70H36L29 63V57H40L43 61H53L56 58V54L35 49L29 43V31L36 24H59L67 30Z',milk,ink,3);
  const crown=p('M28 39L24 20L38 28L48 14L58 28L72 20L68 39Z',gold,ink)+l('M29 35H67',brass,3)+
    p('M48 22L53 28L48 33L43 28Z',red);
  const medals={
    gradeS:[teal,wreath+grade+star(48,78,5)],
    proS:[blue,p('M13 39L32 20H64L83 39L48 79Z',sky,ink)+p('M14 39H82L48 79Z',navy)+p('M27 39L44 20H52L69 39L48 79Z',teal)+grade+burst(68,25,7,milk)],
    sgold:[brass,rays(48,46,gold)+c(48,47,26,red,ink)+at(10,10,.8,grade)+star(32,19,6,milk)+star(48,16,7,milk)+star(64,19,6,milk)],
    sall:[navy,wreath+at(12,24,.75,grade)+at(7,3,.85,crown)+burst(69,45,5)+burst(27,45,5)],
    rank3:[teal,wreath+p('M25 47Q6 30 48 23Q90 30 71 47V59Q48 80 25 59Z',navy,ink,3)+p('M25 58Q48 43 71 58Q48 80 25 58',ink)+l('M25 52Q48 41 71 52',gold,4)+star(48,37,8)],
    rank5:[red,wreath+at(-14,4,1.3,crown)+star(48,62,9,milk)+star(30,58,5)+star(66,58,5)],
    runs10:[green,wreath+number('10',48,48,1.14)+star(48,22,6)],
    runs30:[navy,wreath+number('30',48,48,1.14,gold)+star(33,23,4)+star(48,19,7)+star(63,23,4)],
    allroutes:[teal,p('M19 30L39 24L57 31L76 25V65L57 71L39 64L19 71Z',milk,ink)+p('M39 24L57 31V71L39 64Z',sky)+l('M27 56H38L52 42H67',red,4)+c(27,56,4,gold,ink)+c(66,42,4,gold,ink)],
    proall:[navy,p('M32 12L49 36L64 12H80L57 49H39L16 12Z',red,ink)+l('M25 12L43 39M72 12L53 39',milk,3)+c(48,55,24,gold,ink)+c(48,55,19,teal,milk)+star(48,54,16)],
    streak3:[red,p('M24 45L29 51Q43 41 41 15Q64 24 61 43L70 32Q86 69 48 77Q17 74 24 45',gold,ink)+number('3',48,54,1.24,ink)],
    grad:[blue,p('M31 42V60Q48 73 65 60V42Z',teal,ink)+p('M16 36L48 21L80 36L48 51Z',milk,ink,3)+l('M48 36L72 43V59',gold,3)+c(72,61,4,gold)+burst(48,72,6)],
    dualGold:[navy,rays(48,49,blue)+p('M6 18H29L40 47H28ZM43 18H65L44 47H32ZM65 18H89L68 47H56Z',red,ink)+
      l('M23 18L34 41M55 18L41 40M77 18L65 40',milk,3)+
      repeat(2,i=>at(34+i*28,50+i*9,1,c(0,0,19,gold,ink,3)+c(0,0,15,brass,milk)+star(0,0,13)))+burst(66,42,7,milk)]
  };
  const calendar=box(25,25,46,47,5,milk,ink,3)+p('M26 36V30Q26 26 31 26H65Q70 26 70 30V36Z',red)+l('M35 20V30M61 20V30',ink,4);
  const target=c(48,48,27,milk,ink)+c(48,48,19,red)+c(48,48,10,milk)+c(48,48,5,ink);
  const check=l('M34 48L44 58L64 37',teal,6);
  const whistle=p('M19 44H33L58 28V68L33 53H19Z',gold,ink,3)+box(29,42,7,13,1,brass,ink)+
    l('M66 48H77M66 38L73 32M66 58L73 64',milk,4);
  const signal=box(44,50,8,31,0,gold,ink)+box(32,16,32,52,14,ink,gold)+c(48,31,8,navy)+c(48,51,10,red,milk)+c(45,48,3,pink);
  const book=p('M26 24H69V73H26Z',red,ink)+l('M33 27V69M27 69H67',milk,3)+c(50,45,12,gold,ink)+star(50,45,8,red);
  const crossing=l('M47 38V75',ink,8)+l('M47 39V75',gold,4)+box(25,42,45,20,10,ink,gold)+
    c(36,52,7,red)+c(59,52,7,navy)+l('M26 19L69 43M26 43L69 19',ink,10)+l('M26 19L69 43M26 43L69 19',gold,5);
  const signs={
    perfect:[teal,target+l('M48 14V29M48 67V82M14 48H29M67 48H82',ink,4)],
    perfect3:[navy,at(16,-2,.67,target)+at(-1,29,.64,target)+at(35,29,.64,target)],
    zero:[navy,rays(48,48,blue)+target+c(48,48,14,ink)+number('0',48,48,.86,milk)],
    sniper:[teal,turn(-45,box(16,36,64,24,2,gold,ink,3)+l('M25 37V49M33 37V43M41 37V49M49 37V43M57 37V49M65 37V43M73 37V49',ink,3))+burst(32,27,8,milk)+burst(64,68,6,milk)],
    ontime:[teal,box(40,13,16,10,3,gold,ink)+c(48,50,27,gold,ink)+c(48,50,22,milk,ink)+l('M48 32V36M30 50H34M62 50H66M48 64V68M38 42L48 50L60 38',ink,3)+c(48,50,3,red)],
    clean:[teal,p('M22 29L48 18L74 29Q74 64 48 77Q22 64 22 29Z',milk,ink,3)+check+burst(66,28,11,gold)],
    horn:[teal,whistle],
    noisy:[red,whistle+turn(-45,l('M17 48H79',ink,8)+l('M17 48H79',milk,4))],
    calls:[blue,p('M19 47L35 31L47 22Q53 21 51 28L44 36H72Q80 40 72 45H60L53 63L36 69L19 60Z',milk,ink,3)+
      l('M51 46H62M50 53H57M47 60H54',ink)+l('M32 39L42 68',red,4)+burst(69,26,6)],
    obstacle:[sky,crossing],
    redrun:[red,signal],
    skip:[gold,at(-5,-9,.86,signal)+l('M43 33L56 45L43 58M60 33L73 45L60 58',navy,6)],
    rain:[navy,cloud(48,44,1.86,sky)+l('M30 53L24 63M42 53L34 68M54 53L46 68M66 53L58 68',milk,4)+burst(63,31,8)],
    allweather:[blue,c(42,38,17,gold,milk)+cloud(54,53,1.76,sky)+l('M38 60L34 68M50 60L46 68M62 60L58 68',milk,4)],
    century:[blue,c(48,48,31,ink,gold)+l('M23 45L28 46M30 31L34 35M48 23V28M64 31L61 35M73 45L68 46',milk,3)+l('M48 46L68 25',red,4)+c(48,46,5,gold)+number('100',48,62,.66)],
    firstDuty:[teal,calendar+at(6,12,.88,check)],
    weekDuty:[lilac,calendar+number('7',47,53,1.13,navy)],
    stamps:[gold,turn(18,book)+turn(-17,book)],
    stamproute:[sky,book],
    photo:[teal,box(37,23,22,13,3,ink)+box(19,31,58,38,5,milk,ink,3)+box(20,39,56,20,0,navy)+c(48,49,16,sky,ink,3)+c(48,49,11,blue,ink)+c(44,45,4,milk)+c(69,36,2,red)],
    tourist:[sky,box(24,18,48,60,9,milk,ink,3)+box(30,24,36,38,4,sky,ink)+c(53,36,8,gold)+p('M31 49L42 36L51 48L59 42L65 49V60H31Z',green)+l('M31 54H64',jade,4)+l('M32 68H64',ink,3)],
    tourall:[blue,box(38,20,20,19,5,navy,milk,4)+box(20,31,56,38,5,brass,ink,3)+l('M31 33V68M65 33V68',gold,5)+c(45,46,8,teal,milk)+turn(-14,box(47,53,16,7,1,red,milk))],
    garage:[sky,p('M14 65V38L48 20L82 38V65Z',navy,ink,3)+l('M16 38L48 21L80 38',milk,4)+at(1,23,.64,cab(red))+at(35,23,.64,cab(gold))],
    smooth:[navy,c(39,45,23,gold)+c(50,33,24,navy)+cloud(52,71,1.6)+l('M37 41H48L37 53H48M56 23H70L56 37H70',milk,3)],
    monkey:[green,c(27,47,11,pink,ink)+c(69,47,11,pink,ink)+c(48,46,26,brass,ink)+p('M48 36Q26 28 31 51Q25 70 48 70Q71 70 65 51Q71 28 48 36Z',pink,ink)+c(40,47,3,ink)+c(56,47,3,ink)+l('M42 57Q48 64 54 57',ink,3)],
    wish:[navy,l('M31 51Q42 23 84 27M42 55Q61 32 83 36',gold,4)+star(34,57,16,milk)+burst(62,62,7)+burst(19,30,5)],
    hacker:[teal,box(21,26,54,39,6,ink,gold,3)+l('M17 69H79',milk,6)+l('M32 37L41 46L32 55M48 55H61',aqua,4)]
  };
  // Train Zero: an angular fare token, with a sequence of speed milestones.
  const bolt=p('M56 15L28 53H44L36 80L68 40H51Z',gold,milk,2);
  const rush=l('M9 33H25M12 38H33M10 54H24M62 54H83M72 60H85M58 68H76',aqua,2);
  const token={
    zeroPass:[navy,turn(-17,p('M18 31H78V42Q64 48 78 54V65H18V54Q32 48 18 42Z',red,gold,3)+number('100',48,48,.72))+
      burst(30,22,7,aqua)+burst(65,74,6,aqua)],
    zeroSonic:[black,rush+p('M57 22L17 28L38 40H57L79 32L48 34Z',red)+bolt],
    zeroCentury:[black,turn(-24,c(48,48,28,navy,aqua,3)+c(48,48,22,black,blue,2)+
      l('M48 17V23M48 73V79M17 48H23M73 48H79',gold,3))+number('100',48,48,.84)+burst(68,27,8,gold)+burst(27,66,6)],
    zeroKilo:[black,number('1000',48,32,.78,gold)+l('M14 47H76M9 53H58',aqua,2)+at(6,19,.82,swift(red,false))],
    zeroFinale:[red,star(48,19,7,milk)+turn(-12,box(9,27,78,42,2,black,gold,2)+
      repeat(8,i=>box(15+i*9,31,5,4,1,milk)+box(15+i*9,61,5,4,1,milk))+number('10000',48,48,.71,gold))+star(48,77,6,milk)],
    zeroOverride:[black,rush+p('M48 17L74 28Q72 61 48 75Q24 61 22 28Z',red,gold,3)+p('M48 23V69Q66 55 68 32Z',navy)+at(15,12,.68,bolt)]
  };
  // Light-hearted challenges share a scalloped edge and little comic details.
  const dial=c(0,0,22,red,ink,3)+c(0,0,17,milk,ink)+l('M0 -11V0L9 4',ink,4)+c(0,0,3,red);
  const sameTicket=p('M-24 -13H24V-5Q15 0 24 5V13H-24V5Q-15 0 -24 -5Z',gold,ink,2.5)+
    l('M10 -12V-9M10 -4V-1M10 4V7M10 12V13',ink)+at(-21,-16,.33,cab(red));
  const comedy={
    wakeUpCall:[teal,l('M16 37L13 44L19 46L16 54M80 54L83 46L77 44L80 37',gold,3)+turn(-12,
      l('M35 66L29 72M61 66L67 72M30 28L66 64M66 28L30 64',ink,5)+
      p('M20 37Q15 13 40 20ZM76 37Q81 13 56 20Z',gold,ink,3)+at(48,50,1,dial))],
    musicalSeats:[red,p('M23 62Q11 48 23 32L29 42Q43 34 41 16Q58 19 58 40L70 25Q85 54 66 68',gold)+
      l('M41 39Q46 35 43 30M55 33Q50 29 54 24M62 43Q68 39 65 34',milk,3)+
      box(46,62,9,12,1,ink)+l('M38 74H63',ink,4)+p('M36 66L24 33Q21 24 36 26L50 54H68Q76 54 72 66Z',blue,ink,3)+
      p('M28 37Q22 22 36 26L42 36Z',milk,ink)+box(40,47,22,7,3,sky,ink)+l('M47 60H69',sky,3)],
    clockOut:[gold,l('M16 43H31M13 53H22M19 63H28',milk,4)+turn(-10,
      box(40,22,19,17,4,brass,ink,3)+box(25,32,49,35,4,brass,ink,3)+p('M25 44V35Q25 32 30 32H69Q74 32 74 35V44L50 51Z',navy,ink)+
      box(43,44,10,9,2,gold,ink))+at(61,60,.8,dial)],
    freeWash:[blue,c(27,29,8,sky,milk)+c(62,26,6,sky,milk)+at(4,3,.89,cab(teal))+
      p('M17 65Q16 51 27 56Q31 47 39 62Q50 55 55 66Q62 59 69 62Q81 51 82 68Q50 82 17 65Z',sky,milk,3)+
      c(67,49,6,sky,milk)+c(55,23,3,sky,milk)+burst(39,28,9,milk)+burst(76,38,7,milk)+burst(40,67,5,milk)],
    bubbleTea:[pink,turn(8,l('M52 39L57 19H65',ink,9)+l('M52 39L57 19H65',red,4)+
      p('M28 34H68L63 72Q48 77 33 72Z','#f5c376',ink,3)+box(24,29,48,8,4,milk,ink,3)+
      c(39,47,2.8,ink)+c(57,47,2.8,ink)+l('M44 50Q48 56 52 50',ink,2.5)+
      repeat(5,i=>c(37+5.5*i,i%2?61:67,3.4,ink)))+burst(23,49,7,milk)+burst(72,58,6,milk)],
    copyStop:[teal,turn(-12,at(44,34,1,sameTicket)+at(50,62,1,sameTicket))+burst(69,20,6,milk)+burst(23,69,7,milk)]
  };
  const secret=['round',navy,p('M21 77V49Q21 16 48 16Q75 16 75 49V77Z',ink,sky,2)+
    l('M24 76L37 60M72 76L59 60M31 71H65M37 65H59',sky,2)+l('M37 37C37 23 60 23 60 37Q60 44 49 46V49',milk,5)+c(49,56,3,milk)];
  const dies={
    landscape:'M10 70V39Q10 12 48 10Q86 12 86 39V70Q86 76 80 78L53 86Q48 88 43 86L16 78Q10 76 10 70Z',
    medal:'M48 8L58 14L73 14L78 26L87 34L84 48L87 62L76 72L72 82L58 82L48 88L38 82L24 82L20 72L9 62L12 48L9 34L18 26L23 14L38 14Z',
    round:'M48 9A39 39 0 1 1 48 87A39 39 0 1 1 48 9Z',
    puff:'M33 15Q48 3 63 15Q81 14 82 32Q93 48 82 64Q81 82 63 81Q48 93 33 81Q15 82 14 64Q3 48 14 32Q15 14 33 15Z',
    zero:'M31 9H65L87 31V65L65 87H31L9 65V31Z'
  };
  const drawings=new Map();
  for(const [die,group] of Object.entries({landscape:scenes,medal:medals,round:signs,zero:token,puff:comedy})){
    for(const [id,face] of Object.entries(group))drawings.set(id,[die,...face]);
  }
  const fallback=['round',teal,cab(gold)];
  const metal=['#b2652d','#fff1ae','#e3a441','#fff1b8','#b0662b','#ffe09a'];
  const silver=['#727b82','#e1eceb','#91a7b2','#d2dcdf','#6b818a','#aec0ca'];
  const shadow=p('M8 71Q48 83 88 56V89H8Z','#02192a25');
  const glint=p('M8 50L61 9H75L8 61ZM8 67L83 9H87L8 71Z','#ffffff17');
  let serial=0;
  return function railBadge(a,owned,fresh){
    // A locked secret cannot disclose its illustration or even its series.
    const hidden=!owned && a.hidden;
    const [die,base,design]=hidden?secret:drawings.get(a.id)??fallback;
    const name='rail-pin-'+(++serial), edge='url(#'+name+'-rim)',frame=dies[die];
    const state=owned?'is-owned'+(fresh?' is-fresh':''):'is-locked'+(hidden?' is-secret':'');
    const rim=(owned?metal:silver).map((color,i)=>'<stop offset="'+i*20+'%" stop-color="'+color+'"/>').join('');
    return '<svg class="rail-badge '+state+'" aria-hidden="true" focusable="false" width="48" height="48" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" stroke-linejoin="round" stroke-linecap="round">'+
      '<defs><linearGradient id="'+name+'-rim" x1="5%" y1="0%" x2="80%" y2="100%">'+rim+
      '</linearGradient><clipPath id="'+name+'-face">'+p(frame,ink)+'</clipPath></defs>'+
      p(frame,ink,ink,12)+p(frame,ink,edge,9)+l(frame,ink,4)+
      '<g class="rb-face" clip-path="url(#'+name+'-face)">'+box(0,0,96,96,0,base)+design+shadow+glint+'</g>'+
      l(frame,ink,3)+l(frame,edge,1.3)+'</svg>';
  };
})();
