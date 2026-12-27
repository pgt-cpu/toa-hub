#!/usr/bin/env node
// TOA Hub: AUTO-ARRANGER v2. Reads your messy resource folders and COPIES the files into a tidy UPLOAD folder:
//   UPLOAD\Programme\Year N\Semester N\COURSE CODE Name\{Notes | Past Questions | Solutions | Videos}
//   UPLOAD\FIRST YEAR\Semester N\COURSE CODE Name\...   (first-year courses, shared by everyone)
// It also: renames course folders to "CODE Name" (e.g. "aero261_dynamics" -> "AERO 261 Dynamics"), removes weird characters,
// fills in missing year / semester / course from neighbouring files and from the course code, and removes duplicates.
// Your originals are NEVER moved, changed or deleted.
// What it still cannot decide is copied to a separate folder  UPLOAD-CHECK  (never uploaded) and listed in arrange-review.csv.
//
//   node hub-arrange.mjs "C:\Users\thoma\OneDrive\Documents\CoE RESOURCES"          PREVIEW only (changes nothing)
//   node hub-arrange.mjs "C:\Users\thoma\OneDrive\Documents\CoE RESOURCES" --go     copies into UPLOAD
//   --out "C:\Users\thoma\UPLOAD"   where the tidy folder is made (default: UPLOAD in your user folder)
//   --max-mb 20                     files bigger than this are listed, not copied (they go to Google Drive instead)
//   --names-only                    folders are named with the course NAME only (e.g. "Dynamics") and the code is left out
//   --for-drive                     arrange EVERYTHING for Google Drive: no size limit, video files included (use with a different --out, e.g. UPLOAD-DRIVE)
//   --common-year1                  OPTIONAL: send every year-1 course to the shared FIRST YEAR folder (default: no, year-1 stays in its programme.
//                                   Only folders YOU named "First Year" / "Common" go to the First-year past questions section)
// Can be run again and again: files already copied are skipped.
import zlib from "node:zlib";import fs from "node:fs";import path from "node:path";import os from "node:os";import crypto from "node:crypto";
const A=process.argv.slice(2),SRC=A.find((a,i)=>!a.startsWith("--")&&!["--out","--max-mb","--programme","--catalog"].includes(A[i-1])),GO=A.includes("--go"),COMMON1=A.includes("--common-year1"),FORDRIVE=A.includes("--for-drive"),NAMESONLY=A.includes("--names-only");
const arg=(n,d)=>{const i=A.indexOf(n);return i>=0&&A[i+1]?A[i+1]:d};
const PROGARG=arg("--programme",""),CATFILE=arg("--catalog","hub-courses.json"),FLATNOTES=A.includes("--flat-notes"),FYFORCED=PROGARG==="FIRST YEAR";
const OUT=arg("--out",path.join(os.homedir(),"UPLOAD")),CHECK=OUT.replace(/[\\/]+$/,"")+"-CHECK",MAXMB=FORDRIVE?1e9:+arg("--max-mb",20),MB=1048576;
const die=m=>{console.error("\nStopped: "+m+"\n");process.exit(1)};
if(!SRC||!fs.existsSync(SRC))die('give the folder to arrange, e.g.  node hub-arrange.mjs "C:\\Users\\me\\Documents\\CoE RESOURCES"');
const rs=path.resolve(SRC).toLowerCase();for(const o of [OUT,CHECK]){const r=path.resolve(o).toLowerCase();if(r===rs||r.startsWith(rs+path.sep))die("the UPLOAD folder must be OUTSIDE the folder you are arranging. Use --out to choose another place.")}
// ---------- names (same rules as hub-ingest.mjs)
const PROGS=["Aerospace","Agricultural","Automobile","Biomedical","Chemical","Civil","Computer","Electrical & Electronic","Geological","Geomatic","Industrial","Marine","Materials","Mechanical","Metallurgical","Petrochemical","Petroleum","Telecommunication"];
function progOf(seg){const t=seg.toLowerCase().replace(/[_\-.&]+/g," ").replace(/\b(engineering|eng|department|dept|of|and|the)\b/g," ").replace(/\s+/g," ").trim();
 if(/^(electrical|eee|electronic|electrical electronic|electrical electronics?)$/.test(t))return"Electrical & Electronic";
 const m=[["aerospace","Aerospace"],["agric","Agricultural"],["automob","Automobile"],["automotive","Automobile"],["biomedical","Biomedical"],["chemical","Chemical"],["civil","Civil"],["computer","Computer"],["geological","Geological"],["geomatic","Geomatic"],["industrial","Industrial"],["marine","Marine"],["materials","Materials"],["mechanical","Mechanical"],["metallurgical","Metallurgical"],["petrochemical","Petrochemical"],["petroleum","Petroleum"],["telecom","Telecommunication"]];
 for(const [k,v] of m)if(t===k||t.startsWith(k))return v;return""}
const isFY=s=>/^(((first|1st)[ _\-]*year([ _\-]*(common|courses?|past[ _\-]*questions?))?)|common([ _\-]*(courses?|first[ _\-]*year))?)$/i.test(s.trim());
function yearOf(s){const t=s.toLowerCase().replace(/[_\-.]+/g," ").replace(/\s+/g," ").trim();const W={first:1,second:2,third:3,fourth:4,one:1,two:2,three:3,four:4};
 let m=/^(?:year|yr|level|l|y)\s*([1-4])(?:00)?$/.exec(t)||/^([1-4])(?:00)?\s*(?:level|l)$/.exec(t)||/^([1-4])(?:st|nd|rd|th)?\s*year$/.exec(t);if(m)return+m[1];
 m=/^(first|second|third|fourth)\s*year$/.exec(t)||/^year\s*(one|two|three|four)$/.exec(t);if(m)return W[m[1]];
 if(t.split(" ").length<=6){m=/\b([1-4])(?:st|nd|rd|th)\s*year\b/.exec(t)||/\byear\s*([1-4])\b/.exec(t)||/\b([1-4])00\s*level\b/.exec(t)||/\blevel\s*([1-4])00\b/.exec(t);if(m)return+m[1];m=/\b(first|second|third|fourth)\s*year\b/.exec(t);if(m)return W[m[1]]}return 0}
function semOf(s){const t=s.toLowerCase().replace(/[_\-.]+/g," ").replace(/\s+/g," ").trim();let m=/^sem(?:ester)?\s*([12])$/.exec(t)||/^([12])(?:st|nd)?\s*sem(?:ester)?$/.exec(t)||/^s\s*([12])$/.exec(t);if(m)return+m[1];if(/^first sem(ester)?$/.test(t))return 1;if(/^second sem(ester)?$/.test(t))return 2;
 if(t.split(" ").length<=6){m=/\b([12])(?:st|nd)\s*sem(?:ester)?\b/.exec(t)||/\bsem(?:ester)?\s*([12])\b/.exec(t);if(m)return+m[1];if(/\bfirst sem(ester)?\b/.test(t))return 1;if(/\bsecond sem(ester)?\b/.test(t))return 2}return 0}
function lev(a,b){const m=[];for(let i=0;i<=a.length;i++){m[i]=[i];}for(let j=1;j<=b.length;j++)m[0][j]=j;for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)m[i][j]=Math.min(m[i-1][j]+1,m[i][j-1]+1,m[i-1][j-1]+(a[i-1]===b[j-1]?0:1));return m[a.length][b.length]}
function isWrapper(s,prog){if(!prog)return false;const n=s.toLowerCase().replace(/[_\-.&]+/g," ").replace(/\s+/g," ").trim();const rest=n.replace(/\b(engineering|eng|department|dept|of|and|the)\b/g," ").replace(/\s+/g," ").trim();if(!rest)return false;
 if(!/\b(eng|engineering|department|dept)\b/.test(n)&&rest.split(" ").length>1)return false;
 const pw=prog.toLowerCase().replace(/&/g," ").split(/\s+/).filter(w=>w.length>2);const rw=rest.split(" ");
 return rw.length<=pw.length&&rw.every((w,i)=>pw.some(p=>lev(w,p)<=2))}
const SEMRX=/(?<![a-z])(?<!mid[\s_-]*)(?:([12])(?:st|nd)[\s_-]*sem(?:ester)?|sem(?:ester)?[\s_-]*([12])|(first|second)[\s_-]*sem(?:ester)?)(?![a-z0-9])/ig;
function semFromText(e){const found=new Set();for(const t of [...e.dirs,e.fname]){SEMRX.lastIndex=0;let m;while((m=SEMRX.exec(t))){found.add(m[1]||m[2]||(/^f/i.test(m[3])?"1":"2"))}}return found.size===1?+[...found][0]:0}
const strictKind=s=>/^(notes?|slides?|past (questions?|papers?)|questions?|exams?|solutions?|answers?|videos?|lectures?|lecture notes|tutorials?|assignments?|labs?|handouts?|text ?books?|books?|references?|materials?|resources?|quizzes|quiz|mid ?sems?|timetables?|others?|misc|files?|documents?|downloads?|new folder|untitled)$/.test(s.toLowerCase().replace(/[_\-.]+/g," ").replace(/\s+/g," ").trim());
function kindOfFolder(s){const t=s.toLowerCase().replace(/[_\-.]+/g," ").trim();
 if(/^time ?tables?$|^timetable|^schedule/.test(t))return"Timetables";
 if(/(solution|solns?|answers?|marking ?scheme|mark ?scheme)/.test(t))return"Solutions";
 if(/(past|exam|question|paper|quiz|test|mid ?sem)/.test(t))return"Past Questions";
 if(/^video|lecture video|tutorial video/.test(t))return"Videos";
 if(/(note|slide|text ?book|book|assignment|lab|handout|tutorial|material|reference|lecture|resource|study|manual|project|report|sample)/.test(t))return"Notes";return""}
function kindOfFile(n){const t=n.toLowerCase().replace(/[_\-.]+/g," ");if(/time ?table/.test(t))return"Timetables";if(/(solution|solns?|answers?|marking scheme)/.test(t))return"Solutions";if(/(past question|past paper|exam|quiz|mid ?sem|questions?\b)/.test(t))return"Past Questions";return"Notes"}
const VIDEO=/\.(mp4|mkv|mov|avi|webm|m4v|wmv)$/i,DOC_OK=/\.(pdf|docx?|pptx?|xlsx?|csv|txt|md|rtf|odt|odp|ods|zip|rar|7z|jpe?g|png|gif|webp|bmp|heic|m|mlx|slx|c|cpp|h|py|ipynb|java|tex|dwg|dxf|dft|par|asm|v|vhd)$/i;
const CODE=/\b([A-Za-z]{2,5})\s?-?\s?(\d{3})\b/;
// ---------- cleaning weird characters
function clean(s){return s.normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[\u2018\u2019]/g,"'").replace(/[\u2013\u2014]/g,"-")
 .replace(/[^\p{L}\p{N} \-_.,()&'+]/gu," ").replace(/_+/g," ").replace(/\s*-\s*copy\b/ig,"").replace(/\bcopy of\b/ig,"").replace(/\s+/g," ").trim()}
function cleanFile(f){const ext=path.extname(f).toLowerCase().replace(/[^a-z0-9.]/g,"");let b=clean(f.slice(0,f.length-path.extname(f).length)).replace(/[. ]+$/,"").replace(/^[-. ]+/,"");if(b.length>100)b=b.slice(0,100).trim();return(b||"file")+ext}
function prettyCourse(s){let t=clean(s).replace(/[-.]+/g," ").replace(/\s+/g," ").trim();const m=CODE.exec(t);let code="",num="";if(m){code=(m[1]+" "+m[2]).toUpperCase();num=m[2];t=t.replace(m[0]," ").replace(/\s+/g," ").trim()}
 t=t.replace(/^[-&,() ]+|[-&,() ]+$/g,"").replace(/\b(sem(ester)? ?[12]|year ?[1-4]|level ?[1-4]00)\b/ig,"").replace(/\s+/g," ").trim();
 if(t&&!/^[A-Z]{2,6}$/.test(t)&&(t===t.toUpperCase()||t===t.toLowerCase()))t=t.toLowerCase().split(" ").map((w,i)=>/^(i|ii|iii|iv|v|vi)$/.test(w)?w.toUpperCase():(i>0&&/^(and|of|the|to|in|for|with|on|at|by|a|an)$/.test(w))?w:w[0].toUpperCase()+w.slice(1)).join(" ");
 if(t.length>60)t=t.slice(0,60).trim();
 return{name:(code+(code&&t?" ":"")+t).trim(),code,num,title:t}}
function junk(segs){const dirs=segs.slice(0,-1),f=segs[segs.length-1],low=f.toLowerCase();
 if(dirs.some(d=>/^\.?ipynb[_-]?checkpoints$/i.test(d))||/-checkpoint(\.[a-z0-9]+)?$/i.test(f))return"notebook auto-save";
 if(dirs.some(d=>/^__pycache__$/i.test(d))||/\.pyc$/i.test(low))return"Python cache";
 if(dirs.some(d=>/^arduino[._-][a-z0-9]+[._-][a-z0-9]+$/i.test(d))||/\.(eep|elf|hex|map)$/i.test(low))return"Arduino build files";
 if(/^(\.ds_store|thumbs\.db|desktop\.ini)$/i.test(low)||/^~\$/.test(f)||/\.(tmp|bak|crdownload|part|exe|msi|dll|lnk)$/i.test(low))return"temporary or system file";
 if(dirs.some(d=>/^\d{5,}$/.test(d)))return"folder named only with a number";
 if(dirs.some(d=>/^(node_modules|\.git|\.vscode|\.idea)$/i.test(d)))return"software project folder";return""}
const csv=(rows,cols)=>"\ufeff"+cols.join(",")+"\n"+rows.map(r=>cols.map(c=>'"'+String(r[c]??"").replace(/"/g,'""')+'"').join(",")).join("\n")+"\n";
const STOP=new Set(["and","the","for","with","of","to","in","on","engineering","introduction","intro","notes","note","past","questions","question","exam","exams","paper","papers","solutions","slides","lecture","lectures","assignment","assignments","quiz","video","videos","pdf","new","folder","copy"]);
const toks=s=>clean(s).toLowerCase().split(/[^a-z0-9]+/).filter(w=>w.length>=3&&!STOP.has(w)&&!/^\d+$/.test(w));
// ---------- PASS 1: read every file's folders
const srcProg=FYFORCED?"":(PROGARG||progOf(path.basename(path.resolve(SRC))));
if(PROGARG&&!FYFORCED&&!/^(Aerospace|Agricultural|Automobile|Biomedical|Chemical|Civil|Computer|Electrical & Electronic|Geological|Geomatic|Industrial|Marine|Materials|Mechanical|Metallurgical|Petrochemical|Petroleum|Telecommunication)$/.test(PROGARG))die("unknown programme name: "+PROGARG);
const E=[],review=[],leftOut=[];let junked=0,seen=0;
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

const YTRX=/https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?[^\s"'<>]*v=[\w-]{11}[^\s"'<>]*|shorts\/[\w-]{11}|playlist\?list=[\w-]+)|youtu\.be\/[\w-]{11}[^\s"'<>]*)/ig;
function ytItems(t){const out=[];String(t).split(/\r?\n/).forEach(line=>{const m=line.match(YTRX);if(!m)return;let title=line.replace(/^\s*URL\s*=\s*/i,"").replace(YTRX," ").replace(/[|:\-\u2013\u2014>*#\[\]()]+/g," ").replace(/\s+/g," ").trim();if(/^(url|link|video|youtube)$/i.test(title))title="";m.forEach(l=>out.push({title:m.length===1?clean(title):"",link:l}))});return out}
function walk(d,cb){for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name);if(e.isDirectory())walk(p,cb);else if(e.isFile())cb(p)}}
walk(SRC,full=>{seen++;
 const rel=path.relative(SRC,full).split(path.sep).join("/"),segs=rel.split("/"),fname=segs[segs.length-1],dirs=segs.slice(0,-1),size=fs.statSync(full).size;
 if(junk(segs)){junked++;return}
 let isLinks=/^links?\.txt$/i.test(fname),linkItems=null,extraLinks=null;
 if(/\.(txt|url|md|csv)$/i.test(fname)&&size<300000){try{const t=fs.readFileSync(full,"utf8"),its=ytItems(t);if(its.length){const rest=t.replace(YTRX,"").replace(/\s+/g," ").trim();if(isLinks||/\.url$/i.test(fname)||rest.length<400||/link|video|youtube|playlist/i.test(fname)){isLinks=true;linkItems=its}else extraLinks=its}}catch{}}
 const isVid=VIDEO.test(fname);
 if(isVid&&!FORDRIVE){leftOut.push({file:rel,mb:(size/MB).toFixed(1),reason:"video file: upload it to YouTube and put the link in links.txt"});return}
 if(!isLinks&&!isVid&&!FORDRIVE&&!DOC_OK.test(fname)){review.push({file:rel,reason:"file type not supported",suggestion:""});return}
 if(size>MAXMB*MB&&!isLinks){leftOut.push({file:rel,mb:(size/MB).toFixed(1),reason:"bigger than "+MAXMB+" MB: use a Google Drive link instead"});return}
 const e={full,rel,fname,dirs,size,isLinks,linkItems,extraLinks,isVid,prog:srcProg,fy:FYFORCED,year:0,sem:0,course:null,kind:"",examYear:"",inferred:[],solid:true};let lastMark=-1;
 dirs.forEach((s,i)=>{
  if(isFY(s)&&!e.fy){e.fy=true;lastMark=i;return}
  if(!e.prog){const p=progOf(s);if(p){e.prog=p;lastMark=i;return}}
  const y=yearOf(s);if(y&&!e.year){e.year=y;lastMark=i;return}
  const m=semOf(s);if(m&&!e.sem){e.sem=m;lastMark=i;return}
  if(CODE.test(s)&&!e.course){e.course=prettyCourse(s);return}
  const k=kindOfFolder(s);if(k==="Timetables"||k==="Videos"){if(!e.kind)e.kind=k}
  const ey=/\b(19[89]\d|20[0-3]\d)\b/.exec(s);if(ey&&!e.examYear)e.examYear=ey[1];
 });
 if(!e.course){const m=CODE.exec(clean(fname));if(m){e.course=prettyCourse(m[0]);e.inferred.push("course code from file name")}}
 if(!e.course){for(const next of dirs){if(!kindOfFolder(next)&&!yearOf(next)&&!semOf(next)&&!isWrapper(next,e.prog)&&!isFY(next)&&!/^(new folder|untitled|misc|others?|files?|documents?|downloads?|coe resources?)/i.test(next)&&!/^\d+$/.test(next.trim())){const c=prettyCourse(next);if(c.name){e.course=c;break}}}}

 if(!e.course){for(const next of dirs.slice(lastMark+1)){if(!strictKind(next)&&!yearOf(next)&&!semOf(next)&&!isWrapper(next,e.prog)&&!isFY(next)&&!/^\d+$/.test(next.trim())){const c=prettyCourse(next);if(c.name){e.course=c;break}}}}
 if(e.kind==="Timetables"||(/time ?table/i.test(fname)&&!e.course))e.kind="Timetables";
 if(!e.kind){if(isLinks)e.kind="Videos";else{const r=classifyKind(e);e.kind=r.kind;e.kindWhy=r.why}}if(isLinks||isVid)e.kind="Videos";
 if(!e.examYear){const ey=/\b(19[89]\d|20[0-3]\d)\b/.exec(fname);if(ey)e.examYear=ey[1]}
 if(e.kind==="Past Questions"&&/(solution|solns?|answers?|marking ?scheme)/i.test(clean(fname)))e.kind="Solutions";
 E.push(e)});
for(const e of E){if(!e.sem&&e.kind!=="Timetables"){const t=semFromText(e);if(t){e.sem=t;e.inferred.push("semester found in a folder or file name")}}}
// ---------- course dictionary from the files whose folders were clear (works with course NAMES, codes are a bonus)
const ck=e=>e.course.code||((e.fy?"All":(e.prog||"?"))+"|"+e.course.title.toLowerCase());
const byKey=new Map();
for(const e of E){if(!e.course||e.kind==="Timetables"||!e.course.name)continue;const k=ck(e);
 const o=byKey.get(k)||{names:{},years:{},sems:{},progs:{},code:e.course.code||""};if(e.course.title)o.names[e.course.title]=(o.names[e.course.title]||0)+1;
 const y=e.fy?1:e.year;if(y)o.years[y]=(o.years[y]||0)+1;if(e.sem)o.sems[e.sem]=(o.sems[e.sem]||0)+1;const pk=e.fy?"All":e.prog;if(pk)o.progs[pk]=(o.progs[pk]||0)+1;byKey.set(k,o)}
const best=o=>Object.entries(o).sort((a,b)=>b[1]-a[1]||b[0].length-a[0].length)[0]?.[0];
const canon=new Map();for(const [k,o]of byKey)canon.set(k,{code:o.code,title:best(o.names)||"",year:+best(o.years)||0,sem:+best(o.sems)||0,prog:Object.keys(o.progs).length===1?Object.keys(o.progs)[0]:""});
const byTY=new Map();for(const e of E){if(!e.course||!e.course.title||!e.sem||e.kind==="Timetables")continue;const y=e.fy?1:e.year;if(!y)continue;const k=e.course.title.toLowerCase()+"|"+y;(byTY.get(k)||byTY.set(k,new Set()).get(k)).add(e.sem)}
const nameList=[];for(const [k,c] of canon)if(c.title)nameList.push({key:k,code:c.code,title:c.title,prog:c.prog,tk:toks(c.title)});
const pick=h=>{const t=new Set(h.map(n=>n.title.toLowerCase()));if(t.size!==1)return null;return h.find(n=>n.code)||h[0]};
const cName=n=>prettyCourse((n.code?n.code+" ":"")+n.title);
const okProg=(e,n)=>e.fy?(!n.prog||n.prog==="All"):(!e.prog||!n.prog||n.prog==="All"||n.prog===e.prog);
// code prefix -> programme (only when ONE programme uses that prefix)
const pre=new Map();for(const [k,c] of canon){if(!c.code)continue;const p=c.code.split(" ")[0];const s2=pre.get(p)||new Set();s2.add(c.prog&&c.prog!=="All"?c.prog:"*");pre.set(p,s2)}
// folder neighbours
const dirKey=e=>e.dirs.join("/"),sib=new Map();for(const e of E){const k=dirKey(e);(sib.get(k)||sib.set(k,[]).get(k)).push(e)}
// ---------- PASS 2: fill in what is missing (and say so in the report)
for(const e of E){
 // a) course missing: same-folder neighbours, then match by NAME
 if(!e.course&&e.kind!=="Timetables"){
  const cs=new Map();for(const n of sib.get(dirKey(e))||[])if(n.course&&n.course.name)cs.set(ck(n),n.course);
  if(cs.size===1){e.course=[...cs.values()][0];e.inferred.push("course taken from other files in the same folder")}
  else{const words=new Set(toks(e.dirs.join(" ")+" "+e.fname));const hit=nameList.filter(n=>n.tk.length&&okProg(e,n)&&n.tk.every(w=>words.has(w)));
   const pk=pick(hit);if(pk){e.course=cName(pk);e.inferred.push("course matched by name")}}}
 // a2) a folder with a name that is only part of / spelled differently from a known course: match it
 if(e.course&&e.kind!=="Timetables"){const w=new Set(toks(e.course.title));if(w.size){const hit=nameList.filter(n=>n.tk.length&&okProg(e,n)&&n.tk.every(x=>w.has(x)));
   const pk=pick(hit);if(pk&&(pk.title.toLowerCase()!==e.course.title.toLowerCase()||(!e.course.code&&pk.code))){e.course=cName(pk);e.inferred.push("course folder matched by name to a known course")}}}
 // b) use the best known full name for the course
 if(e.course){const c=canon.get(ck(e));if(c&&c.title)e.course=prettyCourse((c.code?c.code+" ":"")+c.title)}
 // c) year / semester missing: from other files of the same course, then from the code if there is one
 if(e.kind!=="Timetables"&&e.course){
  const c=canon.get(ck(e));
  if(!e.fy&&!e.year){if(c&&c.year){e.year=c.year;e.inferred.push("year from other files of this course")}else if(e.course.num&&/^[1-4]/.test(e.course.num)){e.year=+e.course.num[0];e.inferred.push("year from course code")}}
  if(!e.sem){const t=semFromText(e);if(t){e.sem=t;e.inferred.push("semester found in a folder or file name")}}
  if(!e.sem){if(c&&c.sem){e.sem=c.sem;e.inferred.push("semester from other files of this course")}else if(e.course.num){e.sem=(+e.course.num.slice(-1))%2?1:2;e.inferred.push("semester from course code")}}
  if(!e.sem&&e.course.title){const y=e.fy?1:e.year,st=byTY.get(e.course.title.toLowerCase()+"|"+y);if(st&&st.size===1){e.sem=[...st][0];e.inferred.push("semester from the same course in another programme")}}
  if(!e.prog&&!e.fy&&e.course.code){const s2=pre.get(e.course.code.split(" ")[0]);if(s2&&s2.size===1&&![...s2][0].includes("*")){e.prog=[...s2][0];e.inferred.push("programme from course code letters")}}
  if(!e.prog&&!e.fy&&c&&c.prog&&c.prog!=="All"){e.prog=c.prog;e.inferred.push("programme from other files of this course")}
 }
 // d) programme missing: same-folder neighbours
 if(!e.prog&&!e.fy){const ps=new Set((sib.get(dirKey(e))||[]).map(n=>n.fy?"":n.prog).filter(Boolean));if(ps.size===1){e.prog=[...ps][0];e.inferred.push("programme taken from other files in the same folder")}}
}
// files whose kind is unclear: borrow the kind of the other files in the same folder only when that is almost unanimous
const smoothed=smoothKinds(E.filter(e=>!e.isLinks&&!e.isVid&&e.kind!=="Timetables"),e=>e.dirs.join("/"),e=>e.kind,(e,k)=>{e.kind=k},(e,w)=>{e.kindWhy=w});
// ---------- one name per course across ALL programmes (remembered in hub-courses.json)
const nk=t=>String(t).toLowerCase().replace(/&/g," and ").replace(/[^a-z0-9]+/g," ").replace(/\b(and|the|of|to|in|for)\b/g," ").replace(/\s+/g," ").trim();
let CAT={codes:{},names:{}};try{CAT=JSON.parse(fs.readFileSync(path.resolve(CATFILE),"utf8"))}catch{}CAT.codes=CAT.codes||{};CAT.names=CAT.names||{};
let catNew=0,catUsed=0;
for(const e of E){if(!e.course||e.kind==="Timetables")continue;const c=e.course;
 if(c.code){const k=c.code;if(CAT.codes[k]){if(c.title!==CAT.codes[k]){e.course=prettyCourse(k+" "+CAT.codes[k]);catUsed++}}else if(c.title){CAT.codes[k]=c.title;catNew++}}
 else if(c.title){const k=nk(c.title);if(CAT.names[k]){if(c.title!==CAT.names[k]){e.course=prettyCourse(CAT.names[k]);catUsed++}}else{CAT.names[k]=c.title;catNew++}}}
function noteCat(e){const t=(e.dirs.join(" ")+" "+e.fname).toLowerCase().replace(/[_\-.]+/g," ");
 if(/(text ?book|ebook|e book|handbook|reference book|\bbook\b)/.test(t))return"Textbooks";
 if(/(lab\b|laboratory|practical|experiment)/.test(t))return"Labs";
 if(/(assignment|tutorial|problem set|homework|exercise|worksheet|coursework|project|take home)/.test(t))return"Assignments";
 return"Lecture Notes"}
// ---------- decide the destination of each file
const plan=[],toCheck=[];
E.forEach(e=>{
 const why=(r,sug)=>{review.push({file:e.rel,reason:r,suggestion:sug||""});toCheck.push(e)};
 if(!e.fy&&!e.prog)return why("cannot tell which programme this is");
 if(e.kind!=="Timetables"){
  if(!e.course)return why("no course found (no course name found in its folders or file name, and no matching known course)");
  if(e.fy)e.year=1;
  if(!e.year&&!e.fy)e.allYear=true;
  if(!e.sem)e.allSem=true;
 }
 const fn=e.isLinks?"links.txt":cleanFile(e.fname);let outRel;const cn=e.course?(NAMESONLY&&e.course.title?e.course.title:e.course.name):"";
 const common=e.fy||(COMMON1&&e.year===1&&e.kind!=="Timetables");
 if(e.kind==="Timetables")outRel=[e.prog||"FIRST YEAR",e.year?"Year "+e.year:"",e.sem?"Semester "+e.sem:"","Timetables",fn].filter(Boolean).join("/");
 else if(common)outRel=["FIRST YEAR",e.allSem?"All Semesters":"Semester "+e.sem,cn,e.kind,fn].join("/");
 else outRel=[e.prog,e.allYear?"All Years":"Year "+e.year,e.allSem?"All Semesters":"Semester "+e.sem,cn,e.kind,fn].join("/");
 if(e.kind==="Notes"&&!FLATNOTES&&!e.isLinks){const pp=outRel.split("/");pp.splice(pp.length-1,0,noteCat(e));outRel=pp.join("/")}
 if(e.kind==="Past Questions"&&e.examYear&&!/\b(19|20)\d\d\b/.test(fn)){const p=outRel.split("/");p[p.length-1]=e.examYear+" "+p[p.length-1];outRel=p.join("/")}
 const cparts=outRel.split("/"),ci=cparts.indexOf(cn);plan.push({...e,outRel,cn,courseRel:ci>0?cparts.slice(0,ci+1).join("/"):"",vprog:(e.fy||common)?"FIRST YEAR":e.prog,vyear:e.fy||common?1:(e.allYear?"":e.year),vsem:e.allSem?"":e.sem});
});
// ---------- remove duplicates, make names unique
function fp(f,size){const fd=fs.openSync(f,"r");try{const h=crypto.createHash("sha1");h.update(String(size));const b=Buffer.alloc(Math.min(1048576,size));fs.readSync(fd,b,0,b.length,0);h.update(b);if(size>2097152){const c=Buffer.alloc(1048576);fs.readSync(fd,c,0,c.length,size-1048576);h.update(c)}return h.digest("hex")}finally{fs.closeSync(fd)}}
const keep=[],dupes=[],hashes=new Map();
for(const p of plan){if(p.isLinks){keep.push(p);continue}let h="";try{h=fp(p.full,p.size)}catch{keep.push(p);continue}
 const hk=h+"|"+p.outRel.split("/").slice(0,-1).join("/").toLowerCase();if(hashes.has(hk)){dupes.push({file:p.rel,same_as:hashes.get(hk)});continue}hashes.set(hk,p.rel);keep.push(p)}
const used=new Set();for(const p of keep){let o=p.outRel;if(!p.isLinks){let n=1;const ext=path.extname(o),base=o.slice(0,o.length-ext.length);while(used.has(o.toLowerCase())){n++;o=base+" ("+n+")"+ext}}p.outRel=o;used.add(o.toLowerCase())}
// ---------- report
const tally={};keep.forEach(p=>{const k=p.outRel.split("/").slice(0,3).join(" > ");tally[k]=(tally[k]||0)+1});
const fixed=keep.filter(p=>p.inferred.length).length,renamed=keep.filter(p=>p.outRel.split("/").slice(-1)[0]!==p.fname&&!p.isLinks).length;
console.log("\nLooked at "+seen+" files in: "+SRC);
console.log("  will be arranged            : "+keep.length);
console.log("  missing details filled in   : "+fixed+"  (listed in arrange-report.csv: please spot-check)");
console.log("  file names tidied           : "+renamed);
console.log("  duplicates skipped          : "+dupes.length+"     junk skipped: "+junked);
console.log("  course names unified        : "+catUsed+" renamed to the saved name, "+catNew+" new course"+(catNew===1?"":"s")+" remembered");
console.log("  YouTube links found         : "+keep.reduce((a,p)=>a+((p.linkItems||[]).length+(p.extraLinks||[]).length),0));
console.log("  STILL NOT SURE              : "+review.length+"  (copied to UPLOAD-CHECK, see arrange-review.csv)");
console.log("  left out (too big / videos) : "+leftOut.length+"  (arrange-left-out.csv)\n");
const tcheck=keep.filter(p=>p.kind==="To Check");
console.log("  kept in 'To Check' (unclear)  : "+tcheck.length+"   (also decided from the folder: "+smoothed+")");
const nocode=new Map();keep.forEach(p=>{if(p.cn&&!CODE.test(p.cn)){const k=(p.vprog||"")+" > "+p.cn;nocode.set(k,(nocode.get(k)||0)+1)}});
if(nocode.size){console.log("\nCourse folders WITHOUT a course code (please check these names):");[...nocode.entries()].sort((a,b)=>b[1]-a[1]).slice(0,15).forEach(([k,v])=>console.log("  "+String(v).padStart(4)+"  "+k));console.log("")}
console.log("Where the files go:");Object.keys(tally).sort().forEach(k=>console.log("  "+String(tally[k]).padStart(5)+"  "+k));
const dir="hub-report";fs.mkdirSync(dir,{recursive:true});
fs.writeFileSync(path.join(dir,"arrange-report.csv"),csv(keep.map(p=>({from:p.rel,to:p.outRel,checkThis:p.inferred.join("; ")})),["from","to","checkThis"]));
fs.writeFileSync(path.join(dir,"sorting-check.csv"),csv(tcheck.map(p=>({course:p.cn,file:p.rel,why:p.kindWhy||"",goes_to:p.outRel})),["course","file","why","goes_to"]));
fs.writeFileSync(path.join(dir,"arrange-review.csv"),csv(review,["file","reason","suggestion"]));
fs.writeFileSync(path.join(dir,"arrange-left-out.csv"),csv(leftOut,["file","mb","reason"]));
fs.writeFileSync(path.join(dir,"arrange-duplicates.csv"),csv(dupes,["file","same_as"]));
if(review.length){const g=new Map();review.forEach(r=>{const k=r.reason;(g.get(k)||g.set(k,[]).get(k)).push(r.file)});
 console.log("\nWHY FILES ARE NOT SURE (biggest reasons first):");
 const lines=[];[...g.entries()].sort((a,b)=>b[1].length-a[1].length).slice(0,6).forEach(([k,v])=>{console.log("  "+String(v.length).padStart(5)+"  "+k);lines.push(v.length+"  "+k);v.slice(0,3).forEach(f=>{console.log("           e.g. "+f.slice(0,95));lines.push("     e.g. "+f)})});
 fs.mkdirSync("hub-report",{recursive:true});fs.writeFileSync(path.join("hub-report","arrange-why.txt"),lines.join("\n"))}
console.log("\nReports saved in the folder  "+path.resolve(dir));
if(!GO){console.log("\nPREVIEW ONLY. Nothing was copied. If it looks right, run it again with  --go  (or drag the folder onto arrange-folder.bat).\n");process.exit(0)}
// ---------- copy
let done=0,skipped=0;
for(const p of keep){const dest=path.join(OUT,...p.outRel.split("/"));fs.mkdirSync(path.dirname(dest),{recursive:true});
 if(p.isLinks){const add=p.linkItems?p.linkItems.map((x,i)=>(x.title||"Video "+(i+1))+" | "+x.link).join("\n"):fs.readFileSync(p.full,"utf8").trim();let cur=fs.existsSync(dest)?fs.readFileSync(dest,"utf8"):"";const lines=add.split(/\r?\n/).filter(l=>l.trim()&&!cur.includes(l.trim()));if(lines.length){fs.writeFileSync(dest,cur+(cur&&!cur.endsWith("\n")?"\n":"")+lines.join("\n")+"\n");done++}else skipped++;continue}
 if(fs.existsSync(dest)&&fs.statSync(dest).size===p.size){skipped++;continue}
 fs.copyFileSync(p.full,dest);done++}
// YouTube links found inside ordinary documents also go into the course Videos folder
let ytTotal=0;const vrows=[];
for(const p of keep){const its=(p.linkItems||[]).concat(p.extraLinks||[]);if(!its.length||!p.courseRel)continue;
 if(p.extraLinks&&!p.linkItems){const lt=path.join(OUT,...p.courseRel.split("/"),"Videos","links.txt");fs.mkdirSync(path.dirname(lt),{recursive:true});const cur=fs.existsSync(lt)?fs.readFileSync(lt,"utf8"):"";const add=its.filter(x=>!cur.includes(x.link)).map((x,i)=>(x.title||"Video")+" | "+x.link);if(add.length)fs.writeFileSync(lt,cur+(cur&&!cur.endsWith("\n")?"\n":"")+add.join("\n")+"\n")}
 its.forEach(x=>{ytTotal++;vrows.push([p.vprog,p.vyear,p.vsem,p.cn,x.title,x.link])})}
if(vrows.length){const f="hub-videos.csv";let cur=fs.existsSync(f)?fs.readFileSync(f,"utf8").replace(/^\ufeff/,""):"programme,year,semester,course,title,link";const have=new Set(cur.split(/\r?\n/).map(l=>(l.match(/"(https?:[^"]+)"\s*$/)||[])[1]).filter(Boolean));const cnt={};
 const add=vrows.filter(r=>!have.has(r[5])&&have.add(r[5])).map(r=>{const k=r[3];if(!r[4]){cnt[k]=(cnt[k]||0)+1;r[4]="Video "+cnt[k]}return r.map(v=>'"'+String(v==null?"":v).replace(/"/g,'""')+'"').join(",")});
 fs.writeFileSync(f,"\ufeff"+cur.replace(/\s+$/,"")+"\n"+(add.length?add.join("\n")+"\n":""));console.log("\nYouTube links saved for the website: "+add.length+" new (in hub-videos.csv). Run videos-sync.bat to put them on the site.")}
fs.writeFileSync(path.resolve(CATFILE),JSON.stringify(CAT,null,1));
let chk=0;for(const e of toCheck){const parts=[e.prog||(e.fy?"FIRST YEAR":"Unknown programme"),...e.dirs.map(clean).filter(Boolean).slice(-3),cleanFile(e.fname)];const dest=path.join(CHECK,...parts);if(fs.existsSync(dest))continue;fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(e.full,dest);chk++}
console.log("\nCopied "+done+" files into  "+path.resolve(OUT)+"  ("+skipped+" were already there).");
if(toCheck.length)console.log(toCheck.length+" files could not be placed. They are in  "+path.resolve(CHECK)+"  (NOT uploaded). Move each one into the right course folder inside UPLOAD, or leave them out.");
console.log("Next: drag the UPLOAD folder onto ingest-folder.bat.\n");
