#!/usr/bin/env node
// TOA Hub: puts Google Drive (or OneDrive) FOLDER LINKS on the website, so EVERYTHING can be reached even if it is too big to host.
//   node hub-drive-sync.mjs drive-links.csv            PREVIEW (changes nothing)
//   node hub-drive-sync.mjs drive-links.csv --go       adds the links to resources.json and pushes to GitHub
//   node hub-drive-sync.mjs --list "C:\Users\thoma\UPLOAD-DRIVE" [--by course|semester|year|programme]
//        makes hub-report\drive-links-template.csv with empty link cells (for OneDrive or by-hand linking)
//   --no-push   (with --go) do not push
// Several links files can be given at once (one per Google account). Run it inside C:\Users\thoma\toa-slim. Safe to run again: it replaces the old Drive entries, never touches other resources.
import fs from "node:fs";import path from "node:path";import {execFileSync} from "node:child_process";
const A=process.argv.slice(2),GO=A.includes("--go"),NOPUSH=A.includes("--no-push");
const arg=(n,d)=>{const i=A.indexOf(n);return i>=0&&A[i+1]?A[i+1]:d};
const die=m=>{console.error("\nStopped: "+m+"\n");process.exit(1)};
const PROGS=["Aerospace","Agricultural","Automobile","Biomedical","Chemical","Civil","Computer","Electrical & Electronic","Geological","Geomatic","Industrial","Marine","Materials","Mechanical","Metallurgical","Petrochemical","Petroleum","Telecommunication"];
const q=c=>'"'+String(c==null?"":c).replace(/"/g,'""')+'"';
function parseCSV(t){t=t.replace(/^\ufeff/,"");const nl=t.indexOf("\n"),head=t.slice(0,nl>0?nl:t.length),D=(head.match(/;/g)||[]).length>(head.match(/,/g)||[]).length?";":",";
 const rows=[];let r=[],f="",qq=false;for(let i=0;i<t.length;i++){const c=t[i];if(qq){if(c==='"'){if(t[i+1]==='"'){f+='"';i++}else qq=false}else f+=c}else if(c==='"')qq=true;else if(c===D){r.push(f);f=""}else if(c==="\n"){r.push(f.replace(/\r$/,""));rows.push(r);r=[];f=""}else f+=c}
 if(f!==""||r.length){r.push(f.replace(/\r$/,""));rows.push(r)}
 const h=rows.shift().map(x=>x.trim().toLowerCase());return rows.filter(x=>x.some(v=>v.trim()!=="")).map(x=>{const o={};h.forEach((k,i)=>o[k]=(x[i]||"").trim());return o})}
const KIND={"past questions":{type:"Past questions",label:"All past questions"},"solutions":{type:"Past questions",label:"All solutions"},"notes":{type:"Study materials",label:"All notes and slides"},"videos":{type:"Videos",label:"Video folder"},"youtube guides":{type:"Videos",label:"YouTube guides"},"assignments":{type:"Study materials",label:"All assignments",category:"Assignments"}};
// ---------- --list : make an empty template from an UPLOAD folder
if(A.includes("--list")){const dir=arg("--list","");if(!dir||!fs.existsSync(dir))die('give the folder, e.g.  node hub-drive-sync.mjs --list "C:\\Users\\thoma\\UPLOAD-DRIVE"');
 const BY=arg("--by","semester");if(!/^(course|semester|year|programme)$/.test(BY))die("--by must be course, semester, year or programme.");
 const subs=d=>fs.readdirSync(d,{withFileTypes:true}).filter(e=>e.isDirectory()).map(e=>e.name);const out=[];
 for(const p of subs(dir)){const fy=/^first ?year$/i.test(p);const years=fy?[["1",path.join(dir,p)]]:subs(path.join(dir,p)).map(y=>[(/^Year (\d)$/.exec(y)||(/^All Years$/i.test(y)?[0,"All"]:[]))[1],path.join(dir,p,y)]).filter(x=>x[0]);
  for(const [y,yd] of years){if(BY==="programme"){out.push([p,"","","",""]);break}
   if(BY==="year"){out.push([fy?"FIRST YEAR":p,y,"","",""]);continue}
   for(const s of subs(yd)){const m=/^Semester (\d)$/.exec(s)||(/^All Semesters$/i.test(s)?[0,""]:null);if(!m)continue;
    if(BY==="semester"){out.push([fy?"FIRST YEAR":p,y,m[1],"",""]);continue}
    for(const c of subs(path.join(yd,s)))if(c!=="Timetables")for(const k of subs(path.join(yd,s,c)))if(KIND[k.toLowerCase()])out.push([fy?"FIRST YEAR":p,y,m[1],c,k])}}}
 fs.mkdirSync("hub-report",{recursive:true});const f=path.join("hub-report","drive-links-template.csv");
 fs.writeFileSync(f,"\ufeff"+"programme,year,semester,course,kind,link\r\n"+out.map(r=>[...r,""].map(q).join(",")).join("\r\n"));
 console.log("\nMade "+out.length+" rows (one per "+BY+").\nOpen "+path.resolve(f)+" in Excel, paste each shared folder link into the 'link' column, save as CSV, then run:\n  node hub-drive-sync.mjs hub-report\\drive-links-template.csv\n");process.exit(0)}
// ---------- apply links
const CSVS=A.filter(a=>!a.startsWith("--"));if(!CSVS.length||CSVS.some(f=>!fs.existsSync(f)))die("give the links file(s), e.g.  node hub-drive-sync.mjs drive-links.csv   (several files are fine: one per Google account)");
if(!fs.existsSync("resources.json"))die("run this inside your toa-slim folder (the one with resources.json).");
const rows=[].concat.apply([],CSVS.map(f=>parseCSV(fs.readFileSync(f,"utf8")))).filter(r=>r.programme&&!r.programme.startsWith("#"));
const today=new Date().toISOString().slice(0,10),entries=[],bad=[],seen=new Set();
rows.forEach((r,i)=>{const line=i+2,fy=/^first ?year$/i.test(r.programme),prog=fy?"All":PROGS.find(p=>p.toLowerCase()===r.programme.toLowerCase());
 if(!prog){bad.push("row "+line+": unknown programme '"+r.programme+"'");return}
 if(!/^https:\/\//i.test(r.link||"")){if(r.link)bad.push("row "+line+": link must start with https://");return}
 const year=fy?1:(/^[1-4]$/.test(r.year)?+r.year:"All"),sem=/^[12]$/.test(r.semester)?+r.semester:"All",course=r.course||"",kd=KIND[(r.kind||"").toLowerCase()];
 const key=[r.programme,year,sem,course,r.kind,r.link].join("|");if(seen.has(key))return;seen.add(key);
 const where=(fy?"First year":prog)+(year!=="All"&&!fy?" Year "+year:"")+(sem!=="All"?" Semester "+sem:"");
 const e={type:kd?kd.type:"Study materials",programme:prog,year,semester:sem,course,
  title:course?(course+": "+(kd?kd.label:"All materials")+" (online folder)"):(where+": all materials (online folder)"),
  link:r.link,note:"Opens an online folder with all the files.",date:today,drive:true};if(kd&&kd.category)e.category=kd.category;if(fy)e.firstYear=true;entries.push(e)});
const tally={};entries.forEach(e=>{const k=(e.firstYear?"FIRST YEAR":e.programme)+" Year "+e.year;tally[k]=(tally[k]||0)+1});
console.log("\nRows read: "+rows.length+"   Drive links to add: "+entries.length+"   Problems: "+bad.length);
Object.keys(tally).sort().forEach(k=>console.log("  "+String(tally[k]).padStart(5)+"  "+k));
if(bad.length){console.log("\nProblems (these rows are skipped):");bad.slice(0,15).forEach(b=>console.log("  "+b))}
if(!GO){console.log("\nPREVIEW ONLY. Nothing changed. If it looks right, run again with  --go  (or drag the file onto drive-sync.bat).\n");process.exit(0)}
const data=JSON.parse(fs.readFileSync("resources.json","utf8").replace(/,\s*([\]}])/g,"$1"));data.resources=data.resources||[];data.notices=data.notices||[];
const before=data.resources.length;data.resources=data.resources.filter(x=>!x.drive).concat(entries);
fs.copyFileSync("resources.json","resources.backup-drive.json");fs.writeFileSync("resources.json",JSON.stringify(data,null,1));
console.log("\nresources.json updated: "+(before-data.resources.length+entries.length)+" old Drive links replaced, "+entries.length+" added. Backup: resources.backup-drive.json");
if(NOPUSH){console.log("Not pushed (--no-push).\n");process.exit(0)}
try{execFileSync("git",["add","-A","resources.json"],{stdio:"inherit"});execFileSync("git",["commit","-m","Add online folder links"],{stdio:"inherit"});execFileSync("git",["push"],{stdio:"inherit"});console.log("\nPushed. Wait 2 minutes, then open the site.\n")}
catch(e){console.log("\nThe file was updated but the push failed. Run these one at a time:  git add -A   then   git commit -m links   then   git push\n")}
