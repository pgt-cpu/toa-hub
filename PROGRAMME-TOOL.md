# Sort a whole programme folder (the one to use most)

Drag a programme folder (for example TELECOMMUNICATION) onto arrange-programme.bat.

## What it does for you
- Programme names: you pick the programme from a list, so it is always spelled the same (Telecommunication, Electrical & Electronic, and so on).
- Years and semesters: always named Year 1 to Year 4 and Semester 1 / Semester 2, whatever your folders were called ("1st Year", "Level 200", "First Sem" and so on).
- Course names: always "CODE Name", for example EE 251 Circuit Theory. The first name it sees for a code is remembered in hub-courses.json, so the SAME course gets the SAME name in every programme. You can open hub-courses.json in Notepad and fix a name once; every later sort uses your version.
- Inside each course:
    Notes  (with Lecture Notes, Assignments, Textbooks, Labs inside)
    Past Questions
    Solutions
    Videos
- YouTube: links written in .txt or .url files in your folders are pulled out into the course's Videos folder (links.txt) and saved in hub-videos.csv. Run videos-sync.bat to show them on the site as playable cards.
- Tidy names, no duplicates, no junk files. Files it cannot place go to UPLOAD-DRIVE-CHECK so nothing is lost. Your originals are never changed.

## Steps
1. Copy these into C:\Users\thoma\toa-hub-new: hub-programme.mjs, hub-arrange.mjs, arrange-programme.bat, hub-videos-sync.mjs, videos-sync.bat
2. Drag the programme folder onto arrange-programme.bat.
3. Press Enter to accept the guessed programme (or type another number). Read the check. Type YES.
4. Look in C:\Users\thoma\UPLOAD-DRIVE. Then upload to Google Drive (DRIVE-STEPS.md, Step B onward).

Tips: drag several programme folders together if you like. If you drag a folder that holds SEVERAL programmes (like your whole CoE RESOURCES), choose 0 and it uses each folder's own name.
