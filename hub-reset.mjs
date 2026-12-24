#!/usr/bin/env node
// TOA Hub: EMPTY the website's resources (a clean start). Your originals on your laptop / OneDrive / the old GitHub project are NOT touched.
//   node hub-reset.mjs          shows what would be removed (changes nothing)
//   node hub-reset.mjs --yes    removes every file in the files folder and every resource entry, then pushes
//   --keep-notices (default)    announcements in resources.json are kept
// Run it in your NEW project folder (toa-slim).
import fs from "node:fs";import path from "node:path";import {execFileSync} from "node:child_process";
const A=process.argv.slice(2),YES=A.includes("--yes"),NOPUSH=A.includes("--no-push");
const die=m=>{console.error("\nStopped: "+m+"\n");process.exit(1)};
if(!fs.existsSync("resources.json"))die("run this in your project folder (it must contain resources.json).");
let n=0,b=0;if(fs.existsSync("files"))(function w(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name);if(e.isDirectory())w(p);else if(e.isFile()){n++;b+=fs.statSync(p).size}}})("files");
const data=JSON.parse(fs.readFileSync("resources.json","utf8").replace(/,\s*([\]}])/g,"$1"));
console.log("\nFiles in the files folder: "+n+" ("+(b/1048576).toFixed(0)+" MB)\nResource entries: "+(data.resources||[]).length+"\nNotices kept: "+(data.notices||[]).length);
if(!YES){console.log("\nPREVIEW ONLY. Nothing was changed. To empty the site, run:  node hub-reset.mjs --yes\n");process.exit(0)}
const today=new Date().toISOString().slice(0,10);
fs.copyFileSync("resources.json","resources.backup-"+today+".json");
if(fs.existsSync("files")){for(const e of fs.readdirSync("files"))fs.rmSync(path.join("files",e),{recursive:true,force:true})}
fs.mkdirSync("files",{recursive:true});fs.writeFileSync(path.join("files","README.txt"),"Resources are added here by hub-ingest.mjs. Do not add files by hand.\n");
const w=a=>a.map(x=>"    "+JSON.stringify(x)).join(",\n");
fs.writeFileSync("resources.json",`{\n  "_help": ${JSON.stringify(data._help||"")},\n  "resources": [\n\n  ],\n  "notices": [\n${w(data.notices||[])}\n  ]\n}\n`);
console.log("\nEmptied. A backup of resources.json was saved next to it.");
if(!NOPUSH){try{execFileSync("git",["add","-A","files","resources.json"],{stdio:"inherit"});execFileSync("git",["commit","-m","Reset resources (clean start)"],{stdio:"inherit"});execFileSync("git",["push"],{stdio:"inherit"});console.log("\nPushed. The site updates in a minute or two.\n")}catch(e){die("could not push. Run  git push  yourself.")}}
