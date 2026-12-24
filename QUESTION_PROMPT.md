# Turn a past paper into practice questions (works with any AI: Claude, ChatGPT, Gemini, NotebookLM)

## How
1. Open your AI tool. Upload or paste ONE past paper (and its solutions if you have them).
2. Paste the prompt below. Replace COURSE with the course code, e.g. `EMA 151`.
3. Copy the table it gives you (tab-separated). Open `admin-questions.html` > "Or add many from a spreadsheet" > paste > Import.
4. A lecturer, class rep or good student must CHECK every answer before you tick "verified". The site never invents answers.

## Prompt (copy everything in the box)
```
You are helping build an exam practice bank for engineering students.
Course: COURSE
From the attached past paper, create practice questions as a TAB-SEPARATED table with EXACTLY these columns, header row first:
course	topic	type	question	optionA	optionB	optionC	optionD	answer	explanation	verified

Rules:
- type is one of: mcq, number, text.
  - mcq: only if the paper gives options, or the question can honestly be turned into 4 options. answer = the letter A, B, C or D.
  - number: the answer is a single number. Put just the number in answer (no units). Put units in the question.
  - text: the answer is a short word or phrase (max 5 words).
- Only include a question if its correct answer is stated in the paper or its solutions, or you can derive it with certainty. If you are not sure, DO NOT include it. List those separately after the table under "Needs an answer from a lecturer".
- Skip long essay or proof questions. Instead, if there is one clear final result, turn it into a number or text question.
- topic = the chapter or topic name (2-4 words). Use the same wording across questions.
- explanation = a short worked solution (1-3 sentences, with the key formula).
- verified: always write no. A human changes it to yes after checking.
- One question per row. No line breaks inside a cell. Write maths in plain text (x^2, sqrt(x), pi).
- Do not invent any question that is not in the paper.
Output only the table, then the "Needs an answer from a lecturer" list.
```

## Tips
- Scanned photos work if the text is clear. Send one paper at a time.
- Do ten papers a day, not one hundred: checking the answers is the slow, important part.
- Ask the class rep of each course to check answers, then change `verified` to `yes` before importing.
