#!/usr/bin/env node
// TOA Hub: PROGRAMME SORTER. Drag a whole programme folder (for example TELECOMMUNICATION) onto arrange-programme.bat.
// You choose the programme from a list, so the name is always spelled the same everywhere. It then sorts everything into:
//   UPLOAD-DRIVE\Programme\Year N\Semester N\COURSE CODE Name\{Notes | Past Questions | Solutions | Videos}
// (inside Notes: Lecture Notes, Assignments, Textbooks, Labs) and pulls YouTube links out into the course's Videos folder.
// Course names are remembered in hub-courses.json so the same course has the same name in every programme.
import fs from "node:fs";import path from "node:path";import os from "node:os";import {spawnSync} from "node:child_process";import {fileURLToPath} from "node:url";import readline from "node:readline";
const here=path.dirname(fileURLToPath(import.meta.url));
const A=process.argv.slice(2);const OUT=(i=>i>=0&&A[i+1]?A[i+1]:path.join(os.homedir(),"UPLOAD-DRIVE"))(A.indexOf("--out"));
const dirs=A.filter((a,i)=>!a.startsWith("--")&&A[i-1]!=="--out");
const PROGS=["Aerospace","Agricultural","Automobile","Biomedical","Chemical","Civil","Computer","Electrical & Electronic","Geological","Geomatic","Industrial","Marine","Materials","Mechanical","Metallurgical","Petrochemical","Petroleum","Telecommunication"];
function guess(name){const t=name.toLowerCase().replace(/[_\-.&]+/g," ").replace(/\b(engineering|eng|department|dept|of|and|the)\b/g," ").replace(/\s+/g," ").trim();if(/^(electrical|eee|electronic|electrical electronic|electrical electronics?)$/.test(t))return"Electrical & Electronic";
 const k=[["aerospace","Aerospace"],["agric","Agricultural"],["automob","Automobile"],["automotive","Automobile"],["biomedical","Biomedical"],["chemical","Chemical"],["civil","Civil"],["computer","Computer"],["geological","Geological"],["geomatic","Geomatic"],["industrial","Industrial"],["marine","Marine"],["materials","Materials"],["mechanical","Mechanical"],["metallurgical","Metallurgical"],["petrochemical","Petrochemical"],["petroleum","Petroleum"],["telecom","Telecommunication"]];for(const [a,b] of k)if(t===a||t.startsWith(a))return b;return""}
const piped=!process.stdin.isTTY;const queue=piped?fs.readFileSync(0,"utf8").split(/\r?\n/):null;const rl=piped?null:readline.createInterface({input:process.stdin,output:process.stdout});
const ask=q=>piped?Promise.resolve((process.stdout.write(q+"\n"),queue.length?queue.shift():"")):new Promise(r=>rl.question(q,r));
if(!dirs.length||dirs.some(d=>!fs.existsSync(d)||!fs.statSync(d).isDirectory())){console.error("\nDrag a programme folder onto arrange-programme.bat.\n");process.exit(1)}
console.log("\n=== TOA Hub programme sorter ===\nYour original folders are never changed. Sorted copies go to:\n  "+OUT+"\n");
for(const dir of dirs){const base=path.basename(path.resolve(dir));console.log("\n--- Folder: "+base+" ---");const def=guess(base);
 console.log("Which programme is this folder?");PROGS.forEach((p,i)=>console.log("  "+String(i+1).padStart(2)+"  "+p));console.log("  19  First year (common courses for everyone)\n   0  It holds SEVERAL programmes (sort them all by their folder names)");
 let prog="";for(;;){const di=def?PROGS.indexOf(def)+1:"";const a=(await ask("Type the number"+(di?" [Enter = "+di+" "+def+"]":"")+": ")).trim();const n=a===""&&di?di:+a;
  if(n===0&&a!==""||a==="0"){prog="*";break}if(n>=1&&n<=18){prog=PROGS[n-1];break}if(n===19){prog="FIRST YEAR";break}console.log("  Please type a number from 0 to 19.")}
 const base_args=[path.join(here,"hub-arrange.mjs"),dir,"--for-drive","--out",OUT].concat(prog==="*"?[]:["--programme",prog]);
 console.log("\nChecking... (nothing is copied yet)\n");spawnSync(process.execPath,base_args,{stdio:"inherit"});
 const go=(await ask("\nType YES and press Enter to copy and sort this folder, or just press Enter to skip it: ")).trim().toUpperCase();
 if(go==="YES"){spawnSync(process.execPath,base_args.concat(["--go"]),{stdio:"inherit"})}else console.log("Skipped.")}
console.log("\nAll done.\nNext: if YouTube links were found, double-click videos-sync.bat. Then upload the sorted programme folder to Google Drive (see DRIVE-STEPS.md).\n");if(rl)rl.close();
