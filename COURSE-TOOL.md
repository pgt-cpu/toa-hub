# Sort a course folder automatically (and add YouTube videos)

Use this when you have ONE course folder full of mixed files (notes, slides, past questions, solutions, videos).

## One-time setup
Copy these 4 files into your project folder (C:\Users\thoma\toa-hub-new):
  hub-course.mjs, arrange-course.bat, hub-videos-sync.mjs, videos-sync.bat

## Sort a course
1. In File Explorer, drag the COURSE FOLDER onto arrange-course.bat. (You can drag several course folders at once.)
2. A black window opens and asks simple questions. Type the answer and press Enter:
   - Programme: type the number from the list (19 is First year common courses).
   - Course name: press Enter to keep the suggested name, or type a better one, for example  AERO 261 Dynamics
   - Year and Semester: it guesses from the course code. Press Enter to accept, or type the right number.
   - YouTube links: paste one per line as   Title | link   (or just the link). Press Enter on an empty line to finish.
     It also finds YouTube links written inside .txt or .url files in your folder.
3. It shows a plan: how many files go to Notes, Past Questions, Solutions and Videos, with examples of the new names.
4. Type YES and press Enter to copy. (Press Enter alone to skip that course.)

Result, inside C:\Users\thoma\UPLOAD-DRIVE:
  Aerospace\Year 2\Semester 1\AERO 261 Dynamics\Notes\...
  Aerospace\Year 2\Semester 1\AERO 261 Dynamics\Past Questions\...
  Aerospace\Year 2\Semester 1\AERO 261 Dynamics\Solutions\...
  Aerospace\Year 2\Semester 1\AERO 261 Dynamics\Videos\...
Your original folder is never changed. Duplicates, junk files and odd characters are removed from the copies.

## Put it on Google Drive
Upload the programme folder (for example Aerospace) into your Drive folder UPLOAD-DRIVE, then follow DRIVE-STEPS.md (Steps B to D).

## Put the YouTube videos on the website
1. Double-click videos-sync.bat in your project folder.
2. Read the preview, type YES, press Enter. It updates the site and pushes.
Videos then appear as playable cards under their course. Running it again is safe.

## Notes versus past questions
Each file is judged by its own name, its folder hint, and the text inside it (PDF and Word). Anything unclear goes to a To Check folder inside the course instead of being guessed. The plan screen lists those files first so you can see them before you type YES.
