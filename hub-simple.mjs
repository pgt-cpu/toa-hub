#!/usr/bin/env node
// TOA Hub simple sorter. Keeps YOUR years, semesters and courses. Only tidies the names and
// splits each course into Notes, Assignments, Past Questions, YouTube Guides. Originals are never changed.
import fs from "node:fs";import path from "node:path";import os from "node:os";import readline from "node:readline";
const A=process.argv.slice(2),oi=A.indexOf("--out");
const OUT=oi>=0?A[oi+1]:path.join(os.homedir(),"UPLOAD-DRIVE"),CHECK=OUT+"-CHECK";
const dirs=A.filter((a,i)=>a!=="--out"&&(oi<0||i!==oi+1));
const PROGS=[["aeros","Aerospace"],["agric","Agricultural"],["automob","Automobile"],["biomed","Biomedical"],["petroch","Petrochemical"],["chem","Chemical"],["civil","Civil"],["comp","Computer"],["elect","Electrical & Electronic"],["geolog","Geological"],["geomat","Geomatic"],["indust","Industrial"],["marine","Marine"],["mater","Materials"],["mech","Mechanical"],["metall","Metallurgical"],["petr","Petroleum"],["telecom","Telecommunication"]];
const NUM={"1":1,"2":2,"3":3,"4":4,one:1,two:2,three:3,four:4,first:1,second:2,third:3,fourth:4,"1st":1,"2nd":2,"3rd":3,"4th":4};
const N="(1st|2nd|3rd|4th|first|second|third|fourth|one|two|three|four|[1-4])";
const clean=s=>s.toLowerCase().replace(/[_\-.,()]+/g," ").replace(/\s+/g," ").trim();
function semOf(s){const t=clean(s);const m=t.match(new RegExp("\\bsem(?:ester)? ?"+N+"\\b"))||t.match(new RegExp("\\b"+N+" sem(?:ester)?\\b"));return m&&NUM[m[1]]<3?NUM[m[1]]:0}
function yearOf(s){let t=clean(s);const x=new RegExp("\\bsem(?:ester)? ?"+N+"\\b"),z=new RegExp("\\b"+N+" sem(?:ester)?\\b");t=t.replace(x.test(t)?x:z," ");
 const m=t.match(new RegExp("\\b(?:year|yr|level|mech) ?"+N+"\\b"))||t.match(new RegExp("\\b"+N+" (?:year|yr)\\b"))||t.match(new RegExp("\\b[a-z]{3,} "+N+"\\b"));if(m)return NUM[m[1]];const l=t.match(/\b([1-4])00\b/);return l?+l[1]:0}
const FIX=[[/\bStrenght\b/gi,"Strength"],[/\bEngineering Material\b/gi,"Engineering Materials"],[/^Vibration\b/i,"Vibrations"]];
const spell=s=>FIX.reduce((t,[a,b])=>t.replace(a,b),s);
function fixNames(d){let n=0;for(const e of fs.readdirSync(d,{withFileTypes:true})){if(!e.isDirectory())continue;let p=path.join(d,e.name);const to=path.join(d,spell(e.name));
 if(to!==p){if(fs.existsSync(to))console.log("  Both names exist, left alone: "+p);else try{fs.renameSync(p,to);console.log("  Renamed: "+e.name+"  to  "+spell(e.name));p=to;n++}catch(x){console.log("  Could not rename (close that folder first): "+p)}}n+=fixNames(p)}return n}
function courseName(s){let t=s.replace(/_/g," ").replace(/^\s*[A-Za-z]{2,5}\s*\d{3}\s*[:\-]?\s*/,"").replace(/&/g," and ").replace(/\s+/g," ").trim().replace(/[ .\-]+$/,"");
 if(!t)t=s.trim();return spell(t.toLowerCase().split(" ").map((w,i)=>/^(i|ii|iii|iv|vi)$/.test(w)?w.toUpperCase():(i&&/^(and|of|to|in|for|the|on|with)$/.test(w)?w:w.charAt(0).toUpperCase()+w.slice(1))).join(" "))}
function kindOf(name,folders){for(const s of [name,...folders.slice().reverse()]){const t=" "+clean(s)+" ";
  if(/youtube|you tube|video|\.(mp4|mkv|avi|mov)\b/.test(s.toLowerCase()))return"YouTube Guides";
  if(/pass?co|past ?q|past ?question|past paper|quiz|exam|mid ?sem|end of sem|resit|\btest\b|\btrial questions?\b/.test(t))return"Past Questions";
  if(/assignment|\bassgn|\bassign\b|homework|home work/.test(t))return"Assignments";}return"Notes"}
function walk(d,rel,out,bad){let es;try{es=fs.readdirSync(d,{withFileTypes:true})}catch(e){bad.push(d);return}
 for(const e of es){const p=path.join(d,e.name);if(e.isDirectory())walk(p,rel.concat(e.name),out,bad);else if(!/^(desktop\.ini|thumbs\.db|\.ds_store)$/i.test(e.name)&&!e.name.startsWith("~$"))out.push({src:p,rel,name:e.name})}}
function plan(prog,f){let y=0,s=0,at=-1;
 for(let i=0;i<f.rel.length;i++){const sm=semOf(f.rel[i]),yr=yearOf(f.rel[i]);if(yr)y=yr;if(sm){s=sm;at=i;break}}
 if(!s){s=semOf(f.name);if(!y)y=yearOf(f.name)}
 if(!y||!s)return null;
 const guide=f.rel.some(x=>/youtube|video/i.test(x));
 const rest=f.rel.slice(at+1).filter(x=>!/youtube guide/i.test(x));
 const course=rest.length?courseName(rest[0]):"General";
 const sub=rest.slice(1).filter(x=>!/^(notes|assignments?|past ?questions|youtube guides?)$/.test(clean(x)));
 const kind=guide?"YouTube Guides":kindOf(f.name,rest.slice(1));
 return{dir:path.join(prog,"Year "+y,"Semester "+s,course,kind,...sub),course,kind,y,s}}
const rl=readline.createInterface({input:process.stdin,output:process.stdout});const lines=rl[Symbol.asyncIterator]();
const ask=async q=>{process.stdout.write(q);const r=await lines.next();return r.done?"":r.value.trim()};
if(!dirs.length){console.log("Drag a programme folder onto arrange-programme.bat.");process.exit(1)}
for(const dir of dirs){const base=path.basename(path.resolve(dir));const key=clean(base);let prog=(PROGS.find(p=>key.startsWith(p[0]))||[])[1];
 if(!prog){console.log("\nI do not recognise the programme folder \""+base+"\". Nothing copied.");continue}
 console.log("\nProgramme: "+prog);
 if(fs.existsSync(path.join(OUT,prog))){const n=fixNames(path.join(OUT,prog));console.log("This programme is already copied:\n  "+path.join(OUT,prog)+"\nNames fixed: "+n+". Nothing copied again. To sort it afresh, delete that folder and drag again.");continue}
 const files=[],bad=[];walk(path.resolve(dir),[],files,bad);
 const used=new Set(),jobs=files.map(f=>{const p=plan(prog,f);let d=p?path.join(OUT,p.dir):path.join(CHECK,prog,...f.rel);
  const ext=path.extname(f.name),stem=f.name.slice(0,f.name.length-ext.length);let to=path.join(d,f.name),n=2;
  while(used.has(to.toLowerCase()))to=path.join(d,stem+" ("+(n++)+")"+ext);used.add(to.toLowerCase());return{f,p,to}});
 const tally={};for(const j of jobs)if(j.p){const k="Year "+j.p.y+"  Semester "+j.p.s+"  "+j.p.course;tally[k]=tally[k]||{};tally[k][j.p.kind]=(tally[k][j.p.kind]||0)+1}
 for(const k of Object.keys(tally).sort())console.log("  "+k+":  "+Object.entries(tally[k]).map(([a,b])=>a+" "+b).join(", "));
 const lost=jobs.filter(j=>!j.p).length;
 console.log("\nFiles found: "+files.length+"   Placed: "+(files.length-lost)+"   No year or semester (go to CHECK): "+lost+(bad.length?"   Folders I could not open: "+bad.length:""));
 const rep=path.join(path.dirname(new URL(import.meta.url).pathname).replace(/^\/([A-Za-z]:)/,"$1"),"hub-report");
 const q=v=>'"'+String(v).replace(/"/g,'""')+'"';
 try{fs.mkdirSync(decodeURIComponent(rep),{recursive:true});fs.writeFileSync(path.join(decodeURIComponent(rep),"simple-report.csv"),"\ufefforiginal,goes to\r\n"+jobs.map(j=>q(j.f.src)+","+q(j.to)).join("\r\n"))}catch(e){console.log("Could not write the report. Close it in Excel.")}
 if((await ask("\nType YES and press Enter to copy, or just press Enter to stop: ")).toUpperCase()!=="YES"){console.log("Nothing copied.");continue}
 let ok=0;const fail=[];for(const j of jobs){try{fs.mkdirSync(path.dirname(j.to),{recursive:true});fs.copyFileSync(j.f.src,j.to);if(++ok%200===0)console.log("  copied "+ok)}catch(e){fail.push(j.f.src)}}
 console.log("\nAll done. Copied "+ok+" of "+files.length+".");if(fail.length){console.log("COULD NOT COPY "+fail.length+" (often OneDrive still syncing):");fail.slice(0,10).forEach(x=>console.log("  "+x))}}
rl.close();
