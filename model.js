
"use strict";
globalThis.ShowTime = (() => {
  const MS = 86_400_000, OFFSET = 3*3600*1000;
  const ADDRESS = "Нахимовский пр-т, 35, корп. 2", AREA = "м. Профсоюзная", CLUB = "BOBSONM";
  const MAP = "https://yandex.ru/maps/?text="+encodeURIComponent("Москва, Нахимовский проспект, 35к2");
  const BOT = "https://t.me/MafshowBot", CHANNEL = "https://t.me/mafshow";
  const labels = {open:"Идёт запись",closed:"Запись закрыта",full:"Мест нет",cancelled:"Вечер отменён"};
  const statusText = {booked:"Записан",waiting:"В очереди",break:"Перерыв",seated:"Место назначено",playing:"В игре",left:"Вечер завершён",cancelled:"Запись отменена",pending:"Ожидает ответа"};
  const names = ["Искра","Маяк","Вега","Дым","Соната","Пик","Север","Апрель","Кварц","Ветер","Лира","Ритм","Туман","Комета","Штиль","Вальс"];
  const waits = [1866,1452,1452,1204,1157,1082,1016,805,766,550,0,490,0,0,0,0];
  const played = [0,0,1,0,1,1,0,1,1,0,0,1,0,0,0,0];
  const initial = {version:1, nights:{}, profile:null, response:"ok", invite:"new", finalists:[], captainGrid:false};
  const pad = x=>String(x).padStart(2,"0");
  const money = n=>new Intl.NumberFormat("ru-RU").format(n)+" ₽";
  const day = date=>new Date(date+"T00:00:00Z");
  const shift = (date,k)=>new Date(day(date).valueOf()+k*MS).toISOString().slice(0,10);
  const localDay = (t=Date.now())=>new Date(t+OFFSET).toISOString().slice(0,10);
  const part = (date,fmt)=>new Intl.DateTimeFormat("ru-RU",{...fmt,timeZone:"UTC"}).format(day(date));
  const short = date=>part(date,{day:"numeric",month:"long"});
  const weekday = date=>part(date,{weekday:"long"}).replace(/^./,s=>s.toUpperCase());
  const clock = (t=Date.now())=>new Date(t+OFFSET).toISOString().slice(11,16);
  const mins = x=>/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(x)?Number(x.slice(0,2))*60+Number(x.slice(3,5)):NaN;
  const minute = x=>mins(x)+(mins(x)<720?1440:0);
  const stamp = (date,x)=>day(date).valueOf()+minute(x)*60000-OFFSET;
  const timeRange = (a,b)=>a+"–"+b+(minute(b)>=1440?(minute(a)>=1440?" · на следующий день":" · до следующего дня"):"");
  function event(date){
    if (!/^\d{4}-\d\d-\d\d$/.test(date) || !Number.isFinite(+day(date))||localDay(+day(date)-OFFSET)!==date) return null;
    const d = day(date).getUTCDay();
    if (![3,5,6].includes(d)) return null;
    return {date, type:d===3?"Рейтинговые игры":"Ночная мафия",start:"20:00",end:d===3?"01:00":"05:30",price:1000,base:d===3?12:d===5?14:13};
  }
  function nextGames(t=Date.now(),limit=3){
    const first = localDay(t), games=[];
    for (let k=-1;games.length<limit && k<40;k++){
      const e=event(shift(first,k));
      if(e && stamp(e.date,e.end)>t) games.push(e);
    }
    return games;
  }
  function checkTime(e,start,end){
    if(!Number.isFinite(mins(start)))return ["arrive","Укажите время приезда."];
    if(!Number.isFinite(mins(end)))return ["leave","Укажите время ухода."];
    if(minute(start)<minute(e.start)-60||minute(start)>=minute(e.end))return ["arrive",`Выберите время от 19:00 до ${e.end} следующего дня.`];
    if(minute(end)<=minute(start))return ["leave","Уход должен быть позже приезда. Ночное время считается следующим днём."];
    if(minute(end)>minute(e.end))return ["leave",`Вечер заканчивается в ${e.end} следующего дня. Укажите более раннее время.`];
    return null;
  }
  function timeFor(e,s){
    return `${s} · ${short(minute(s)>=1440?shift(e.date,1):e.date)}`;
  }
  function timeLine(e,from,to){
    return `${timeFor(e,from)} — ${timeFor(e,to)}`;
  }
  function countText(n){
    const k=n%10;
    return `${n} ${k>=2&&k<=4&&!(n%100>=12&&n%100<=14)?"человека":"человек"}`;
  }
  function seed(e,now=Date.now()){
    return {state:"open", game:null, round:0, fee:1000, players:names.slice(0,e.base).map((nick,i)=>{
      const state=i<10||i===11?"waiting":i===10?"break":"booked";
      const wait=waits[i]*1000;
      return {id:"p"+i,nick,name:nick==="Вега"?"Аня":nick,state,exp:i===3?"first":"played",arrive:["20:00","20:15","20:30","20:45","21:00","21:15","21:30"][Math.floor(i/2)],leave:i%3===0?"23:30":"00:30",arrived:state==="booked"?null:now-wait-2*60000,waitAt:state==="waiting"?now-wait:null,games:played[i],pay:i===6?"free":(played[i]&&i!==11)||i===1?"paid":"none",bonus:i===2?200:0,spent:0};
    })};
  }
  const status = (e,night,t=Date.now())=>night?.state==="cancelled"?"cancelled":stamp(e.date,e.end)<=t?"closed":night?.state||"open";
  const counts = night=>night.players.filter(p=>!["pending","cancelled"].includes(p.state)).length;
  const paid = p=>p.pay==="paid"||p.pay==="free";
  const owes = p=>p.games>0&&!paid(p);
  const allowed = p=>p.state==="waiting"&&!owes(p);
  const payLabel = p=>({paid:"Подтверждена",free:"Без оплаты",pending:"Проверяется",failed:"Не прошла"})[p.pay]||(owes(p)?"Нужна оплата":"Не оплачено");
  const queue = n=>n.players.filter(p=>p.state==="waiting").sort((a,b)=>a.waitAt-b.waitAt||a.games-b.games||a.id.localeCompare(b.id));
  const team = n=>queue(n).filter(allowed).slice(0,10);
  const timer = (start,t=Date.now())=>{
    const s=Math.max(0,Math.floor((t-start)/1000));
    return pad(Math.floor(s/60))+":"+pad(s%60);
  };
  function reserve(n,p){
    if(n.state!=="open")throw new Error("Запись на этот вечер недоступна.");
    if(n.players.some(x=>x.guest&&x.state!=="cancelled"))throw new Error("В этом браузере уже есть визит на эту дату.");
    if(n.players.some(x=>x.state!=="cancelled"&&x.nick.toLowerCase()===p.nick.toLowerCase()))throw new Error("Этот ник уже есть в списке. Дополните его, чтобы администратор Вас различил.");
    n.players.push({...p,guest:true,arrived:null,waitAt:null,games:0,pay:"none",bonus:0,spent:0});
  }
  function change(p,action,now=Date.now()){
    switch(action){
      case "arrive":
        if(p.state!=="booked")throw new Error("Нужна подтверждённая запись.");
        p.arrived=now;p.state="waiting";p.waitAt=now;break;
      case "break":
        if(p.state!=="waiting")throw new Error("Перерыв можно взять между играми.");
        p.state="break";p.waitAt=null;break;
      case "return":
        if(p.state!=="break")throw new Error("Игрок не на перерыве.");
        p.state="waiting";p.waitAt=now;break;
      case "leave":
        if(!["break","waiting"].includes(p.state))throw new Error("Сначала завершите игру.");
        p.state="left";p.waitAt=null;break;
      case "cancel":
        if(!["pending","booked"].includes(p.state))throw new Error("После прибытия используйте «Завершить вечер».");
        p.state="cancelled";p.bonus+=p.spent||0;p.spent=0;p.pay="none";break;
      case "confirm":
        if(p.state!=="pending")throw new Error("Статус записи уже получен.");
        p.state="booked";break;
      case "manual":
        if(paid(p)||p.pay==="pending"||p.state==="cancelled")throw new Error("Сверьте статус платежа.");
        p.pay="paid";p.manual=true;break;
      case "pay":
        if(paid(p)||p.pay==="pending"||["pending","cancelled"].includes(p.state))throw new Error("Проверьте статус записи и оплаты.");
        p.pay="pending";break;
      case "ok":
      case "fail":
        if(p.pay!=="pending")throw new Error("Ответ на этот платёж уже получен.");
        p.pay=action==="ok"?"paid":"failed";
        if(p.pay==="failed"){p.bonus+=p.spent||0;p.spent=0;}
        break;
      default:throw new Error("Неизвестное действие.");
    }
  }
  function assign(n,ids){
    if(n.game||ids.length!==10||new Set(ids).size!==10)throw new Error("Выберите десять разных игроков для нового состава.");
    const players=ids.map(id=>n.players.find(p=>p.id===id));
    if(players.some(p=>!p||!allowed(p)))throw new Error("Проверьте статус и оплату каждого участника.");
    n.game={ids,step:"seated",previous:players.map(p=>({waitAt:p.waitAt,games:p.games}))};
    players.forEach(p=>{p.state="seated";p.waitAt=null});
  }
  function match(n,action,now=Date.now()){
    const g=n.game;
    if(!g)throw new Error("Состав ещё не утверждён.");
    const list=g.ids.map(id=>n.players.find(p=>p.id===id));
    switch(action){
      case "start":
        if(g.step!=="seated"||list.some(p=>owes(p)))throw new Error("Проверьте состав и оплату.");
        list.forEach(p=>{p.state="playing";p.games++});
        g.step="playing";g.began=now;break;
      case "stop":
        if(g.step!=="playing")throw new Error("Игра ещё не началась.");
        list.forEach(p=>{p.state="waiting";p.waitAt=now});
        n.round++;n.game=null;break;
      case "undo":
        list.forEach((p,i)=>{p.state="waiting";p.waitAt=g.previous[i].waitAt;p.games=g.previous[i].games});
        n.game=null;break;
      default:throw new Error("Неизвестное действие.");
    }
  }
  function calendar(e,p){
    const utc=t=>new Date(t).toISOString().replaceAll("-","").replaceAll(":","").replace(".000","");
    return ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//ShowTime//Moscow demo//RU","CALSCALE:GREGORIAN","BEGIN:VEVENT","UID:showtime-"+e.date+"@demo.local","DTSTAMP:"+utc(Date.now()),"DTSTART:"+utc(stamp(e.date,p.arrive)),"DTEND:"+utc(stamp(e.date,p.leave)),"SUMMARY:[Демо] ShowTime · Мой визит","LOCATION:BOBSONM\\, Москва\\, Нахимовский пр-т\\, 35к2","DESCRIPTION:Тестовый визит. Это не запись в клуб.","END:VEVENT","END:VCALENDAR",""].join("\r\n");
  }
  return {MS,OFFSET,ADDRESS,AREA,CLUB,MAP,BOT,CHANNEL,labels,statusText,initial,pad,money,shift,localDay,short,weekday,clock,mins,minute,stamp,timeRange,event,nextGames,checkTime,timeFor,timeLine,countText,seed,status,counts,paid,owes,allowed,payLabel,queue,team,timer,reserve,change,assign,match,calendar};
})();

