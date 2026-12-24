# New website: top to bottom (TOA Engineers Hub)

You are making a second, clean website. Your old site stays online and untouched until you decide to switch.
Your formula sheets, challenge pages and admin pages come with you, because you copy the toa-slim folder.

## Part 1: Make the new project folder
1. Open File Explorer, go to C:\Users\thoma. Right-click the folder toa-slim > Copy. Right-click empty space > Paste. Rename the copy to: toa-hub-new
2. Open toa-hub-new. At the top click View > Show > Hidden items. You will now see a folder called .git. DELETE the .git folder. (This cuts the link to the old online project and its old history.)
3. Open the folder "files" inside toa-hub-new. Delete everything inside it EXCEPT README.txt.
4. In toa-hub-new delete these if they exist: resources.auto.json, any file starting with resources.backup, and the folder hub-report.
5. Do NOT delete: formulas, api, scripts, config.js, manifest.json, the admin pages, vercel.json, .gitignore.

## Part 2: Add the new files
6. Extract toa-new-site.zip. Open the folder inside.
7. Select everything inside and copy it into C:\Users\thoma\toa-hub-new. When Windows asks, choose Replace the files in the destination.
   This gives you: index.html (new design), classic.html (your old site with games and tools), resources.json (empty), hub-links.js, the logo and photo files, and the tools.

## Part 3: Put it online (GitHub)
8. Go to github.com, sign in (account pgt-cpu). Click + at the top right > New repository.
9. Name it: toa-hub-new. Choose Private or Public. Do NOT tick "Add a README". Click Create repository.
10. Open cmd (Windows key, type cmd, Enter) and run these lines ONE AT A TIME:
    cd C:\Users\thoma\toa-hub-new
    git init
    git add -A
    git commit -m "TOA Engineers Hub new site"
    git branch -M main
    git remote add origin https://github.com/pgt-cpu/toa-hub-new.git
    git push -u origin main
11. If git says "Please tell me who you are", run these two lines (use your own email), then run git commit again:
    git config --global user.name "Thomas Osei Adjei"
    git config --global user.email "your-email@example.com"
12. Refresh the GitHub page. You should see all your files.

## Part 4: Make it a live website (Vercel)
13. Go to vercel.com > Add New > Project. Find toa-hub-new in the list > Import.
14. Leave every setting as it is (the project's vercel.json already has the settings). Click Deploy. Wait until it says Congratulations.
15. Open the address it gives you (like toa-hub-new.vercel.app) on your phone and look around.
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
20. Old project on Vercel > Settings > General > rename it to toa-hub-old.
21. New project > Settings > General > rename it to toa-engineers-hub. Its address becomes toa-engineers-hub.vercel.app, the same address people already know.
    (If Vercel says the name is taken, wait a few minutes and try again.)
22. Your own domains (toa.engineer, toaengineers.dev) can be connected later under Settings > Domains.

## Notes
- Keep the old toa-slim folder as a backup until everything works.
- Windows ignores upper and lower case in file names, but Vercel does not. Keep names exactly as given.
- Anyone with a Drive link can open it. Share only material you are allowed to share.
