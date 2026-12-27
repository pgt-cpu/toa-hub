# TOA Engineers Hub: start to finish (website, resources, Google Drive, videos)

Do the parts in order. Each step says what you should see. If you do not see it, stop and send me a photo.

======== PART A: PUT THE WEBSITE ONLINE (once) ========
A1. Open File Explorer. Go to C:\Users\thoma\toa-hub-new. Extract toa-site-update.zip, open the folder inside it, press Ctrl+A, Ctrl+C, go back to toa-hub-new, click empty space, press Ctrl+V, and choose "Replace the files in the destination".
    You should see index.html, classic.html, manifest.json, sw.js and the PROGRAMME-TOOL.md file in toa-hub-new.
A2. GitHub: go to github.com and sign in. Click the + at the top right > New repository. Repository name: toa-hub. Do not tick any boxes. Click Create repository. Keep the page open.
A3. Press the Windows key, type cmd, press Enter. Type each line and press Enter after each:
      cd C:\Users\thoma\toa-hub-new
      git init
      git add -A
      git commit -m "TOA Engineers Hub"
      git branch -M main
      git remote add origin https://github.com/pgt-cpu/toa-hub.git
      git push -u origin main
    If git says "Please tell me who you are", type these two lines (with your own email) and then run the git commit line again:
      git config --global user.name "Thomas Osei Adjei"
      git config --global user.email "your-email@example.com"
    The first push may open a window asking you to sign in to GitHub. Click Sign in with your browser, then Authorize.
    You should see: "Writing objects: 100%" and "branch 'main' set up to track 'origin/main'".
    Refresh the GitHub page: your files are listed.
A4. Vercel: go to vercel.com, sign in. Click Add New > Project. Next to toa-hub click Import. Check that the Project Name box says toa-hub. Do not change anything else. Click Deploy. Wait about 1 to 2 minutes until you see Congratulations.
A5. Click the picture of your site. Your website opens (address like toa-hub.vercel.app). Open the same address on your phone.
    You should see the red home page with your photo.
IF YOU ALREADY DID A2 TO A4: after copying new files, just run in cmd:  cd C:\Users\thoma\toa-hub-new   then   git add -A   then   git commit -m "Update"   then   git push   . The site updates by itself in about a minute.

======== PART B: SORT ONE PROGRAMME ON YOUR LAPTOP ========
B1. Check these files are inside C:\Users\thoma\toa-hub-new: hub-programme.mjs, hub-arrange.mjs, arrange-programme.bat, hub-videos-sync.mjs, videos-sync.bat.
B2. Open File Explorer in a second window and find ONE programme folder, for example TELECOMMUNICATION inside CoE RESOURCES.
B3. Click that folder once. Hold the mouse button, drag it, and drop it on top of the file arrange-programme.bat (in the toa-hub-new window).
    A black window opens and shows a list of programmes.
B4. It guesses the programme. Press Enter to accept it, or type the number of the right programme and press Enter.
B5. It checks the folder and prints numbers (files it will arrange, YouTube links found, "STILL NOT SURE"). Read them.
B6. Type YES and press Enter. It copies the sorted files. At the end it says "All done". Press any key to close.
B6a. The black window may show "kept in 'To Check'". Those are files it could not tell apart (for example a scanned page named scan001.pdf). It never guesses. Open C:\Users\thoma\toa-hub-new\hub-report\sorting-check.csv in Excel, open each file, and drag it from the To Check folder into Notes, Past Questions or Solutions of the same course inside C:\Users\thoma\UPLOAD-DRIVE. Then delete the empty To Check folder.
B6b. The window may also show "Course folders WITHOUT a course code". If a name there is not a real course (for example Mech One), open that folder in UPLOAD-DRIVE and move its files into the right course folder, or rename the folder to the real course name.
B7. Open C:\Users\thoma\UPLOAD-DRIVE. You should see a folder named after the programme, then Year 1 to Year 4, then Semester 1 and 2, then course folders, then Notes, Past Questions, Solutions, Videos.
    Files it could not place are in C:\Users\thoma\UPLOAD-DRIVE-CHECK. They are not uploaded.

======== PART C: UPLOAD TO GOOGLE DRIVE ========
C1. Use Google Chrome. Go to drive.google.com and sign in with the Google account you chose. Look at the bottom left: it shows how much of your 15 GB is used. Make sure there is enough free space.
C2. Click New (top left) > New folder. Name it exactly: UPLOAD-DRIVE   (capital letters, a dash). Click Create. You only do this once per account.
C3. Double-click UPLOAD-DRIVE to open it.
C4. Click New > Folder upload. A window opens. Go to C:\Users\thoma\UPLOAD-DRIVE, click the programme folder (for example Telecommunication) once, click Select Folder (or Upload).
C5. A box appears at the bottom right showing the upload. Wait until it says "uploads complete". Keep the laptop plugged in and awake and do not close the tab. Large folders can take hours.
C6. Open the folder in Drive and check you can see the years and semesters.
C7. When you are sure it is all in Drive, you may delete that programme's copy inside C:\Users\thoma\UPLOAD-DRIVE to free space. Never delete your original CoE RESOURCES folder.
Repeat Parts B and C for each programme. Always put each programme INSIDE the Drive folder UPLOAD-DRIVE.

======== PART D: MAKE THE LIST OF LINKS (Google script) ========
D1. In the same Google account, open a new tab and go to script.google.com. Click New project.
D2. A code box opens with a few lines. Click inside it, press Ctrl+A, press Delete.
D3. Open hub-drive-links.gs in Notepad (right-click > Open with > Notepad). Press Ctrl+A, Ctrl+C. Go back to the Google script tab, click in the box, press Ctrl+V.
D4. Press Ctrl+S to save. If it asks for a name, type TOA links and click OK.
D5. Look at the top of the code: it says  const ROOT_FOLDER_NAME = 'UPLOAD-DRIVE';  . It must match your Drive folder name exactly.
D6. At the top, next to the Run button, there is a dropdown with function names. Choose makeLinks. Click Run.
D7. A box says "Authorization required". Click Review permissions. Choose your account. If you see "Google hasn't verified this app", click Advanced, then "Go to TOA links (unsafe)", then Allow. This is your own script, so it is safe.
D8. A panel called Execution log appears at the bottom. Wait. If it ends with "STOPPED: run it again", click Run again (as many times as needed). When it says "DONE" you are finished.
D9. Go back to Drive. Open UPLOAD-DRIVE. There is a new file drive-links.csv. Right-click it > Download. It goes to your Downloads folder.
D10. Open Downloads, click drive-links.csv, press Ctrl+X, open C:\Users\thoma\toa-hub-new, click empty space, press Ctrl+V.
(The script also made the folder "Anyone with the link can view". This is needed so the website can show it.)

======== PART E: PUT THE DRIVE LINKS ON THE WEBSITE ========
E1. Check that drive-sync.bat and hub-drive-sync.mjs are in toa-hub-new.
E2. Drag drive-links.csv and drop it on drive-sync.bat.
E3. A black window shows "Rows read: ... Drive links to add: ... Problems: 0" and a list per programme and year. Problems must be 0.
E4. Type YES, press Enter. It updates resources.json and sends it to GitHub. You should see lines like "main -> main".
E5. Wait 2 minutes. Open the website on your phone. Tap Courses > your programme > year > semester > a course. You should see "Browse" buttons for the folders. Tap one: the Drive folder opens inside the website.
    If it says "Request access", the folder is not shared. Run Part D again, or in Drive right-click UPLOAD-DRIVE > Share > General access > Anyone with the link > Viewer.

======== PART F: YOUTUBE VIDEOS ========
F1. If the sorter found YouTube links in Part B, a file hub-videos.csv now exists in toa-hub-new.
F2. Double-click videos-sync.bat. Read the preview (how many videos). Type YES, press Enter.
F3. Wait 2 minutes. Open a course on the website: the videos are cards you can tap to play.
(To add a video by hand to one course, use arrange-course.bat and paste the link when it asks.)

======== PART G: ADDING MORE LATER ========
Repeat B (sort another programme), C (upload it into UPLOAD-DRIVE on Drive), D (run makeLinks again: it carries on, and then download the new drive-links.csv, replacing the old one), then E (drag the csv onto drive-sync.bat). Videos: run F again.
If you use a second Google account: do C and D there too, rename its csv to drive-links-2.csv, and drag BOTH csv files onto drive-sync.bat together.

======== PART H: EXAM QUESTIONS AND STUDENT Q&A ========
Follow EXAM-PREP-SETUP.md when you are ready. It is optional and separate.
