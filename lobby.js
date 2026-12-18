"use strict";

const sections=["news","tournaments","community"];
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
let paused=reduced.matches, remote=[], online=false, offset=0, eveningDate="", currentFrame=0;
const motionOff=()=>paused||reduced.matches;

function connectLinks(){
  for(const a of document.querySelectorAll('#head a[href^="#"], #content a[href^="#"]')){
    const dest=a.hash.slice(1);
    if(a.closest("#nav"))a.dataset.route=dest;
    if(served && sections.includes(dest)) a.setAttribute("href","/"+dest);
    else if(served && sections.includes(location.pathname.slice(1)))a.setAttribute("href","/#"+dest);
  }
  for(const a of $$("#nav a")) {
    if(a.dataset.route===path()[0])a.setAttribute("aria-current","page");
    else a.removeAttribute("aria-current");
  }
}

function clubSection(route){
  const copy={
    tournaments:["Турниры","Спортивная мафия","speech","Игрок выступает за столом",
      `<p>Один стол на вечер или десять отборочных серий с финалом. Выберите формат, чтобы узнать, как попасть в состав.</p>
       <div class="questions">
        <details open><summary>Капитанский стол</summary><p>Капитан приглашает девять игроков. В каждой из десяти серий играют пять игр. Победители встречаются за финальным столом.</p>${link("cup","Порядок отбора")}</details>
        <details><summary>Миникап</summary><p>Десять игроков проводят от пяти до семи игр за одним столом. Все результаты идут в общий зачёт.</p>${link("results/cup","Пример результатов")}</details>
        <details><summary>Лига клубов · Архив 2025</summary><p>Весной 2025 года в московском отборе было десять серий. В итоговый зачёт входили игроки, сыгравшие хотя бы четыре серии. Победителей определяли по сумме двух лучших результатов.</p></details>
       </div>${act(link("tourney","Мои турниры","btn"),ext(S.CHANNEL,"Анонсы клуба"))}`],
    community:["Сообщество","Люди ShowTime","victory","Два игрока смеются после игры",
      `<p>Почему Шериф промолчал? В какой момент вы поверили Дону? После игры можно вернуться к спорной речи и спросить у соседа, как он её понял.</p>
       <h2>За столом</h2><p>Дайте игроку закончить мысль. Если вы не согласны, назовите конкретное голосование или реплику. Новичкам ведущий подскажет, когда говорить и как голосовать.</p>
       <h2>Резиденты</h2><p>Резиденты встречают новых игроков, представляют клуб на турнирах и предлагают идеи Совету резидентов. На первый вечер можно прийти без приглашения.</p>
       ${act(link("residents","О резидентах","btn"),link("guide","Первый визит"))}`],
    news:["Новости","Хроника клуба","listen","Игрок слушает собеседника",
      `<div class="story-item"><time datetime="2026-12">Декабрь 2026</time><h2>Чемпионка России</h2>
       <p>AlyaMozg из ShowTime стала чемпионкой России и лучшим Доном турнира.</p>
       ${ext("https://t.me/mafshow/8914","Читать в Telegram")}</div>
       <div class="story-item"><time datetime="2026-12-18">18 декабря 2026</time><h2>Ночная мафия</h2><p>Клуб опубликовал афишу пятничного вечера. Время встречи и условия участия указаны в анонсе.</p>${ext(source,"Открыть афишу")}</div>
       ${act(ext(S.CHANNEL,"Все публикации","btn"),link("schedule","Расписание"))}`]
  };
  const [title,caption,photo,alt,content]=copy[route];
  return `<article class="editorial" data-section="${route}"><div class="shot"><img src="media/${photo}.webp" alt="${alt}"></div>
    <div class="wrap"><div class="editor-copy">${link("home","На главную")}<div class="kicker">${caption}</div><h1>${title}</h1>${content}</div></div></article>`;
}

// Server announcements contain only the fields displayed in the public list.
async function postArrival(date,player,action="save"){
  if(!served)return;
  const {id,nick,arrive}=player;
  let response;
  try{
    response=await fetch("/api/arrivals",{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({date,id,nick,arrive,action}),signal:AbortSignal.timeout(7000)});
  }catch{throw new Error("Сервер не ответил. Проверьте соединение и повторите попытку.")}
  const result=await response.json();
  if(!response.ok)throw new Error(result.error||"Проверьте данные записи.");
  remote=result;
}
function roster(e){
  const merged=new Map();
  for(const p of night(e).players){
    if(!["pending","cancelled","left"].includes(p.state))merged.set(p.nick.toLowerCase(),p);
  }
  for(const p of remote)if(p.date===e.date)merged.set(p.nick.toLowerCase(),p);
  return Array.from(merged.values()).reverse();
}
function arrivalTime(p){return p.arrive+(S.minute(p.arrive)>=1440?" (+1)":"")}
function advance(first=false){
  if(!eveningDate||home.hidden)return;
  const e=S.event(eveningDate),items=roster(e);
  const target=$("#ticker");
  if(!target)return;
  if(first)offset=0;
  else offset=(offset+1)%Math.max(1,items.length);
  const p=items[offset];
  target.innerHTML=p?`<b>${esc(p.nick)}</b><span>к ${arrivalTime(p)}</span>`:"Пока нет записей";
  if(!motionOff()&&window.gsap)gsap.fromTo(target,{y:9,opacity:.35},{y:0,opacity:1,duration:.55,ease:"power3.out",overwrite:true});
}
function showNames(date=eveningDate){
  const e=S.event(date);
  dialog("Список игроков",`<p>${S.short(e.date)} · Планируемый приезд по Москве. Данные тестовые. «+1» означает следующий день.</p><div id="roster-list" data-date="${e.date}"></div>${act(bookLink(e))}`);
  fillNames();
}
function fillNames(){
  if(!pop.open||!$("#roster-list"))return;
  const items=roster(S.event($("#roster-list").dataset.date)).sort((a,b)=>S.minute(a.arrive)-S.minute(b.arrive));
  $("#roster-list").innerHTML=items.map(p=>pair(esc(p.nick),arrivalTime(p))).join("")||"Пока нет записей";
}
function drawFeature(e){
  eveningDate=e.date;
  $("#book-now").innerHTML=bookLink(e,"Записаться");
  $("#featured").innerHTML=`<div class="wrap bar">
    <a class="detail" href="#evening/${e.date}">${ico("date")}<span><small>Ближайшая игра</small><strong>${S.short(e.date)} · ${e.start}</strong></span></a>
    <a class="detail" href="${S.MAP}" target="_blank" rel="noopener noreferrer">${ico("pin")}<span><small>${S.AREA}</small><strong>${S.ADDRESS}</strong></span></a>
    <div class="detail price-tag">${ico("cards")}<span><small>За вечер</small><strong>${S.money(e.price)}</strong></span></div>
    <button class="detail rolling" type="button" aria-label="Открыть список игроков и время приезда" aria-haspopup="dialog">
      <span class="beacon"></span><span><small id="headcount"></small><strong id="ticker" aria-live="off"></strong></span>${ico("next")}
    </button>
  </div>`;
  $(".rolling").onclick=()=>showNames();
  syncFeed();
}
function syncFeed(){
  for(const el of $$("[data-count]"))el.textContent=nowCount(S.event(el.dataset.count));
  if(!eveningDate||home.hidden)return;
  const e=S.event(eveningDate);
  $("#headcount").textContent=`В списке · ${roster(e).length} · ${served&&!online?"Нет связи":"Демо"}`;
  $(".rolling").classList.toggle("offline",served&&!online);
  advance(true);
  fillNames();
}

function frame(n){
  const all=$$(".exposure img");
  currentFrame=(n+all.length)%all.length;
  all.forEach((img,i)=>{
    img.classList.toggle("current",currentFrame===i);
    img.setAttribute("aria-hidden",String(currentFrame!==i));
  });
  $("#frame-num").textContent=S.pad(currentFrame+1);
  $(".sequence i").style.setProperty("--part",((currentFrame+1)/all.length)*100+"%");
}
function playback(){
  document.body.classList.toggle("paused",paused);
  $(".still").setAttribute("aria-pressed",String(paused));
  $(".still").setAttribute("aria-label",paused?"Продолжить анимацию":"Остановить анимацию");
  if(window.gsap){
    if(paused)gsap.getTweensOf(".bill > *, #ticker").forEach(tween=>tween.progress(1));
    gsap.globalTimeline.paused(paused);
  }
}
function setupLobby(){
  setupDeck();
  $(".previous").onclick=()=>frame(currentFrame-1);
  $(".following").onclick=()=>frame(currentFrame+1);
  $(".still").onclick=()=>{paused=!paused;playback()};
  reduced.addEventListener("change",()=>{paused=reduced.matches;playback()});
  playback();
  if(!motionOff()&&window.gsap){
    const bill=$$(".bill > *");
    gsap.from(bill,{y:18,opacity:.25,stagger:.09,duration:.85,ease:"power3.out",clearProps:"transform,opacity"});
    const motes=Array.from({length:44},()=>$(".dust").appendChild(document.createElement("i")));
    motes.forEach(m=>{
      gsap.set(m,{left:Math.random()*100+"%",top:12+Math.random()*88+"%",scale:.45+1.4*Math.random()});
      gsap.fromTo(m,{opacity:0,y:0},{keyframes:{opacity:[0,.58,.22,0],x:[0,28,21,51],y:[0,-47,-93,-150]},duration:8+Math.random()*10,delay:-Math.random()*8,repeat:-1,ease:"none"});
    });
  }
  setInterval(()=>{if(!paused&&!document.hidden&&!home.hidden&&!pop.open&&!$(".rolling").matches(":hover,:focus-visible"))advance()},4000);
  setInterval(()=>{
    if(document.hidden||home.hidden||pop.open)return;
    const games=S.nextGames();
    if(eveningDate!==(games.find(e=>st(e)==="open")||games[0]).date)fillHome();
  },30000);
  if(served){
    // Hidden tabs must not exhaust the browser's per-host HTTP connection limit.
    let stream;
    const disconnect=()=>{stream?.close();stream=null};
    const updateStream=()=>{
      if(document.hidden)return disconnect();
      if(stream)return;
      stream=new EventSource("/api/arrivals");
      stream.onmessage=event=>{
        online=true;
        remote=JSON.parse(event.data);
        syncFeed();
      };
      stream.onerror=()=>{online=false;syncFeed()};
    };
    document.addEventListener("visibilitychange",updateStream);
    window.addEventListener("pagehide",disconnect);
    window.addEventListener("pageshow",updateStream);
    updateStream();
  }
}

function setupDeck(){
  const deck=$(".deck"), controls=$$(".turns button");
  const roles=[
    ["citizen","Мирный житель","Красные · 6 игроков","Ночью вы спите. Днём сравнивайте речи и голоса игроков. Кто сменил версию после голосования? Задавайте вопросы и помогите городу найти всех троих чёрных."],
    ["sheriff","Шериф","Красные · 1 игрок","Каждую ночь вы проверяете одного игрока и узнаёте его цвет. Днём решите, когда раскрыться и кому доверить проверки. Ваша цель — вывести из игры всех чёрных."],
    ["don","Дон","Чёрные · 1 игрок","В первую ночь согласуйте с мафией порядок выстрелов. Затем каждую ночь вы можете узнать, Шериф ли выбранный игрок. Днём защищайте команду, не выдавая себя."],
    ["mafia","Мафия","Чёрные · 2 игрока","В первую ночь вы узнаёте союзников и договариваетесь с Доном о целях. Для успешного выстрела все чёрные должны выбрать одного игрока. Сравняйтесь числом с красными, чтобы победить."]
  ];
  const cards=roles.map(([id,title,team,copy],i)=>{
    const card=document.createElement("button");
    card.type="button";
    card.className="role-card "+id;
    card.dataset.place=i;
    card.innerHTML=`<span class="role-face"><span class="portrait"></span><span class="role-caption"><small>${team}</small><strong>${title}</strong></span></span>
      <span class="role-back"><small>${team}</small><strong>${title}</strong><span>${copy}</span><em>Вернуть карту</em></span>`;
    card.onclick=()=>{
      if(dragged)return;
      const open=card.getAttribute("aria-expanded")!=="true";
      const pos=Number(card.dataset.place);
      if(pos===0||pos===3||(pos===2&&matchMedia("(max-width:700px)").matches))rotate(pos===0?-1:1);
      cards.forEach((c,j)=>flip(j,c===card&&open));
    };
    deck.append(card);
    return card;
  });
  function flip(i,open){
    const c=cards[i], [,title,team,copy]=roles[i];
    c.setAttribute("aria-expanded",String(open));
    c.setAttribute("aria-label",open?`${title}. ${team}. ${copy} Вернуть карту`:`${title}. ${team}. Перевернуть карту`);
  }
  cards.forEach((_,i)=>flip(i,false));
  new ResizeObserver(([entry])=>{
    if(entry.contentRect.width)deck.style.setProperty("--fit",entry.contentRect.width/256);
  }).observe(cards[0]);
  function rotate(step){
    cards.forEach((c,i)=>{
      flip(i,false);
      const next=Number(c.dataset.place)-step;
      c.classList.toggle("behind",next<0||next>3);
      c.dataset.place=(next+4)%4;
    });
  }
  controls.forEach((b,i)=>b.onclick=()=>rotate(i?1:-1));
  $(".role-table").addEventListener("keydown",ev=>{
    if(ev.key==="Escape")cards.forEach((_,i)=>flip(i,false));
    if(["ArrowLeft","ArrowRight"].includes(ev.key)){
      ev.preventDefault();
      const direction=ev.key==="ArrowLeft"?-1:1;
      rotate(direction);
      if(deck.contains(ev.target))cards.find(c=>Number(c.dataset.place)===(direction===1?2:1)).focus({preventScroll:true});
    }
  });
  let start=null,dragged=false;
  deck.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    start=e.clientX;dragged=false;
  };
  deck.onpointermove=e=>{
    if(start===null||!e.isPrimary)return;
    if(Math.abs(e.clientX-start)>12)deck.setPointerCapture(e.pointerId);
  };
  deck.onpointerup=e=>{
    if(start===null||!e.isPrimary)return;
    const dx=e.clientX-start;
    start=null;
    if(Math.abs(dx)>38){
      dragged=true;rotate(dx<0?1:-1);
      setTimeout(()=>{dragged=false},0);
    }
  };
  deck.onpointercancel=()=>{start=null};
  let lastWheel=0;
  deck.addEventListener("wheel",e=>{
    if(Math.abs(e.deltaX)<=Math.abs(e.deltaY)||e.ctrlKey)return;
    e.preventDefault();
    if(performance.now()-lastWheel>350)rotate(Math.sign(e.deltaX));
    lastWheel=performance.now();
  },{passive:false});
}
