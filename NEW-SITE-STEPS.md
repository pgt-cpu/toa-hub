# New website: top to bottom (TOA Engineers Hub)

You are making a second, clean website. Your old site stays online and untouched until you decide to switch.
Your formula sheets, challenge pages and admin pages come with you, because you copy the toa-slim folder.

## Part 1: Make the new project folder
1. Open File Explorer, go to C:\Users\thoma. Right-click the folder toa-slim > Copy. Right-click empty space > Paste. Rename the copy to: toa-hub-new (this name only exists on your laptop; the online name is chosen later)
2. Open toa-hub-new. At the top click View > Show > Hidden items. You will now see a folder called .git. DELETE the .git folder. (This cuts the link to the old online project and its old history.)
3. Open the folder "files" inside toa-hub-new. Delete everything inside it EXCEPT README.txt.
4. In toa-hub-new delete these if they exist: resources.auto.json, any file starting with resources.backup, and the folder hub-report.
5. Do NOT delete: formulas, api, scripts, config.js, manifest.json, the admin pages, vercel.json, .gitignore.

## Part 2: Add the new files
6. Extract toa-new-site.zip. Open the folder inside.
7. Select everything inside and copy it into C:\Users\thoma\toa-hub-new. When Windows asks, choose Replace the files in the destination.
   This gives you: index.html (new design, with the guided tour, install button and request feature), classic.html (your old site with games and tools), sw.js and manifest.json (let people install it on their phones), new app icons, hub-links.js, the logo and photo files, and the tools.

## Part 3: Put it online (GitHub)
8. Go to github.com, sign in (account pgt-cpu). Click + at the top right > New repository.
9. Name it: toa-hub. Choose Private or Public. Do NOT tick "Add a README". Click Create repository.
10. Open cmd (Windows key, type cmd, Enter) and run these lines ONE AT A TIME:
    cd C:\Users\thoma\toa-hub-new
    git init
    git add -A
    git commit -m "TOA Engineers Hub"
    git branch -M main
    git remote add origin https://github.com/pgt-cpu/toa-hub.git
    git push -u origin main
11. If git says "Please tell me who you are", run these two lines (use your own email), then run git commit again:
    git config --global user.name "Thomas Osei Adjei"
    git config --global user.email "your-email@example.com"
12. Refresh the GitHub page. You should see all your files.

## Part 4: Make it a live website (Vercel)
13. Go to vercel.com > Add New > Project. Find toa-hub in the list > Import. On the next page change the Project Name box to: toa-hub (the web address becomes toa-hub.vercel.app).
14. Leave every setting as it is (the project's vercel.json already has the settings). Click Deploy. Wait until it says Congratulations.
15. Open the address it gives you (like toa-hub.vercel.app) on your phone and look around.
16. The weekly challenge and admin pages need three secret settings that the old project has. To copy them:
    a. Open your OLD project on Vercel and add /settings/environment-variables to the address. Note the names FIREBASE_DB_URL, FIREBASE_DB_SECRET and ADMIN_PASSWORD (click the eye icon to see values).
    b. Open the NEW project > Settings > Environment Variables and add the same three.
    c. Go to Deployments > the latest one > the three dots > Redeploy.
    If you do not do this, only the challenge and admin features stay off. Everything else works.

## Part 5: Add your resources (Google Drive)
17. From now on, run every command inside C:\Users\thoma\toa-hub-new (cd C:\Users\thoma\toa-hub-new).
18. Follow DRIVE-STEPS.md (arrange, upload to Drive, run the Google script, drag the CSV onto drive-sync.bat).
19. For questions and student Q&A follow EXAM-PREP-SETUP.md.

## Part 6: When you are happy: switch from the old site
20. Optional: if you want the site to take over the address people already know (toa-engineers-hub.vercel.app), rename the OLD Vercel project first (Settings > General > Project Name), then rename the new project to toa-engineers-hub.
21. Otherwise keep toa-hub.vercel.app and share that link.
22. Your own domains (toa.engineer, toaengineers.dev) can be connected later under Settings > Domains.

## Notes
- Keep the old toa-slim folder as a backup until everything works.
- Windows ignores upper and lower case in file names, but Vercel does not. Keep names exactly as given.
- Anyone with a Drive link can open it. Share only material you are allowed to share.

## Updates after you are already online
If you already did Part 3 and Part 4 and only need the newest files: copy the new files into toa-hub-new (Replace), then run:
    cd C:\Users\thoma\toa-hub-new
    git add -A
    git commit -m "Update"
    git push
Vercel updates the website by itself in about a minute. Do NOT replace resources.json once you have added Drive links (the update zip does not contain it).

## Request a resource: the WhatsApp number
The request button sends a WhatsApp message to the number saved in your config.js (the same one your old site used). If requests say the number is not set, open hub-links.js and put the number between the quotes of WHATSAPP, digits only with the country code, for example 233201234567.
