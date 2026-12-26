#!/usr/bin/env node
// TOA Hub: puts your YouTube links (saved in hub-videos.csv by the course sorter) on the website as playable video cards.
//   node hub-videos-sync.mjs           PREVIEW only
//   node hub-videos-sync.mjs --go      updates resources.json and pushes to GitHub  (--no-push to skip the push)
// Run inside your project folder (the one with resources.json). Safe to run again: it only replaces its own video entries.
import fs from "node:fs";import {execFileSync} from "node:child_process";
const A=process.argv.slice(2),GO=A.includes("--go"),NOPUSH=A.includes("--no-push");
const die=m=>{console.error("\nStopped: "+m+"\n");process.exit(1)};
if(!fs.existsSync("resources.json"))die("run this inside your project folder (the one with resources.json).");
if(!fs.existsSync("hub-videos.csv"))die("hub-videos.csv not found. Run arrange-course.bat first and add some YouTube links.");
const PROGS=["Aerospace","Agricultural","Automobile","Biomedical","Chemical","Civil","Computer","Electrical & Electronic","Geological","Geomatic","Industrial","Marine","Materials","Mechanical","Metallurgical","Petrochemical","Petroleum","Telecommunication"];
function parse(t){t=t.replace(/^\ufeff/,"");const rows=[];let r=[],f="",q=false;for(let i=0;i<t.length;i++){const c=t[i];if(q){if(c==='"'){if(t[i+1]==='"'){f+='"';i++}else q=false}else f+=c}else if(c==='"')q=true;else if(c===","){r.push(f);f=""}else if(c==="\n"){r.push(f.replace(/\r$/,""));rows.push(r);r=[];f=""}else f+=c}
 if(f!==""||r.length){r.push(f.replace(/\r$/,""));rows.push(r)}const h=rows.shift().map(x=>x.trim().toLowerCase());return rows.filter(x=>x.some(v=>v.trim())).map(x=>{const o={};h.forEach((k,i)=>o[k]=(x[i]||"").trim());return o})}
const today=new Date().toISOString().slice(0,10),entries=[],bad=[],seen=new Set();
parse(fs.readFileSync("hub-videos.csv","utf8")).forEach((r,i)=>{const fy=/^first ?year$/i.test(r.programme),prog=fy?"All":PROGS.find(p=>p.toLowerCase()===(r.programme||"").toLowerCase());
 if(!prog){bad.push("row "+(i+2)+": unknown programme '"+r.programme+"'");return}if(!/^https?:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\//i.test(r.link||"")){bad.push("row "+(i+2)+": not a YouTube link");return}
 if(seen.has(r.link))return;seen.add(r.link);
 const e={type:"Videos",programme:prog,year:fy?1:(+r.year||"All"),semester:+r.semester||"All",course:r.course||"",title:r.title||"Video",link:r.link,note:"",date:today,yt:true};if(fy)e.firstYear=true;entries.push(e)});
const tally={};entries.forEach(e=>{const k=e.course||"(no course)";tally[k]=(tally[k]||0)+1});
console.log("\nVideos to put on the site: "+entries.length+"   Problems: "+bad.length);Object.keys(tally).sort().forEach(k=>console.log("  "+String(tally[k]).padStart(4)+"  "+k));
if(bad.length){console.log("\nProblems (skipped):");bad.slice(0,10).forEach(b=>console.log("  "+b))}
if(!GO){console.log("\nPREVIEW ONLY. Nothing changed. Run again with --go (or use videos-sync.bat).\n");process.exit(0)}
const data=JSON.parse(fs.readFileSync("resources.json","utf8").replace(/,\s*([\]}])/g,"$1"));data.resources=(data.resources||[]).filter(x=>!x.yt).concat(entries);data.notices=data.notices||[];
fs.copyFileSync("resources.json","resources.backup-videos.json");fs.writeFileSync("resources.json",JSON.stringify(data,null,1));console.log("\nresources.json updated with "+entries.length+" videos. Backup: resources.backup-videos.json");
if(NOPUSH){console.log("Not pushed.\n");process.exit(0)}
try{execFileSync("git",["add","resources.json"],{stdio:"inherit"});execFileSync("git",["commit","-m","Add YouTube videos"],{stdio:"inherit"});execFileSync("git",["push"],{stdio:"inherit"});console.log("\nPushed. Wait 2 minutes, then open the site.\n")}
catch(e){console.log("\nThe file was updated but the push failed. Run:  git add -A   then   git commit -m videos   then   git push\n")}
