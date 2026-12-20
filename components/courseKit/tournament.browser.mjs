import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";

await mkdir("out", { recursive: true });
const browser=await chromium.launch({headless:true});
const errors=[],report={};
try{
  const page=await browser.newPage({viewport:{width:1280,height:900},deviceScaleFactor:1});
  page.on("pageerror",error=>errors.push(error.message));
  page.on("console",message=>{if(message.type()==="error"&&!message.text().includes("ERR_NETWORK_ACCESS_DENIED"))errors.push(message.text());});
  await page.goto(`${process.env.KIT_URL??"http://localhost:3001"}/dev/course-kit`,{waitUntil:"domcontentloaded",timeout:120000});
  const canvas=page.getByTestId("course-canvas");
  await page.waitForFunction(()=>document.querySelector('[data-testid="course-canvas"]')?.dataset.ready==="true",null,{timeout:120000});
  const metrics=()=>canvas.evaluate(e=>({...e.dataset}));
  async function samples(){const values=[];for(let i=0;i<3;i++){await page.waitForTimeout(2200);values.push(await metrics());}return values;}
  assert.equal(await page.getByRole("switch",{name:/Tournament/}).getAttribute("aria-checked"),"false");
  await page.getByRole("button",{name:"Green",exact:true}).click();await page.waitForTimeout(1800);
  report.off=await samples();
  await page.getByRole("switch",{name:/Tournament/}).click();
  await page.waitForFunction(()=>Number(document.querySelector('[data-testid="course-canvas"]')?.dataset.tournament)>0,null,{timeout:120000});
  report.hole1=await samples();
  await page.screenshot({path:"out/course-kit-tournament-hole1.png",timeout:120000});
  await page.getByLabel("Tournament theme").selectOption("maroonMasters");
  await page.waitForFunction(()=>Number(document.querySelector('[data-testid="course-canvas"]')?.dataset.tournament)>0);
  await page.getByLabel("Hole",{exact:true}).selectOption("18");
  await page.waitForTimeout(2500);report.hole18=await samples();
  await page.screenshot({path:"out/course-kit-tournament-hole18.png",timeout:120000});
  await page.getByLabel("Hole",{exact:true}).selectOption("1");await page.waitForTimeout(1800);
  await page.getByRole("switch",{name:/Tournament/}).click();await page.waitForTimeout(2500);report.offAgain=await samples();
  assert.equal(report.offAgain.at(-1).tournament,"0");
  assert.equal(report.off.at(-1).drawCalls,report.offAgain.at(-1).drawCalls,"Tournament off must restore baseline draws");
  assert.equal(report.off.at(-1).triangles,report.offAgain.at(-1).triangles,"Tournament off must restore baseline triangles");
  await page.setViewportSize({width:390,height:844});
  await page.getByRole("switch",{name:/Tournament/}).click();await page.waitForTimeout(3500);
  await page.screenshot({path:"out/course-kit-tournament-phone.png",timeout:120000});
  const width=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,inner:innerWidth}));assert.ok(width.scroll<=width.inner);
  const green=page.getByRole("button",{name:"Green",exact:true});assert.ok(await green.isEnabled());
  const switchBox=await page.getByRole("switch",{name:/Tournament/}).boundingBox();assert.ok(switchBox.x>=0&&switchBox.x+switchBox.width<=390);
  report.phone=await metrics();report.errors=errors;
  await writeFile("out/course-kit-tournament-check.json",JSON.stringify(report,null,2));
  console.log(JSON.stringify(report,null,2));assert.deepEqual(errors,[]);
}finally{await browser.close();}
