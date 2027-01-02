/* Only loaded for playable metro routes. Each page can change stock in the
   depot or in replay. Keep the controller with the stock, not the URL. */
'use strict';
const metroControls=(()=>{
  // DORTS, 捷運電聯車實務, §12.3, pp. 191–193. CM has unequal power
  // increments. The automatic equipment requests effort independently.
  // https://ebook.dorts.gov.taipei/ebook/no21/files/basic-html/page193.html
  const heavy={power:[0,1/6,1/2,5/6,1],brake:6,atoCab:true};
  // No verified detent counts for the other controllers. Five equal input
  // increments per direction are game shortcuts. Show the requested effort.
  const percent={power:[0,.2,.4,.6,.8,1],brake:5,percent:true};
  const airport={...percent,atoCab:true};
  function profile(key){
    if(['c301','c321','c371','c381'].includes(key))return heavy;
    if(key==='ap1000'||key==='ap2000')return airport;
    if(['danhai','ankeng','urbos','c370','medium'].includes(key))return percent;
  }
  function label(n){
    if(n===0||n===-9)return n===0?'N':'EB';
    return (n>0?'P':'B')+(TRAIN.master.percent?Math.abs(n)*20+'%':Math.abs(n));
  }
  function position(effort,profile){
    if(effort<=0)return Math.max(-profile.brake,Math.round(effort*profile.brake));
    const p=profile.power;
    for(let i=1;i<p.length;i++)if(effort<(p[i-1]+p[i])/2)return i-1;
    return p.length-1;
  }
  function note(){
    const auto=['c370','medium'].includes(TRAIN.key);
    if(!TRAIN.master.percent)return L(
      '編碼手動模式。P1 至 P4 分別提供約 17%、50%、83%、100% 牽引力。N 滑行，B1 至 B6 逐級煞車，EB 緊急煞車。',
      'Coded manual. P1 through P4 request about 17%, 50%, 83% and 100% power. N coasts, B1 through B6 brake progressively and EB stops in an emergency.',
      'コード手動運転。P1〜P4 の力行は約 17%、50%、83%、100%。N は惰行、B1〜B6 は常用ブレーキ、EB は非常ブレーキです。');
    return (auto?L('無人駕駛車的手動操作台模擬。','Simulated manual console for a driverless train. ','自動運転車の手動操作卓を再現。'):'')+L(
      'P 為動力，B 為煞車，N 滑行。實車段數未確認，遊戲每次調整 20%。',
      'P applies power, B brakes and N coasts. The game uses 20% steps because the physical notches are unconfirmed.',
      'P は力行、B は制動、N は惰行。実車の段数は未確認のため、ゲームでは 20% ずつ調整します。');
  }
  function text(s){
    return s.replace(/P4、P5|P4 or P5/g,TRAIN.master.percent?'P80%–100%':'P4')
      .replace(/P1–P5|B1–B8/g,m=>m[0]==='P'?label(1)+'–'+label(TRAIN.master.power.length-1):label(-1)+'–'+label(-TRAIN.master.brake))
      .replace(/([PB])([1-8])(?![0-9%])/g,(_,dir,n)=>label(dir==='P'?Math.min(+n,TRAIN.master.power.length-1):-Math.min(+n,TRAIN.master.brake)));
  }
  function manual(html){
    const chips=TRAIN.master.power.map((_,i)=>i).reverse();
    for(let i=1;i<=TRAIN.master.brake;i++)chips.push(-i);
    chips.push(-9);
    const strip=chips.map(n=>'<i class="'+(n>0?'p':n===0?'n':n===-9?'e':'b')+'">'+label(n)+'</i>').join('');
    const auto=TRAIN.master.atoCab?L(
      '選「自動駕駛」後，點「駕駛台」可查看 ATO。切換「前方」可收起儀表。',
      'During automatic driving, select Cab to see ATO or Ahead to hide the instruments.',
      '自動運転中は「運転台」で ATO を確認できます。「前」で計器を隠せます。'):'';
    return text(html).replace(/<div class="chips">.*?<\/div>/,()=>'<p>'+note()+' '+auto+'</p><div class="chips">'+strip+'</div>');
  }
  return {profile,position,label,text,note,manual};
})();
