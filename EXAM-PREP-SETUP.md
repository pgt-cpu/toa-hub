# Exam prep: how to add questions and let students ask and answer (all free)

## A. Practice questions (a Google Sheet you edit from your phone)
1. Go to sheets.google.com and make a new sheet. Name the first tab **Questions**.
2. Row 1 headings, exactly (one per column, A to M):
   course, topic, type, question, optionA, optionB, optionC, optionD, answer, explanation, verified, accepted, tolerance
3. Each row is one question.
   - type is mcq, number or text.
   - For mcq, answer is the letter (A, B, C or D). For number, the number. For text, the correct words.
   - accepted (text only): other correct wordings, separated with |
   - tolerance (number only): e.g. 0.5
   - verified: type **yes** only after a lecturer or class rep has checked the answer. Unchecked rows stay hidden.
4. Make AI do the typing: open QUESTION_PROMPT.md, paste its prompt plus one past paper into any AI, and paste the rows it gives you into the sheet. Always check the answers before writing yes.
5. Publish it: File > Share > Publish to web > choose the **Questions** tab > format **CSV** > Publish. Copy the link.
6. Open hub-links.js, paste the link between the quotes of QUESTIONS_CSV, save, and upload that one file to the site.
Until you do this, the site uses questions.json as before.

## B. Students ask and answer (Google Form + moderation)
1. Go to forms.google.com. Make a form called "TOA Hub: ask or answer".
   Questions: Type (multiple choice: Question / Answer), Course, Topic, Your text (paragraph), Reply to question number (short answer, only for answers), Your name (optional).
2. In the form, open Responses > link to Sheets. A responses sheet is created.
3. In that sheet add a column **status**. You type **approved** to publish a row.
4. Add a second tab **Approved** and put this in cell A1:
   =FILTER('Form responses 1'!A:H, 'Form responses 1'!H:H="approved")
   (change H to the column letter of status; keep the header row too)
5. Publish only the **Approved** tab as CSV (File > Share > Publish to web). Do NOT publish the responses tab, because it would show unapproved posts.
6. In hub-links.js set QA_CSV to that link, and ASK_FORM and ANSWER_FORM to the form link (the "Send" link).
7. Question numbers: the site shows each question as Q + its row number in the Approved tab. Students answer by typing that number.

## Good rules for the class reps
- Approve only posts that are about studying. Remove anything rude or private.
- Never approve an answer you are unsure about. Wrong answers hurt people before exams.
