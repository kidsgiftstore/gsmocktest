/* GS Mock Test - shared helpers: language, storage, scoring, page chrome.
   No build step. Every path in the site is relative, so it works on a GitHub
   project page (user.github.io/repo/) and on a custom domain alike. */
(function () {
  'use strict';
  var G = (window.GS = {});

  /* ---------- safe storage ---------- */
  function sget(k, d) { try { var v = window.localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function sset(k, v) { try { window.localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function sdel(k) { try { window.localStorage.removeItem(k); } catch (e) {} }
  G.sget = sget; G.sset = sset; G.sdel = sdel;

  /* ---------- text ---------- */
  var STR = {
    en: {
      hx_tag: 'Scroll to browse exams', hx_start: 'Start Test Now', hx_close: 'Close', hx_choose: 'Choose a test', hx_select: 'Select a test',
      hx_how: 'How the test works', hx_how1: 'Real exam style screen with timer and question palette.', hx_how2: 'Negative marking as per the exam.', hx_how3: 'Switch between Hindi and English any time.', hx_how4: 'Full solutions after you submit.',
      hx_soon: 'Tests for this exam are coming soon. Try another exam meanwhile.', hx_front: 'Front', hx_back: 'Back',
      brand: 'GS Mock Test', nav_home: 'Home', nav_tests: 'All tests', nav_attempts: 'My attempts', nav_exams: 'Exams', nav_pyq: 'PYQ', nav_ca: 'Current Affairs', nav_blog: 'Blog', nav_all_exams: 'All exams',
      pyq: 'PYQ', hx_tag_swipe: 'Swipe left or right to browse exams',
      ca_h: 'Daily Current Affairs', ca_p: 'Read the day\u2019s news the newspaper way. Tap a paper to open it.', ca_all: 'All editions', ca_sample: 'Sample edition', ca_sample_note: 'Sample edition. Real daily editions will appear here once they are published from the admin panel.',
      paper_name: 'The GS Daily', paper_tag: 'Current affairs for exam aspirants', paper_prev: 'Earlier editions', paper_read: 'Read the full article', paper_close: 'Close', paper_edition: 'Edition',
      cards_h: 'Latest mock tests', cards_p: 'Full tests, sectional tests and practice sets. Pick one and start.', pyq_h: 'Previous year papers (PYQ)', pyq_p: 'Solve the real questions asked in earlier years.',
      c_min: 'min', c_marks: 'marks', c_q: 'questions', c_neg: 'negative', c_noneg: 'No negative', c_like: 'Like', c_dislike: 'Dislike', c_start: 'Start test', c_resume: 'Resume', view_all: 'View all',
      blog_h: 'From the blog', blog_p: 'Exam strategy, syllabus guides and updates.', blog_all: 'All articles', blog_empty: 'Articles are coming soon.', blog_read: 'Read article', blog_search: 'Search articles', ca_page_p: 'Every daily edition in one place.', ca_empty: 'No editions yet.',
      related_h: 'More to read',
      skip: 'Skip to content',
      foot_note: 'Practice tests for Indian government exams. Not affiliated with any government body or exam conducting authority. Questions are original and written for practice.',
      foot_local: 'Your attempts are saved only in this browser.',
      hero_h1: 'Practise on the same screen you will face in the exam.',
      hero_p: 'Timed tests with a question palette, mark for review, negative marking and section timers. Switch between Hindi and English on any question. Free, with full solutions.',
      hero_cta1: 'Start a free test', hero_cta2: 'Browse all tests',
      demo_q: 'Which Article of the Constitution of India abolishes untouchability?',
      demo_label: 'Try it: this is how a question looks in the test',
      exams_h: 'Choose your exam', exams_p: 'Tests are grouped the way the commissions group their exams.',
      tests_count: '{n} tests', tests_soon: 'Coming soon', tests_count1: '1 test',
      how_h: 'How a test works',
      how1_h: 'Read the instructions', how1_p: 'The same instruction screen you see in the exam hall: marking scheme, palette colours and timing rules.',
      how2_h: 'Attempt under the clock', how2_p: 'Move between questions, flag doubtful ones for review and submit before time runs out.',
      how3_h: 'Review every answer', how3_p: 'See your score, section-wise accuracy and the explanation for each question.',
      feat_h: 'What matches the real exam',
      f1_h: 'Question palette with five statuses', f1_p: 'Answered, not answered, not visited, marked for review, and answered and marked.',
      f2_h: 'Negative marking', f2_p: 'Each test uses the marking scheme of the exam it follows.',
      f3_h: 'Section-wise timers', f3_p: 'Sectional tests lock a section when its time ends, as banking and police exams do.',
      f4_h: 'Hindi and English', f4_p: 'Switch the language of questions and options at any time during the test.',
      f5_h: 'Resume after a refresh', f5_p: 'The clock keeps running, and your answers are restored if the page reloads.',
      f6_h: 'Solutions with explanations', f6_p: 'Filter by wrong, unanswered or marked questions and learn from each one.',
      latest_h: 'Latest tests', all_tests_link: 'See all tests',
      th_test: 'Test', th_exam: 'Exam', th_q: 'Questions', th_min: 'Minutes', th_marks: 'Marks',
      start: 'Start', resume: 'Resume', free: 'Free', sectional: 'Sectional', full: 'Full mock', practice: 'Practice',
      min_short: 'min', q_short: 'questions', marks_short: 'marks',
      tests_h: 'All tests', tests_p: 'Pick an exam, then pick a test.', search_ph: 'Search tests, for example CGL or Police',
      all: 'All', none_found: 'No test matches this filter. Clear the search or choose another exam.', clear_filters: 'Clear filters',
      load_err: 'Could not load the test data. If you opened this file directly from a folder, run a local server or open the published site.',
      att_h: 'My attempts', att_p: 'Saved in this browser only. Clearing site data removes them.',
      att_empty_h: 'No attempts yet', att_empty_p: 'Take a test and your score will appear here.', att_empty_cta: 'Find a test',
      view_result: 'View result', clear_all: 'Clear history', clear_confirm: 'Delete all saved attempts from this browser?',
      score: 'Score', accuracy: 'Accuracy', date: 'Date',
      nf_h: 'Page not found', nf_p: 'The page you opened does not exist. Go back to the home page or find a test.',
      /* exam */
      instr_h: 'General instructions', read_h: 'Before you begin',
      i_timer: 'The countdown timer at the top right shows the time left. When it reaches zero, the test is submitted automatically.',
      i_palette: 'The question palette on the right shows the status of each question: Not Visited, Not Answered, Answered, Marked for Review, and Answered and Marked for Review.',
      i_jump: 'Click a question number in the palette to go to that question. An option you selected is saved when you leave the question.',
      i_save: 'Save & Next saves your answer and opens the next question. Mark for Review & Next flags the question for later. A question that is answered and marked is still evaluated.',
      i_clear: 'Clear Response removes the option you selected for the current question.',
      i_mark: 'Each correct answer gives +{c} marks. Each wrong answer takes away {w} marks. Unanswered questions carry no marks.',
      i_sec_free: 'You can move between sections at any time.',
      i_sec_lock: 'Each section has its own timer. When a section ends you move to the next one and cannot return.',
      i_resume: 'Do not close the tab. If the page reloads by mistake, reopen the test to continue where you left off.',
      lg_ans: 'Answered', lg_notans: 'Not Answered', lg_notvis: 'Not Visited', lg_mark: 'Marked for Review', lg_ansmark: 'Answered & Marked for Review (will be evaluated)',
      cand_name: 'Your name', cand_name_ph: 'Enter your name', cand_lang: 'Language of questions', cand_default: 'Candidate',
      declare: 'I have read and understood the instructions.', begin: 'Start test', back_to_tests: 'Back to tests',
      sum_dur: 'Duration', sum_q: 'Questions', sum_marks: 'Maximum marks',
      time_left: 'Time left', sec_time_left: 'Section time left', sections: 'Sections',
      q_no: 'Question {n}', q_of: 'of {n}', mk_line: 'Correct +{c}', mk_neg: 'Wrong -{w}',
      btn_save_next: 'Save & Next', btn_mark_next: 'Mark for Review & Next', btn_clear: 'Clear Response', btn_back: 'Back', btn_next: 'Next',
      btn_submit: 'Submit test', btn_submit_sec: 'Submit section', palette_h: 'Question palette', palette_open: 'Palette',
      sub_h: 'Submit the test?', sub_h_sec: 'Submit this section?', sub_p: 'You cannot change your answers after submitting.', sub_p_sec: 'You cannot return to this section after submitting it.',
      sub_yes: 'Yes, submit', sub_no: 'Keep working', th_section: 'Section', th_total: 'Total', th_ans: 'Answered', th_notans: 'Not answered', th_marked: 'Marked', th_notvis: 'Not visited',
      timeup_h: 'Time is up', timeup_p: 'Your answers are being submitted.', sec_timeup: 'Section time is over. Moving to the next section.',
      lock_note: 'This section is locked.', leave_warn: 'Your test is in progress. Leave this page?',
      resume_h: 'You have an unfinished attempt', resume_p: 'Continue from where you stopped, or discard it and start again.', resume_btn: 'Continue test', discard_btn: 'Discard and restart',
      not_found_test: 'This test was not found.', loading: 'Loading', submitting: 'Submitting',
      /* result */
      res_h: 'Result', res_for: 'for', res_total: 'out of', res_attempted: 'Attempted', res_correct: 'Correct', res_wrong: 'Wrong', res_un: 'Unanswered', res_time: 'Time taken',
      res_sections: 'Section-wise performance', th_score: 'Score', th_acc: 'Accuracy', th_correct: 'Correct', th_wrong: 'Wrong', th_un: 'Unanswered',
      res_review: 'Solutions', f_all: 'All', f_correct: 'Correct', f_wrong: 'Wrong', f_un: 'Unanswered', f_marked: 'Marked',
      your_ans: 'Your answer', right_ans: 'Correct answer', expl: 'Explanation', not_attempted: 'Not attempted', spent: 'Time spent',
      retake: 'Take this test again', print: 'Print or save as PDF', more_tests: 'More tests', res_missing: 'This result is not saved in this browser.',
      verdict_hi: 'Strong attempt. Revise the wrong answers and try a longer test next.', verdict_mid: 'Good start. Read the explanations for wrong answers and attempt the test again.', verdict_lo: 'Keep practising. Start with the explanations below, then retake the test.',
      empty_filter: 'No questions in this filter.', sec_label: 'Section'
    },
    hi: {
      hx_tag: 'परीक्षाएँ देखने के लिए स्क्रॉल करें', hx_start: 'अभी टेस्ट शुरू करें', hx_close: 'बंद करें', hx_choose: 'टेस्ट चुनें', hx_select: 'पहले टेस्ट चुनें',
      hx_how: 'टेस्ट कैसे काम करता है', hx_how1: 'असली परीक्षा जैसी स्क्रीन, टाइमर और प्रश्न पैलेट के साथ।', hx_how2: 'परीक्षा के अनुसार नेगेटिव मार्किंग।', hx_how3: 'कभी भी हिंदी और अंग्रेज़ी बदलिए।', hx_how4: 'सबमिट करने के बाद पूरे सॉल्यूशन।',
      hx_soon: 'इस परीक्षा के टेस्ट जल्द आ रहे हैं। तब तक कोई दूसरी परीक्षा आज़माइए।', hx_front: 'आगे', hx_back: 'पीछे',
      brand: 'GS मॉक टेस्ट', nav_home: 'होम', nav_tests: 'सभी टेस्ट', nav_attempts: 'मेरे प्रयास', nav_exams: 'परीक्षाएँ', nav_pyq: 'PYQ', nav_ca: 'करेंट अफेयर्स', nav_blog: 'ब्लॉग', nav_all_exams: 'सभी परीक्षाएँ',
      pyq: 'PYQ', hx_tag_swipe: 'परीक्षाएँ देखने के लिए बाएँ या दाएँ स्वाइप करें',
      ca_h: 'डेली करेंट अफेयर्स', ca_p: 'दिन की ख़बरें अख़बार की तरह पढ़ें। किसी भी अख़बार पर टैप करें।', ca_all: 'सभी संस्करण', ca_sample: 'नमूना संस्करण', ca_sample_note: 'यह नमूना संस्करण है। एडमिन पैनल से प्रकाशित होते ही असली डेली संस्करण यहाँ दिखेंगे।',
      paper_name: 'द जीएस डेली', paper_tag: 'परीक्षा की तैयारी के लिए करेंट अफेयर्स', paper_prev: 'पिछले संस्करण', paper_read: 'पूरा लेख पढ़ें', paper_close: 'बंद करें', paper_edition: 'संस्करण',
      cards_h: 'नए मॉक टेस्ट', cards_p: 'फुल टेस्ट, सेक्शनल टेस्ट और प्रैक्टिस सेट। एक चुनें और शुरू करें।', pyq_h: 'पिछले वर्षों के प्रश्न पत्र (PYQ)', pyq_p: 'पिछले वर्षों में पूछे गए असली प्रश्न हल करें।',
      c_min: 'मिनट', c_marks: 'अंक', c_q: 'प्रश्न', c_neg: 'नेगेटिव', c_noneg: 'नेगेटिव नहीं', c_like: 'पसंद', c_dislike: 'नापसंद', c_start: 'टेस्ट शुरू करें', c_resume: 'जारी रखें', view_all: 'सभी देखें',
      blog_h: 'ब्लॉग से', blog_p: 'परीक्षा की रणनीति, सिलेबस गाइड और अपडेट।', blog_all: 'सभी लेख', blog_empty: 'लेख जल्द ही आ रहे हैं।', blog_read: 'लेख पढ़ें', blog_search: 'लेख खोजें', ca_page_p: 'हर दिन का संस्करण एक जगह।', ca_empty: 'अभी कोई संस्करण नहीं है।',
      related_h: 'और पढ़ें',
      skip: 'मुख्य सामग्री पर जाएँ',
      foot_note: 'भारत की सरकारी परीक्षाओं के लिए अभ्यास टेस्ट। यह किसी सरकारी संस्था या परीक्षा आयोजक से संबद्ध नहीं है। प्रश्न मौलिक हैं और अभ्यास के लिए लिखे गए हैं।',
      foot_local: 'आपके प्रयास केवल इसी ब्राउज़र में सेव होते हैं।',
      hero_h1: 'उसी स्क्रीन पर अभ्यास कीजिए, जो आपको परीक्षा में मिलेगी।',
      hero_p: 'प्रश्न पैलेट, मार्क फॉर रिव्यू, नेगेटिव मार्किंग और सेक्शन टाइमर के साथ समयबद्ध टेस्ट। हर प्रश्न पर हिंदी और अंग्रेज़ी बदलिए। मुफ़्त, पूरे सॉल्यूशन के साथ।',
      hero_cta1: 'फ्री टेस्ट शुरू करें', hero_cta2: 'सभी टेस्ट देखें',
      demo_q: 'भारतीय संविधान का कौन-सा अनुच्छेद अस्पृश्यता का अंत करता है?',
      demo_label: 'आज़माइए: टेस्ट में प्रश्न ऐसा दिखता है',
      exams_h: 'अपनी परीक्षा चुनें', exams_p: 'टेस्ट उसी तरह बाँटे गए हैं, जैसे आयोग अपनी परीक्षाएँ बाँटते हैं।',
      tests_count: '{n} टेस्ट', tests_soon: 'जल्द आ रहा है', tests_count1: '1 टेस्ट',
      how_h: 'टेस्ट कैसे काम करता है',
      how1_h: 'निर्देश पढ़ें', how1_p: 'परीक्षा हॉल जैसी ही निर्देश स्क्रीन: अंकन योजना, पैलेट के रंग और समय के नियम।',
      how2_h: 'घड़ी के साथ हल करें', how2_p: 'प्रश्नों के बीच जाइए, संदेह वाले प्रश्न रिव्यू के लिए मार्क कीजिए और समय खत्म होने से पहले सबमिट कीजिए।',
      how3_h: 'हर उत्तर की समीक्षा करें', how3_p: 'अपना स्कोर, सेक्शन के हिसाब से एक्यूरेसी और हर प्रश्न की व्याख्या देखिए।',
      feat_h: 'असली परीक्षा से क्या मिलता है',
      f1_h: 'पाँच स्थितियों वाला प्रश्न पैलेट', f1_p: 'उत्तर दिया, उत्तर नहीं दिया, नहीं देखा, रिव्यू के लिए मार्क, और उत्तर देकर मार्क किया।',
      f2_h: 'नेगेटिव मार्किंग', f2_p: 'हर टेस्ट उसी परीक्षा की अंकन योजना अपनाता है, जिसकी शैली पर वह बना है।',
      f3_h: 'सेक्शन के अनुसार टाइमर', f3_p: 'सेक्शनल टेस्ट में समय खत्म होते ही सेक्शन बंद हो जाता है, जैसे बैंकिंग और पुलिस परीक्षाओं में।',
      f4_h: 'हिंदी और अंग्रेज़ी', f4_p: 'टेस्ट के दौरान कभी भी प्रश्न और विकल्पों की भाषा बदलिए।',
      f5_h: 'रिफ्रेश के बाद भी जारी', f5_p: 'घड़ी चलती रहती है और पेज दोबारा खुलने पर आपके उत्तर वापस मिल जाते हैं।',
      f6_h: 'व्याख्या के साथ सॉल्यूशन', f6_p: 'गलत, बिना उत्तर वाले या मार्क किए प्रश्न छाँटिए और हर एक से सीखिए।',
      latest_h: 'नए टेस्ट', all_tests_link: 'सभी टेस्ट देखें',
      th_test: 'टेस्ट', th_exam: 'परीक्षा', th_q: 'प्रश्न', th_min: 'मिनट', th_marks: 'अंक',
      start: 'शुरू करें', resume: 'जारी रखें', free: 'फ्री', sectional: 'सेक्शनल', full: 'फुल मॉक', practice: 'अभ्यास',
      min_short: 'मिनट', q_short: 'प्रश्न', marks_short: 'अंक',
      tests_h: 'सभी टेस्ट', tests_p: 'पहले परीक्षा चुनें, फिर टेस्ट।', search_ph: 'टेस्ट खोजें, जैसे CGL या पुलिस',
      all: 'सभी', none_found: 'इस फ़िल्टर से कोई टेस्ट नहीं मिला। खोज हटाएँ या दूसरी परीक्षा चुनें।', clear_filters: 'फ़िल्टर हटाएँ',
      load_err: 'टेस्ट का डेटा लोड नहीं हो सका। अगर आपने फ़ाइल सीधे फ़ोल्डर से खोली है, तो लोकल सर्वर चलाएँ या प्रकाशित साइट खोलें।',
      att_h: 'मेरे प्रयास', att_p: 'केवल इसी ब्राउज़र में सेव हैं। साइट डेटा हटाने पर ये मिट जाएँगे।',
      att_empty_h: 'अभी कोई प्रयास नहीं', att_empty_p: 'कोई टेस्ट दीजिए, आपका स्कोर यहाँ दिखेगा।', att_empty_cta: 'टेस्ट खोजें',
      view_result: 'रिजल्ट देखें', clear_all: 'इतिहास मिटाएँ', clear_confirm: 'इस ब्राउज़र से सभी सेव किए गए प्रयास मिटा दें?',
      score: 'स्कोर', accuracy: 'एक्यूरेसी', date: 'तारीख',
      nf_h: 'पेज नहीं मिला', nf_p: 'आपने जो पेज खोला वह मौजूद नहीं है। होम पेज पर जाएँ या कोई टेस्ट खोजें।',
      instr_h: 'सामान्य निर्देश', read_h: 'शुरू करने से पहले',
      i_timer: 'ऊपर दाईं ओर की उलटी गिनती बचा हुआ समय दिखाती है। समय शून्य होते ही टेस्ट अपने-आप सबमिट हो जाएगा।',
      i_palette: 'दाईं ओर का प्रश्न पैलेट हर प्रश्न की स्थिति दिखाता है: नहीं देखा, उत्तर नहीं दिया, उत्तर दिया, रिव्यू के लिए मार्क, और उत्तर देकर मार्क किया।',
      i_jump: 'किसी प्रश्न पर जाने के लिए पैलेट में उसका नंबर दबाइए। प्रश्न छोड़ते समय आपका चुना हुआ विकल्प सेव हो जाता है।',
      i_save: 'सेव एंड नेक्स्ट उत्तर सेव करके अगला प्रश्न खोलता है। मार्क फॉर रिव्यू एंड नेक्स्ट प्रश्न को बाद के लिए चिह्नित करता है। उत्तर देकर मार्क किए गए प्रश्न का भी मूल्यांकन होता है।',
      i_clear: 'क्लियर रिस्पॉन्स वर्तमान प्रश्न का चुना हुआ विकल्प हटा देता है।',
      i_mark: 'हर सही उत्तर पर +{c} अंक मिलते हैं। हर गलत उत्तर पर {w} अंक कटते हैं। बिना उत्तर वाले प्रश्न पर कोई अंक नहीं।',
      i_sec_free: 'आप किसी भी समय एक सेक्शन से दूसरे में जा सकते हैं।',
      i_sec_lock: 'हर सेक्शन का अपना टाइमर है। सेक्शन खत्म होने पर आप अगले सेक्शन में चले जाते हैं और वापस नहीं लौट सकते।',
      i_resume: 'टैब बंद न करें। गलती से पेज रीलोड हो जाए तो टेस्ट दोबारा खोलकर वहीं से जारी रखें।',
      lg_ans: 'उत्तर दिया', lg_notans: 'उत्तर नहीं दिया', lg_notvis: 'नहीं देखा', lg_mark: 'रिव्यू के लिए मार्क', lg_ansmark: 'उत्तर दिया और रिव्यू के लिए मार्क (मूल्यांकन होगा)',
      cand_name: 'आपका नाम', cand_name_ph: 'अपना नाम लिखें', cand_lang: 'प्रश्नों की भाषा', cand_default: 'परीक्षार्थी',
      declare: 'मैंने निर्देश पढ़ और समझ लिए हैं।', begin: 'टेस्ट शुरू करें', back_to_tests: 'टेस्ट सूची पर लौटें',
      sum_dur: 'अवधि', sum_q: 'प्रश्न', sum_marks: 'पूर्णांक',
      time_left: 'बचा समय', sec_time_left: 'सेक्शन का बचा समय', sections: 'सेक्शन',
      q_no: 'प्रश्न {n}', q_of: '{n} में से', mk_line: 'सही +{c}', mk_neg: 'गलत -{w}',
      btn_save_next: 'सेव एंड नेक्स्ट', btn_mark_next: 'मार्क फॉर रिव्यू एंड नेक्स्ट', btn_clear: 'क्लियर रिस्पॉन्स', btn_back: 'पीछे', btn_next: 'आगे',
      btn_submit: 'टेस्ट सबमिट करें', btn_submit_sec: 'सेक्शन सबमिट करें', palette_h: 'प्रश्न पैलेट', palette_open: 'पैलेट',
      sub_h: 'टेस्ट सबमिट करें?', sub_h_sec: 'यह सेक्शन सबमिट करें?', sub_p: 'सबमिट करने के बाद उत्तर बदले नहीं जा सकते।', sub_p_sec: 'सबमिट करने के बाद आप इस सेक्शन में वापस नहीं आ सकते।',
      sub_yes: 'हाँ, सबमिट करें', sub_no: 'हल करते रहें', th_section: 'सेक्शन', th_total: 'कुल', th_ans: 'उत्तर दिया', th_notans: 'उत्तर नहीं दिया', th_marked: 'मार्क किए', th_notvis: 'नहीं देखे',
      timeup_h: 'समय समाप्त', timeup_p: 'आपके उत्तर सबमिट किए जा रहे हैं।', sec_timeup: 'सेक्शन का समय समाप्त। अगले सेक्शन पर जा रहे हैं।',
      lock_note: 'यह सेक्शन बंद है।', leave_warn: 'आपका टेस्ट चल रहा है। क्या इस पेज को छोड़ना चाहते हैं?',
      resume_h: 'आपका एक अधूरा प्रयास है', resume_p: 'जहाँ रुके थे वहीं से जारी रखें, या इसे हटाकर फिर से शुरू करें।', resume_btn: 'टेस्ट जारी रखें', discard_btn: 'हटाकर दोबारा शुरू करें',
      not_found_test: 'यह टेस्ट नहीं मिला।', loading: 'लोड हो रहा है', submitting: 'सबमिट हो रहा है',
      res_h: 'रिजल्ट', res_for: 'टेस्ट:', res_total: 'में से', res_attempted: 'हल किए', res_correct: 'सही', res_wrong: 'गलत', res_un: 'बिना उत्तर', res_time: 'लगा समय',
      res_sections: 'सेक्शन के अनुसार प्रदर्शन', th_score: 'स्कोर', th_acc: 'एक्यूरेसी', th_correct: 'सही', th_wrong: 'गलत', th_un: 'बिना उत्तर',
      res_review: 'सॉल्यूशन', f_all: 'सभी', f_correct: 'सही', f_wrong: 'गलत', f_un: 'बिना उत्तर', f_marked: 'मार्क किए',
      your_ans: 'आपका उत्तर', right_ans: 'सही उत्तर', expl: 'व्याख्या', not_attempted: 'हल नहीं किया', spent: 'लगा समय',
      retake: 'यह टेस्ट दोबारा दें', print: 'प्रिंट करें या PDF सेव करें', more_tests: 'और टेस्ट', res_missing: 'यह रिजल्ट इस ब्राउज़र में सेव नहीं है।',
      verdict_hi: 'शानदार प्रयास। गलत उत्तरों को दोहराइए और अगली बार लंबा टेस्ट आज़माइए।', verdict_mid: 'अच्छी शुरुआत। गलत उत्तरों की व्याख्या पढ़िए और टेस्ट दोबारा दीजिए।', verdict_lo: 'अभ्यास जारी रखिए। नीचे की व्याख्याओं से शुरू कीजिए, फिर टेस्ट दोबारा दीजिए।',
      empty_filter: 'इस फ़िल्टर में कोई प्रश्न नहीं है।', sec_label: 'सेक्शन'
    }
  };

  G.lang = sget('gsmt_lang', null) || 'en';
  if (G.lang !== 'en' && G.lang !== 'hi') G.lang = 'en';

  G.t = function (k, v) {
    var s = (STR[G.lang] && STR[G.lang][k]) || STR.en[k] || k;
    if (v) for (var n in v) if (Object.prototype.hasOwnProperty.call(v, n)) s = s.split('{' + n + '}').join(v[n]);
    return s;
  };
  G.pick = function (o) { if (o == null) return ''; if (typeof o === 'string') return o; return o[G.lang] || o.en || ''; };
  G.pickList = function (o) { if (!o) return []; if (Array.isArray(o)) return o; return (o[G.lang] && o[G.lang].length) ? o[G.lang] : (o.en || []); };
  G.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  G.multiline = function (s) { return G.esc(s).replace(/\n/g, '<br>'); };
  G.fmtTime = function (sec) {
    sec = Math.max(0, Math.round(sec));
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return (h ? p(h) + ':' : '') + p(m) + ':' + p(s);
  };
  G.fmtDate = function (iso) {
    try { return new Date(iso).toLocaleDateString(G.lang === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return ''; }
  };
  G.num = function (n) { return (Math.round(n * 100) / 100).toString(); };

  G.applyI18n = function (root) {
    root = root || document;
    var i, els = root.querySelectorAll('[data-i18n]');
    for (i = 0; i < els.length; i++) els[i].textContent = G.t(els[i].getAttribute('data-i18n'));
    els = root.querySelectorAll('[data-i18n-ph]');
    for (i = 0; i < els.length; i++) els[i].setAttribute('placeholder', G.t(els[i].getAttribute('data-i18n-ph')));
    els = root.querySelectorAll('[data-i18n-label]');
    for (i = 0; i < els.length; i++) els[i].setAttribute('aria-label', G.t(els[i].getAttribute('data-i18n-label')));
    var b = document.querySelectorAll('[data-lang-btn]');
    for (i = 0; i < b.length; i++) b[i].setAttribute('aria-pressed', b[i].getAttribute('data-lang-btn') === G.lang ? 'true' : 'false');
  };
  G.setLang = function (l) {
    if (l !== 'en' && l !== 'hi') return;
    G.lang = l; sset('gsmt_lang', l);
    document.documentElement.lang = l;
    G.applyI18n();
    document.dispatchEvent(new CustomEvent('gs:lang', { detail: l }));
  };

  /* ---------- data ---------- */
  var cache = {};
  G.fetchJSON = function (path) {
    if (!cache[path]) {
      cache[path] = fetch(path).then(function (r) { if (!r.ok) throw new Error(path + ' ' + r.status); return r.json(); });
      cache[path].catch(function () { delete cache[path]; });
    }
    return cache[path];
  };
  G.api = function (path) {
    return fetch('api/' + path, { credentials: 'same-origin' }).then(function (r) {
      var ct = r.headers.get('content-type') || '';
      if (!r.ok || ct.indexOf('json') < 0) throw new Error('api ' + r.status);
      return r.json();
    });
  };
  var homeP = null;
  G.home = function () { if (!homeP) homeP = G.api('home').catch(function () { return { hero: [], blog: [], ca: [], cats: null }; }); return homeP; };
  G.loadCatalog = function () {
    var apiCats = G.api('categories').then(function (r) { return r.categories && r.categories.length ? r.categories : null; }).catch(function () { return null; });
    var apiTests = G.api('tests').then(function (r) { return r.tests || []; }).catch(function () { return []; });
    return Promise.all([G.fetchJSON('data/categories.json'), G.fetchJSON('data/index.json'), apiCats, apiTests]).then(function (r) {
      var seen = {}, tests = [];
      r[3].concat(r[1].tests).forEach(function (t) { if (!seen[t.id]) { seen[t.id] = 1; tests.push(t); } });
      return { categories: r[2] || r[0].categories, tests: tests };
    });
  };
  /* A test file comes from data/tests (static) or from the admin database (api). */
  G.fetchTest = function (id) {
    return G.fetchJSON('data/index.json').then(function (i) { for (var n = 0; n < i.tests.length; n++) if (i.tests[n].id === id) return i.tests[n].file; return null; })
      .catch(function () { return null; })
      .then(function (f) {
        if (f) return G.fetchJSON(f);
        return G.fetchJSON('api/test/' + encodeURIComponent(id)).catch(function () { return G.fetchJSON('data/tests/' + id + '.json'); });
      });
  };
  G.catName = function (cats, id) { for (var i = 0; i < cats.length; i++) if (cats[i].id === id) return G.pick(cats[i].name); return id; };
  G.typeLabel = function (t) { return G.t(t === 'sectional' ? 'sectional' : t === 'practice' ? 'practice' : t === 'pyq' ? 'pyq' : 'full'); };

  /* ---------- attempts and sessions (localStorage) ---------- */
  G.attempts = {
    list: function () { return sget('gsmt_attempts', []); },
    get: function (id) { var l = G.attempts.list(); for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; },
    add: function (a) { var l = G.attempts.list(); l.unshift(a); sset('gsmt_attempts', l.slice(0, 40)); },
    clear: function () { sdel('gsmt_attempts'); }
  };
  G.session = {
    key: function (id) { return 'gsmt_session_' + id; },
    get: function (id) { return sget(G.session.key(id), null); },
    set: function (id, s) { sset(G.session.key(id), s); },
    clear: function (id) { sdel(G.session.key(id)); }
  };

  /* ---------- likes / dislikes (one vote per browser, counts live in the database) ---------- */
  G.votes = {
    mine: function () { return sget('gsmt_votes', {}); },
    counts: function (ids) { return ids.length ? G.api('votes?ids=' + encodeURIComponent(ids.join(','))).catch(function () { return {}; }) : Promise.resolve({}); },
    send: function (id, v, prev) {
      var m = G.votes.mine(); if (v) m[id] = v; else delete m[id]; sset('gsmt_votes', m);
      return fetch('api/vote', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: id, v: v, prev: prev }) }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
    }
  };
  var ICONS = {
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    minus: '<circle cx="12" cy="12" r="9"/><path d="M8 12h8"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6h.01M4 12h.01M4 18h.01"/>',
    up: '<path d="M7 11v9H4v-9zM7 11l4-8c1.6 0 2.5 1.2 2.2 2.8L12.8 9H19a2 2 0 0 1 2 2.4l-1.3 6.6a2 2 0 0 1-2 1.6H7"/>',
    down: '<path d="M7 13V4H4v9zM7 13l4 8c1.6 0 2.5-1.2 2.2-2.8L12.8 15H19a2 2 0 0 0 2-2.4l-1.3-6.6a2 2 0 0 0-2-1.6H7"/>',
    news: '<path d="M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7 9h7M7 13h7"/>',
    chev: '<path d="m6 9 6 6 6-6"/>', left: '<path d="m15 5-7 7 7 7"/>', right: '<path d="m9 5 7 7-7 7"/>', close: '<path d="M6 6l12 12M18 6 6 18"/>'
  };
  G.icon = function (n, cls) { return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[n] + '</svg>'; };
  G.neg = function (t) {
    if (t.neg == null) return '';
    return t.neg > 0 ? '\u2212' + G.num(t.neg) : G.t('c_noneg');
  };
  /* reveal-on-scroll helper used by the home page sections */
  G.reveal = function (root) {
    var els = (root || document).querySelectorAll('[data-rv]:not(.in)');
    if (!('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function (en) { en.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); var t = x.target; setTimeout(function () { t.removeAttribute('data-rv'); }, 2200); } }); }, { rootMargin: '0px 0px -8% 0px', threshold: .12 });
    els.forEach(function (e) { io.observe(e); });
  };

  /* ---------- scoring ---------- */
  G.marking = function (test, sec) { var m = sec.marking || test.marking || { correct: 1, wrong: 0 }; return { c: m.correct, w: m.wrong }; };
  G.score = function (test, answers, marked, times) {
    var out = { score: 0, max: 0, correct: 0, wrong: 0, unattempted: 0, attempted: 0, total: 0, sections: [] };
    test.sections.forEach(function (sec, si) {
      var m = G.marking(test, sec), s = { id: sec.id, score: 0, max: 0, correct: 0, wrong: 0, unattempted: 0, total: sec.questions.length, time: 0 };
      sec.questions.forEach(function (q, qi) {
        var key = si + '-' + qi, a = answers[key];
        s.max += m.c; s.time += (times && times[key]) || 0;
        if (a == null) s.unattempted++;
        else if (a === q.a) { s.correct++; s.score += m.c; }
        else { s.wrong++; s.score -= m.w; }
      });
      s.score = Math.round(s.score * 100) / 100;
      s.accuracy = (s.correct + s.wrong) ? Math.round(100 * s.correct / (s.correct + s.wrong)) : 0;
      out.sections.push(s);
      out.score += s.score; out.max += s.max; out.correct += s.correct; out.wrong += s.wrong; out.unattempted += s.unattempted; out.total += s.total;
    });
    out.score = Math.round(out.score * 100) / 100;
    out.attempted = out.correct + out.wrong;
    out.accuracy = out.attempted ? Math.round(100 * out.correct / out.attempted) : 0;
    return out;
  };

  /* ---------- page chrome ---------- */
  G.chrome = function (active) {
    var h = document.getElementById('site-header'), f = document.getElementById('site-footer');
    if (h) {
      h.innerHTML =
        '<a class="skip" href="#main" data-i18n="skip"></a>' +
        '<div class="bar"><a class="brand" href="index.html" aria-label="GS Mock Test"><img src="assets/img/logo.png" alt="GS Mock Test" width="46" height="42"></a>' +
        '<nav class="nav" id="nav" aria-label="Main">' +
        '<a href="index.html" data-nav="home" data-i18n="nav_home"></a>' +
        '<div class="dd" id="ddExams"><button class="dd-btn" type="button" aria-expanded="false" aria-controls="mega" data-nav="exams"><span data-i18n="nav_exams"></span>' + G.icon('chev') + '</button><div class="mega" id="mega"></div></div>' +
        '<a href="tests.html?type=pyq" data-nav="pyq" data-i18n="nav_pyq"></a>' +
        '<a href="current-affairs.html" data-nav="ca" data-i18n="nav_ca"></a>' +
        '<a href="blog.html" data-nav="blog" data-i18n="nav_blog"></a>' +
        '<a href="tests.html" data-nav="tests" data-i18n="nav_tests"></a>' +
        '<a href="attempts.html" data-nav="attempts" data-i18n="nav_attempts"></a></nav>' +
        '<div class="lang" role="group" aria-label="Language"><button type="button" data-lang-btn="en">EN</button><button type="button" data-lang-btn="hi">हिं</button></div>' +
        '<button class="burger" id="burger" type="button" aria-label="Menu" aria-expanded="false"><span></span><span></span><span></span></button></div>';
      var cur = h.querySelector('[data-nav="' + active + '"]'); if (cur) cur.setAttribute('aria-current', 'page');
      var dd = h.querySelector('#ddExams'), ddBtn = dd.querySelector('.dd-btn');
      var setDD = function (o) { dd.classList.toggle('open', o); ddBtn.setAttribute('aria-expanded', o ? 'true' : 'false'); };
      h.addEventListener('click', function (e) {
        var b = e.target.closest('[data-lang-btn]'); if (b) { G.setLang(b.getAttribute('data-lang-btn')); return; }
        if (e.target.closest('#burger')) { var open = h.classList.toggle('open'); e.target.closest('#burger').setAttribute('aria-expanded', open ? 'true' : 'false'); return; }
        if (e.target.closest('.dd-btn')) { setDD(!dd.classList.contains('open')); return; }
        if (e.target.closest('.mega a')) { setDD(false); h.classList.remove('open'); }
      });
      document.addEventListener('click', function (e) { if (!e.target.closest('#ddExams')) setDD(false); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setDD(false); });
      /* mega menu: every exam category with its exams, built from the catalog */
      var buildMega = function (cats) {
        h.querySelector('#mega').innerHTML = '<div class="mega-grid">' + cats.map(function (k) {
          return '<div class="mg"><a class="mg-h" href="tests.html?cat=' + encodeURIComponent(k.id) + '">' + G.esc(G.pick(k.name)) + '</a>' +
            k.exams.split(' \u00b7 ').map(function (x) { x = x.trim(); return '<a href="tests.html?cat=' + encodeURIComponent(k.id) + '&amp;q=' + encodeURIComponent(x) + '">' + G.esc(x) + '</a>'; }).join('') + '</div>';
        }).join('') + '</div><a class="mg-all" href="index.html#exams">' + G.esc(G.t('nav_all_exams')) + '</a>';
      };
      G.loadCatalog().then(function (c) { G._cats = c.categories; buildMega(c.categories); document.addEventListener('gs:lang', function () { buildMega(G._cats); }); }).catch(function () {});
    }
    if (f) {
      f.innerHTML = '<div class="wrap foot"><a class="foot-logo" href="index.html" aria-label="GS Mock Test"><img src="assets/img/logo.png" alt="GS Mock Test" width="64" height="59"></a>' +
        '<p data-i18n="foot_note"></p><p class="foot-local" data-i18n="foot_local"></p></div>';
    }
    document.documentElement.lang = G.lang;
    G.applyI18n();
  };
})();
