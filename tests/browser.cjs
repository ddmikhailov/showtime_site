"use strict";
const {chromium}=require("playwright-core");
const {once}=require("node:events");
const assert=require("node:assert/strict");
const {createSite}=require("../server.cjs");

(async()=>{
  const docker=process.argv.includes("--docker");
  const site=docker?null:createSite(":memory:").listen(0,"127.0.0.1");
  if(site)await once(site,"listening");
  const url="http://127.0.0.1:"+(docker?8766:site.address().port)+"/";
  const nick=docker?"Тест"+Date.now().toString().slice(-8):"Артист";
  let browser,guest;
  try {
    if(docker)assert.deepEqual(await (await fetch(url+"healthz")).json(),{status:"ok"});
    browser=await chromium.launch({channel:"chrome"});
    const errors=[];
    const page=async()=>{
      const tab=await browser.newPage({viewport:{width:1440,height:890}});
      tab.setDefaultTimeout(5000);
      tab.on("pageerror",err=>errors.push(err.message));
      tab.on("response",r=>{if(r.status()>=400)errors.push(r.url())});
      await tab.goto(url);
      await tab.waitForFunction(()=>document.querySelector("#headcount")?.textContent.includes("Демо"));
      return tab;
    };
    const observer=await page();
    guest=await page();
    const row=observer.locator("#roster-list .pair").filter({hasText:nick});
    await observer.click(".rolling");
    const count=await observer.locator("#roster-list .pair").count();
    for(const mode of ["first","played"]){
      await guest.goto(url);
      await guest.click("#book-now a");
      await guest.click('#view a[href$="/'+mode+'"]');
      await guest.fill('[name=nick]',nick);
      await guest.fill('[name=name]',"СкрытоеИмя");
      await guest.fill('[name=arrive]',"21:45");
      await guest.fill('[name=leave]',"00:30");
      await guest.click('#signup button[type=submit]');
      await guest.waitForURL(/#visit\//);
      await row.filter({hasText:"21:45"}).waitFor();
      assert.equal(await observer.locator("#roster-list .pair").count(),count+1);
      assert(!(await observer.innerText("#roster-list")).includes("СкрытоеИмя"));
      await guest.reload();
      await guest.click('a[href^="#edit/"]');
      await guest.fill('[name=arrive]',"00:10");
      await guest.click('#signup button[type=submit]');
      await guest.waitForURL(/#visit\//);
      await row.filter({hasText:"00:10 (+1)"}).waitFor();
      if(mode==="played"){
        await guest.click('a[href^="#pay/"]');
        await guest.click('[data-do=demo-profile]');
        await guest.click('#payment button');
        await guest.click('[data-do=fail]');
        await guest.click('#payment button');
        await guest.click('[data-do=ok]');
        await guest.click('#view a[href^="#visit/"]');
      }
      await guest.click('[data-do=cancelAsk]');
      await guest.click('[data-do=cancel]');
      await guest.waitForSelector('#view h1:text("Запись отменена")');
      await row.waitFor({state:"detached"});
      assert.equal(await observer.locator("#roster-list .pair").count(),count);
    }
    await observer.keyboard.press("Escape");
    for(const route of ["news","community","tournaments"]){
      await observer.click('#nav a[href="/'+route+'"]');
      await observer.waitForURL(url+route);
      await observer.reload();
      assert.equal(await observer.locator(".editorial h1").count(),1);
    }
    for(const route of ["#home","#guide","#lessons","#private-event","#player","#admin","#account","#results","#residents","#demo","#tourney","#cup"]){
      await observer.goto(url+route);
      await observer.waitForFunction(h=>location.hash===h&&document.querySelector("main h1")&&document.title.includes("ShowTime"),route);
      await observer.waitForTimeout(100);
      const headings=await observer.locator("main :is(h1,h2,h3):visible").allTextContents();
      assert(headings.length&&headings.every(s=>s.trim().replace("1\u00a0534","1534").split(/\s+/).length<=2),route+JSON.stringify(headings));
    }
    await observer.goto(url);
    await observer.evaluate(()=>document.fonts.ready);
    const type=await observer.evaluate(()=>["#poster-title",".intro-link",".lettering span","footer"].map(selector=>
      getComputedStyle(document.querySelector(selector)).fontFamily.split(",")[0].replaceAll('"',"")));
    assert.deepEqual(type,["Yeseva One","Golos Text","Marck Script","Onest"]);
    assert(!(await observer.innerText(".bill")).includes("Десять игроков"));
    await observer.click('#nav a[href="#about"]');
    await observer.waitForURL(url+"#about");
    assert.equal(await observer.locator(".role-card").count(),4);
    await observer.click(".turns button:last-child");
    assert.equal(await observer.getAttribute(".mafia.role-card","data-place"),"2");
    for(const role of ["mafia","citizen","don","sheriff"]){
      const card=observer.locator(".role-card."+role);
      await card.click();
      assert.equal(await card.getAttribute("aria-expanded"),"true");
      assert.equal(await observer.locator(".role-card[aria-expanded=true]").count(),1);
      assert(await card.locator(".role-back").evaluate(el=>el.scrollHeight<=el.clientHeight));
      await card.click();
      assert.equal(await card.getAttribute("aria-expanded"),"false");
    }
    await observer.goto(url);
    assert.equal(await observer.locator("#home .editorial").count(),0);
    const question=observer.locator(".faq details").nth(1);
    await question.locator("summary").click();
    assert(await question.locator("p").isVisible());
    await question.locator("summary").click();
    assert(!(await question.locator("p").isVisible()));
    await observer.click(".following");
    assert.equal(await observer.innerText("#frame-num"),"02");
    assert.equal(await observer.locator('.exposure img:not([aria-hidden=true])').count(),1);
    await observer.click(".still");
    assert.equal(await observer.getAttribute(".still","aria-pressed"),"true");
    await observer.locator(".roster-link").nth(1).click();
    assert.equal(await observer.locator("#roster-list").getAttribute("data-date"),await observer.locator(".roster-link").nth(1).getAttribute("data-key"));
    await guest.emulateMedia({reducedMotion:"reduce"});
    await guest.goto(url);
    assert.equal(await guest.getAttribute(".still","aria-pressed"),"true");
    assert.deepEqual(errors,[]);
    console.log("OK: live roster, edit, cancel, payment, navigation, headings, motion and date-specific lists");
  }finally{
    // The test uses an isolated, temporary browser context, including its own cookie.
    if(docker&&guest)await guest.request.post(url+"api/arrivals",{
      headers:{Origin:new URL(url).origin},data:{action:"clear"},timeout:4000
    }).catch(error=>console.warn("Test session cleanup:",error.message));
    await browser?.close();
    site?.close();
    site?.closeAllConnections();
  }
})().catch(err=>{console.error(err);process.exitCode=1});
