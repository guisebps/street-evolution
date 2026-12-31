import test from "node:assert/strict";
import {createServer} from "node:http";
import {readFile,mkdir} from "node:fs/promises";
import {extname,join,normalize} from "node:path";
import {chromium} from "playwright";

const root=join(process.cwd(),"dist");
const mime={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".svg":"image/svg+xml",".webmanifest":"application/manifest+json"};
const server=createServer(async(req,res)=>{
  try{
    const pathname=decodeURIComponent(new URL(req.url,"http://127.0.0.1").pathname);
    const relative=normalize(pathname==="/"?"index.html":pathname.slice(1));
    if(relative.startsWith(".."))throw new Error("Invalid path");
    const data=await readFile(join(root,relative));
    res.writeHead(200,{"content-type":mime[extname(relative)]||"application/octet-stream"});
    res.end(data);
  }catch{res.writeHead(404);res.end("Not found");}
});
await new Promise(resolve=>server.listen(4173,"127.0.0.1",resolve));
let browser;
try{
  browser=await chromium.launch({headless:true,args:["--use-gl=angle","--use-angle=swiftshader","--enable-webgl","--ignore-gpu-blocklist"]});
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
  const errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  page.on("console",message=>{if(message.type()==="error")errors.push(message.text());});
  await page.goto("http://127.0.0.1:4173/",{waitUntil:"networkidle"});
  await page.waitForFunction(()=>document.querySelector("#game")?.width>0&&document.querySelector("#game")?.height>0);
  test.equal(await page.title(),"Street Evolution");
  test.equal(await page.locator(".control").count(),5);
  test.equal(await page.locator("#world3d").count(),1,"Three.js world canvas should be present");
  await page.waitForFunction(()=>document.querySelector("#world3d")?.width>0&&document.querySelector("#world3d")?.height>0);
  test.equal(await page.locator("#speed").innerText(),"0");
  await page.locator("#mapButton").tap();
  test.equal(await page.locator("#mapOverlay").evaluate(el=>el.classList.contains("open")),true);
  await page.locator("#closeMap").tap();
  await page.locator('[data-control="accelerate"]').dispatchEvent("pointerdown",{pointerId:1,pointerType:"touch",isPrimary:true});
  await page.waitForTimeout(1800);
  await page.locator('[data-control="accelerate"]').dispatchEvent("pointerup",{pointerId:1,pointerType:"touch",isPrimary:true});
  test.ok(Number(await page.locator("#speed").innerText())>0,"accelerator should increase displayed speed");
  test.deepEqual(errors,[],"browser should not report JavaScript errors");
  await mkdir("artifacts",{recursive:true});
  await page.screenshot({path:"artifacts/mobile-game.png",fullPage:true});
  process.stdout.write("PASS: mobile startup, canvas, controls, map, acceleration and browser console. Screenshot: artifacts/mobile-game.png\n");
}finally{
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
}
