
"use strict";
const S=globalThis.ShowTime;
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const served=document.documentElement.hasAttribute("data-server");
const KEY=served?"showtime_local_v2":"showtime_moscow_demo_01", view=$("#view"), home=$("#home"), pop=$("#dialog");
const source="https://t.me/mafshow/8919";
const esc=s=>String(s??"").replace(/[&<>"']/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[x]));
const ico=name=>`<svg class="icon" aria-hidden="true"><use href="#${name}"/></svg>`;
const ext=(url,name,cl="textlink")=>`<a class="${cl}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${name}</a>`;
const link=(url,txt,cl="textlink")=>`<a class="${cl}" href="#${esc(url)}">${txt}</a>`;
const btn=(action,txt,cl="btn",key="",extra="")=>`<button type="button" class="${cl}" data-do="${esc(action)}" data-key="${esc(key)}" ${extra}>${txt}</button>`;
const act=(...html)=>`<div class="actions">${html.join("")}</div>`;
const eye=txt=>`<div class="eyebrow">${txt}</div>`;
const pair=(label,value)=>`<div class="pair"><span>${label}</span><strong>${value}</strong></div>`;
const notice=txt=>`<div class="notice">${ico("info")}<div>${txt}</div></div>`;
const check=txt=>`<div class="positive"><i>${ico("ok")}</i><span>${txt}</span></div>`;
const lightTitle=(above,title,desc="")=>`${eye(above)}<h1>${title}</h1>${desc?`<p class="lead">${desc}</p>`:""}`;
const article=(content,aside="",cl="")=>`<article class="wrap page ${cl}"><div class="primary">${content}</div>${aside?`<aside class="aside">${aside}</aside>`:""}</article>`;
const an=(txt)=>{$("#announce").textContent=txt;};
const randomID=()=>crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint32Array(4)),x=>x.toString(16)).join("");
let data, volatile=false, draft=null, focusReturn=null;
function warnStorage(){
  $("#alert").textContent="Хранилище браузера недоступно. Демоизменения действуют до перезагрузки страницы.";
}
function readData(){
  try{
    const parsed=JSON.parse(localStorage.getItem(KEY)||"null");
    if(parsed?.version===1&&parsed.nights)return parsed;
  }catch{volatile=true;warnStorage()}
  return structuredClone(S.initial);
}
data=readData();
function save(){
  if(volatile)return;
  try{localStorage.setItem(KEY,JSON.stringify(data))}
  catch{volatile=true;warnStorage()}
}
function update(fn){
  if(!volatile)data=readData();
  const next=structuredClone(data);
  fn(next);
  data=next;save();
}
function night(e,d=data){return d.nights[e.date]??=S.seed(e)}
function own(n){return n.players.find(p=>p.guest&&p.state!=="cancelled")}
function allVisits(){
  return Object.entries(data.nights).flatMap(([date,n])=>n.players.filter(p=>p.guest).map(p=>({e:S.event(date),p,n})))
    .sort((a,b)=>a.e.date.localeCompare(b.e.date)||b.p.created-a.p.created);
}
function getVisit(id){return allVisits().find(v=>v.p.id===id)}
const expired=e=>S.stamp(e.date,e.end)<=Date.now();
const archived=e=>expired(e)||st(e)==="cancelled";
function activeVisits(){return allVisits().filter(v=>!["left","cancelled"].includes(v.p.state)&&!archived(v.e))}
function mutateVisit(id,fn){
  const v=getVisit(id);
  if(!v)throw new Error("На этом устройстве визит не найден.");
  update(d=>{const n=night(v.e,d),p=n.players.find(p=>p.id===id);if(expired(v.e)||n.state==="cancelled")throw new Error("Вечер завершён или отменён.");if(!p)throw new Error("Эта запись изменилась в другой вкладке.");fn(p,n,d);});
}
function changeVisit(id,action){mutateVisit(id,p=>S.change(p,action))}
function dialog(title,content){
  if(!pop.open)focusReturn=document.activeElement;
  $(".dialog-content").innerHTML=`<h2 id="dialog-title">${title}</h2>${content}`;
  if(!pop.open)pop.showModal();
  pop.scrollTop=0;
}
function closeDialog(){if(pop.open)pop.close()}
pop.addEventListener("close",()=>{if(focusReturn?.isConnected)focusReturn.focus({preventScroll:true});focusReturn=null});
pop.addEventListener("click",ev=>{if(ev.target!==pop)return;const r=pop.getBoundingClientRect();if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)pop.close()});
function errorBox(e){dialog("Ошибка",`<p>${esc(e.message||"Проверьте данные и повторите попытку.")}</p>${act(btn("close","Понятно"))}`)}
const st=e=>S.status(e,night(e));
const nowCount=e=>S.countText(roster(e).length);
function bookLink(e,label="Записаться",cl="btn"){
  const p=own(night(e));
  if(p)return link("visit/"+p.id,"Мой визит",cl);
  if(st(e)!=="open")return link("evening/"+e.date,S.labels[st(e)],"outline");
  return link("experience/"+e.date,label,cl);
}
const help=()=>`<div class="helper"><h3>Как добраться</h3><p>${S.CLUB} · ${S.AREA}<br>Москва, ${S.ADDRESS}</p>
  <div class="map-note" aria-label="Ориентиры, не карта проезда">
   <div><i>М</i><b>Профсоюзная</b></div><div><i>${ico("pin")}</i><b>Нахимовский пр-т, 35к2</b></div><small>Ориентиры · схема условная</small>
  </div>
  ${ext(S.MAP,"Маршрут в Яндекс Картах")}
  <p>Попросите проводить Вас к администратору ShowTime. Назовите свой игровой ник.</p><hr>
  <h3>Дежурный администратор</h3><p>Контакт смены пока не указан. Для связи с клубом откройте официальный бот.</p>${ext(S.BOT,"Бот ShowTime в Telegram")}</div>`;
const terms=`Первую игру можно начать до оплаты. Перед второй игрой нужна подтверждённая оплата.`;
function info(e,showAction=false){
  return `${eye("Игровой вечер · Демо")}<h2>${S.short(e.date)}</h2><p>${S.weekday(e.date)} · ${e.start}–${e.end}<br><span class="small">До ${e.end} следующего дня · МСК</span></p>
  <hr><div class="info-row">${ico("people")}<span>В списке: <span data-count="${e.date}">${nowCount(e)}</span></span></div>
  <div class="info-row">${ico("pin")}<span>${S.CLUB} · ${S.AREA}<br>Москва, ${S.ADDRESS}</span></div>
  <div class="cost">${S.money(e.price)} <small>за вечер</small></div>
  <p class="small">${terms}</p>${showAction?act(bookLink(e)):""}`;
}
function row(e){
  return `<div class="event-row">
    <div><h3>${link("evening/"+e.date,S.short(e.date),"")}</h3><span class="small">${S.weekday(e.date)} · ${e.start}</span></div>
    <div><strong>${e.type}</strong><span class="small">${S.CLUB} · ${S.AREA}</span></div>
    <div><button type="button" class="roster-link" data-do="names" data-key="${e.date}" aria-haspopup="dialog"><span data-count="${e.date}">${nowCount(e)}</span></button><span class="small">До ${e.end} ${S.short(S.shift(e.date,1))}</span></div>
    <div class="amount">${S.money(e.price)}</div>
    ${bookLink(e,"Выбрать","outline")}
  </div>`;
}
function fillHome(){
  const games=S.nextGames();
  games.forEach(e=>night(e));save();
  const nearest=games.find(e=>st(e)==="open")||games[0];
  drawFeature(nearest);
  $("#evenings").innerHTML=games.map(row).join("");
}
function evening(e){
  const state=st(e);
  const known=e.date==="2026-12-18";
  return article(`${link("schedule","Все даты")}${lightTitle(S.short(e.date)+" · Демо",e.type)}
    <div class="meta">${pair("Вечер клуба",S.timeLine(e,e.start,e.end))}${pair("Записались",`<span data-count="${e.date}">${nowCount(e)}</span>`)}${pair("Место",`${S.CLUB} · ${S.ADDRESS}`)}${pair("За вечер",S.money(e.price))}</div>
    <p>Можно без компании и опыта. Играем за столом из десяти человек. Приезжайте к удобному времени, составы собирает администратор на месте.</p>
    <p>${terms}</p>
    ${state!=="open"?notice(S.labels[state]+". Исходная дата сохранена, запись не перенесена."):notice("Список, цена и запись в этой версии тестовые.")}
    ${act(own(night(e))||state==="open"?bookLink(e):link("schedule","Другие даты","btn"),btn("copy","Скопировать ссылку","textlink","evening/"+e.date))}
    ${known?ext(source,"Анонс клуба в Telegram"):""}`,help());
}
function guide(copyFor){
  const go=copyFor?"form/"+copyFor.date+"/first":"experience/"+S.nextGames()[0].date;
  const cta=link(go,copyFor?"Перейти к записи":"Записаться","btn");
  return article(`<div class="heading-row">${eye("Играю впервые")}${link(go,"Сразу к записи")}</div>
    <h1>Первый вечер</h1>
    <ol class="steps">
      <li><h3>Знакомство</h3><p>Назовите ник администратору. Он отметит Ваш приезд и подскажет, где дождаться игры.</p></li>
      <li><h3>За столом</h3><p>Узнайте номер места и свою роль. Слушайте других игроков. Когда ведущий даст Вам слово, расскажите, кому Вы верите и почему.</p></li>
      <li><h3>После игры</h3><p>Обсудите результат с ведущим. Останьтесь на следующую игру или возьмите перерыв. Если Вы выбыли раньше, уточните у администратора, когда сможете вернуться за стол.</p></li>
    </ol>
    <h3>Ведущий</h3><p>Ведущий объяснит роли и даст слово каждому. Между играми можно познакомиться с соседями и задать вопрос о непонятном моменте.</p>
    <div class="photo after guide-photo"><div class="tile"></div></div>
    <h3>Об игре</h3><p>Видеоурок пока не выбран. Подготовка не обязательна, а если хочется узнать больше, начните с описания ролей.</p>
    ${act(cta,link("lessons","О ролях и голосовании"))}`,copyFor?info(copyFor):help());
}
function experience(e){
  return article(`${link("schedule","Другие даты")}
    ${lightTitle("Запись на игру","Уже играли?","В обоих случаях можно записаться гостем, без личного кабинета.")}
    <div class="choices">
      <a href="#guide/${e.date}"><h3>Играю впервые</h3><p>Узнать, как пройдёт вечер, или сразу перейти к форме.</p></a>
      <a href="#form/${e.date}/played"><h3>Уже играл(а)</h3><p>Перейти к гостевой записи.</p></a>
    </div>
    ${act(link("form/"+e.date+"/first","Впервые, сразу к записи"),link("account/"+e.date,"Войти в кабинет","outline"))}`,info(e));
}
function timeFields(e,v={}){
  return `<label>Когда Вы приедете?<input type="time" name="arrive" required value="${esc(v.arrive||e.start)}" aria-describedby="hint-time"></label>
  <label>До какого времени останетесь?<input type="time" name="leave" required value="${esc(v.leave||"00:30")}" aria-describedby="hint-time"></label>
  <p class="span-all small" id="hint-time" aria-live="polite"></p>`;
}
function fillHint(form){
  const e=S.event(form.dataset.date),f=new FormData(form),a=f.get("arrive"),b=f.get("leave");
  const hint=$("#hint-time");
  if(!hint||!e)return;
  const issue=S.checkTime(e,a,b);
  hint.textContent=issue?issue[1]:`Ваш визит: ${S.timeLine(e,a,b)}${S.minute(b)>=1440?" (на следующий день)":""}. Время московское.`;
}
function formPage(e,exp,mode="guest",current){
  const user=mode==="profile"?data.profile:null;
  const v=current||(draft?.date===e.date?draft:null)||{};
  const edit=!!current, account=!!user;
  return article(`${link(edit?"visit/"+current.id:"experience/"+e.date,edit?"Мой визит":"Изменить ответ")}
    ${lightTitle(edit?"Мой визит":"Запись на игру",edit?"Изменить время":account?"Ваша запись":"Гостевая запись")}
    ${edit?"":`<p><b>${exp==="first"?"Играю впервые":"Уже играл(а)"}</b>${account?" · "+esc(user.nick):""}</p>`}
    <form id="signup" data-date="${e.date}" data-exp="${exp}" data-mode="${mode}" data-id="${edit?current.id:""}" novalidate>
      <div class="form-grid">
       ${edit?"":`<label>Игровой ник<input type="text" name="nick" required autocomplete="off" placeholder="Например, Луна" maxlength="24" value="${esc(user?.nick||v.nick||"")}"></label>
       <label>Как к Вам обращаться?<input type="text" name="name" required autocomplete="off" placeholder="Имя" maxlength="40" value="${esc(user?.name||v.name||"")}"></label>`}
       ${timeFields(e,v)}
      </div>
      ${notice("Демо. Укажите вымышленные имя и ник. В списке вечера видны ник и время приезда. Клуб не получает заявку.")}
      <p class="error" role="alert"></p>
      ${act(`<button class="btn" type="submit">${edit?"Сохранить время":"Отправить заявку"}</button>`,!edit&&!account?link("account/"+e.date+"/"+exp,"Войти в кабинет"):!edit?link("form/"+e.date+"/"+exp,"Продолжить гостем"):"")}
    </form>`,info(e));
}
function invalid(form,field,text){
  const input=form.elements.namedItem(field);
  input?.setAttribute("aria-invalid","true");
  form.querySelector(".error").textContent=text;
  input?.focus();
}
async function submitForm(form){
  const {date,exp,id}=form.dataset,e=S.event(date),raw=Object.fromEntries(new FormData(form));
  form.querySelectorAll("[aria-invalid]").forEach(n=>n.removeAttribute("aria-invalid"));
  const {arrive,leave}=raw,nick=raw.nick?.trim(),name=raw.name?.trim();
  if(!id&&(!nick||nick.length>24))return invalid(form,"nick","Введите игровой ник, до 24 знаков.");
  if(!id&&(!name||name.length>40))return invalid(form,"name","Укажите, как к Вам обращаться, до 40 знаков.");
  const problem=S.checkTime(e,arrive,leave);
  if(problem)return invalid(form,...problem);
  if(id){
    const previous=getVisit(id);
    if(!previous||archived(e)||!["booked","pending"].includes(previous.p.state))throw new Error("Проверьте статус визита.");
    if(previous.p.state==="booked")await postArrival(date,{...previous.p,arrive,leave});
    mutateVisit(id,p=>{if(!["booked","pending"].includes(p.state))throw new Error("После приезда свяжитесь с администратором.");Object.assign(p,{arrive,leave})});
    go("visit/"+id);return;
  }
  if(st(e)!=="open"){go("evening/"+date);return}
  if(own(night(e))){go("visit/"+own(night(e)).id);return}
  const generated=form.dataset.requestId??=randomID();
  try{
    const candidate={nick,name,id:generated,created:Date.now(),state:data.response==="delay"?"pending":"booked",exp,arrive,leave};
    S.reserve(structuredClone(night(e)),candidate);
    if(candidate.state==="booked")await postArrival(date,candidate);
    update(d=>{
      S.reserve(night(e,d),candidate);
    });
  }catch(err){invalid(form,"nick",err.message);return}
  draft=null;
  go("visit/"+generated);
}


function visitsPage(){
  const entries=allVisits();
  return article(`${lightTitle("Без входа","Мои визиты","Записи доступны только в этом браузере.")}
    ${entries.length?`<div class="choices">${entries.map(({e,p})=>`<a href="#visit/${p.id}"><h3>${S.short(e.date)}</h3><p>${esc(p.nick)} · ${S.statusText[p.state]} · ${S.timeRange(p.arrive,p.leave)}</p></a>`).join("")}</div>`:"<p>Пока Вы не выбрали ни одного вечера.</p>"}
    ${act(link("schedule","Выбрать вечер","btn"),link("account","Кабинеты"))}`,help());
}
function notFound(msg="Эту страницу найти не удалось."){
  return article(`${lightTitle("ShowTime","Нет страницы",msg)}${act(link("home","На главную","btn"),link("visits","Мои визиты"))}`);
}
function seatLabel(n,p){
  const pos=n.game?.ids.indexOf(p.id)??-1;
  return pos>=0?`Стол 1 · место ${pos+1}`:"Пока не назначено";
}
function visitActions(p){
  const key=p.id;
  const prompt=["waiting","break"].includes(p.state);
  return `${p.state==="waiting"?btn("break","Взять перерыв","outline",key):""}
    ${p.state==="break"?btn("return","Вернуться в очередь","btn",key):""}
    ${prompt?btn("leaveAsk","Завершить вечер","textlink",key):""}`;
}
function visitPage({p,e,n}){
  const gone=p.state==="cancelled",finished=p.state==="left"||expired(e),waiting=p.state==="pending"&&!archived(e);
  const changed=st(e)==="cancelled",canChange=!finished&&!changed&&["booked","pending"].includes(p.state);
  const title=gone?"Запись отменена":changed?"Вечер отменён":finished?"Вечер завершён":waiting?"Ожидаем ответ":"Ваш визит";
  const label=gone||finished||changed?eye("Мой визит · Демо"):waiting?eye("Заявка сохранена · Демо"):check("Тестовая запись подтверждена");
  const controls=!gone&&!finished&&!changed;
  return article(`${link("visits","Все мои визиты")}${label}<h1>${title}</h1>
    ${notice("Это пробный визит. Клуб не получил заявку, деньги не списаны.")}
    ${waiting?`<p>Подтверждения пока нет. Не отправляйте заявку повторно. В демоверсии можно получить тестовый ответ вручную.</p>${act(btn("confirm","Проверить статус","btn",p.id))}`:""}
    <div class="meta">${pair("Игровой ник",esc(p.nick))}${pair("Вечер клуба",S.timeLine(e,e.start,e.end))}${pair("Ваше время",S.timeLine(e,p.arrive,p.leave))}
    ${pair("Площадка",S.CLUB+" · "+S.ADDRESS)}
    ${controls&&!waiting?pair("В клубе",p.state==="booked"?"Приезд не отмечен":S.statusText[p.state])+pair("Место за столом",seatLabel(n,p))+pair("Игр за вечер",p.games):""}
    ${pair("За вечер",S.money(e.price))}${!gone&&!waiting?pair("Оплата",S.payLabel(p)):""}</div>
    ${!controls?act(link("schedule","Другие даты","btn")):""}
    ${controls&&!waiting?`
      <p>${p.state==="break"?"Пока Вы на перерыве, Вас не посадят за стол. При возвращении ожидание начнётся заново.":p.state==="waiting"?"Администратор собирает состав. Когда он подтвердит Ваше место, здесь появятся номер стола и Ваше место.":p.state==="seated"?"Ведущий ждёт Вас за столом.":p.state==="playing"?"После игры Вы вернётесь в очередь.":terms}</p>
      ${act(visitActions(p),!S.paid(p)?link("pay/"+p.id,p.pay==="pending"?"Проверить платёж":"Оплатить на сайте","btn"):"",p.exp==="first"?link("lessons/"+p.id,"Уроки для новичков","outline"):"")}
      <hr>
      <h3>Сохранить визит</h3>
      <p class="small">Ссылка откроет карточку в этом браузере. Имя и ник не попадут в календарь.</p>
      ${act(btn("copy",ico("copy")+" Скопировать ссылку","textlink","visit/"+p.id),btn("calendar",ico("date")+" Добавить в календарь","textlink",p.id))}`:""}
    ${canChange?act(link("edit/"+p.id,"Изменить время","outline"),btn("cancelAsk","Отменить запись","textlink",p.id)):""}
    ${controls?`<div class="script">Увидимся за столом</div>`:""}`,help());
}
function payPage({p,e}){
  if(["pending","cancelled","left"].includes(p.state))return visitPage(getVisit(p.id));
  const ret=link("visit/"+p.id,"Мой визит");
  if(!data.profile&&!S.paid(p))return article(`${ret}${lightTitle("Оплата на сайте","Вход","Создайте тестовый профиль или войдите в демонстрационный кабинет. Гостевая запись останется доступна и без него.")}
    <div class="meta">${pair("Визит",esc(p.nick)+" · "+S.short(e.date))}${pair("За вечер",S.money(e.price))}</div>
    ${act(btn("create-profile","Создать кабинет","btn",p.id),btn("demo-profile","Войти в демо","outline",p.id))}
    ${notice("Здесь нет авторизации и настоящих платежей. Пароль и данные карты не нужны.")}`,info(e));
  const done=S.paid(p),pending=p.pay==="pending";
  return article(`${ret}${lightTitle("Тестовая оплата",done?"Платёж подтверждён":pending?"Проверяем платёж":p.pay==="failed"?"Платёж отклонён":"Оплата участия")}
    ${notice("Симуляция. Деньги не будут списаны, платёжный сервис не подключён.")}
    <div class="meta">${pair("Игрок",esc(p.nick))}${pair("Игровой вечер",S.short(e.date))}${pair("Статус записи","Подтверждена")}${pair("Статус оплаты",S.payLabel(p))}${pair("За вечер",S.money(e.price))}${p.spent?pair("Списано бонусов",p.spent):""}</div>
    ${done?`<p>Статус места за столом обновляется отдельно, когда администратор подтвердит состав.</p>${act(link("visit/"+p.id,"Мой визит","btn"))}`:pending?`<p>Пока нет ответа, не оплачивайте участие ещё раз. Выберите результат для проверки демоверсии.</p>${act(btn("ok","Подтвердить платёж","btn",p.id),btn("fail","Отклонить платёж","outline",p.id))}`:`<p>${terms}</p>
        <form id="payment" data-id="${p.id}">
        ${p.bonus?`<label class="bonus">Списать бонусы (доступно ${p.bonus})<input type="number" name="bonus" min="0" max="${Math.min(p.bonus,e.price)}" step="1" value="0"></label>`:""}
        ${act(`<button type="submit" class="btn">Оплатить ${S.money(e.price)} · Демо</button>`,ret)}</form>`}`,info(e));
}
function accountPage(e,exp){
  const v=activeVisits()[0];
  const dest=e?"form/"+e.date+"/"+(exp==="first"?"first":"played")+"/profile":"player";
  return article(`${lightTitle("Демонстрационная версия","Личный кабинет","В этой версии можно попробовать обе роли без пароля и регистрации.")}
    <div class="choices">
      ${data.profile?`<a href="#${dest}"><h3>Игрок</h3><p>${esc(data.profile.nick)} · ${e?"Продолжить запись":"Мой вечер, результаты и турниры"}</p></a>`:`<button data-do="login" data-key="${dest}"><h3>Вход игрока</h3><p>${v?"Открыть профиль "+esc(v.p.nick):"Пример кабинета игрока Вега"}</p></button>`}
      <a href="#admin"><h3>Администратор</h3><p>Встреча гостей, очередь, состав стола и сверка оплат</p></a>
      <a href="#visits"><h3>Мои визиты</h3><p>Вернуться к гостевой записи без кабинета</p></a>
    </div>${act(link("home","На главную"),data.profile?btn("logout","Выйти из профиля","textlink"):"")}`,`${eye("Профиль игрока")}<div class="profile-card" role="img" aria-label="Бордовая клубная карта ShowTime"></div><h3>О кабинете</h3><p>Кабинет и запись связаны в этом браузере. Смена роли позволяет проверить один вечер глазами гостя и администратора.</p>`);
}
function lessons(id){
  const v=getVisit(id);
  return article(`${link(v?"visit/"+id:"about",v?"Мой визит":"Об игре")}${lightTitle("Обучение","Первая игра","За столом десять игроков. У каждого есть роль, которую ему показывает судья. Остальные не знают Вашу карту.")}
    <div class="lesson-photo"><img src="media/role.webp" width="1672" height="941" alt="Постановочный момент выдачи роли"></div>
    <div class="questions">
      <details open><summary>Красные · 7 игроков</summary><p>Шесть мирных жителей и Шериф играют вместе. Их цель состоит в том, чтобы найти всех троих чёрных. Ночью Шериф может проверить одного игрока и узнать, к какой команде он относится.</p></details>
      <details><summary>Чёрные · 3 игрока</summary><p>Два игрока мафии и Дон знают друг друга. Их задача состоит в том, чтобы сравняться числом с красными. Ночью Дон ищет Шерифа.</p></details>
      <details><summary>Что делать ночью?</summary><p>По сигналу ведущего наденьте маску, скрестите руки на груди, положите кисти на противоположные плечи и опустите подбородок. Слушайте команды ведущего.</p></details>
      <details><summary>Как построить первую речь?</summary><p>Отметьте один факт, назовите вывод и предложите вопрос следующему игроку. Например: «Второй поддержал пятого, но не объяснил почему. Мне интересно, что он услышал в его речи».</p></details>
      <details><summary>Зачем голосовать?</summary><p>Днём игроки по очереди предлагают кандидатов на выбывание. Ведущий называет их номера. Чтобы отдать голос, поставьте кулак на стол по сигналу ведущего.</p></details>
    </div>
    <p class="small">Учебные видео клуба пока не выбраны. Правила можно уточнить у ведущего до начала игры.</p>
    ${act(link(v?"visit/"+id:"schedule",v?"Вернуться к визиту":"Выбрать вечер","btn"))}`,`${eye("Что взять с собой")}<h2>Первый раз</h2><p>Специальная одежда не нужна. Запомните свой игровой ник и скажите администратору, что пришли впервые.</p>${link("guide","Порядок первого визита")}`);
}
function infoPage(route){
  const dataPages={
    residents:["Сообщество","Резиденты ShowTime",`Резиденты представляют клуб на турнирах и помогают новым игрокам освоиться за столом. В сообщество вступают добровольно. Для первого визита статус резидента не нужен.`,`<h3>За столом</h3><p>Дайте собеседнику договорить. Спросите, на чём основан его вывод. Если не согласны, объясните, в какой именно речи или голосовании видите противоречие.</p><h3>Вне игры</h3><p>Можно разобрать спорный момент, предложить идею Совету резидентов или принять участие в жизни клуба. Для резидентов предусмотрены закрытый рейтинг и отбор на Суперигру года за одним столом из десяти человек.</p>`, "victory"],
    cup:["Турниры","Капитанский стол","В каждой из десяти серий играют капитан и девять приглашённых. Дистанция серии и финала составляет пять игр.",`<h3>Приглашение</h3><p>Капитан может пригласить больше девяти человек. Согласие не гарантирует место: окончательный состав утверждает организатор. Отказ не влечёт санкций.</p><h3>Отбор</h3><p>Победитель серии получает путёвку в финал и становится капитаном следующей серии. Если капитан с путёвкой снова выигрывает, в финал выходит второй игрок. Личные результаты и рейтинг при этом сохраняются.</p><h3>Финал</h3><p>Десять финалистов играют пять игр. Побеждает игрок с наибольшей суммой баллов. При равенстве применяют регламент РФМ.</p>${act(link("tourney","Проверить приглашение · Демо","btn"))}`, "objects"],
    "private-event":["Для организаторов","Свой вечер","Расскажите клубу, сколько человек хотите собрать, когда Вам удобно и кто играет впервые.",`<h3>План встречи</h3><p>Знакомство с ведущим, объяснение ролей, первая игра и обсуждение. На один стол нужно десять игроков. Количество столов, ведущих и стоимость согласуйте с клубом отдельно.</p>
      <form id="corporate"><div class="form-grid"><label>Желаемая дата<input name="when" type="date" min="${S.localDay()}" required></label><label>Число гостей<input name="size" type="number" min="1" max="500" required></label></div>
      ${act(`<button type="submit" class="btn">Составить сообщение</button>`)}<p class="small">Сообщение останется черновиком. Сайт его не отправит.</p></form>`, "listen"],
    demo:["ShowTime","О демоверсии","Это демонстрация сайта. Список игроков, статусы и стоимость тестовые. Клуб не получает заявки, платёжный сервис и бот не подключены.",`
      <p>Проверьте оба варианта опыта, сохраните визит и откройте смену администратора. Там Вы сможете отметить приезд, собрать стол и начать игру. В серверной версии список ников и время приезда общие. Управление визитом и тестовая смена доступны в этом браузере.</p>
      ${act(link("schedule","К расписанию","btn"),link("admin","Открыть смену","outline"),link("player","Кабинет игрока","outline"))}
      <hr><h3>Подтверждение</h3><p>В режиме ожидания кнопка «Проверить статус» в карточке визита имитирует ответ сервиса.</p>
      <label class="option"><input type="checkbox" id="delay" ${data.response==="delay"?"checked":""}> Задержать подтверждение</label>
      <p>Ближайшие даты формируются по клубным дням недели. Время, адрес и цена в демоверсии приведены для примера. Точное расписание проверяйте в канале клуба.</p><p>Использованы постановочные изображения из гайдбука. Видеоуроки и контакт дежурного смены пока не назначены.</p>
      ${act(btn("resetAsk","Сбросить демоданные","outline"))}`, "speech"]
  };
  if(!Object.hasOwn(dataPages,route))return notFound();
  const [k,t,d,body,image]=dataPages[route];
  return article(`${link("home","На главную")}${lightTitle(k,t,d)}${body}`,`<img class="aside-img" src="media/${image}.webp" alt="Постановочная сцена ShowTime"><h3>ShowTime Москва</h3><p>Клуб спортивной мафии<br>${S.CLUB} · ${S.AREA}<br>${S.ADDRESS}</p>${ext(S.CHANNEL,"Официальный канал")}<br>${ext(S.BOT,"Бот клуба")}`);
}


function path(){return (location.hash||"#"+(location.pathname.match(/^\/(news|community|tournaments)\/?$/)?.[1]||"home")).replace(/^#content$/,"#home").slice(1).split("/")}
function go(h){if(location.hash==="#"+h)render();else location.hash=h}
function navMenu(open){
  $("#nav").classList.toggle("open",open);
  $(".mobile-menu").setAttribute("aria-expanded",String(open));$(".mobile-menu").innerHTML=ico(open?"close":"menu");
}
function displayPage(route,id,extra,mode){
  if(["guide","form","experience","evening"].includes(route)){
    const e=S.event(id||"");
    if(route==="guide"&&!id)return guide();
    if(!e)return notFound("Нет такого игрового вечера");
    const v=own(night(e));
    if(route==="evening"||st(e)!=="open")return evening(e);
    if(v)return visitPage(getVisit(v.id));
    if(route==="guide")return guide(e);
    if(route==="experience"||!["first","played"].includes(extra))return experience(e);
    return formPage(e,extra,mode==="profile"&&data.profile?"profile":"guest");
  }
  if(["visit","edit","pay"].includes(route)){
    const v=getVisit(id);
    if(!v)return notFound("Визит не найден в этом браузере");
    if(archived(v.e))return visitPage(v);
    if(route==="edit"&&["booked","pending"].includes(v.p.state))return formPage(v.e,v.p.exp,"edit",v.p);
    if(route==="pay")return payPage(v);
    return visitPage(v);
  }
  switch(route){
    case "news":case "tournaments":case "community":return clubSection(route);
    case "visits":return visitsPage();
    case "account":return accountPage(S.event(id||""),extra);
    case "lessons":return lessons(id);
    case "player":return playerPage();
    case "results":return resultsPage(id);
    case "tourney":return tourneyPage();
    case "admin":return adminPage(id,extra);
    default:return infoPage(route);
  }
}
function render(reset=true){
  closeDialog();
  navMenu(false);
  if(!volatile)data=readData();
  const [route,id,extra,mode]=path();
  const onHome=["home","first","schedule","about","venue"].includes(route);
  const oldY=window.scrollY;
  home.hidden=!onHome;view.hidden=onHome;
  document.body.classList.toggle("landing",onHome);
  if(onHome)fillHome();
  else{
    view.innerHTML=displayPage(route,id,extra,mode);
    if($("#signup"))fillHint($("#signup"));
    if(route==="admin")adminRefresh();
  }
  save();
  const active=activeVisits()[0];
  const acct=$("#account");
  acct.setAttribute("href",active?"#visit/"+active.p.id:data.profile?"#player":"#account");
  acct.querySelector("span").textContent=active?"Мой визит":data.profile?"Кабинет":"Войти";
  acct.setAttribute("aria-label",acct.querySelector("span").textContent);
  acct.querySelector("svg").outerHTML=ico(active?"date":"user");
  connectLinks();
  document.title=onHome?"ShowTime Москва · Клуб спортивной мафии":(view.querySelector("h1")?.textContent||"Москва")+" · ShowTime";
  if(reset){
    if(onHome&&route!=="home"){
      const el=document.getElementById(route);
      el.setAttribute("tabindex","-1");el.focus({preventScroll:true});el.scrollIntoView({block:"start",behavior:motionOff()?"instant":"smooth"});
    }else{
      $("#content").focus({preventScroll:true});
      window.scrollTo({top:0,behavior:"instant"});
    }
  }else window.scrollTo({top:oldY,behavior:"instant"});
}
function rememberDraft(){
  const f=$("#signup");if(f&&!f.dataset.id)draft={...Object.fromEntries(new FormData(f)),date:f.dataset.date};
}
async function copyText(text,target){
  try{
    await navigator.clipboard.writeText(text);
    const prev=target.innerHTML;
    target.textContent="Скопировано";an("Скопировано");
    setTimeout(()=>{if(target.isConnected)target.innerHTML=prev},1800);
  }catch{
    dialog("Скопируйте вручную",`<label>Содержимое<textarea id="manualCopy" readonly>${esc(text)}</textarea></label>`);$("#manualCopy").select();
  }
}
function downloadCalendar(id){
  const v=getVisit(id);
  const a=document.createElement("a");
  const url=URL.createObjectURL(new Blob([S.calendar(v.e,v.p)],{type:"text/calendar;charset=utf-8"}));
  a.href=url;
  a.download=`ShowTime-demo-${v.e.date}.ics`;
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),4000);
}
function getProfile(v){return v?{name:v.p.name,nick:v.p.nick}:{name:"Аня",nick:"Вега М",sample:true}}
async function mainAction(el){
  const {do:a,key:k}=el.dataset;
  switch(a){
   case "close":closeDialog();break;
   case "names":showNames(k);break;
   case "login":update(d=>d.profile=getProfile(activeVisits()[0]));go(k);break;
   case "logout":update(d=>d.profile=null);render(false);break;
   case "demo-profile":
   case "create-profile":update(d=>d.profile=getProfile(getVisit(k)));render();break;
   case "copy":copyText(new URL("#"+k,location.href).href,el);break;
   case "copy-draft":copyText($("#letter").value,el);break;
   case "calendar":downloadCalendar(k);break;
   case "cancelAsk":
    dialog("Отменить визит?",`<p>Запись на ${S.short(getVisit(k).e.date)} будет отменена. Данные других вечеров не изменятся.</p>${act(btn("cancel","Да, отменить","btn",k),btn("close","Оставить запись","outline"))}`);break;
   case "leaveAsk":
    dialog("Завершить вечер?",`<p>Вы покинете очередь. Если хотите отдохнуть и продолжить играть, лучше возьмите перерыв.</p>${act(btn("leave","Завершить","btn",k),btn("close","Остаться","outline"))}`);break;
   case "cancel":case "leave":case "break":case "return":case "confirm":case "ok":case "fail":
     if(a==="cancel"||a==="confirm"||a==="leave"){
       const v=getVisit(k);
       if(!v||archived(v.e))throw new Error("Проверьте статус визита.");
       S.change({...v.p},a);
       if(a!=="cancel"||v.p.state==="booked")await postArrival(v.e.date,v.p,a==="confirm"?"save":"remove");
     }
     changeVisit(k,a);render();an("Данные визита обновлены");break;
   case "resetAsk":dialog("Сбросить демо?",`<p>Будут удалены только тестовые записи, очередь и профиль ShowTime в этом браузере.</p>${act(btn("reset","Сбросить демо"),btn("close","Отмена","outline"))}`);break;
   case "reset":await postArrival("",{},"clear");data=structuredClone(S.initial);save();draft=null;go("home");break;
   default:await clubAction(el);
  }
}
async function submitOther(form){
  const vals=Object.fromEntries(new FormData(form));
  if(form.id==="payment"){
    const id=form.dataset.id,bonus=Number(vals.bonus||0);
    mutateVisit(id,p=>{
      if(!Number.isInteger(bonus)||bonus<0||bonus>p.bonus)throw new Error("Проверьте число бонусов.");
      S.change(p,"pay");p.bonus-=bonus;p.spent=bonus;
    });render();return;
  }
  if(form.id==="corporate"){
    const message=`Здравствуйте! Хотим провести вечер спортивной мафии для ${vals.size} человек. Подойдёт ли ${S.short(vals.when)} ${vals.when.slice(0,4)} года? Подскажите, пожалуйста, какой формат Вы рекомендуете, сколько понадобится столов и ведущих и сколько будет стоить вечер.`;
    dialog("Черновик для клуба",`<label>Текст сообщения<textarea id="letter">${esc(message)}</textarea></label>${act(btn("copy-draft","Скопировать текст"),ext(S.BOT,"Открыть бот клуба"))}`);return;
  }
  await submitClub(form,vals);
}
document.addEventListener("click",ev=>{
  const target=ev.target.closest("a,button");
  if(!target){if(!$("#head").contains(ev.target))navMenu(false);return}
  if(target.matches(".skip")){ev.preventDefault();$("#content").focus();window.scrollTo(0,0);return}
  if(target.matches(".mobile-menu")){navMenu(!$("#nav").classList.contains("open"));return}
  navMenu(false);
  if(target.matches("a")){
    if(target.getAttribute("href")?.startsWith("#")){
      rememberDraft();
      if(target.hash===location.hash&&target.hash!=="#content"){ev.preventDefault();render()}
    }return;
  }
  if(target.dataset.do){
    ev.preventDefault();
    target.disabled=true;
    mainAction(target).catch(errorBox).finally(()=>{target.disabled=false});
  }
});
document.addEventListener("keydown",ev=>{if(ev.key==="Escape"&&$("#nav").classList.contains("open")){navMenu(false);$(".mobile-menu").focus()}});
document.addEventListener("submit",async ev=>{
  ev.preventDefault();const form=ev.target;
  if(form.dataset.busy)return;
  form.dataset.busy="true";
  try{if(form.id==="signup")await submitForm(form);else await submitOther(form)}
  catch(err){errorBox(err)}finally{delete form.dataset.busy}
});
document.addEventListener("input",ev=>{
  const t=ev.target;
  if(t.form?.id==="signup"){t.removeAttribute("aria-invalid");t.form.querySelector(".error").textContent="";fillHint(t.form)}
  if(t.name==="bonus"){const v=getVisit(t.form.dataset.id);t.form.querySelector(".btn").textContent=`Оплатить ${S.money(Math.max(0,v.e.price-Number(t.value||0)))} · Демо`}
});
document.addEventListener("change",ev=>{
  const t=ev.target;
  try{
    if(t.id==="delay"){update(d=>d.response=t.checked?"delay":"ok");an("Настройки сохранены");return}
    clubChange(t);
  }catch(err){errorBox(err)}
});
window.addEventListener("hashchange",()=>render());
window.addEventListener("storage",ev=>{
  if(ev.key!==KEY||volatile)return;
  data=readData();
  if(pop.open&&$("#roster-list"))syncFeed();
  else if(!pop.open&&!$("form")&&!$("#selection"))render(false);
});
