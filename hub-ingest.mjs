#!/usr/bin/env node
// TOA Hub: STRICT uploader. It never guesses. A file is placed by the folder it sits in:
//
//   <UPLOAD>\<Programme>\Year <N>\Semester <N>\<COURSE CODE Course Name>\<Kind>\file.pdf
//   <UPLOAD>\FIRST YEAR\Semester <N>\<COURSE CODE Course Name>\<Kind>\file.pdf      (common first-year courses)
//   <Kind> = Notes / Slides / Textbooks / Assignments  -> Study materials
//            Past Questions / Past Papers              -> Past questions
//            Solutions / Answers / Marking Scheme      -> Past questions (shown as solutions)
//            Videos  (put a links.txt with lines:  Title | https://youtube.com/...)  -> Videos
//   Timetables: put them in a folder called Timetables inside the Semester (or Year) folder.
//
//   node hub-ingest.mjs "C:\Users\thoma\UPLOAD"            PREVIEW: checks everything, changes nothing
//   node hub-ingest.mjs "C:\Users\thoma\UPLOAD" --go       copies, registers and pushes to GitHub in batches
//   --budget-mb 1200   total size allowed for the whole site (default 1200)
//   --max-mb 20        a single file bigger than this is not put on the site (listed for Google Drive instead)
//   --batch-mb 150     size of each push (default 150)
//   --no-push          do everything except pushing
// Run it inside your project folder (toa-slim). It can be stopped and run again: finished files are skipped.
import fs from "node:fs";import path from "node:path";import crypto from "node:crypto";import {execFileSync} from "node:child_process";
const A=process.argv.slice(2),SRC=A.find(a=>!a.startsWith("--")&&!/^\d+$/.test(a)),GO=A.includes("--go"),NOPUSH=A.includes("--no-push");
const arg=(n,d)=>{const i=A.indexOf(n);return i>=0&&A[i+1]?+A[i+1]:d};
const BUDGET=arg("--budget-mb",1200),MAXMB=arg("--max-mb",20),BATCH=arg("--batch-mb",150),MB=1048576;
const die=m=>{console.error("\nStopped: "+m+"\n");process.exit(1)};
if(!SRC||!fs.existsSync(SRC))die('give the folder to upload, e.g.  node hub-ingest.mjs "C:\\Users\\me\\UPLOAD"');
if(!fs.existsSync("resources.json"))die("run this inside your project folder (it must contain resources.json).");
const today=new Date().toISOString().slice(0,10);
// ---------- known names (must match the website exactly)
const PROGS=["Aerospace","Agricultural","Automobile","Biomedical","Chemical","Civil","Computer","Electrical & Electronic","Geological","Geomatic","Industrial","Marine","Materials","Mechanical","Metallurgical","Petrochemical","Petroleum","Telecommunication"];
function progOf(seg){const t=seg.toLowerCase().replace(/[_\-.&]+/g," ").replace(/\b(engineering|eng|department|dept|of|and|the)\b/g," ").replace(/\s+/g," ").trim();
 if(/^(electrical|eee|electronic|electrical electronic|electrical electronics?)$/.test(t))return"Electrical & Electronic";
 const m=[["aerospace","Aerospace"],["agric","Agricultural"],["automob","Automobile"],["automotive","Automobile"],["biomedical","Biomedical"],["chemical","Chemical"],["civil","Civil"],["computer","Computer"],["geological","Geological"],["geomatic","Geomatic"],["industrial","Industrial"],["marine","Marine"],["materials","Materials"],["mechanical","Mechanical"],["metallurgical","Metallurgical"],["petrochemical","Petrochemical"],["petroleum","Petroleum"],["telecom","Telecommunication"]];
 for(const [k,v] of m)if(t===k||t.startsWith(k))return v;return""}
const isFY=s=>/^((first|1st)[ _\-]*year|common)/i.test(s.trim());
function yearOf(s){const t=s.toLowerCase().replace(/[_\-.]+/g," ");let m=/^(?:year|yr|level)\s*([1-4])(?:00)?$/.exec(t)||/^([1-4])(?:st|nd|rd|th)?\s*year$/.exec(t)||/^level\s*([1-4])00$/.exec(t)||/^([1-4])00$/.exec(t);return m?+m[1]:0}
function semOf(s){const t=s.toLowerCase().replace(/[_\-.]+/g," ");let m=/^sem(?:ester)?\s*([12])$/.exec(t)||/^([12])(?:st|nd)?\s*sem(?:ester)?$/.exec(t)||/^s\s*([12])$/.exec(t);if(m)return+m[1];if(/^first sem(ester)?$/.test(t))return 1;if(/^second sem(ester)?$/.test(t))return 2;return 0}
function kindOfFolder(s){const t=s.toLowerCase().replace(/[_\-.]+/g," ").trim();
 if(/^time ?tables?$|^timetable|^schedule/.test(t))return"Timetables";
 if(/(solution|solns?|answers?|marking ?scheme|mark ?scheme)/.test(t))return"Solutions";
 if(/(past|exam|question|paper|quiz|test|mid ?sem)/.test(t))return"Past questions";
 if(/^video|lecture video|tutorial video/.test(t))return"Videos";
 if(/(note|slide|text ?book|book|assignment|lab|handout|tutorial|material|reference|lecture|resource|study|manual|project|report|sample)/.test(t))return"Study materials";return""}
function kindOfFile(n){const t=n.toLowerCase().replace(/[_\-.]+/g," ");if(/time ?table/.test(t))return"Timetables";if(/(solution|solns?|answers?|marking scheme)/.test(t))return"Solutions";if(/(past question|past paper|exam|quiz|mid ?sem|questions?\b)/.test(t))return"Past questions";return"Study materials"}
const VIDEO=/\.(mp4|mkv|mov|avi|webm|m4v|wmv)$/i,DOC_OK=/\.(pdf|docx?|pptx?|xlsx?|csv|txt|md|rtf|odt|odp|ods|zip|rar|7z|jpe?g|png|gif|webp|bmp|heic|m|mlx|slx|c|cpp|h|py|ipynb|java|tex|dwg|dxf|dft|par|asm|v|vhd)$/i;
const CODE=/\b([A-Za-z]{2,5})\s?-?\s?(\d{3})\b/;
function prettyCourse(s){let t=s.replace(/[_\-.]+/g," ").replace(/\s+/g," ").trim();const m=CODE.exec(t);let code="";if(m){code=(m[1]+" "+m[2]).toUpperCase();t=t.replace(m[0]," ").replace(/\s+/g," ").trim()}
 if(t&&t===t.toUpperCase())t=t.toLowerCase().split(" ").map(w=>/^(i|ii|iii|iv|v|vi)$/.test(w)?w.toUpperCase():w[0].toUpperCase()+w.slice(1)).join(" ");
 return{name:(code+(code&&t?" ":"")+t).trim(),hasCode:!!code}}
function junk(rel,size){const segs=rel.split("/"),dirs=segs.slice(0,-1),f=segs[segs.length-1],low=f.toLowerCase();
 if(dirs.some(d=>/^\.?ipynb[_-]?checkpoints$/i.test(d))||/-checkpoint(\.[a-z0-9]+)?$/i.test(f))return"notebook auto-save";
 if(dirs.some(d=>/^__pycache__$/i.test(d))||/\.pyc$/i.test(low))return"Python cache";
 if(dirs.some(d=>/^arduino[._-][a-z0-9]+[._-][a-z0-9]+$/i.test(d))||/\.(eep|elf|hex|map)$/i.test(low))return"Arduino build files";
 if(/^(\.ds_store|thumbs\.db|desktop\.ini)$/i.test(low)||/^~\$/.test(f)||/\.(tmp|bak|crdownload|part|exe|msi|dll|lnk)$/i.test(low))return"temporary or system file";
 if(dirs.some(d=>/^\d{5,}$/.test(d)))return"folder named only with a number";
 if(dirs.some(d=>/^(node_modules|\.git|\.vscode|\.idea)$/i.test(d)))return"software project folder";return""}
const slug=s=>s.normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/&/g,"and").replace(/[#?%+:*"<>|\\\/]+/g,"").replace(/[\s_]+/g,"-").replace(/-+/g,"-").replace(/^[-.]+|[-.]+$/g,"")||"file";
// ---------- scan + classify
const plan=[],problems=[],videosAside=[],ytEntries=[];let junked=0;
function walk(d,cb){for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name);if(e.isDirectory())walk(p,cb);else if(e.isFile())cb(p)}}
walk(SRC,full=>{
 const rel=path.relative(SRC,full).split(path.sep).join("/"),segs=rel.split("/"),fname=segs[segs.length-1],dirs=segs.slice(0,-1),size=fs.statSync(full).size;
 const bad=(why)=>problems.push({rel,why});
 const j=junk(rel,size);if(j){junked++;return}
 let i=0,prog="",year=0,sem=0,fy=false,allYear=false;
 if(!dirs.length)return bad("file is at the top of the upload folder: put it inside Programme > Year > Semester > Course");
 if(isFY(dirs[0])){fy=true;prog="All";year=1;i=1}
 else{prog=progOf(dirs[0]);if(!prog)return bad('"'+dirs[0]+'" is not a programme name. Use one of: '+PROGS.join(", "));i=1;
  if(dirs[i]!==undefined&&yearOf(dirs[i])){year=yearOf(dirs[i]);i++}
  else if(dirs[i]!==undefined&&/^all years?$/i.test(dirs[i])){allYear=true;i++}}
 let allSem=false;
 if(dirs[i]!==undefined&&semOf(dirs[i])){sem=semOf(dirs[i]);i++}
 else if(dirs[i]!==undefined&&/^all semesters?$/i.test(dirs[i])){allSem=true;i++}
 const rest=dirs.slice(i);
 let course="",kind="",courseDir="";
 // timetable folder directly at semester/year level
 if(rest.length&&kindOfFolder(rest[0])==="Timetables"&&!CODE.test(rest[0])){kind="Timetables"}
 else if(rest.length){course=prettyCourse(rest[0]).name;courseDir=rest[0];
  for(const r of rest.slice(1)){const k=kindOfFolder(r);if(k){kind=k;break}}
  if(!kind)kind=kindOfFile(fname)}
 else{ if(/time ?table|schedule/i.test(fname))kind="Timetables";else return bad("file is not inside a course folder (put it in Programme > Year > Semester > COURSE folder)")}
 if(!fy&&!year&&!allYear&&kind!=="Timetables")return bad("no Year folder found (use folders like Year 2)");
 if(!sem&&!allSem&&kind!=="Timetables"&&!fy)return bad("no Semester folder found (use Semester 1 or Semester 2)");
 if(fy&&!sem&&!allSem&&kind!=="Timetables")return bad("first-year files need a Semester folder (Semester 1 or Semester 2)");
 if(fy&&!course&&kind!=="Timetables")return bad("first-year file is not inside a course folder");
 // videos
 if(kind==="Videos"||VIDEO.test(fname)){
  if(/^links?\.txt$/i.test(fname)){fs.readFileSync(full,"utf8").split(/\r?\n/).forEach(l=>{const m=/^\s*(.+?)\s*[|,]\s*(https?:\/\/\S+)\s*$/.exec(l)||/^\s*()(https?:\/\/\S+)\s*$/.exec(l);if(m)ytEntries.push({prog,year,sem,course,fy,title:m[1]||("Video"+(course?": "+course:"")),link:m[2]})});return}
  if(VIDEO.test(fname)){videosAside.push({rel,mb:(size/MB).toFixed(1)});return}}
 if(!DOC_OK.test(fname)&&!/\.[a-z0-9]{1,5}$/i.test(fname))return bad("file has no recognisable type");
 const type=kind==="Solutions"?"Past questions":kind;
 const entry={type,programme:fy?"All":prog,year:fy?1:(year||"All"),semester:sem||"All",course,title:fname.replace(/\.[^.]+$/,"").replace(/[_]+/g," ").replace(/\s+/g," ").trim(),note:"",date:today,new:true};
 if(kind==="Solutions")entry.category="Worked solutions";
 if(fy)entry.firstYear=true;
 if(type==="Past questions"){const y=/\b(19|20)\d{2}\b/.exec(fname);if(y)entry.examYear=+y[0]}
 const pri=kind==="Timetables"?0:(type==="Past questions"?1:2);
 plan.push({full,rel,size,entry,pri,kind,prog:fy?"First year":prog,year,sem,course})});
// ---------- duplicates, existing, budget
const data=JSON.parse(fs.readFileSync("resources.json","utf8").replace(/,\s*([\]}])/g,"$1"));data.resources=data.resources||[];data.notices=data.notices||[];
const have=new Set(data.resources.map(x=>String(x.link||"").toLowerCase()));
let siteB=0;if(fs.existsSync("files"))walk("files",p=>{siteB+=fs.statSync(p).size});
const seenH=new Set(),keep0=[],tooBig=[],overBudget=[],dupes=[];
plan.sort((a,b)=>a.pri-b.pri||a.size-b.size);
for(const f of plan){
 if(f.size>MAXMB*MB){tooBig.push(f);continue}
 const h=crypto.createHash("sha1").update(fs.readFileSync(f.full)).digest("hex")+"|"+f.entry.programme+"|"+f.entry.year+"|"+f.entry.semester+"|"+f.entry.course+"|"+f.entry.type;
 if(seenH.has(h)){dupes.push(f);continue}seenH.add(h);keep0.push(f)}
// ---------- target paths
const taken=new Set();keep0.forEach(f=>{const e=f.entry,ys=e.year==="All"?"All-years":"Year-"+e.year,ss=e.semester==="All"?"All-semesters":"Semester-"+e.semester;
 const dir=["files",slug(e.programme==="All"?"First-year":e.programme),ys,ss,e.course?slug(e.course):"",slug(e.type==="Past questions"&&e.category?"Solutions":e.type)].filter(Boolean).join("/");
 const base=slug(path.basename(f.full));let link=dir+"/"+base;
 // same file already uploaded earlier (same place, same size) -> skip it instead of renaming
 if(have.has(link.toLowerCase())&&fs.existsSync(link)&&fs.statSync(link).size===f.size&&!taken.has(link.toLowerCase())){f.existing=true;taken.add(link.toLowerCase());f.link=link;e.link=link;return}
 let n=1;while(taken.has(link.toLowerCase())||have.has(link.toLowerCase())){n++;link=dir+"/"+base.replace(/(\.[^.]*)?$/,"-"+n+"$1")}
 taken.add(link.toLowerCase());f.link=link;e.link=link});
// ---------- budget: only NEW files count on top of what the site already holds
// FAIR ORDER: past questions and timetables first, but inside each group every programme+year gets a turn (so Year 2-4 are not squeezed out by small first-year files)
function fair(list){const out=[];for(const pri of [0,1,2]){const g=new Map();list.filter(f=>f.pri===pri).forEach(f=>{const k=f.prog+"|"+f.year;(g.get(k)||g.set(k,[]).get(k)).push(f)});const qs=[...g.values()].map(a=>a.sort((x,y)=>x.size-y.size));let left=true;while(left){left=false;for(const q of qs)if(q.length){out.push(q.shift());left=true}}}return out}
let used=siteB;const keep=[];
for(const f of fair(keep0)){if(f.existing){keep.push(f);continue}if(used+f.size>BUDGET*MB){overBudget.push(f);continue}used+=f.size;keep.push(f)}
const todo=keep.filter(f=>!f.existing);
// ---------- report
const q=c=>'"'+String(c==null?"":c).replace(/"/g,'""')+'"';fs.mkdirSync("hub-report",{recursive:true});
fs.writeFileSync("hub-report/ingest-problems.csv","\ufeff"+["file,problem"].concat(problems.map(p=>[q(p.rel),q(p.why)].join(","))).join("\r\n"));
fs.writeFileSync("hub-report/ingest-left-out.csv","\ufeff"+["file,size_mb,reason"].concat(tooBig.map(f=>[q(f.rel),(f.size/MB).toFixed(1),q("bigger than "+MAXMB+" MB")].join(",")).concat(overBudget.map(f=>[q(f.rel),(f.size/MB).toFixed(1),q("over the "+BUDGET+" MB budget")].join(",")),dupes.map(f=>[q(f.rel),(f.size/MB).toFixed(1),q("duplicate of another file in the same course")].join(",")),videosAside.map(v=>[q(v.rel),v.mb,q("video file: upload to YouTube and add a links.txt")].join(",")))).join("\r\n"));
const grp={};keep.forEach(f=>{const k=f.prog+" > "+(f.year?"Year "+f.year:"")+(f.sem?" Sem "+f.sem:"");const g=grp[k]||(grp[k]={n:0,c:new Set()});g.n++;if(f.course)g.c.add(f.course)});
console.log("\nUpload folder: "+SRC);
console.log("Files for the site: "+keep.length+". Already uploaded earlier: "+(keep.length-todo.length)+". New: "+todo.length+" ("+((used-siteB)/MB).toFixed(0)+" MB). Site total after: "+(used/MB).toFixed(0)+" of "+BUDGET+" MB");
const tc={};keep.forEach(f=>tc[f.entry.type]=(tc[f.entry.type]||0)+1);console.log("   "+Object.entries(tc).map(([k,v])=>k+": "+v).join(", ")+(ytEntries.length?", Video links: "+ytEntries.length:""));
console.log("Left out: bigger than "+MAXMB+" MB: "+tooBig.length+" | over budget: "+overBudget.length+" | duplicates: "+dupes.length+" | video files: "+videosAside.length+" | junk skipped: "+junked);
console.log("PROBLEMS (not placed, nothing guessed): "+problems.length);problems.slice(0,6).forEach(p=>console.log("   - "+p.rel.slice(0,70)+"\n       "+p.why));
console.log("\nWhere files will appear:");Object.entries(grp).sort().slice(0,25).forEach(([k,g])=>console.log("   "+k+": "+g.n+" files"+(g.c.size?", "+g.c.size+" courses":"")));if(Object.keys(grp).length>25)console.log("   ... and "+(Object.keys(grp).length-25)+" more groups");
console.log("\nReports: hub-report\\ingest-problems.csv  and  hub-report\\ingest-left-out.csv");
if(!GO){console.log("\nPREVIEW ONLY. Nothing was changed."+(problems.length?" Fix the PROBLEMS first (rename or move those folders), then run the preview again.":" If this looks right, run the same command with --go added.")+"\n");process.exit(0)}
// ---------- go: copy + register + push in batches
const git=(...a)=>execFileSync("git",a,{stdio:"inherit"});
function save(){const w=a=>a.map(x=>"    "+JSON.stringify(x)).join(",\n");fs.writeFileSync("resources.json",`{\n  "_help": ${JSON.stringify(data._help||"")},\n  "resources": [\n${w(data.resources)}\n  ],\n  "notices": [\n${w(data.notices)}\n  ]\n}\n`)}
function push(msg){if(NOPUSH)return;try{git("add","-A","files","resources.json");try{git("commit","-m",msg)}catch(e){return}
 for(let t=1;t<=3;t++){try{git("push");return}catch(e){console.log("  push attempt "+t+" failed"+(t<3?", syncing and retrying...":""));try{git("pull","--rebase","--autostash")}catch(e2){}}}die("could not push after 3 tries. Check your internet and GitHub sign-in, then run the same command again. It continues where it stopped.")}catch(e){die("git problem: "+e.message)}}
fs.copyFileSync("resources.json","resources.backup-"+today+".json");
let batch=[],bs=0,bn=0;
const flush=()=>{if(!batch.length)return;bn++;batch.forEach(f=>{fs.mkdirSync(path.dirname(f.link),{recursive:true});fs.copyFileSync(f.full,f.link);data.resources.push(f.entry);have.add(f.link.toLowerCase())});save();console.log("Batch "+bn+": "+batch.length+" files ("+(bs/MB).toFixed(0)+" MB)");push("Add resources (batch "+bn+")");batch=[];bs=0};
for(const f of todo){if(bs+f.size>BATCH*MB&&batch.length)flush();batch.push(f);bs+=f.size}flush();
if(ytEntries.length){let added=0;ytEntries.forEach(v=>{if(have.has(v.link.toLowerCase()))return;data.resources.push({type:"Videos",programme:v.fy?"All":v.prog,year:v.fy?1:(v.year||"All"),semester:v.sem||"All",course:v.course,title:v.title,link:v.link,note:"",date:today,new:true,...(v.fy?{firstYear:true}:{})});have.add(v.link.toLowerCase());added++});if(added){save();push("Add video links ("+added+")")}}
console.log("\nDone. "+todo.length+" files added. The site updates in a minute or two.\nLeft-out files are listed in hub-report\\ingest-left-out.csv\n");
