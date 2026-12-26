# Google Drive links: the full process (TOA Engineers Hub)

How it works: your files live on Google Drive in the same order as the site (Programme > Year > Semester > Course > Notes / Past Questions / Solutions / Videos).
A Google script lists every folder link. drive-sync.bat puts those links on the website. Students tap "Browse" and the folder opens inside the site.

## One-time: decide where the files will live
- A free Google account has 15 GB. If your files are bigger, use more free accounts (for example one account for Aerospace to Geomatic, another for the rest). The site does not care which account a link comes from.
- Use personal Gmail accounts. School accounts may block "Anyone with the link".

## Step A: sort a whole programme (on your laptop, one programme at a time)
1. Copy hub-programme.mjs, hub-arrange.mjs and arrange-programme.bat into C:\Users\thoma\toa-hub-new.
2. Drag ONE programme folder (for example TELECOMMUNICATION) onto arrange-programme.bat.
3. Type the number of the programme from the list (it guesses it from the folder name; press Enter to accept). Read the check it shows, then type YES.
   Result: C:\Users\thoma\UPLOAD-DRIVE\Telecommunication\Year 2\Semester 1\EE 251 Circuit Theory\Notes\Lecture Notes ... , Past Questions, Solutions, Videos
   Files it could not place are in C:\Users\thoma\UPLOAD-DRIVE-CHECK (not uploaded).
4. If it found YouTube links, double-click videos-sync.bat later to put them on the site.
(Only have ONE course folder? Use arrange-course.bat instead: see COURSE-TOOL.md.)

## Step B: upload to Google Drive
1. Sign in to drive.google.com with the account you chose.
2. New > New folder > name it exactly: UPLOAD-DRIVE (only the first time on each account).
3. Open that folder. New > Folder upload > pick the programme folder inside C:\Users\thoma\UPLOAD-DRIVE (for example Aerospace). Wait for it to finish.
4. Repeat steps A and B for the next programme. Put each programme INSIDE the Drive folder UPLOAD-DRIVE. When a programme is done you can delete its local copy to free disk space.

## Step C: make the links list (once per Google account, after all its folders are uploaded)
1. In the same Google account go to script.google.com > New project.
2. Delete everything, open hub-drive-links.gs, copy all of it, paste, Save.
3. Make sure the top line says: const ROOT_FOLDER_NAME = 'UPLOAD-DRIVE';
4. Choose makeLinks at the top and press Run. Allow access (Advanced > Go to project (unsafe) > Allow: it is your own script).
5. If the log says STOPPED, press Run again until it says DONE.
6. In Drive, open UPLOAD-DRIVE. Download drive-links.csv into C:\Users\thoma\toa-slim. With a second account, rename its file drive-links-2.csv.
The script also sets the whole UPLOAD-DRIVE folder to "Anyone with the link can view".

## Step D: put the links on the website
1. Copy hub-drive-sync.mjs and drive-sync.bat into toa-slim.
2. Drag drive-links.csv onto drive-sync.bat (drag all your CSV files together if you have several accounts).
3. Read the preview. Type YES. It updates resources.json and pushes.
4. Wait 2 minutes and check on your phone: Courses > programme > year > semester > course > Browse.

## Adding more later
Arrange and upload the new files (Steps A and B), run the script again (Step C), then drag ALL your csv files onto drive-sync.bat again. Old Drive buttons are replaced; nothing else on the site is touched.

## Warnings
- Anyone with the link can open these folders. Share only material you are allowed to share.
- If a folder asks people to "Request access", its sharing is not set to Anyone with the link.
- Google can slow down very busy public files. If that happens, wait a bit or tell me.
