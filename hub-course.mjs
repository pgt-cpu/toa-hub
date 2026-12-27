#!/usr/bin/env node
// TOA Hub: COURSE SORTER. Drag ONE course folder (or several) onto arrange-course.bat.
// It asks which programme / year / semester, then COPIES the files (your originals are never changed) into:
//   UPLOAD-DRIVE\Programme\Year N\Semester N\COURSE NAME\{Notes | Past Questions | Solutions | Videos}
// with tidy file names. YouTube links are saved for the website (hub-videos.csv).
import zlib from "node:zlib";import fs from "node:fs";import path from "node:path";import os from "node:os";import crypto from "node:crypto";
const A=process.argv.slice(2);
const arg=(n,d)=>{const i=A.indexOf(n);return i>=0&&A[i+1]?A[i+1]:d};
const OUT=arg("--out",path.join(os.homedir(),"UPLOAD-DRIVE"));
const dirs=A.filter((a,i)=>!a.startsWith("--")&&A[i-1]!=="--out");
const PROGS=["Aerospace","Agricultural","Automobile","Biomedical","Chemical","Civil","Computer","Electrical & Electronic","Geological","Geomatic","Industrial","Marine","Materials","Mechanical","Metallurgical","Petrochemical","Petroleum","Telecommunication"];
// ---------- tiny question helper (works typed or piped)
const piped=!process.stdin.isTTY;let queue=piped?fs.readFileSync(0,"utf8").split(/\r?\n/):null;
import readline from "node:readline";const rl=piped?null:readline.createInterface({input:process.stdin,output:process.stdout});
const ask=q=>piped?Promise.resolve((process.stdout.write(q+"\n"),queue.length?queue.shift():"")):new Promise(r=>rl.question(q,r));
const say=s=>console.log(s);const die=m=>{console.error("\nStopped: "+m+"\n");process.exit(1)};
// ---------- naming (same rules as hub-arrange.mjs)
const CODE=/\b([A-Za-z]{2,5})\s?-?\s?(\d{3})\b/;
function clean(s){return s.normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[\u2018\u2019]/g,"'").replace(/[\u2013\u2014]/g,"-").replace(/[^\p{L}\p{N} \-_.,()&'+]/gu," ").replace(/_+/g," ").replace(/\s*-\s*copy\b/ig,"").replace(/\bcopy of\b/ig,"").replace(/\s+/g," ").trim()}
function cleanFile(f){const ext=path.extname(f).toLowerCase().replace(/[^a-z0-9.]/g,"");let b=clean(f.slice(0,f.length-path.extname(f).length)).replace(/[. ]+$/,"").replace(/^[-. ]+/,"");if(b.length>100)b=b.slice(0,100).trim();b=b?b[0].toUpperCase()+b.slice(1):b;return(b||"File")+ext}
function prettyCourse(s){let t=clean(s).replace(/[-.]+/g," ").replace(/\s+/g," ").trim();const m=CODE.exec(t);let code="",num="";if(m){code=(m[1]+" "+m[2]).toUpperCase();num=m[2];t=t.replace(m[0]," ").replace(/\s+/g," ").trim()}
 t=t.replace(/^[-&,() ]+|[-&,() ]+$/g,"").replace(/\s+/g," ").trim();
 if(t&&!/^[A-Z]{2,6}$/.test(t)&&(t===t.toUpperCase()||t===t.toLowerCase()))t=t.toLowerCase().split(" ").map((w,i)=>/^(i|ii|iii|iv|v|vi)$/.test(w)?w.toUpperCase():(i>0&&/^(and|of|the|to|in|for|with|on|at|by|a|an)$/.test(w))?w:w[0].toUpperCase()+w.slice(1)).join(" ");
 return{name:(code+(code&&t?" ":"")+t).trim(),code,num}}
const safeName=s=>s.replace(/[<>:"/\\|?*]+/g,"").replace(/\s+/g," ").trim().replace(/[. ]+$/,"")||"Course";
function kindOfFolder(s){const t=s.toLowerCase().replace(/[_\-.]+/g," ").trim();
 if(/(solution|solns?|answers?|marking ?scheme|mark ?scheme)/.test(t))return"Solutions";
 if(/(past|exam|question|paper|quiz|test|mid ?sem)/.test(t))return"Past Questions";
 if(/^video|lecture video|tutorial video/.test(t))return"Videos";
 if(/(note|slide|text ?book|book|assignment|lab|handout|tutorial|material|reference|lecture|resource|study|manual|project|report|sample)/.test(t))return"Notes";return""}
function kindOfFile(n){const t=n.toLowerCase().replace(/[_\-.]+/g," ");if(/(solution|solns?|answers?|marking scheme)/.test(t))return"Solutions";if(/(past question|past paper|exam|quiz|mid ?sem|test|questions?\b)/.test(t))return"Past Questions";return"Notes"}
// ---------- notes / past questions / solutions: decided file by file, never guessed ----------
const RXK={
 sol:/\b(solutions?|solns?|answers?|answer ?keys?|marking ?schemes?|mark ?schemes?|memo|memorandum|worked)\b/,
 pq:/\b(past ?questions?|past ?papers?|pq|pqs|exams?|examinations?|quiz|quizzes|mid ?sem(ester)?s?|mid ?terms?|end ?of ?(the )?sem(ester)?|finals?|re ?sit|supp|supplementary|trial|mock|question ?papers?|tests?|cats?|assessments?)\b/,
 note:/\b(lectures?|lec|notes?|slides?|chapters?|chap|weeks?|topics?|units?|modules?|handouts?|textbooks?|text ?books?|books?|ebooks?|tutorials?|assignments?|labs?|laborator(y|ies)|practicals?|manuals?|references?|summar(y|ies)|syllabus|outlines?|introduction|intro|presentations?|revision|preparation|prep|guides?|study|materials?|worksheets?|coursework|projects?|reports?)\b/,
 noteOver:/\b(notes?|slides?|lectures?|summar(y|ies)|revision|preparation|prep|guides?|study|tutorials?|assignments?|labs?)\b/};
const kn=s=>clean(String(s)).toLowerCase().replace(/[_\-.\/()]+/g," ").replace(/\s+/g," ").trim();
function zipEntry(buf,name){const eocd=buf.lastIndexOf(Buffer.from([0x50,0x4b,0x05,0x06]));if(eocd<0)return null;const cnt=buf.readUInt16LE(eocd+10);let p=buf.readUInt32LE(eocd+16);
 for(let i=0;i<cnt;i++){if(buf.readUInt32LE(p)!==0x02014b50)break;const method=buf.readUInt16LE(p+10),cs=buf.readUInt32LE(p+20),nl=buf.readUInt16LE(p+28),el=buf.readUInt16LE(p+30),cl=buf.readUInt16LE(p+32),lho=buf.readUInt32LE(p+42),nm=buf.toString("utf8",p+46,p+46+nl);
  if(nm===name){const ln=buf.readUInt16LE(lho+26),le=buf.readUInt16LE(lho+28),ds=lho+30+ln+le,d=buf.subarray(ds,ds+cs);return method===0?d:zlib.inflateRawSync(d)}p+=46+nl+el+cl}return null}
function peekText(file){try{const ext=(file.match(/\.([^.]+)$/)||[,""])[1].toLowerCase(),sz=fs.statSync(file).size;
 if(ext==="txt"||ext==="md")return fs.readFileSync(file,"utf8").slice(0,8000).toLowerCase();
 if(ext==="docx"&&sz<30*1048576){const d=zipEntry(fs.readFileSync(file),"word/document.xml");return d?d.toString("utf8").replace(/<[^>]+>/g," ").replace(/&[a-z]+;/g," ").replace(/\s+/g," ").toLowerCase().slice(0,8000):""}
 if(ext==="pdf"){const len=Math.min(sz,4*1048576),b=Buffer.alloc(len),fd=fs.openSync(file,"r");fs.readSync(fd,b,0,len,0);fs.closeSync(fd);const s=b.toString("latin1");let out="",pos=0,n=0;
  while(n<90&&out.length<12000){const i=s.indexOf("stream",pos);if(i<0)break;let st=i+6;if(s[st]==="\r")st++;if(s[st]==="\n")st++;const j=s.indexOf("endstream",st);if(j<0)break;pos=j+9;n++;let txt="";try{txt=zlib.inflateSync(b.subarray(st,j)).toString("latin1")}catch{txt=b.toString("latin1",st,Math.min(j,st+4000))}
   if(!/\bBT\b/.test(txt))continue;txt.replace(/\[((?:[^\]\\]|\\.)*)\]\s*TJ/g,(m,a)=>{out+=" "+(a.match(/\(((?:\\.|[^\\)])*)\)/g)||[]).map(x=>x.slice(1,-1)).join("");return""});txt.replace(/\(((?:\\.|[^\\)])*)\)\s*(?:Tj|'|")/g,(m,a)=>{out+=" "+a;return""})}
  return out.replace(/\\\d{3}|\\./g," ").replace(/\s+/g," ").toLowerCase().slice(0,8000)}}catch{}return""}
const TXT_PQ=[/examination/,/time allowed/,/duration\s*:/,/answer (all|any|four|five|three|two|one) /,/instructions to candidates/,/attempt (all|any)/,/question (one|1)\b/,/section a/,/total marks/,/candidates/,/\(\d+ marks?\)/];
const TXT_NOTE=[/learning (outcomes|objectives)/,/lecture \d/,/chapter \d/,/outline of/,/references/,/in this (lecture|chapter)/];
function classifyKind(e){const name=kn(e.fname.replace(/\.[^.]+$/,"")),ext=(e.fname.match(/\.([^.]+)$/)||[,""])[1].toLowerCase();let pq=0,sol=0,note=0;const why=[];
 if(RXK.sol.test(name)){sol+=5;why.push("name says solution/answers")}
 if(RXK.pq.test(name)){pq+=3;why.push("name looks like an exam, quiz or test")}
 if(RXK.note.test(name)){note+=3;why.push("name looks like notes or slides")}
 if(RXK.noteOver.test(name)&&RXK.pq.test(name))pq-=3;
 if(/\b(19[89]\d|20[0-3]\d)\b/.test(name)&&!RXK.note.test(name)){pq+=2;why.push("name has an exam year")}
 if(/^(ppt|pptx|key|odp)$/.test(ext)){note+=2;why.push("it is a slide file")}
 const n=e.dirs.length;e.dirs.forEach((d,i)=>{const t=kn(d),w=(i===n-1)?2:1,fs_=RXK.sol.test(t),fp=RXK.pq.test(t),fno=RXK.note.test(t);if(fs_){sol+=w;why.push("folder '"+d+"'")}else if(fp&&!fno){pq+=w;why.push("folder '"+d+"'")}else if(fno&&!fp){note+=w;why.push("folder '"+d+"'")}});
 const decide=()=>{const sc=[["Solutions",sol],["Past Questions",pq],["Notes",note]].sort((a,b)=>b[1]-a[1]);return sc[0][1]>=2&&sc[0][1]-sc[1][1]>=1?sc[0][0]:""};
 let k=decide();
 if(!k&&e.full){const t=peekText(e.full);if(t){const a=TXT_PQ.filter(r=>r.test(t)).length,b=TXT_NOTE.filter(r=>r.test(t)).length;if(a>=2){pq+=3;why.push("the text inside looks like an exam paper")}if(b>=2){note+=3;why.push("the text inside looks like lecture material")}if(/(solution|marking scheme|answer key)/.test(t.slice(0,600))){sol+=3}k=decide()}}
 return k?{kind:k,why:why.join("; ")}:{kind:"To Check",why:"not clear from the name, folder or text (scores: solutions "+sol+", past questions "+pq+", notes "+note+")"}}
function smoothKinds(list,dirOf,kindGet,kindSet,whyOf){const g=new Map();list.forEach(x=>{const k=dirOf(x);(g.get(k)||g.set(k,[]).get(k)).push(x)});let fixed=0;
 g.forEach(arr=>{const c={};arr.forEach(x=>{const k=kindGet(x);if(k==="Notes"||k==="Past Questions"||k==="Solutions")c[k]=(c[k]||0)+1});const tot=Object.values(c).reduce((a,b)=>a+b,0);if(tot<3)return;const top=Object.entries(c).sort((a,b)=>b[1]-a[1])[0];if(top[1]/tot<0.9)return;
  arr.forEach(x=>{if(kindGet(x)==="To Check"){kindSet(x,top[0]);whyOf(x,"same folder as "+top[1]+" other "+top[0]+" files");fixed++}})});return fixed}

const VIDEO=/\.(mp4|mkv|mov|avi|webm|m4v|wmv)$/i;
function junk(rel){const segs=rel.split("/"),f=segs[segs.length-1],low=f.toLowerCase();
 if(segs.slice(0,-1).some(d=>/^(\.ipynb_checkpoints|__pycache__|node_modules|\.git|\.vscode|\.idea)$/i.test(d)))return true;
 return /^(\.ds_store|thumbs\.db|desktop\.ini)$/i.test(low)||/^~\$/.test(f)||/\.(tmp|bak|crdownload|part|exe|msi|dll|lnk|pyc)$/i.test(low)||/-checkpoint(\.[a-z0-9]+)?$/i.test(f)}
const YT=/(https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?[^\s"'<>]*v=[\w-]{11}[^\s"'<>]*|shorts\/[\w-]{11}|playlist\?list=[\w-]+)|youtu\.be\/[\w-]{11}[^\s"'<>]*))/ig;
function walk(d,cb){for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name);if(e.isDirectory())walk(p,cb);else if(e.isFile())cb(p)}}
function hashFile(f,size){const fd=fs.openSync(f,"r");try{const h=crypto.createHash("sha1");h.update(String(size));const b=Buffer.alloc(Math.min(1048576,size));fs.readSync(fd,b,0,b.length,0);h.update(b);if(size>2097152){const c=Buffer.alloc(1048576);fs.readSync(fd,c,0,c.length,size-1048576);h.update(c)}return h.digest("hex")}finally{fs.closeSync(fd)}}
const csvq=c=>'"'+String(c==null?"":c).replace(/"/g,'""')+'"';
// ---------- main
if(!dirs.length||dirs.some(d=>!fs.existsSync(d)||!fs.statSync(d).isDirectory()))die("drag a course folder onto arrange-course.bat (or run: node hub-course.mjs \"C:\\path\\to\\course folder\")");
say("\n=== TOA Hub course sorter ===\nOriginals are never changed. Everything is copied into:\n  "+OUT+"\n");
let prog="";let fyMode=false;
async function pickProgramme(def){say("Which programme is this for?");PROGS.forEach((p,i)=>say("  "+String(i+1).padStart(2)+"  "+p));say("  "+(PROGS.length+1)+"  First year (common courses for everyone)");
 for(;;){const a=(await ask("Type the number"+(def?" [Enter = "+def+"]":"")+": ")).trim();if(!a&&def)return def;const n=+a;if(n>=1&&n<=PROGS.length)return PROGS[n-1];if(n===PROGS.length+1)return"FIRST YEAR";say("  Please type a number from 1 to "+(PROGS.length+1)+".")}}
let total=0;const videoRows=[];
for(const dir of dirs){
 const base=path.basename(path.resolve(dir));const pc=prettyCourse(base);
 say("\n--- Folder: "+base+" ---");
 if(!prog)prog=await pickProgramme("");else{const keep=(await ask("Same programme as before ("+prog+")? Press Enter for yes, or type N to change: ")).trim().toLowerCase();if(keep==="n")prog=await pickProgramme(prog)}
 fyMode=prog==="FIRST YEAR";
 let cname=pc.name;const nm=(await ask("Course name [Enter = "+(cname||"type a name")+"]: ")).trim();if(nm)cname=prettyCourse(nm).name||clean(nm);if(!cname)die("a course name is needed");
 const cp=CODE.exec(cname);let dy=fyMode?1:(cp&&/^[1-4]/.test(cp[2])?+cp[2][0]:0),ds=cp?((+cp[2].slice(-1))%2?1:2):0;
 let year=1;if(!fyMode){for(;;){const a=(await ask("Year (1-4)"+(dy?" [Enter = "+dy+"]":"")+": ")).trim();const v=a?+a:dy;if(v>=1&&v<=4){year=v;break}say("  Please type 1, 2, 3 or 4.")}}
 let sem=0;for(;;){const a=(await ask("Semester (1 or 2)"+(ds?" [Enter = "+ds+"]":"")+": ")).trim();const v=a?+a:ds;if(v===1||v===2){sem=v;break}say("  Please type 1 or 2.")}
 // scan files
 const files=[],links=[];
 walk(dir,full=>{const rel=path.relative(dir,full).split(path.sep).join("/");if(junk(rel))return;const size=fs.statSync(full).size;
  if(/\.(txt|url|md|csv)$/i.test(full)&&size<200000){try{const t=fs.readFileSync(full,"utf8");const m=t.match(YT);if(m){m.forEach(u=>links.push({title:"",link:u}));if(/links?|video|youtube/i.test(path.basename(full))||/\.url$/i.test(full))return}}catch{}}
  files.push({full,rel,size,name:path.basename(full)})});
 const plan=[],seen=new Map();let dupes=0;
 for(const f of files){const segs=f.rel.split("/").slice(0,-1);let kind="",why="";
  if(VIDEO.test(f.name))kind="Videos";else{const r=classifyKind({fname:f.name,dirs:segs,full:f.full});kind=r.kind;why=r.why}
  let nameOut=cleanFile(f.name);const ey=(/\b(19[89]\d|20[0-3]\d)\b/.exec(segs.join(" "))||[])[1];
  if(kind==="Past Questions"&&ey&&!/\b(19|20)\d\d\b/.test(nameOut))nameOut=ey+" "+nameOut;
  const key=hashFile(f.full,f.size)+"|"+kind;if(seen.has(key)){dupes++;continue}seen.set(key,1);plan.push({...f,kind,nameOut,why,segs})}
 smoothKinds(plan.filter(p=>p.kind!=="Videos"),p=>p.segs.join("/"),p=>p.kind,(p,k)=>{p.kind=k},(p,w)=>{p.why=w});
 // YouTube links typed by the user
 say("\nYouTube videos for this course (optional).\nPaste one per line as   Title | link   or just the link. Press Enter on an empty line when finished.");
 if(links.length)say("  Already found "+links.length+" YouTube link"+(links.length===1?"":"s")+" inside your folder.");
 for(;;){const l=(await ask("link> ")).trim();if(!l)break;const m=l.match(YT);if(!m){say("  That does not look like a YouTube link. Try again, or press Enter to finish.");continue}const title=l.includes("|")?l.split("|")[0].trim():"";links.push({title,link:m[0]})}
 const uniq=[];const sl=new Set();links.forEach(x=>{if(!sl.has(x.link)){sl.add(x.link);uniq.push(x)}});uniq.forEach((x,i)=>{if(!x.title)x.title="Video "+(i+1)});
 // summary
 const dest=path.join(OUT,fyMode?"FIRST YEAR":prog,fyMode?"":"Year "+year,"Semester "+sem,safeName(cname));
 const parts=dest.split(path.sep).filter(Boolean);const cnt={};plan.forEach(p=>cnt[p.kind]=(cnt[p.kind]||0)+1);
 say("\n==== PLAN ====\n  Course   : "+cname+"\n  Class    : "+(fyMode?"First year (common)":prog+", Year "+year)+", Semester "+sem+"\n  Goes to  : "+dest);
 ["Notes","Past Questions","Solutions","Videos","To Check"].forEach(k=>say("    "+k.padEnd(15)+String(cnt[k]||0).padStart(4)+" file"+((cnt[k]||0)===1?"":"s")));
 say("    YouTube links  "+String(uniq.length).padStart(4)+"\n  Duplicates skipped: "+dupes);
 plan.filter(p=>p.kind==="To Check").slice(0,5).concat(plan.filter(p=>p.kind!=="To Check").slice(0,5)).forEach(p=>say("    e.g. "+p.rel.slice(-44).padEnd(44)+"  ->  "+p.kind+"/"+p.nameOut.slice(0,30)));
 const go=(await ask("\nType YES to copy and save, or press Enter to skip this course: ")).trim().toUpperCase();
 if(go!=="YES"){say("Skipped.");continue}
 const used=new Set();let n=0;
 for(const p of plan){let o=p.nameOut,i=1;const ext=path.extname(o),b0=o.slice(0,o.length-ext.length);while(used.has((p.kind+"/"+o).toLowerCase())){i++;o=b0+" ("+i+")"+ext}used.add((p.kind+"/"+o).toLowerCase());
  const to=path.join(dest,p.kind,o);fs.mkdirSync(path.dirname(to),{recursive:true});if(!(fs.existsSync(to)&&fs.statSync(to).size===p.size)){fs.copyFileSync(p.full,to);n++}}
 if(uniq.length){const lt=path.join(dest,"Videos","links.txt");fs.mkdirSync(path.dirname(lt),{recursive:true});const old=fs.existsSync(lt)?fs.readFileSync(lt,"utf8"):"";const add=uniq.filter(x=>!old.includes(x.link)).map(x=>x.title+" | "+x.link);if(add.length)fs.writeFileSync(lt,old+(old&&!old.endsWith("\n")?"\n":"")+add.join("\n")+"\n");
  uniq.forEach(x=>videoRows.push([fyMode?"FIRST YEAR":prog,fyMode?1:year,sem,cname,x.title,x.link]))}
 total+=n;say("Copied "+n+" file"+(n===1?"":"s")+" into "+dest)}
// save video links for the website
if(videoRows.length){const f="hub-videos.csv";let cur=fs.existsSync(f)?fs.readFileSync(f,"utf8").replace(/^\ufeff/,""):"programme,year,semester,course,title,link";const have=new Set(cur.split(/\r?\n/).map(l=>(l.match(/"(https?:[^"]+)"\s*$/)||[])[1]).filter(Boolean));
 const add=videoRows.filter(r=>!have.has(r[5])).map(r=>r.map(csvq).join(","));fs.writeFileSync(f,"\ufeff"+cur.replace(/\s+$/,"")+"\n"+(add.length?add.join("\n")+"\n":""));
 say("\nSaved "+add.length+" new YouTube link"+(add.length===1?"":"s")+" in "+path.resolve(f)+".\nTo put them on the website, run videos-sync.bat.")}
say("\nAll done. Copied "+total+" file"+(total===1?"":"s")+" in total.\nNext: upload the programme folder inside "+OUT+" to Google Drive (see DRIVE-STEPS.md).\n");
if(rl)rl.close();
