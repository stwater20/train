// One ink per station. White areas in the mask print ink, black areas expose
// the paper, even when the seal is exported over a coloured background.
window.stationSeal = (() => {
  'use strict';
  const repeat = (n, fn) => Array.from({length:n}, (_, i) => fn(i)).join('');
  const group = (transform, body) => `<g transform="${transform}">${body}</g>`;
  const place = (x,y,s,body) => group(`translate(${x} ${y}) scale(${s})`,body);
  const turn = (a,body) => group(`rotate(${a} 120 120)`,body);
  const shape = (d,ink='white') => `<path d="${d}" fill="${ink}"/>`;
  const cut = d => shape(d,'black');
  const line = (d,w=3,ink='white') => `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${w}"/>`;
  const carve = (d,w) => line(d,w,'black');
  const dot = (x,y,r,ink='white') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${ink}"/>`;
  const ring = (r,w) => `<circle cx="120" cy="120" r="${r}" stroke="white" stroke-width="${w}" fill="none"/>`;
  const gull = (x,y,s) => place(x,y,s,shape('M-16 -6Q-8 -8 0 -2Q7 -12 16 -9Q4 -5 1 4L-1 4Q-6 -4 -16 -6Z'));
  const pine = (x,y,s) => place(x,y,s,shape('M0 -54L-10 -33L-5 -35L-14 -20L-7 -23L-18 -6L-3 -9V2H3V-9L18 -6L7 -23L14 -20L5 -35L10 -33Z'));
  const sea = (y,w) => repeat(3,i => place(30-(i%2)*w/2,y+i*10,1,
    line('M0 0'+`q${w/2} 10 ${w} 0`.repeat(8),5)));

  const sparkle = (x,y,s) => place(x,y,s,shape('M0 -12Q1 -1 10 0Q1 1 0 12Q-1 1 -10 0Q-1 -1 0 -12Z'));
  const cloud = (x,y,s) => place(x,y,s,line('M-24 0H24M-10 -7H12',3.5));
  const fleet = (x,y,s) => place(x,y,s,
    shape('M0 0H91Q108 0 116 17H0Z') + carve('M0 12H111M99 4L104 7H95',2.5) +
    repeat(9,i => carve('M'+(4+10*i)+' 6h4',4)) +
    repeat(4,i => dot(16+i*29,18,3.5)) + line('M-7 24H150',3));

  // Taipei Main Station: the great roof, the skyline, and a departing express.
  const taipei = sparkle(93,71,1) + sparkle(111,62,.57) + sparkle(170,82,.54) +
    shape('M45 120V86H60V95H68V77H80V86H91V110H127V98H156V105H162V90H182V111H206V122Z') +
    line('M145 53V67',3) + shape('M141 61H149V70H141Z') +
    repeat(4,i => place(145,67+i*7,1,shape('M-11 0H11L8 7H-8Z')+carve('M-10 1H10',2))) +
    carve('M75 82V92M52 95V105M169 95H174',2.5) +
    carve('M43 107Q61 114 84 96Q120 100 156 96Q175 114 198 107',9) +
    shape('M40 106Q60 115 82 94Q120 98 158 94Q180 115 200 106L190 119H50Z') +
    carve('M70 110Q120 115 170 110',2.5) +
    shape('M52 122H188V151H52Z') +
    repeat(9,i => place(60+i*14,125,1,cut('M0 0H8V7H0ZM0 13H8V26H0Z'))) +
    fleet(49,155,1.23);

  // Hsinchu's clock and spire, set just left of centre.
  const hsinchu = gull(148,79,.99) + gull(160,94,.55) + cloud(58,96,.79) +
    line('M103 48V62M75 91H131M71 116H135',3.5) +
    shape('M74 87C86 79 77 69 98 61L103 55L108 61C129 69 121 79 133 87Z') +
    carve('M89 83Q92 73 97 69M109 69Q115 74 117 83',2.5) +
    shape('M80 92H126V130H80ZM37 106H79V165H37ZM128 109H170V101H185V115H214V165H128Z') +
    carve('M37 116H78M129 117H205M36 125H78M128 125H208',3) +
    dot(103,103,15) + dot(103,103,11,'black') + line('M96 99L103 103L108 97',3) +
    shape('M71 166V129L83 121H125L136 129V166Z') +
    carve('M77 130Q103 110 130 130M78 134H128M78 140V162M128 140V162M103 143V166',3) +
    cut('M85 167V149A9 9 0 0 1 101 147V167ZM105 167V147A9 9 0 0 1 121 149V167Z') +
    [50,64,145,160,175].map(x=>place(x,137,1,cut('M-4 20V0A4 4 0 0 1 4 0V20Z'))).join('') +
    line('M42 169H195M59 177H102M114 177H170M86 185H144',4);

  // Zhuifen's timber gable and a punched souvenir ticket to Chenggong.
  const zhuifen = cloud(82,72,.77) + cloud(171,82,.94) + pine(52,118,.8) + pine(186,118,.91) +
    shape('M37 112L70 84H170L203 112ZM49 115H191V166H49Z') +
    carve('M85 114L120 73L155 114M54 98H184',2.5) +
    shape('M81 117L120 70L159 117Z') +
    carve('M91 117L120 82L149 117M87 115H153',3.5) +
    dot(120,101,6,'black')+dot(120,101,2.5) +
    [56,76,147,166].map(x=>place(x,118,1,cut('M0 0H15V20H0Z')+line('M7 0V20M1 9H14',2))).join('') +
    cut('M98 120H117V161H98ZM123 120H142V161H123Z') +
    group('rotate(-9 120 160)',
      cut('M47 133H195V181H47Z') + shape('M57 138H183V175H57Z') +
      cut('M63 142H177V171H63Z') + dot(57,156,6,'black')+dot(183,156,6,'black') +
      '<text fill="white" font-weight="900" x="120" y="164" font-size="20" text-anchor="middle">追分→成功</text>');

  // Changhua: the turntable and roundhouse behind a steam locomotive.
  const changhua = shape('M22 112Q120 30 218 112V157H22Z') +
    carve('M24 121Q120 42 216 121M37 123Q120 59 203 123',3.5) +
    repeat(7,i => group(`rotate(${(i-3)*16} 120 193)`,
      cut('M110 94H130L127 126H113Z') + line('M120 130V178',2))) +
    line('M49 169L120 154L191 169M74 191L120 154L166 191M120 154V203',3) +
    dot(120,132,43,'black') + carve('M105 73H135L131 95H109Z',6) +
    shape('M82 158V104H158V158ZM77 103V97H163V103ZM111 98V86L103 72H137L129 86V98Z') +
    cut('M88 109H152V135H88Z') + dot(120,126,30) + dot(120,126,24,'black') +
    dot(120,126,20) + cut('M109 122H131V131H109Z') + carve('M115 139H125',2) +
    dot(120,95,8) + dot(120,95,4,'black') +
    shape('M81 153H159L167 171H73Z') +
    carve('M75 152H165M88 157L84 168M98 157L95 168M108 157L106 168M120 157V168M132 157L134 168M142 157L145 168M152 157L156 168',3) +
    dot(119,64,5) + dot(129,58,8) + dot(145,53,11);

  // Chiayi: forest railway in the hills.
  const chiayi = pine(60,131,1.46) + pine(78,120,1.16) + pine(111,118,1.52) +
    pine(139,121,1.07) + pine(168,127,1.28) + pine(185,138,1.07) +
    carve('M57 163L68 86L127 84L206 104V131L105 152Z',8) +
    shape('M69 151L67 104Q66 85 83 84L110 81Q118 80 129 84L206 102V130L124 151L117 155H79Z') +
    cut('M74 104Q74 100 79 99L112 96Q118 96 118 101V115L74 117Z') +
    line('M96 98V116',4) + carve('M76 91L86 90M107 88L115 87M126 89L128 144',3) +
    carve('M69 122Q98 142 124 120L201 116M69 127Q98 147 124 125L201 119',2.6) +
    dot(79,138,3.5,'black') + dot(114,137,3.5,'black') +
    cut('M82 153V147H110V153M133 95L141 96V113H134ZM146 97L154 98V112H147ZM159 99L166 100V112H160ZM170 101L176 102V112H171ZM180 103L186 104V112H181ZM189 105L194 106V112H190Z') +
    carve('M132 138L197 126',2.5) + line('M35 165L121 158L206 134M39 175L121 167L199 145',4.5) +
    repeat(7,i=>place(64+i*19,174-Math.max(i*6-15,0),1,line('M0 3L-2 -13',4))) +
    shape('M51 188Q107 180 191 152V200H51Z');

  // Hualien: a train under the high peaks of the Central Mountain Range.
  const hualien = dot(91,80,18) + line('M56 74H76M66 82H85M145 66H169M153 74H181',3) +
    carve('M34 132L87 92L99 104L127 59L148 97L161 86L213 126',9) +
    shape('M34 132L87 92L99 104L127 59L148 97L161 86L213 126V158H34Z') +
    cut('M91 131L127 67L145 107L128 93L128 109L119 96L108 121L109 110ZM67 119L87 98L94 111L86 107ZM151 102L161 93L181 116L162 106L158 114Z') +
    carve('M110 131L118 118M118 134L126 118M148 121L151 130M73 131L88 116M142 109L149 116',2) +
    // Train and stone arches.
    cut('M21 135H212V200H21Z') +
    shape('M59 147V139H87V147ZM90 147V139H118V147ZM121 147V139H131V145H140V147ZM136 145V138H139V145Z') +
    carve('M64 143H83M95 143H114M125 143H128',2.5) +
    line('M37 151H201',4) +
    repeat(4,i => place(60+i*30,155,1,shape('M0 47V0H30V47H26V19A11 11 0 0 0 4 19V47Z'))) +
    shape('M35 153Q114 197 214 156V215H35Z') +
    pine(54,175,1.48)+pine(72,178,.92)+pine(178,165,1.41)+pine(157,179,.92)+
    carve('M74 179Q116 199 151 180',3);

  // Fangliao: a leaping fish and a small working boat.
  const fangliao = gull(127,68,.72) + gull(101,76,.48) +
    shape('M25 148V100H55V94L68 85L81 94V146ZM124 143Q154 150 194 135L186 155H138Z') +
    line('M39 152H134M172 92V141M168 100H187M171 104L185 134M178 110L192 126',3) +
    shape('M134 141V126H164V141ZM130 123H167V119H130ZM143 117V111H152V117Z') +
    carve('M140 134H145M153 134H159',4) +
    '<text x="54" y="113" font-size="16" fill="black" font-weight="900">F3</text>' +
    group('rotate(-30 111 117)',
      carve('M53 118Q103 82 158 119Q104 158 53 118Z',9) +
      shape('M74 118Q124 82 158 119Q128 153 74 118L48 136Q54 118 48 99Z') +
      shape('M89 110L91 95L116 102M100 130L94 143L120 135') +
      dot(140,114,4,'black') + carve('M131 103Q118 120 132 134M79 119Q106 130 118 128M106 111L116 115L105 119',3)) +
    line('M88 151L98 161L109 149M114 153L119 149M75 156L81 158',4) +
    sea(165,26);

  // Taimali: the first light across the Pacific, behind a railway crossing.
  const taimali = dot(140,114,30) +
    repeat(9,i=>group(`rotate(${i*20-80} 140 114)`,line('M140 76V59',3.5))) +
    shape('M36 117H200V153H36Z') +
    carve('M95 115H172M112 121H169M119 128H159M104 135H172M120 142H154M153 149H163M172 125H184M99 145H110M49 132H89',3.4) +
    carve('M82 93V172M56 110H108M61 64L104 95M61 95L104 64',14) +
    line('M82 93V172M56 110H108M61 64L104 95M61 95L104 64',7) +
    dot(68,110,14,'black')+dot(96,110,14,'black')+
    dot(68,110,11)+dot(96,110,11)+dot(68,110,7,'black')+dot(96,110,7,'black')+dot(68,110,4) +
    carve('M82 126V131M82 143V149',8) +
    line('M41 160H198M38 168H200M100 169L79 194M141 169L161 194M92 181H151M83 190H156',4.5);

  const rice = (x,y,s) => place(x,y,s,
    line('M0 59Q19 14 0 0',3) +
    shape('M1 9Q-13 6 -9 -7Q0 -5 1 9M2 47Q-12 44 -18 30Q-3 32 2 47M1 56Q19 38 31 42Q16 44 1 56') +
    repeat(3,i=>place(4+i,10+i*11,1,
      shape('M-1 9Q-12 7 -13 -3Q-4 -3 -1 9M6 9Q6 -1 17 -4Q16 6 6 9'))));
  // Chishang: mountain ridges above the paddies and ripe ears of rice.
  const ears = group('rotate(-36 66 118)',rice(66,118,1.12)) + group('rotate(31 174 108)',rice(174,108,1.16));
  const chishang = dot(91,79,19)+cloud(156,69,1.07) + cloud(60,79,.6) +
    carve('M32 122L76 94L103 111L152 82L195 110',9) +
    shape('M32 122L76 94L103 111L152 82L202 110V120H32Z') +
    cut('M105 118L152 89L129 113L132 105ZM59 109L76 99L60 117Z') +
    shape('M23 124H207V214H23Z') +
    carve('M77 123L21 141M96 124L20 181M115 124L66 203M127 124L148 206M136 124L203 184M158 124L212 145M41 133H199M41 146H199M40 165H171M67 187H166',3) +
    '<g stroke="black" stroke-width="7">'+ears+'</g>' + ears;

  // Yilan: a giraffe among the trees.
  const yilan = sparkle(75,91,1.12) + sparkle(85,71,.67) + cloud(175,93,.75) +
    pine(51,162,1.05)+pine(74,169,.88)+pine(180,165,1.26)+pine(161,182,.82) +
    shape('M27 155Q90 137 205 172V203H27Z') +
    carve('M148 182L132 114M111 99L80 125',33) +
    shape('M124 188L123 123L103 137Q81 147 76 126Q74 116 86 108L102 86Q108 72 131 79Q148 86 142 112L159 181Z') +
    shape('M110 88Q90 91 93 75Q106 73 110 88M139 91Q150 72 164 82Q159 99 139 96') +
    line('M119 84L115 66M134 83L139 66',5.5) + dot(115,64,6)+dot(139,65,6) +
    cut('M136 111Q154 129 131 138Q119 128 136 111M152 144L137 141L134 151L145 157L154 151M121 151L131 159L128 174L112 169M143 165L155 165L160 176L139 177Z') +
    dot(114,98,4,'black') + dot(91,119,2.7,'black') +
    carve('M86 106Q109 114 103 137M79 126Q85 133 94 129M140 88L149 86M153 177Q133 191 93 181',3);

  // Houtong: a mine portal and a watchful cat.
  const houtong = shape('M47 159V122A73 73 0 0 1 193 122V159Z') +
    cut('M67 163V123A53 53 0 0 1 173 123V163Z') +
    repeat(9,i=>turn(-88+i*22,carve('M120 45V74',3))) +
    carve('M46 143H72M168 143H198',3.5) +
    line('M43 167H196M94 167L76 189M137 167L156 189M84 177H149M79 187H157',4) +
    line('M129 149Q155 163 155 140Q156 128 164 134',8) +
    shape('M86 112L88 83L105 94Q113 91 122 94L140 83L142 112Q142 128 129 130Q141 145 139 161H89Q85 146 99 130Q85 125 86 112Z') +
    cut('M92 91L101 97L93 100ZM135 91L126 97L134 100ZM108 116H120L114 121Z') +
    carve('M98 110Q101 105 105 110M122 110Q126 105 130 110M103 160V149M124 160V149M101 133Q115 140 126 133M114 94V100',3.2) +
    line('M79 113L86 115M78 122L87 120M141 115L150 112M141 120L151 122',3);

  // Kaohsiung: the cloud canopy and splayed steel columns frame the harbour.
  const column = shape('M45 97Q76 110 73 151H82Q82 112 105 97Z') +
    carve('M56 100Q70 104 74 121L71 101M80 101L79 120Q84 105 91 100',2.5);
  const kaohsiung = shape('M30 22H210V101H181Q120 55 59 101H30Z') +
    carve('M38 93Q120 18 202 93M38 108Q120 32 202 108',3) +
    repeat(7,i=>group(`rotate(${(i-3)*14} 120 145)`,dot(120,59,3,'black'))) +
    column + group('translate(240 0) scale(-1 1)',column) +
    gull(108,91,.62) + gull(137,98,.48) +
    shape('M93 138L119 103Q115 122 119 138ZM123 109V137L145 131ZM90 141Q119 145 151 136L141 148H99Z') +
    line('M64 154H196M84 161H111M126 161H167M95 168H149M103 175H126',3) +
    line('M51 155Q82 189 120 186Q158 189 189 155',5);

  // Tainan's hotel arcade, with the three large arches of the carriage porch.
  const palm = (x,y,s) => place(x,y,s,line('M0 0Q-7 -30 0 -56',5) +
    shape('M0 -56Q-15 -75 -24 -55Q-10 -61 0 -53Q-17 -59 -19 -39Q-9 -51 0 -53Q11 -44 13 -35Q20 -52 2 -56Q15 -60 23 -51Q19 -71 1 -57Q10 -70 5 -79Z'));
  const tainan = cloud(110,75,.8)+gull(158,82,.82)+gull(142,87,.43)+
    shape('M35 170V116H77V96H163V116H205V170Z')+
    line('M72 95H168M80 89H160M29 115H212M35 176H205',4)+
    repeat(5,i=>place(83+i*16,100,1,cut('M0 23V7a5 5 0 0 1 10 0v16Z')))+
    repeat(2,i=>place(i?169:41,122,1,repeat(3,j=>line('M'+j*10+' 2v33',5,'black'))))+
    carve('M68 128H172V169M68 128V169',3)+
    repeat(3,i=>place(76+i*31,134,1,cut('M0 36V13a12 12 0 0 1 24 0V36Z')))+
    palm(57,171,.87)+palm(187,173,1)+line('M81 182H157M96 188H142',3);
  // Peinan's crescent-topped monolith and a train leaving the valley.
  const taitung = dot(148,85,17)+cloud(162,103,.64)+gull(130,62,.65)+
    shape('M35 152L48 126L75 114L94 125L120 91L143 116L157 109L177 119L200 106V152Z')+
    carve('M103 121L120 98L131 113M131 130L157 116L170 124M35 148H200',3)+
    fleet(79,154,.88)+
    carve('M71 184L63 138L72 61Q83 43 94 66L91 183',9)+
    shape('M71 180L66 139L73 70Q81 58 87 61Q80 74 93 81L88 135L94 180Z')+
    carve('M75 153L73 134L79 90M85 161L83 144',3);
  // Lilong Station's double slope, round vent, wooden siding and small panes.
  const guanshan = shape('M27 110L68 72L94 88L123 57L144 86L171 69L209 113Z')+
    carve('M59 94L68 80L78 90M106 84L122 65L139 88M154 91L171 78L183 91',3)+
    shape('M39 122H201V167H39Z')+repeat(4,i=>carve('M41 '+(130+8*i)+'h158',3))+
    line('M34 117H206M38 172H201M64 181H178',4)+
    line('M76 167V117L91 94L119 85L149 94L163 117V167',11,'black')+
    shape('M77 167V117L93 96L120 87L147 96L163 117V167Z')+
    cut('M109 109a11 10 0 0 1 22 0ZM96 167V131H144V167Z')+
    carve('M84 116H156M77 123H163M86 133V161M154 133V161',4)+
    line('M119 131V167M100 143H141M108 133V155M132 133V155',3);
  // A paper lunch box on the sand at Fulong.
  const fulong = dot(88,83,16)+gull(134,78,1.1)+gull(157,88,.65)+
    shape('M38 103L68 90L106 104L145 100L182 106H211V128H38Z')+
    carve('M44 114H190M48 122H211',3)+sea(134,28)+
    cut('M49 126L145 105L190 126V163L97 188L49 162Z')+
    shape('M54 128L144 110L185 128V160L98 182L54 159Z')+
    carve('M54 129L98 148L183 128M98 149V181M64 127L145 114L174 126L98 142Z',3)+
    dot(107,130,7)+dot(107,130,3,'black')+
    repeat(3,i=>line('M'+(121+i*10)+' '+(124-i*1.2)+'l8 7',5))+
    line('M142 136L171 84M147 136L183 91',4);

  const stamps = [
    ['臺北站','TAIPEI','#c83d2a',taipei],
    ['新竹站','HSINCHU','#265ca0',hsinchu],
    ['追分站','ZHUIFEN','#a15822',zhuifen],
    ['彰化站','CHANGHUA','#57498f',changhua],
    ['嘉義站','CHIAYI','#b53738',chiayi],
    ['臺南站','TAINAN','#a54d26',tainan],
    ['高雄站','KAOHSIUNG','#097477',kaohsiung],
    ['枋寮站','FANGLIAO','#135f9e',fangliao],
    ['太麻里站','TAIMALI','#c45513',taimali],
    ['臺東站','TAITUNG','#216779',taitung],
    ['關山站','GUANSHAN','#91512b',guanshan],
    ['池上站','CHISHANG','#527420',chishang],
    ['花蓮站','HUALIEN','#3951a1',hualien],
    ['宜蘭站','YILAN','#228055',yilan],
    ['福隆站','FULONG','#b54b20',fulong],
    ['猴硐站','HOUTONG','#bd3424',houtong]
  ];

  // Leave small flecks unprinted like a slightly dry rubber stamp.
  function grain(index) {
    let seed = 107 + index;
    const rand = n => (seed = seed * 16807 % 2147483647) % n;
    return cut(repeat(310, () => `M${rand(227)+7} ${rand(227)+7}l.5 -1 ${rand(3)+1} .3 -.6 1Z`));
  }

  const border = ring(114,6) + ring(108,1.8) + ring(78,3.5) +
    repeat(2, i => group(`translate(${i*240} 0) scale(${1-2*i} 1)`,
      shape('M27 108L30 116L39 117L32 123L34 132L27 127L20 132L22 123L15 117L24 116Z') +
      line('M30 99A93 93 0 0 1 66 44M30 141A93 93 0 0 0 47 178',3) +
      line('M24 98A99 99 0 0 1 62 40M24 142A99 99 0 0 0 42 182',1.5)));
  // Fit the two names to the arcs, allowing a bit more room for broad letters.
  function name(text, top) {
    const letters = [...text];
    const widths = letters.map(c => top ? 1 : /[WM]/.test(c) ? 1.2 : /[I ']/.test(c) ? .6 : 1);
    const length = widths.reduce((a,b) => a+b);
    const step = top ? Math.min(18.5,64/length) : -Math.min(10,94/length);
    const size = top ? Math.min(24,1.36*step) : Math.min(17,-1.88*step);
    let position = -length/2;
    return letters.map((letter,i) => {
      const angle = (position+widths[i]/2)*step;
      position += widths[i];
      return turn(angle.toFixed(2), `<text x="120" y="${top?36:220}" font-size="${size.toFixed(1)}" text-anchor="middle">${letter}</text>`);
    }).join('');
  }

  let serial = 0;
  return function stationSeal(index) {
    const [zh,en,ink,scene] = stamps[index];
    const id = 'railSeal' + (++serial); // Album and station can show the same seal.
    return `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240" role="img" aria-label="${zh} ${en}">
      <defs>
        <clipPath id="${id}Art"><circle cx="120" cy="120" r="74"/></clipPath>
        <mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="240" height="240">
          <g stroke-linecap="round" stroke-linejoin="round" letter-spacing="0" font-family="Arial, PingFang TC, Microsoft JhengHei, sans-serif">
            <g clip-path="url(#${id}Art)">${scene}</g>
            ${border}
            <g fill="white" font-weight="900">
              ${name(zh,true)}${name(en,false)}
            </g>
            ${grain(+index)}
          </g>
        </mask>
      </defs>
      <rect width="240" height="240" fill="${ink}" mask="url(#${id})"/>
    </svg>`;
  };
})();
