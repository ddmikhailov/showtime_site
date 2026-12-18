"use strict";
// Local club preview. Only nicks and planned arrivals are shared.
const http=require("node:http");
const fs=require("node:fs");
const path=require("node:path");
const {randomUUID}=require("node:crypto");
const {DatabaseSync}=require("node:sqlite");
require("./model.js");
const S=globalThis.ShowTime;
const types={html:"text/html; charset=utf-8",css:"text/css; charset=utf-8",js:"text/javascript; charset=utf-8",webp:"image/webp",ttf:"font/ttf"};
const staticRoutes=new Set(["/","/index.html","/news","/community","/tournaments"]);
const files=new Set(["/main.js","/site.css","/night.css","/club.js","/model.js","/lobby.js","/vendor/gsap.min.js"]);
const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;

function createSite(filename){
  const db=new DatabaseSync(filename);
  db.exec(`CREATE TABLE IF NOT EXISTS arrivals (
    owner TEXT NOT NULL, visit TEXT NOT NULL, date TEXT NOT NULL,
    nick TEXT NOT NULL, folded TEXT NOT NULL, arrive TEXT NOT NULL,
    kind TEXT NOT NULL, modified INTEGER NOT NULL,
    PRIMARY KEY(owner,visit), UNIQUE(date,folded)
  );
  CREATE UNIQUE INDEX IF NOT EXISTS guest_date ON arrivals(owner,date) WHERE kind='save';`);
  const clients=new Set();
  function list(){
    const dates=S.nextGames(Date.now(),10);
    return db.prepare("SELECT date,nick,arrive FROM arrivals WHERE date BETWEEN ? AND ? ORDER BY modified,rowid")
      .all(dates[0].date,dates.at(-1).date);
  }
  function change(owner,{action,id,date,nick,arrive}){
    if(action==="clear"){
      db.prepare("DELETE FROM arrivals WHERE owner=?").run(owner);
      return;
    }
    if(typeof id!=="string"||!uuid.test(id))return "Недопустимый номер записи.";
    const e=S.nextGames(Date.now(),10).find(item=>item.date===date);
    if(!e)return "Выберите один из ближайших вечеров.";
    if(action==="remove"){
      db.prepare("DELETE FROM arrivals WHERE owner=? AND visit=? AND date=?").run(owner,id,date);
      return;
    }
    if(!["save","add"].includes(action)||typeof nick!=="string"||nick!==nick.trim()||!nick||nick.length>24||typeof arrive!=="string"||S.checkTime(e,arrive,e.end))
      return "Проверьте ник и время приезда.";
    const folded=nick.normalize("NFC").toLowerCase();
    const duplicate="Этот ник уже есть в списке. Дополните его, чтобы ведущий мог вас различить.";
    if(S.seed(e).players.some(p=>p.nick.toLowerCase()===folded))return duplicate;
    const existing=db.prepare("SELECT * FROM arrivals WHERE owner=? AND visit=?").get(owner,id);
    if(existing&&(existing.date!==date||existing.kind!==action||existing.folded!==folded))return "Запись уже существует.";
    if(!existing&&action==="save"&&db.prepare("SELECT 1 FROM arrivals WHERE owner=? AND date=? AND kind='save'").get(owner,date))
      return "Вы уже записаны на этот вечер. Откройте «Мои визиты».";
    try{
      db.prepare(`INSERT INTO arrivals VALUES(?,?,?,?,?,?,?,?)
        ON CONFLICT(owner,visit) DO UPDATE SET arrive=excluded.arrive, modified=excluded.modified`)
        .run(owner,id,date,nick,folded,arrive,action,Date.now());
    }catch(err){
      if(err.message.includes("UNIQUE constraint"))return duplicate;
      throw err;
    }
  }
  const beat=setInterval(()=>{for(const client of clients)client.write(": ping\n\n")},20000);
  beat.unref();
  const server=http.createServer(async(req,res)=>{
    const json=(code,value)=>{res.writeHead(code,{"Content-Type":"application/json; charset=utf-8"});res.end(JSON.stringify(value))};
    const port=req.socket.localPort;
    if(![`127.0.0.1:${port}`,`localhost:${port}`].includes(req.headers.host))return json(403,{error:"Только локальный доступ."});
    res.setHeader("X-Content-Type-Options","nosniff");
    res.setHeader("Cache-Control","no-store");
    res.setHeader("Referrer-Policy","no-referrer");
    const route=req.url.split("?")[0].replace(/\/$/,"")||"/";
    const owner=req.headers.cookie?.match(/(?:^|; *)showtime_id=([\da-f-]+)/)?.[1];
    try{
      if(route==="/healthz"&&req.method==="GET"){
        db.prepare("SELECT 1 FROM arrivals LIMIT 1").get();
        return json(200,{status:"ok"});
      }
      if(route==="/api/arrivals"){
        if(req.method==="GET"){
          res.writeHead(200,{"Content-Type":"text/event-stream","Connection":"keep-alive"});
          res.write("data: "+JSON.stringify(list())+"\n\n");
          clients.add(res);
          res.on("close",()=>clients.delete(res));
          return;
        }
        if(req.method!=="POST"||req.headers.origin!=="http://"+req.headers.host||!uuid.test(owner)||req.headers["content-type"]!=="application/json")
          return json(403,{error:"Откройте сайт заново и проверьте настройки cookie."});
        let body="";
        req.setEncoding("utf8");
        for await(const part of req){
          body+=part;
          if(body.length>2048)return json(413,{error:"Слишком большой запрос."});
        }
        const issue=change(owner,JSON.parse(body)||{});
        if(issue)return json(409,{error:issue});
        const data=list();
        json(200,data);
        for(const client of clients)client.write("data: "+JSON.stringify(data)+"\n\n");
        return;
      }
      if(req.method!=="GET"&&req.method!=="HEAD")return json(405,{error:"Метод недоступен."});
      if(req.url.split("?")[0]!==route && staticRoutes.has(route)){res.writeHead(302,{Location:route});return res.end()}
      if(staticRoutes.has(route)){
        if(!uuid.test(owner))res.setHeader("Set-Cookie",`showtime_id=${randomUUID()}; HttpOnly; SameSite=Strict; Path=/; Max-Age=2592000`);
        const html=fs.readFileSync(path.join(__dirname,"index.html"),"utf8").replace('<html lang="ru">','<html lang="ru" data-server>');
        res.writeHead(200,{"Content-Type":types.html});
        return res.end(html);
      }
      if(files.has(route)||/^\/media\/[\w-]+\.(ttf|webp)$/.test(route)){
        const asset=path.join(__dirname,route);
        if(fs.existsSync(asset)){
          res.setHeader("Content-Type",types[path.extname(route).slice(1)]);
          res.setHeader("Cache-Control","no-cache");
          return fs.createReadStream(asset).on("error",()=>res.destroy()).pipe(res);
        }
      }
      json(404,{error:"Страница не найдена."});
    }catch(error){
      if(!res.headersSent)json(error instanceof SyntaxError?400:500,{error:"Не удалось сохранить данные. Повторите попытку."});
      else res.end();
    }
  });
  server.on("close",()=>{clearInterval(beat);db.close()});
  return server;
}
module.exports={createSite};
if(require.main===module){
  const dir=path.join(__dirname,".local");
  fs.mkdirSync(dir,{recursive:true});
  const site=createSite(path.join(dir,"showtime.sqlite"));
  const port=Number(process.env.PORT||8766);
  const open=process.platform==="win32"&&process.argv.includes("--open");
  function ready(p){
    const url="http://127.0.0.1:"+p+"/";
    console.log("ShowTime "+url);
    if(open)require("node:child_process").execFile("cmd.exe",["/d","/c","start","",url],{windowsHide:true});
  }
  site.once("error",async error=>{
    if(open&&error.code==="EADDRINUSE"){
      try{
        const res=await fetch("http://127.0.0.1:"+port+"/",{redirect:"error",signal:AbortSignal.timeout(2000)});
        const text=await res.text();
        if(res.ok&&text.includes("data-server")&&text.includes("ShowTime"))return ready(port);
      }catch{}
    }
    console.error(error.message);
    process.exitCode=1;
  });
  const bind=process.env.SHOWTIME_BIND==="0.0.0.0"?"0.0.0.0":"127.0.0.1";
  site.listen(port,bind,()=>ready(site.address().port));
  process.once("SIGTERM",()=>{
    site.close();
    site.closeAllConnections();
  });
}
