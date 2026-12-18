
"use strict";
const clubLinks=(items,current)=>`<nav class="tabs">${items.map(([dest,txt])=>`<a href="#${dest}" ${dest===current?'aria-current="page"':""}>${txt}</a>`).join("")}</nav>`;
function playerMenu(current){
  return clubLinks([["player","Мой вечер"],["results","Результаты"],["tourney","Турниры"],["lessons","Обучение"],["visits","Все визиты"]],current);
}
function profileHeading(title,current){
  return `${playerMenu(current)}${lightTitle("Кабинет игрока · Демо",title)}`;
}
function playerPage(){
  const v=activeVisits()[0];
  const profile=data.profile;
  const name=v?.p.nick||profile?.nick||"Вега";
  const actions=act(link("schedule","Выбрать вечер","btn"),link("visits","Все визиты","outline"));
  const head=profileHeading("Мой вечер","player");
  let body;
  if(!v){
    body=`<p>${esc(name)}, сейчас у Вас нет активной записи. Выберите удобный вечер, чтобы увидеть время визита и статус места за столом.</p>${actions}
    <hr><h3>Пример профиля</h3><div class="stats"><div><b>20</b>игр</div><div><b>12</b>побед</div><div><b>60 %</b>доля побед</div></div>${link("results","Все результаты")}`;
  }else{
    const {p,n,e}=v;
    body=`<p>${esc(name)} · ${S.short(e.date)} · ${e.type}. Планируете остаться до ${S.timeFor(e,p.leave)}.</p>
    <div class="meta">${pair("Статус",S.statusText[p.state])}${pair("Место",seatLabel(n,p))}${pair("Игр за вечер",p.games)}${pair("Оплата",S.payLabel(p))}</div>
    ${p.state==="booked"?"<p>Назовите ник администратору. Отсчёт ожидания начнётся, когда он отметит Ваш приезд.</p>":""}
    ${p.state==="break"?"<p>После перерыва время ожидания начнётся заново.</p>":""}
    ${S.owes(p)?notice("Перед следующей игрой требуется подтверждение оплаты."):""}
    ${act(link("visit/"+p.id,"Мой визит","btn"),visitActions(p),!S.paid(p)&&p.state!=="pending"?link("pay/"+p.id,"Перейти к оплате"):"")}`;
  }
  return article(`${head}${body}`,`<div class="profile-card" role="img" aria-label="Бордовая клубная карта ShowTime"></div><h3>Приглашение капитана</h3><p>Капитанский стол · Серия 04</p>${link("tourney","Открыть приглашение")}<hr>${link("account","Сменить роль")}`);
}
const trail=[
 ["16 декабря","Игровой вечер","Мирный",true],["16 декабря","Игровой вечер","Дон",false],["16 декабря","Игровой вечер","Мирный",true],
 ["12 декабря","Миникап · Игра 5","Мафия",false],["12 декабря","Миникап · Игра 4","Шериф",true],["12 декабря","Миникап · Игра 3","Мирный",true],["12 декабря","Миникап · Игра 2","Мирный",false],["12 декабря","Миникап · Игра 1","Мирный",true],
 ["9 декабря","Игровой вечер","Мафия",true],["9 декабря","Игровой вечер","Мирный",false],["9 декабря","Игровой вечер","Мирный",true],
 ["4 декабря","Игровой вечер","Шериф",true],["4 декабря","Игровой вечер","Дон",false],["4 декабря","Игровой вечер","Мирный",false],
 ["28 ноября","Миникап · Игра 5","Мирный",true],["28 ноября","Миникап · Игра 4","Мафия",false],["28 ноября","Миникап · Игра 3","Мирный",true],["28 ноября","Миникап · Игра 2","Мирный",false],["28 ноября","Миникап · Игра 1","Шериф",true],["25 ноября","Игровой вечер","Мафия",true]
];
function stat(value,text){return `<div><b>${value}</b>${text}</div>`}
function table(headers,rows,cl=""){
  return `<div class="table-wrap ${cl}"><table><thead><tr>${headers.map(h=>`<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${rows.map(cols=>`<tr>${cols.map((c,i)=>`<td data-label="${esc(headers[i])}">${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}
function resultsPage(filter){
  const options=[["all","Все игры"],["red","Красные"],["black","Чёрные"],["cup","Турниры"]];
  if(!options.some(([k])=>k===filter))filter="all";
  const list=trail.filter(([,mode,role])=>{
    const red=["Мирный","Шериф"].includes(role);
    return filter==="red"?red:filter==="black"?!red:filter==="cup"?mode.includes("Миникап"):true;
  });
  const won=list.filter(row=>row[3]).length;
  return article(`${profileHeading("Результаты","results")}<p>Пример статистики игрока Вега за 25 ноября – 16 декабря 2026 года. Результаты не связаны с Вашими визитами.</p>
    ${clubLinks(options.map(([key,label])=>["results/"+key,label]),"results/"+filter)}
    <div class="stats">${stat(list.length,"игр")}${stat(won,"побед")}${stat(Math.round(100*won/list.length)+" %","доля побед")}</div>
    ${table(["Дата","Событие","Роль","Итог"],list.map(([when,mode,role,won])=>[when,mode,`<span class="${["Мафия","Дон"].includes(role)?"":"redrole"}">${role}</span>`,won?"Победа":"Поражение"]))}`,
    `${eye("Статистика · Демо")}<h2>1&nbsp;534 Elo</h2><p>Elo отражает изменение силы игрока с учётом соперников. Здесь показано примерное значение, а не рейтинг РФМ.</p><hr><h3>Турниры</h3><p>Два миникапа, по пять игр каждый.</p>${link("tourney","Итоговые места")}`);
}
const agreed=()=>["Маяк","Соната","Пик","Искра","Север","Апрель","Дым","Туман","Комета","Штиль",...(data.invite==="yes"?["Вега"]:[])];
function tourneyPage(){
  const confirmed=data.finalists.length>0;
  const message=confirmed?(data.finalists.includes("Вега")?"Организатор включил Вас в состав.":"Организатор утвердил состав без Вас."):data.invite==="yes"?"Вы согласились. Состав пока не утверждён.":data.invite==="no"?"Вы отказались. Санкций за отказ нет.":"Вега, капитан приглашает Вас за стол.";
  return article(`${profileHeading("Мои турниры","tourney")}
    <h3>Капитанский стол</h3><p>Серия 04</p><p>${message}</p>
    ${!confirmed?act(data.invite!=="yes"?btn("invite","Принять приглашение","btn","yes"):"",data.invite!=="no"?btn("invite","Отказаться без санкций","outline","no"):""):""}
    ${notice("Демонстрационное приглашение. Согласие и место в составе подтверждаются отдельно.")}
    <hr><h3>Итоги турниров</h3>${table(["Дата","Турнир","Игр","Баллы","Место"],[["12 декабря","Миникап",5,"3,40","3 из 10"],["28 ноября","Миникап",5,"2,70","5 из 10"]])}`,
    `${eye("Один стол")}<h2>10 игроков</h2><p>Капитан приглашает девять участников. Каждый играет пять игр.</p>${link("cup","Порядок отбора")}`);
}
function adminURL(page,date){return "admin/"+page+"/"+date}
function adminNight(){
  const [,page,id]=path();
  const e=S.event(id||"")||activeVisits()[0]?.e||S.nextGames()[0];
  return {e,n:night(e),page:page||"shift"};
}
function operation(k,label,code,cl="textlink"){
  return btn("member",label,cl,k,`data-op="${code}"`);
}
function attendControl(p){
  if(p.state==="pending")return operation(p.id,"Дать ответ","confirm","outline sm");
  if(p.state==="booked")return operation(p.id,"Отметить приезд","arrive","outline sm");
  if(p.state==="waiting")return operation(p.id,"Перерыв","break");
  if(p.state==="break")return operation(p.id,"Вернуть","return");
  return S.statusText[p.state];
}
function phasePage(e,n){
  const list=n.players.filter(p=>p.state!=="cancelled").sort((a,b)=>Number(!!b.guest)-Number(!!a.guest));
  const here=list.filter(p=>p.arrived&&p.state!=="left");
  return `<div class="heading-row"><h2>Вечер клуба</h2>${btn("new-guest",ico("plus")+" Добавить игрока","outline")}</div>
    <div class="stats">${stat(S.counts(n),"записаны")}${stat(here.length,"в клубе")}${stat(S.queue(n).length,"ожидают")}${stat(here.filter(S.owes).length,"нужна оплата")}</div>
    ${table(["Игрок","Приезд","До","Состояние","Действие"],list.map(p=>[`${esc(p.nick)}${p.guest?`<span class="sub">${link("visit/"+p.id,"Мой визит")}</span>`:""}`,p.arrive,p.leave,S.statusText[p.state]+(p.arrived?`<span class="sub">Отметка ${S.clock(p.arrived)}</span>`:""),attendControl(p)]))}
    ${act(link(adminURL("queue",e.date),"К очереди","btn"),link(adminURL("money",e.date),"Сверить оплату","outline"))}`;
}
function queuePage(e,n,compose=false){
  if(n.game)return activeGame(e,n);
  const waiting=S.queue(n);
  const lineup=S.team(n).map(p=>p.id);
  const off=n.players.filter(p=>p.state==="break");
  const missing=waiting.filter(p=>S.owes(p));
  return `<div class="heading-row"><h2>${compose?"Состав стола":"Очередь"}</h2><span class="small">Стол 1 · Игра ${n.round+1}</span></div>
    <p>Сначала учитываем время ожидания, при равенстве играют те, у кого меньше игр. Вы можете изменить предложенный состав.</p>
    <form id="selection" data-date="${e.date}">
    ${table(["Игрок","Ждёт","Игр","Оплата","До","Действие"],waiting.map(p=>[
      `<label class="option"><input type="checkbox" name="member" value="${p.id}" ${lineup.includes(p.id)?"checked":""} ${S.allowed(p)?"":"disabled"}>${esc(p.nick)}</label>`,
      `<span data-timer="${p.waitAt}">${S.timer(p.waitAt)}</span>`,p.games,S.owes(p)?link(adminURL("money",e.date),"Нужна оплата"):S.payLabel(p),p.leave,attendControl(p)
    ]),"queue-table")}
    <div class="selection-foot"><strong id="pick-count">Выбрано ${lineup.length} из 10</strong><button class="btn" type="submit" ${lineup.length!==10?"disabled":""}>Проверить состав</button></div></form>
    ${off.length?`<h3>На перерыве</h3>${off.map(p=>`<div class="pair"><span>${esc(p.nick)}</span>${attendControl(p)}</div>`).join("")}`:""}
    ${missing.length?notice(`К следующей игре без оплаты не допущены: ${missing.map(p=>esc(p.nick)).join(", ")}.`):""}
    ${act(link(adminURL("shift",e.date),"Отметить прибытие"),link(adminURL("money",e.date),"Сверить оплаты"))}`;
}
function activeGame(e,n){
  const g=n.game,live=g.step==="playing";
  const current=g.ids.map(id=>n.players.find(p=>p.id===id));
  return `<div class="heading-row"><h2>Стол 1</h2><span>Игра ${n.round+1}</span>${live?`<strong>В игре · <span data-timer="${g.began}">${S.timer(g.began)}</span></strong>`:check("Состав утверждён")}</div>
    <p>${live?"Игра запущена. При отмене вернутся прежние счётчики и время ожидания.":"Проверьте, что все игроки на местах и ведущий готов начать игру."}</p>
    ${table(["Место","Игрок","Игр за вечер","Оплата"],current.map((p,i)=>[i+1,esc(p.nick),p.games,S.payLabel(p)]))}
    ${act(btn("match",live?"Завершить игру":"Начать игру","btn",live?"stop":"start"),btn("match",live?"Отменить игру":"Исправить состав","outline","undo"))}
    <hr><h3>В ожидании</h3><p>${S.queue(n).map(p=>esc(p.nick)).join(", ")||"Никого нет"}</p>`;
}
function payments(e,n){
  const visible=n.players.filter(p=>!["pending","cancelled"].includes(p.state)).sort((a,b)=>Number(!!b.guest)-Number(!!a.guest)||Number(S.owes(b))-Number(S.owes(a)));
  return `<h2>Сверка оплат</h2><p>Отметки тестовые. Перед второй игрой подтвердите получение оплаты. Первая игра доступна без предварительного платежа.</p>
    ${table(["Игрок","Игр","Статус","Сумма","Действие"],visible.map(p=>[esc(p.nick),p.games,p.manual?"Подтверждена вручную":S.payLabel(p),S.money(p.pay==="free"?0:e.price-p.spent),S.paid(p)?"Сверено":p.pay==="pending"&&p.guest?link("pay/"+p.id,"Проверить"):operation(p.id,"Подтвердить","manual","outline sm")]))}
    ${act(link(adminURL("queue",e.date),"К очереди","btn"))}`;
}
function tournamentAdmin(){
  const selected=data.finalists.length===9,players=agreed();
  return `<h2>Капитанский стол</h2><p>Серия 04</p>
    <p>Капитан уже в составе. Организатор выбирает девять игроков из тех, кто принял приглашение. Включение турнира в сетку подтверждается отдельно.</p>
    <div class="stats">${stat(12,"приглашены")}${stat(players.length,"согласились")}${stat(data.invite==="no"?2:1,"отказались")}${stat(data.invite==="new"?1:0,"ждём ответа")}</div>
    ${selected?`${check("Состав утверждён")}<p>Капитан: Ветер. Игроки: ${data.finalists.map(esc).join(", ")}.</p>${act(btn("edit-cup","Пересмотреть состав","outline"))}`:`
     <form id="confirmCup"><div class="cup-list">${players.map((name,i)=>`<label class="option"><input type="checkbox" name="cup" value="${name}" ${i<9?"checked":""}>${name}</label>`).join("")}</div>
      <div class="selection-foot"><span id="cup-count">Выбрано 9 из 9</span><button type="submit" class="btn">Утвердить состав</button></div></form>`}
    ${act(data.captainGrid?check("Турнир в сетке"):btn("grid","Включить в сетку","outline"),link("tourney","Приглашение игрока Вега"))}`;
}
function adminPage(section,id){
  const {e,n,page}=adminNight();
  const options=S.nextGames();
  if(!options.find(o=>o.date===e.date))options.unshift(e);
  const items=[["shift","Вечер"],["queue","Очередь"],["table","Стол"],["money","Оплаты"],["cup","Турниры"]].map(([key,title])=>[adminURL(key,e.date),title]);
  const tabs=clubLinks(items,adminURL(page,e.date));
  const body=page==="queue"||page==="table"?queuePage(e,n,page==="table"):page==="money"?payments(e,n):page==="cup"?tournamentAdmin():phasePage(e,n);
  return `<article class="wrap dashboard">
    <div class="heading-row"><div>${eye("Администратор · Тестовая смена")}<h1>Управление вечером</h1></div>
    <div class="flex"><label>Игровой вечер<select id="change-night">${options.map(o=>`<option value="${o.date}" ${e.date===o.date?"selected":""}>${S.short(o.date)} · ${o.start}</option>`).join("")}</select></label>
    <label>Статус записи<select id="night-status">${Object.entries(S.labels).map(([v,label])=>`<option value="${v}" ${n.state===v?"selected":""}>${label}</option>`).join("")}</select></label></div></div>
    ${tabs}${body}${act(link("player","Кабинет игрока"),link("demo","Настройки демо"),link("home","Сайт клуба"))}</article>`;
}
function adminRefresh(){
  $$("[data-timer]").forEach(t=>{t.textContent=S.timer(+t.dataset.timer)});
}
function mutateNight(fn){
  const {e}=adminNight();
  update(d=>fn(night(e,d),e,d));
}
async function clubAction(el){
  const {do:a,key:k,op}=el.dataset;
  if(a==="invite"){update(d=>{if(!d.finalists.length)d.invite=k});render(false);return}
  if(path()[0]!=="admin")return;
  const {e,n}=adminNight();
  switch(a){
   case "member":{
    const p=n.players.find(p=>p.id===k);
    if(!p)throw new Error("Запись не найдена.");
    const confirmOp=op==="manual"?"Подтвердить оплату?":op==="arrive"?"Отметить прибытие?":null;
    if(confirmOp){dialog(confirmOp,`<p>${esc(p.nick)} · ${S.short(e.date)} · ${op==="manual"?S.money(e.price)+" · Демо":"План: "+p.arrive+"–"+p.leave}</p><p>${op==="manual"?"Платёж будет отмечен вручную, без списания денег.":"Кнопка запустит таймер ожидания."}</p>${act(btn("confirm-member","Подтвердить","btn",k,`data-op="${op}"`),btn("close","Отмена","outline"))}`);return}
   }
   case "confirm-member":
    if(op==="confirm")await postArrival(e.date,n.players.find(p=>p.id===k));
    mutateNight(night=>S.change(night.players.find(p=>p.id===k),op));render(false);an("Состояние игрока обновлено");break;
   case "new-guest":
    dialog("Добавить игрока",`<form id="newGuest" data-date="${e.date}"><div class="form-grid"><label>Игровой ник<input name="nick" required maxlength="24"></label><label>Имя<input name="name" required maxlength="40"></label>${timeFields(e)}</div>
       <p>Только демозапись. Прибытие отмечается отдельно.</p>${act('<button class="btn" type="submit">Добавить в список</button>')}</form>`);fillHint($("#newGuest"));break;
   case "match":
    if(k==="undo"&&n.game?.step==="playing"){dialog("Отменить игру?",`<p>Счётчик игр и время ожидания у каждого участника вернутся к прежним значениям.</p>${act(btn("undo","Да, отменить"),btn("close","Продолжить игру","outline"))}`);return}
    mutateNight(n=>S.match(n,k));render();break;
   case "undo":mutateNight(n=>S.match(n,"undo"));render();break;
   case "grid":update(d=>d.captainGrid=true);render(false);break;
   case "edit-cup":update(d=>d.finalists=[]);render(false);break;
  }
}
function clubChange(t){
  if(path()[0]!=="admin")return;
  if(t.id==="change-night"){go(adminURL(adminNight().page,t.value));return}
  if(t.id==="night-status"){
    if(!Object.hasOwn(S.labels,t.value))return;
    if(t.value==="cancelled"&&adminNight().n.game){t.value=adminNight().n.state;throw new Error("Сначала завершите игру или отмените состав.")}
    mutateNight(n=>n.state=t.value);an("Статус вечера обновлён");return;
  }
  if(t.name==="member"||t.name==="cup"){
    const size=new FormData(t.form).getAll(t.name).length;
    const total=t.name==="member"?10:9;
    $(total===10?"#pick-count":"#cup-count").textContent=`Выбрано ${size} из ${total}`;
    t.form.querySelector("[type=submit]").disabled=size!==total;
  }
}
async function submitClub(form,vals){
  if(path()[0]!=="admin")return;
  const {e,n}=adminNight();
  if(form.id==="selection"){
    const ids=new FormData(form).getAll("member");
    if(ids.length!==10)throw new Error("Выберите десять игроков.");
    const names=ids.map(id=>n.players.find(p=>p.id===id));
    dialog("Состав стола",`<p>Порядок рассадки можно изменить: укажите номер места рядом с ником. Ведущий между местами 10 и 1.</p>
      <form id="approve"><div class="seats">${names.map((p,i)=>`<label>${esc(p.nick)}<select name="${p.id}" class="seat">${names.map((x,j)=>`<option value="${j}" ${j===i?"selected":""}>${j+1}</option>`).join("")}</select></label>`).join("")}</div>${act('<button type="submit" class="btn">Утвердить состав</button>',btn("close","Изменить состав","outline"))}</form>`);
  }else if(form.id==="approve"){
    const order=Object.entries(vals).sort((a,b)=>+a[1]-Number(b[1]));
    if(new Set(Object.values(vals)).size!==10)throw new Error("У каждого игрока должен быть свой номер места.");
    mutateNight(n=>S.assign(n,order.map(pair=>pair[0])));render();
  }else if(form.id==="newGuest"){
    const nick=vals.nick.trim(),name=vals.name.trim(),err=S.checkTime(e,vals.arrive,vals.leave);
    if(!nick||!name||err)throw new Error(err?.[1]||"Укажите ник и имя игрока.");
    if(n.players.some(p=>p.state!=="cancelled"&&p.nick.toLowerCase()===nick.toLowerCase()))throw new Error("Этот ник уже есть в списке.");
    if(S.status(e,n)!=="open")throw new Error("Сначала откройте запись.");
    const id=form.dataset.requestId??=randomID();
    await postArrival(e.date,{...vals,id,nick},"add");
    update(d=>night(e,d).players.push({...vals,id,nick,name,state:"booked",games:0,pay:"none",spent:0,bonus:0,arrived:null,waitAt:null}));
    render();
  }else if(form.id==="confirmCup"){
    const selected=new FormData(form).getAll("cup");
    if(selected.length!==9||new Set(selected).size!==9||selected.some(v=>!agreed().includes(v)))throw new Error("Нужны девять согласившихся участников.");
    update(d=>d.finalists=selected);render(false);
  }
}
setInterval(()=>{if(path()[0]==="admin")adminRefresh()},1000);
setupLobby();
render();
