"use strict";
const fs=require("node:fs");
const path=require("node:path");
const read=name=>fs.readFileSync(path.join(__dirname,name),"utf8");
const assets={};
for(const name of fs.readdirSync(path.join(__dirname,"media"))){
  if(!/\.(ttf|webp)$/.test(name))continue;
  const mime=name.endsWith(".ttf")?"font/ttf":"image/webp";
  assets[name]="data:"+mime+";base64,"+fs.readFileSync(path.join(__dirname,"media",name)).toString("base64");
}
const html=read("index.html")
  .replace(/<link rel="preload"[^>]+>/g,"")
  .replace(/<link rel="stylesheet" href="([^"]+)">/g,(_,name)=>"<style>"+read(name)+"</style>")
  .replace(/<script defer src="[^"]+"><\/script>/g,"")
  .replace(/media\/([\w-]+\.(?:ttf|webp))/g,(_,file)=>assets[file])
  .replace("</body>",()=>{
    const scripts=["vendor/gsap.min.js","model.js","main.js","lobby.js","club.js"].map(file=>{
      const content=read(file).replace(/media\/\$\{(photo|image)\}\.webp/g,(_,key)=>'${pictures['+key+'+".webp"]}')
        .replaceAll("media/role.webp",assets["role.webp"]);
      return "<script>"+content+"</script>";
    });
    return "<script>const pictures="+JSON.stringify(assets)+";</script>"+scripts.join("\n")+"</body>";
  });
fs.writeFileSync(path.join(__dirname,"ShowTime.html"),html);
