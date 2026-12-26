# HANDOFF: TOA Engineers Hub (give this whole file to the next AI)

You are taking over a project mid-way. Read all of this before answering. The owner is NOT a developer, so follow the "How to talk to him" rules.

## 1. Who and what
- Owner: Thomas Osei Adjei, engineering student at KNUST (Ghana), runs the TOA Engineers Hub for KNUST engineering students (GESA KNUST / TOA brand). He uses a Windows laptop and a phone, often dictates by voice, and has limited credits with AI tools.
- Goal: a student website where people pick programme > year > semester > course and find notes, past questions, solutions and videos; plus exam prep (practice questions, timed mocks, past papers, exam timetable, student Q&A), community WhatsApp groups, and a way to request or send resources.
- Everything must stay free of charge for him (no paid plans, no cards).

## 2. How to talk to him (important)
- Give instructions in FULL DETAIL, one click or command at a time, say what he should see after each step, and never assume he knows something. He gets frustrated by vague steps ("go here, go there").
- Ask him for photos of the screen at checkpoints (cmd window, folder, phone). He sends photos of his laptop screen.
- Do not use emoji or "AI-looking" visuals on the site. Do not write "free for every student" (or any claim like it) anywhere on the site. Do not put the word "new" in GitHub or website names.
- Do not change the look he approved without asking (see section 6).
- Be honest: say what was tested and what was not.

## 3. Where things are (his Windows laptop)
- Live project folder: C:\Users\thoma\toa-hub-new (a copy of his older slim project with the new design copied over; its own git repository, pushed to GitHub, deployed by Vercel; he said the website is already live).
- Older folders (do not touch): C:\Users\thoma\toa-slim (older slim project) and C:\Users\thoma\toa-engineers-hub (original, very large). Old GitHub account: pgt-cpu (old repo toa-engineers-hub-slim). Old Vercel team: team-osei, old project toa-engineers-hub (toa-engineers-hub.vercel.app). The new repository/project name was planned as "toa-hub" (toa-hub.vercel.app): ASK him what the real names are.
- His original resources (about 17,891 files, about 32 GB): C:\Users\thoma\OneDrive\Documents\CoE RESOURCES (one folder per programme, messy inside). NEVER modify or delete these. All tools COPY.
- Sorted output folder: C:\Users\thoma\UPLOAD-DRIVE (and UPLOAD-DRIVE-CHECK for files that could not be placed).

## 4. Architecture
- Static site on Vercel, deployed from GitHub on every push. vercel.json (from the older project) has a build command node scripts/build-resources.js and serverless functions in api/ (admin.js, challenge.js, _lib.js) which need three environment variables on Vercel (per the earlier handoff: FIREBASE_DB_URL, FIREBASE_DB_SECRET, ADMIN_PASSWORD). If they are not copied to the new Vercel project, only the weekly challenge and admin pages stay off.
- index.html = the NEW front end: one file with all CSS and JS inline (about 75 KB, readable, not minified). It reads these files from the site root with fetch():
  - resources.json: { "resources":[ {type, programme, year, semester, course, title, link, note, date, category, examYear, firstYear, important, drive, yt} ], "notices":[ {date,text,pin,expires} ] }
      type is one of: Timetables, Past questions, Study materials, Videos, Opportunities, News. year/semester can be a number or "All". programme "All" + year 1 (or firstYear:true) means first-year common courses. category "Worked solutions" marks a solutions entry. Entries with drive:true are written by drive-sync; entries with yt:true by videos-sync (each tool only replaces its own).
  - resources.auto.json (optional, created by scripts/build-resources.js at build time from files/)
  - timetable.json { published, title, updated, version, entries:[{date,code,title,start,end,venue,programme,year,semester}] }
  - questions.json { questions:[{course,topic,type:mcq|number|text,q,options,answer,explanation,tolerance,accepted,verified}] } (mcq answer is an option index)
  - community.json { groups:[{name,link,category,audience,description,programme,year,active,removed}] }
  - config.js (defines window.HUB with whatsapp number, siteUrl, Firebase settings) then hub-links.js (merges settings: WHATSAPP, QUESTIONS_CSV, QA_CSV, ASK_FORM, ANSWER_FORM)
- classic.html = his previous full site (games, formulas, planner, challenges, tools, study kit, community). The new Toolbox page links to classic.html#form, #plan, #fun, #tools, #kit. Deep links are handled by a small script added at the end of classic.html. classic.html registers sw.js like the old site did.
- sw.js: network-first offline helper (cache name toa-hub-v1). manifest.json + icon-192.png, icon-512.png, icon-maskable.png, apple-touch-icon.png make it installable (an Install card, plus steps for iPhone/Android, on the Home page and in Toolbox).
- The new site has hash routes: #home, #courses, #course/<key>, #search/<q>, #exam/<practice|mock|papers|timetable|qa>, #community, #toolbox.
- Features in index.html: class picker saved in localStorage (hubsel), search, course browser (programme > year > semester > course; tabs Notes/Past questions/Solutions/Videos), in-app viewer (Google Drive folders via drive.google.com/embeddedfolderview, Drive files /preview, Google Docs/Slides, YouTube nocookie, local PDFs), exam prep (practice with feedback, timed mock, results with review and weak topics, past papers by course, timetable with countdown, Q&A read from a published Google Sheet CSV), community groups, 10-step guided tour (spotlight) with a first-visit prompt and a ? button, install card, request-or-send-a-resource sheet that opens WhatsApp with a ready message (number from HUB.whatsapp or HUB.WHATSAPP).
- The source of index.html is only the built file in his folder (sources were styles.css, app.js, shell.html merged by a small build script in the previous AI's sandbox, now gone). Edit index.html directly.

## 5. Tools he runs on Windows (all need Node.js, which he has; run inside C:\Users\thoma\toa-hub-new)
- arrange-programme.bat + hub-programme.mjs: drag a whole programme folder; asks which programme (list of 18, guesses from folder name; 0 = folder holds several programmes; 19 = first year common). Calls hub-arrange.mjs --for-drive --programme X. Result: UPLOAD-DRIVE\Programme\Year N\Semester N\CODE Name\{Notes (Lecture Notes, Assignments, Textbooks, Labs), Past Questions, Solutions, Videos}.
- hub-arrange.mjs (the engine): standard names (Year N, Semester N or All Semesters, All Years, FIRST YEAR), infers missing year/semester/course from course codes, same-folder neighbours and other files of the same course (last digit odd = semester 1, even = 2; first digit = year), cleans odd characters, removes duplicates/junk, keeps one name per course code across programmes in hub-courses.json, pulls YouTube links out of .txt/.url/.md/.csv files into Videos\links.txt and hub-videos.csv, puts unplaceable files in UPLOAD-DRIVE-CHECK, writes reports in hub-report\. Flags: --for-drive (no size limit, videos included), --programme, --out, --go (without it, it only previews), --common-year1, --flat-notes, --names-only.
- arrange-course.bat + hub-course.mjs: drag ONE course folder; asks programme, course name, year, semester, YouTube links; sorts it the same way.
- arrange-for-drive.bat: older one-folder wrapper (still works).
- hub-drive-links.gs: Google Apps Script the owner pastes into script.google.com. Reads the Drive folder UPLOAD-DRIVE, shares it "anyone with the link can view", writes drive-links.csv (programme,year,semester,course,kind,link) in it; resumes if it runs out of time; skips a Videos folder that only holds links.txt.
- drive-sync.bat + hub-drive-sync.mjs: drag one or more drive-links.csv onto it; previews, then on YES writes Drive entries (drive:true) into resources.json and pushes to GitHub. Also: node hub-drive-sync.mjs --list <folder> --by programme|year|semester|course makes a blank template for hand-pasting links.
- videos-sync.bat + hub-videos-sync.mjs: reads hub-videos.csv, writes Videos entries (yt:true) into resources.json and pushes.
- Older tools from the first phase (hub-reset.mjs empties files/ and resources.json, keeps notices; hub-ingest.mjs/ingest-folder.bat upload files into the repo with batching and a 1.2 GB budget). Not needed for the Drive route.
- Why Drive: the repo/Vercel cannot hold 32 GB. Plan: files live in Google Drive (use several free Gmail accounts if 15 GB is not enough; each account has a folder named exactly UPLOAD-DRIVE; run the script per account, rename the second csv drive-links-2.csv, drag both onto drive-sync.bat).

## 6. Design rules (approved after two rejected attempts)
- Approved look: red page background (#C8101F) with soft darker circles and a diagonal band, cream rounded cards (#FBF3DC), maroon (#6B0008) and bright yellow (#FFD21F), coral (#FF5A66) accents, bold Poppins headings (uppercase, tight tracking), pill buttons, bottom tab bar with line icons, custom drawn SVG art (pencil + ruler + exam sheet "A+", tile icons: books, answer sheet, graduation cap, chat bubbles). Header: KNUST crest/obelisk (logo-knust.png) + TOA wordmark (toa-white.png). Founder card with cutout photo (founder-cutout.webp) on a yellow block.
- REJECTED: a flat/condensed-font version (he said it was the worst); generic phone emoji; the line "Free for every KNUST engineer"; glossy blobs.
- Brand assets: toa-white/black/yellow/maroon.png (his TOA wordmark), logo-knust.png (crest + obelisk), founder.webp (square), founder-cutout.webp (transparent cutout, edges cleaned).
- Phone layout was audited at widths 300, 320, 360, 390, 412 px; nothing may overflow. Re-run such an audit after any visual change (Playwright with Chromium works in the AI sandbox).

## 7. Status at the time of this handoff
Done and tested only on made-up sample data in a headless browser (not on his real data or a real phone): the new front end, tour, install card, request sheet, Drive viewer logic, exam prep, Q&A reader, all sorting tools, Drive script (mock Drive), drive-sync, videos-sync.
Done by him: website is live (deployed on Vercel from his GitHub). His real-folder preview of the sorter earlier showed about 8,482 of 17,891 files "not sure" before the rules were improved; later runs placed 15,018 and left 155 for review.
NOT yet done:
1. Copy the newest zip (toa-site-update.zip) into toa-hub-new and push (the step he is doing now).
2. Sort each programme, upload to Google Drive, run the Google script, drag the csv onto drive-sync.bat, run videos-sync.bat. Never run on his real Drive yet: verify the embedded folder view really works on a phone and that "Anyone with the link" is set.
3. Exam prep content: Google Sheet (published CSV) for verified practice questions; Google Form + Sheet for student Q&A with an "Approved" tab (see EXAM-PREP-SETUP.md); real questions; class reps must verify answers before they show.
4. Port the classic tools (formulas, planner, weekly challenge/leaderboard, games, tools, study kit) into the new design; they still open in classic.html.
5. Set Vercel environment variables on the new project if the challenge/admin pages are needed; confirm config.js has the WhatsApp number.
6. Optional: take over the address toa-engineers-hub.vercel.app (rename old project first), connect his own domains.
7. Real-device testing (Android Chrome, iPhone Safari), copyright check of shared material (Drive links are public to anyone with the link).

## 8. Files in the latest package (toa-site-update.zip)
index.html, classic.html, sw.js, manifest.json, hub-links.js, icon-192/512/maskable.png, apple-touch-icon.png, founder-cutout.webp, founder.webp, logo-knust.png, toa-white/black/yellow/maroon.png, hub-programme.mjs, arrange-programme.bat, hub-arrange.mjs, arrange-for-drive.bat, hub-course.mjs, arrange-course.bat, hub-videos-sync.mjs, videos-sync.bat, hub-drive-sync.mjs, drive-sync.bat, hub-drive-links.gs, and guides: START-TO-FINISH.md, NEW-SITE-STEPS.md, PROGRAMME-TOOL.md, COURSE-TOOL.md, DRIVE-STEPS.md, EXAM-PREP-SETUP.md, QUESTION_PROMPT.md. The zip does not contain resources.json on purpose (so updates never erase his links).

## 9. Prompt to paste into the next AI together with this file
"Read HANDOFF-FOR-NEXT-AI.md fully. I am Thomas. My website is live. I am at the step where I copy the files from toa-site-update.zip into C:\Users\thoma\toa-hub-new and push them. Guide me step by step in full detail, tell me what I should see after each step, and ask me for a photo at checkpoints. Do not assume I know anything technical."
Also attach: toa-site-update.zip, and (if you have them) photos of your folder and the website on your phone.
