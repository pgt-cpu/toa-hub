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

## How it decides Notes, Past Questions and Solutions (no guessing)
It looks at EACH FILE, not just the folder it sits in:
1. The file name. Words like exam, quiz, test, mid-sem, final, resit, past questions, question paper, or an exam year (for example 2019) point to Past Questions. Words like solution, answers, marking scheme point to Solutions. Words like lecture, notes, slides, chapter, week, tutorial, assignment, lab, textbook point to Notes.
2. The folder name, as a hint only. A file called "Lecture 3.pdf" sitting inside a folder called "Past Questions" still goes to Notes.
3. The text inside the file (PDF and Word files). If the name is not clear, it reads the first page: "Time allowed", "Answer all questions", "Examination" mean a past question; "Learning outcomes", "Lecture 3" mean notes. (Scanned pages and photos have no text to read.)
4. The other files in the same folder, but only when almost all of them agree.
If it is STILL not sure, it does NOT guess. The file goes into a folder called To Check inside that course, and it is listed in hub-report\sorting-check.csv with the reason. Nothing in To Check is shown on the website until you move it.

## What YOU do after sorting (5 minutes per programme)
1. Open hub-report\sorting-check.csv in Excel. For each line, open the file, decide what it is, and drag it from the To Check folder into Notes, Past Questions or Solutions of the same course (inside C:\Users\thoma\UPLOAD-DRIVE). Then delete the empty To Check folder.
2. Look at the list called "Course folders WITHOUT a course code" in the black window (or the reports). If you see a name that is not a real course (for example "Mech One"), open that folder in UPLOAD-DRIVE and move its files into the right course folder, or rename it to the real course name.
3. Only then upload to Google Drive.
