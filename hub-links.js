/* TOA Hub settings. Only edit the text between the quote marks. Leave "" to switch a feature off.
   Help: EXAM-PREP-SETUP.md */
window.HUB = Object.assign(window.HUB || {}, {
  // WhatsApp number for resource requests (digits only, with country code, e.g. 233XXXXXXXXX). Leave "" to use the number already in config.js
  WHATSAPP: "",
  // Published Google Sheet (CSV link) holding your VERIFIED practice questions. Leave "" to use questions.json
  QUESTIONS_CSV: "",
  // Published Google Sheet (CSV link) of APPROVED student questions and answers
  QA_CSV: "",
  // Google Form links students use to ask or answer
  ASK_FORM: "",
  ANSWER_FORM: ""
});
