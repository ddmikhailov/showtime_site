const test=require("node:test");
const assert=require("node:assert/strict");
const {randomUUID}=require("node:crypto");
const {once}=require("node:events");
const {createSite}=require("../server.cjs");

test("The approved footer markup remains unchanged",()=>{
  const html=require("node:fs").readFileSync(require.resolve("../index.html"),"utf8");
  const footer=html.replaceAll("\r","").match(/<footer[\s\S]*?<\/footer>/)[0];
  assert.equal(require("node:crypto").createHash("sha256").update(footer).digest("hex"),
    "6f5f1abb7bacf26ed818d808ea9ad7be534ff9c67b1d9597147ccaa398306e36");
});

test("Arrival list shares only public fields and respects browser ownership",async t=>{
  const site=createSite(":memory:").listen(0,"127.0.0.1");
  await once(site,"listening");
  t.after(()=>site.close());
  const base="http://127.0.0.1:"+site.address().port;
  assert.deepEqual(await (await fetch(base+"/healthz")).json(),{status:"ok"});
  const session=async()=> (await fetch(base)).headers.get("set-cookie").split(";")[0];
  const a=await session(),b=await session();
  const day=ShowTime.nextGames()[0];
  const first={action:"save",date:day.date,id:randomUUID(),nick:"Фонарь",arrive:"22:15",name:"Приватно"};
  const submit=(cookie,changes={})=>fetch(base+"/api/arrivals",{
    method:"POST",headers:{cookie,origin:base,"content-type":"application/json"},
    body:JSON.stringify({...first,...changes})
  });
  assert.equal((await submit(a,{arrive:"08:00"})).status,409);
  const expected=[{date:day.date,nick:"Фонарь",arrive:"22:15"}];
  assert.deepEqual(await (await submit(a)).json(),expected);
  assert.deepEqual(await (await submit(a)).json(),expected);
  assert.equal((await submit(b,{nick:"ФОНАРЬ"})).status,409);
  assert.deepEqual(await (await submit(b,{action:"remove"})).json(),expected);
  assert.equal((await (await submit(a,{arrive:"00:15"})).json())[0].arrive,"00:15");
  assert.deepEqual(await (await submit(a,{action:"remove"})).json(),[]);
  assert.equal((await fetch(base+"/.local/showtime.sqlite")).status,404);
});
