// Every string the app shows, in both languages. Add a key to both; TypeScript reports one that is missing.

export type Locale = 'zh-HK' | 'en'

const zhHK = {
  back: '返回 {brand}',
  loading: '正在準備課堂材料…',
  needsJs: '請啟用 JavaScript，再重新載入。',
  loadFailed: '課堂材料未能載入。請檢查連線或重新由入口網站開啟。',
  retry: '重新載入',
  starter: '這是開發範本。請先完成實際活動及測試，再加入課堂目錄。',
  credit: 'AI 額度 剩 {percent}%',
  source: '在 GitHub 查看原始碼',
  newTab: '（在新分頁開啟）',
  promptLabel: '想問 AI 甚麼？',
  send: '傳送',
  stop: '停止',
  answer: '回應',
  creditExhausted: '免費額度已用完',
  copyApp: '你可以在 GitHub 複製這個 App，用自己的 AI 服務（網址、金鑰和模型）執行。',
  aiPaused: 'AI 暫時停用',
  aiPausedWhy: '本網站這個月的 AI 預算已經用完，下個月會恢復。',
  rateLimited: '太頻密，請稍後再試',
  usageUnavailable: '用量服務暫時未能使用，請稍後再試。',
  accountInactive: '這個帳戶已停用。',
  reload: '登入已過期，請重新載入頁面。',
  invalidPrompt: '請輸入 1 至 4000 字。',
  error: '出現問題，請再試一次。',
  aiCheck: 'AI 可能會出錯，使用前請先核對。',
  noCredit: '你現在沒有可用的 AI 額度',
  creditPage: '查看你的額度和原因',
  aiOff: '這裏尚未開通 AI。',
  answerUnusable: 'AI 的回應不完整或不合用，請再試一次。',
  checkInput: '請檢查你輸入的內容：可能沒有填寫，或者太長。',
  filesLabel: '附加檔案（可以不加）',
  filesKinds: '圖片、PDF、Word、PowerPoint、Excel、影片、文字檔，或整個資料夾。大小和數目不限。影片只看畫面，不聽聲音。',
  filesPrivacy: '檔案內容會傳送到 AI 服務。請先遮蓋學生的姓名和其他個人資料。',
  chooseFiles: '選擇檔案',
  chooseFolder: '選擇資料夾',
  dropFiles: '也可以把檔案或資料夾拖到這裏。',
  filesChosen: '已選 {count} 個檔案。AI 只知道編號，不知道檔案名稱，除非你在問題中寫出名稱。',
  removeFile: '移除 {name}',
  removeAllFiles: '全部移除',
  readingFiles: '正在讀第 {file} 個檔案，共 {files} 個。',
  notesOnFiles: '檔案較多，AI 會分開閱讀，已讀完 {notes} 部分。',
  filesUnreadable: '所選的檔案全部未能讀取，所以沒有問 AI。原因寫在每個檔案旁邊。',
  whyEmpty: '這個檔案沒有內容。',
  whyUnsupported: '不支援這種檔案。可以先存成 PDF。',
  whyOldOffice: '這是舊版 Office 檔案。請先另存為 .docx、.pptx、.xlsx 或 PDF。',
  whyPassword: '這個檔案有密碼。請先移除密碼。',
  whyDamaged: '檔案損壞，或未能讀完。',
  whyPicture: '這個瀏覽器打不開這種圖片。請先存成 JPEG 或 PNG。',
  whyVideo: '這個瀏覽器播放不到這段影片。請先轉成 MP4（H.264）。',
  openFrom: '請由 {brand} 進入',
  openLink: '前往 {brand} 打開這個 App',
  notConfigured: '這個 App 尚未完成設定',
}

export type Key = keyof typeof zhHK

const en: Record<Key, string> = {
  back: 'Back to {brand}',
  loading: 'Preparing the activity…',
  needsJs: 'Enable JavaScript and reload the page.',
  loadFailed: 'Could not load the activity. Check the connection or reopen it from the portal.',
  retry: 'Reload',
  starter: 'Development starter. Complete and test the activity before adding it to a class catalogue.',
  credit: 'AI credit {percent}% left',
  source: 'View the source on GitHub',
  newTab: ' (opens in a new tab)',
  promptLabel: 'What would you like to ask the AI?',
  send: 'Send',
  stop: 'Stop',
  answer: 'Answer',
  creditExhausted: 'Your free AI credit is used up',
  copyApp: 'You can copy this app from GitHub and run it with your own AI service (its address, key and model).',
  aiPaused: 'AI is paused for now',
  aiPausedWhy: 'This site\'s AI budget for this month is used up; it comes back next month.',
  rateLimited: 'Too many requests. Please try again shortly.',
  usageUnavailable: 'The usage service is not available at the moment. Please try again shortly.',
  accountInactive: 'This account is not active.',
  reload: 'Your session has expired. Please reload the page.',
  invalidPrompt: 'Please type between 1 and 4000 characters.',
  error: 'Something went wrong. Please try again.',
  aiCheck: 'AI can be wrong. Check the answer before you use it.',
  noCredit: 'You have no AI credit to use at the moment',
  creditPage: 'See your credit, and why',
  aiOff: 'AI is not switched on here yet.',
  answerUnusable: 'The AI\'s answer was incomplete or could not be used. Please try again.',
  checkInput: 'Please check what you entered: something is missing or too long.',
  filesLabel: 'Add files (optional)',
  filesKinds: 'Pictures, PDF, Word, PowerPoint, Excel, videos, text files, or a whole folder. Any size and any number. A video is watched, not listened to.',
  filesPrivacy: 'What is in the files is sent to the AI service. Cover the names and other personal details of pupils first.',
  chooseFiles: 'Choose files',
  chooseFolder: 'Choose a folder',
  dropFiles: 'You can also drop files or a folder here.',
  filesChosen: 'Files chosen: {count}. The AI knows them by their numbers, and by name only if you write the name in your question.',
  removeFile: 'Remove {name}',
  removeAllFiles: 'Remove all',
  readingFiles: 'Reading file {file} of {files}.',
  notesOnFiles: 'There is a lot to read, so the AI reads it in parts. Parts read so far: {notes}.',
  filesUnreadable: 'None of the files could be read, so the AI was not asked. The reason is beside each file.',
  whyEmpty: 'There is nothing in this file.',
  whyUnsupported: 'This kind of file cannot be read. Save it as a PDF first.',
  whyOldOffice: 'This is an old Office file. Save it as .docx, .pptx, .xlsx or PDF first.',
  whyPassword: 'This file has a password. Remove the password first.',
  whyDamaged: 'The file is damaged, or could not be read to its end.',
  whyPicture: 'This browser cannot open this kind of picture. Save it as JPEG or PNG first.',
  whyVideo: 'This browser cannot play this video. Convert it to MP4 (H.264) first.',
  openFrom: 'Please open this app from {brand}',
  openLink: 'Open this app from {brand}',
  notConfigured: 'This app is not set up yet',
}

const messages: Record<Locale, Record<Key, string>> = { 'zh-HK': zhHK, en }

/**
 * The first language in an Accept-Language header (browsers list them by preference) that the app knows, else Chinese.
 * Cantonese, which has a tag of its own (`yue`), is Chinese here.
 */
export function localeFrom(acceptLanguage: string | null): Locale {
  const known = (acceptLanguage ?? '').split(',').map((s) => /^\s*(zh|yue|en)\s*(?:[-;]|$)/i.exec(s)?.[1].toLowerCase())
  return known.find(Boolean) === 'en' ? 'en' : 'zh-HK'
}

/** The text for `key` in `locale`, with `{name}` placeholders filled from `values`. */
export function t(locale: Locale, key: Key, values: Record<string, string> = {}): string {
  return messages[locale][key].replace(/\{(\w+)\}/g, (m, name: string) => values[name] ?? m)
}

// The two languages of the shared desk and the authored task prompts.
export const dd365Texts = {
  'zh-HK': {
    leadIn: "課堂安排",
    clarify: "學生卡住時",
    exitCheck: "離堂前",
    planExtra: "按時長帶領、追問及評估",
    overlayTrial: "開啟疊圖實驗",
    notebookName: "我的練習",
    bookName: "插圖冊",
    practiceHint: "插圖冊與練習答案分開儲存。請在「我的練習」重開練習檔。",
    storyName: "紙偶故事",
    filmName: "剪接室電影",
    storySeparate: "故事和電影分開儲存。請返回相應的片場開啟作品。",
    alsoOpen: "還有另一份作品未儲存",
    lab: "探究",
    labTitle: "我的探究",
    lessonPlan: "教師教案",
    planPrint: "預覽及下載教案",
    coaching: "帶領方法",
    checkProject: "請到「下載項目」查看最新的作品檔。若已取消，請重新儲存。",
    confirmed: "已找到作品檔",
    stillWorking: "尚未儲存",
    checked: "已確認保留這個版本。",
    noAuto: "離開前請儲存進度。下次按「開啟舊作」選取作品檔。",
    startHere: "開始試驗",
    typeGame: "遊戲",
    typeStudio: "創作實驗",
    typeTool: "學習工具",
    typeLab: "探究實驗室",
    again: "稍後確認",
    previewTitle: "列印預覽",
    printBack: "返回",
    saveHTML: "下載 HTML",
    noPrint: "未能開啟列印視窗。請直接下載 PDF。",
    printHint: "可直接下載圖像版 PDF。如需選取文字，請下載 HTML 或使用系統列印。",
    systemPrint: "系統列印",
    savePDF: "下載 PDF",
    pdfError: "未能建立 PDF。請下載 HTML，以瀏覽器開啟後列印。",
    moveHere: "轉至本頁",
    moveHint: "將投影移至本頁，保留步驟、計時及筆畫。",
    graphics: "繪圖方式",
    flat: "另開輕量版",
    depth: "另開立體版",
    alternate: "從示例開始，本頁保留。立體效果視裝置的圖像處理能力而定。",
    flatOn: "正在使用輕量繪圖。學習任務及計算方式維持不變。",
    chapters: "章節",
    back: "返回作品目錄",
    about: "作品資料",
    common: "課堂工具",
    actions: "學科操作",
    undo: "復原",
    redo: "重做",
    restart: "另開一次活動",
    retry: "重新開始",
    retryBody: "另開一頁由示例開始，本頁的進度會保留至關閉為止。",
    fresh: "開啟新分頁",
    files: "檔案",
    tutorial: "操作教學",
    planForTeachers: "供老師備課、列印教案及投影示範。",
    close: "關閉",
    lang: "切換課堂工具語言至英文",
    language: "EN",
    frameOnly: "課堂工具已切換為繁體中文，原有教材保留原文。",
    room: "教案與示範",
    team1: "個人",
    team2: "二人一組",
    team3: "小組",
    length: "課堂時間",
    minutes: "分鐘",
    step0: "想一想",
    step1: "動手做",
    step2: "說明發現",
    next: "下一步",
    prev: "上一步",
    board: "本頁投影",
    boardNow: "在本頁投影",
    second: "另開投影視窗",
    otherWindow: "已在本機開啟投影視窗。",
    focus: "顯示投影視窗",
    end: "結束投影",
    hide: "遮蓋題目",
    reveal: "顯示題目",
    covered: "已暫停投影",
    start: "開始計時",
    pause: "暫停計時",
    clearTime: "重新計時",
    pen: "畫筆",
    rubber: "清除筆畫",
    penHint: "在題目上畫線，或點選起點和終點。切換步驟後可返回查看。",
    presentHint: "可直接投影本頁，或在這部電腦另開視窗示範。",
    blocked: "未能開啟新視窗。請選「本頁投影」。",
    showWorkHint: "這會顯示作品現有內容。請先檢查姓名、相片和答案。",
    nativeGuide: "活動指引",
    more: "教學提示與資料",
    expected: "學習成果",
    check: "課前留意",
    invalidTask: "未能開啟題目",
    invalidTaskHelp: "請在本頁選擇另一個練習。",
    exploreInstead: "自行練習",
    filesTitle: "我的作品",
    work: "匯出作品",
    continue: "留給自己，下次繼續",
    save: "儲存進度",
    open: "開啟舊作",
    fileHint: "要繼續編輯，請保留最新的作品檔。",
    tip: "離開前請匯出想保留的內容。",
    ready: "已建立下載，請檢查下載資料夾。",
    error: "暫時未能執行此操作，請稍後再試。",
    demo: "放大示範",
    status: "投影中",
    shortcuts: "投影時可用左右鍵轉頁、空白鍵計時、P 鍵畫線、Esc 鍵離開。",
    localHint: "各人在自己的裝置操作。投影只顯示這部裝置的示範。",
    exploreHint: "按自己的進度試一試，再比較結果。",
  },
  en: {
    leadIn: "How to run it",
    clarify: "If pupils get stuck",
    exitCheck: "Before pupils leave",
    planExtra: "Pacing, prompts and assessment",
    overlayTrial: "Open overlay experiment",
    notebookName: "My practice",
    bookName: "Diagram book",
    practiceHint: "Save diagrams and practice separately. Reopen practice files in My practice.",
    storyName: "Puppet story",
    filmName: "Edited film",
    storySeparate: "Save the story and edited film separately. Open each in the studio where you made it.",
    alsoOpen: "Another project still needs saving",
    lab: "Explore",
    labTitle: "My investigation",
    lessonPlan: "Teaching plan",
    planPrint: "Preview lesson plan",
    coaching: "How to lead",
    checkProject: "Check Downloads for the latest project. Save again if you cancelled.",
    confirmed: "I found the file",
    stillWorking: "Unsaved",
    checked: "This copy is confirmed.",
    noAuto: "Save before leaving. Use Open project next time.",
    startHere: "Try it",
    typeGame: "Game",
    typeStudio: "Creative studio",
    typeTool: "Learning tool",
    typeLab: "Learning lab",
    again: "Later",
    previewTitle: "Print preview",
    printBack: "Back",
    saveHTML: "Save HTML",
    noPrint: "Could not open a print dialog. Save the PDF instead.",
    printHint: "The PDF is an image. For selectable text, save HTML or use system print.",
    systemPrint: "Print",
    savePDF: "Save PDF",
    pdfError: "Could not create a PDF. Open the saved HTML in a browser to print it.",
    moveHere: "Move here",
    moveHint: "Move the board here with its step, timer and marks.",
    graphics: "Rendering",
    flat: "Open a lighter view",
    depth: "Open the 3D view",
    alternate: "The example opens in a new tab. The current tab stays open. 3D depends on device support.",
    flatOn: "The lighter view keeps the same task and calculations.",
    chapters: "Chapters",
    back: "Back to the collection",
    about: "About this activity",
    common: "Class tools",
    actions: "Activity controls",
    undo: "Undo",
    redo: "Redo",
    restart: "Open a fresh activity",
    retry: "Start over",
    retryBody: "A fresh example will open in a new tab. Work in this tab stays here until you close it.",
    fresh: "Open in a new tab",
    files: "Files",
    tutorial: "Tutorial",
    planForTeachers: "For teachers to plan, print and present a lesson.",
    close: "Close",
    lang: "Switch class tools to Traditional Chinese",
    language: "繁",
    frameOnly: "Class tools are now in English. The lesson retains its original language.",
    room: "Lesson plan and demonstration",
    team1: "Individual",
    team2: "Pairs",
    team3: "Groups",
    length: "Lesson time",
    minutes: "min",
    step0: "Think",
    step1: "Try",
    step2: "Explain",
    next: "Next",
    prev: "Back",
    board: "Project here",
    boardNow: "Present here",
    second: "New projection window",
    otherWindow: "The projection window is open on this computer.",
    focus: "Show board window",
    end: "End presentation",
    hide: "Cover",
    reveal: "Reveal",
    covered: "Screen covered",
    start: "Start timer",
    pause: "Pause timer",
    clearTime: "Restart timer",
    pen: "Pen",
    rubber: "Clear marks",
    penHint: "Draw, or tap two endpoints. Your marks stay with this step.",
    presentHint: "Present here or open another window on this computer.",
    blocked: "The window could not open. Choose Project here.",
    showWorkHint: "The current work will be visible. Check names, photos and answers first.",
    nativeGuide: "Activity guide",
    more: "Notes and sources",
    expected: "Outcome",
    check: "Before class",
    invalidTask: "Question unavailable",
    invalidTaskHelp: "Choose another exercise here.",
    exploreInstead: "Practise on my own",
    filesTitle: "My work",
    work: "Export work",
    continue: "Continue later",
    save: "Save progress",
    open: "Open project",
    fileHint: "Keep the latest project file to continue editing.",
    tip: "Export what you want to keep before leaving.",
    ready: "Download started. Check your Downloads.",
    error: "This action is unavailable. Please try again later.",
    demo: "Enlarge activity",
    status: "Presenting",
    shortcuts: "On the board, use arrows to step, Space for the timer, P to mark and Esc to exit.",
    localHint: "Everyone works on their own device. Projection shows the demonstration on this device.",
    exploreHint: "Try each step at your own pace and compare the results.",
  },
}
import publication from '../lesson/release.json' with { type: 'json' }

// id identifies saved work. day is the public number on the calendar.
export const dd365Lessons = {
  main: {
    id: '005',
    day: publication.day,
    view: 'main',
    slug: 'paper-stage',
    area: 'create',
    subject: { 'zh-HK': '語文與視藝', en: 'Drama and art' },
    team: 2,
    doIt: {
      'zh-HK': '為角色畫一條路線，按「猜心情」一起播放兩次演出。哪一次較猶豫？讓同伴先選，再改停頓。',
      en: 'Draw a route. Play the two takes in the mood experiment. Which feels hesitant? Let a partner choose, then adjust the pause.',
    },
    explain: {
      'zh-HK': '同伴在哪一刻看出角色的心情？如果再演一次，你會怎樣改？',
      en: 'When could your partner tell how the character felt? What would you change?',
    },
    expect: {
      'zh-HK': '用動作和停頓表達心情，並指出觀眾觀察到的細節。',
      en: 'Use a pause to express a mood and identify what the audience noticed.',
    },
    limit: {
      'zh-HK': '先用內置紙偶。若打算分享，請檢查相片、聲音和背景的使用許可。',
      en: 'Start with supplied puppets. Check rights for photographs, voices and scenery before sharing.',
    },
    title: { 'zh-HK': '手繪紙偶片場', en: 'Paper Puppet Stage' },
    ask: {
      'zh-HK': '角色突然停下來，觀眾會以為牠在想甚麼？',
      en: 'What would an audience think if a character suddenly stopped?',
    },
    start: '#P01',
    dark: true,
    accent: '#493d9a',
    feature: false,
    type: 'studio',
    code: 'P01',
    topic: { 'zh-HK': '同一幕，兩種心情', en: 'One scene, two moods' },
    coach: [
      {
        'zh-HK': '一人負責演出，一人猜心情。先不讀對白，讓觀眾留意角色的動作。',
        en: 'One directs and one guesses the mood. Hide the dialogue and focus on the motion.',
      },
      {
        'zh-HK': '選「猜心情」及「一起播放」。同伴先選 A、B 或「都一樣」，揭示停頓後再拖動時間軸找證據。',
        en: 'Open the mood experiment and play both. Have a partner choose A, B or no difference, then scrub for evidence.',
      },
      {
        'zh-HK': '請觀眾指出看出情緒的一刻，導演再說明意圖。不同答案也要有畫面證據。',
        en: 'The audience identifies the telling moment before the director explains their intent. Accept different readings with evidence.',
      },
    ],
    choices: {
      P02: {
        code: 'P02',
        start: '#P02',
        topic: { 'zh-HK': '街市早晨', en: 'At the market' },
        ask: {
          'zh-HK': '第 2 幕。主角突然停下來，會令同伴聯想到甚麼？',
          en: 'Scene 2. What might the audience infer from a sudden pause?',
        },
        doIt: {
          'zh-HK': '在第 2 幕改動主角的路線，開啟「猜心情」。播放兩次演出，讓同伴先選。',
          en: 'Change the route in scene 2. Play the mood test and let your partner choose.',
        },
        explain: {
          'zh-HK': '同伴選擇哪一段？指出令他這樣想的動作。',
          en: 'Which take did your partner choose? Identify the decisive movement.',
        },
        expect: {
          'zh-HK': '運用停頓表達角色的想法，並聽取觀眾的解讀。',
          en: 'Use a pause to convey intention and listen to an audience interpretation.',
        },
        coach: [
          {
            'zh-HK': '一人負責演出，一人猜心情。先不讀對白，讓觀眾留意角色的動作。',
            en: 'One directs and one guesses the mood. Hide the dialogue and focus on the motion.',
          },
          {
            'zh-HK': '選「猜心情」及「一起播放」。同伴先選 A、B 或「都一樣」，揭示停頓後再拖動時間軸找證據。',
            en: 'Open the mood experiment and play both. Have a partner choose A, B or no difference, then scrub for evidence.',
          },
          {
            'zh-HK': '請觀眾指出看出情緒的一刻，導演再說明意圖。不同答案也要有畫面證據。',
            en: 'The audience identifies the telling moment before the director explains their intent. Accept different readings with evidence.',
          },
        ],
      },
      P03: {
        code: 'P03',
        start: '#P03',
        topic: { 'zh-HK': '海旁吹風', en: 'By the sea' },
        ask: {
          'zh-HK': '第 3 幕。主角突然停下來，會令同伴聯想到甚麼？',
          en: 'Scene 3. What might the audience infer from a sudden pause?',
        },
        doIt: {
          'zh-HK': '在第 3 幕改動主角的路線，開啟「猜心情」。播放兩次演出，讓同伴先選。',
          en: 'Change the route in scene 3. Play the mood test and let your partner choose.',
        },
        explain: {
          'zh-HK': '同伴選擇哪一段？指出令他這樣想的動作。',
          en: 'Which take did your partner choose? Identify the decisive movement.',
        },
        expect: {
          'zh-HK': '運用停頓表達角色的想法，並聽取觀眾的解讀。',
          en: 'Use a pause to convey intention and listen to an audience interpretation.',
        },
        coach: [
          {
            'zh-HK': '一人負責演出，一人猜心情。先不讀對白，讓觀眾留意角色的動作。',
            en: 'One directs and one guesses the mood. Hide the dialogue and focus on the motion.',
          },
          {
            'zh-HK': '選「猜心情」及「一起播放」。同伴先選 A、B 或「都一樣」，揭示停頓後再拖動時間軸找證據。',
            en: 'Open the mood experiment and play both. Have a partner choose A, B or no difference, then scrub for evidence.',
          },
          {
            'zh-HK': '請觀眾指出看出情緒的一刻，導演再說明意圖。不同答案也要有畫面證據。',
            en: 'The audience identifies the telling moment before the director explains their intent. Accept different readings with evidence.',
          },
        ],
      },
      movie: {
        code: 'movie',
        start: '#movie',
        topic: { 'zh-HK': '剪接實驗', en: 'Editing experiment' },
        ask: {
          'zh-HK': '先看見角色，還是先看見目的地，會有甚麼分別？',
          en: 'How does showing the destination first affect the story?',
        },
        doIt: {
          'zh-HK': '使用兩個鏡頭，交換次序後再播放。保持角色和對白相同。',
          en: 'Arrange two shots, then replay in reverse order. Keep the character and dialogue fixed.',
        },
        explain: {
          'zh-HK': '哪一個剪接令同伴改變猜測？指出一個畫面。',
          en: 'Which cut changed a partner’s interpretation? Point to a frame.',
        },
        expect: { 'zh-HK': '用兩個鏡頭的次序解釋敘事效果。', en: 'Explain a narrative choice through shot order.' },
        coach: [
          { 'zh-HK': '先用內置素材，介紹兩個鏡頭。', en: 'Introduce two shots using built-in material.' },
          { 'zh-HK': '剪接前先說明要改動的次序。', en: 'Describe the planned order before editing.' },
          { 'zh-HK': '用第一個畫面作證，讓觀眾解釋猜測。', en: 'Use the opening shot as audience evidence.' },
        ],
      },
    },
    facilitation: {
      byCode: { P01: 'puppet', P02: 'puppet', P03: 'puppet', movie: 'edit' },
      library: {
        puppet: {
          '5': {
            'zh-HK': '投影同一幕的兩次演出，不播放對白。學生同時用手勢選 A、B 或「都一樣」。',
            en: 'Project the two silent takes. Ask pupils to signal A, B or no difference at the same time.',
          },
          '10': {
            'zh-HK': '一人畫路線，另一人選出較猶豫的一次。揭示設定後只改停頓，再試一次。',
            en: 'One draws the path. The other chooses the more hesitant take. Reveal the settings and change only the pause.',
          },
          '20': {
            'zh-HK': '導演先畫路線，保密角色的想法。同伴盲選後，拖動時間軸找證據。改變停頓，交換角色重演。',
            en: 'Keep the intention secret. Draw, watch and vote, then scrub to the telling instant. Change one pause and switch roles.',
          },
          probe: {
            'zh-HK': '若同學說「一定是 B」，請他指出一刻動作，再邀請作出不同選擇的同伴解釋。',
            en: 'If someone insists it must be B, ask for one moment on screen. Invite a contrasting interpretation.',
          },
          exit: {
            'zh-HK': '請同伴完成「我在＿＿看見＿＿，所以覺得角色＿＿」。評估是否有動作證據，接受不同解讀。',
            en: 'Ask what happened, when and how the character seemed to feel. Assess evidence, allowing different readings.',
          },
        },
        edit: {
          '5': {
            'zh-HK': '教師預備兩個短鏡頭，先後播放兩個排列，請學生指出最先看到的事物。',
            en: 'Prepare two shots. Show both orders and ask what was seen first.',
          },
          '10': {
            'zh-HK': '兩人一組，只交換兩個鏡頭的先後。記下同伴對目的地的推測。',
            en: 'Swap only the order of two shots. Note what a partner infers about the destination.',
          },
          '20': {
            'zh-HK': '一組剪接，另一組在不知道創作意圖的情況下看片。交換兩個鏡頭，再收集一次解讀。',
            en: 'One group edits and another watches without knowing the intention. Reverse the shots and collect a second interpretation.',
          },
          probe: {
            'zh-HK': '若同時改了配樂或字幕，問「我們還能知道是甚麼改變了觀眾的想法嗎？」',
            en: 'If sound or titles change too, ask whether the effect of shot order can still be identified.',
          },
          exit: {
            'zh-HK': '說出一項剪接決定和觀眾兩次解讀的分別。',
            en: 'Identify an edit and one difference between the two interpretations.',
          },
        },
      },
    },
  },
}

export const dd365Files = {
  main_primary_1: {
    'zh-HK': '影片、劇照與故事檔',
    en: 'Film, stills and story files',
  },
  main_alternate_1: {
    'zh-HK': '匯出紙偶短片',
    en: 'Export your film',
  },
  main_alternate_2: {
    'zh-HK': '進階片場檔案',
    en: 'Studio files',
  },
}

// Only authored interface instructions. The guide stores no form values.
export const dd365Tutorial = {
  "zh-HK": {
    "name": "操作教學",
    "next": "下一步",
    "prev": "上一步",
    "locate": "定位",
    "locateLabel": "移至提示所指的位置",
    "finish": "完成",
    "exit": "退出操作教學",
    "fold": "收起操作教學",
    "resume": "繼續教學",
    "unavailable": [
      "回到操作畫面",
      "如果已轉到其他工具，可先返回作品，或按「下一步」繼續。"
    ],
    "tips": {
      "scene": [
        "先選一幕",
        "點一格分鏡切換場景。留意畫面中的主角和這一幕的背景。"
      ],
      "step": [
        "認識三個步驟",
        "從「畫路線」開始，接著寫一句對白，最後看看短片。"
      ],
      "route": [
        "帶主角走一段路",
        "按住舞台上的主角，慢慢畫一條路線再放手。也可以用現成動作。"
      ],
      "routeTab": [
        "回到畫路線",
        "按「畫路線」，再由主角的位置開始拖動。"
      ],
      "rehearse": [
        "播放這一幕",
        "按「播放本幕」，留意角色在哪裏停下。播放結束後，教學會繼續。"
      ],
      "speak": [
        "讓主角說一句話",
        "按「說一句」，在對白欄寫下主角的說話。可以只寫字幕。"
      ],
      "caption": [
        "改寫對白",
        "寫一句短對白，再按「播放本幕」看看字幕。毋須開啟咪高峰。"
      ],
      "film": [
        "連起來看",
        "按「播放全片」，看看對白與動作是否配合。播放結束後，再選要修改的一幕。"
      ],
      "watchTab": [
        "試播全片",
        "按「看短片」，再選「從頭播放」，看看每一幕怎樣接起來。"
      ],
      "actor": [
        "選擇紙偶",
        "按角色圖片查看可用紙偶。只想看原有故事，便關閉選單。"
      ],
      "viewStage": [
        "移動紙偶",
        "在舞台上拖動紙偶，調整它開始表演的位置。"
      ],
      "move": [
        "錄下動作",
        "準備好才按「錄動作」。開始後在舞台上拖動紙偶，完成時按「停止」。"
      ],
      "line": [
        "寫下字幕",
        "在這裏寫一句對白。每一幕可以有不同的字幕。"
      ],
      "one": [
        "播放本幕",
        "按播放鍵，核對紙偶動作和字幕。拖動時間滑桿可以重看某一刻。"
      ],
      "full": [
        "播放全片",
        "看看這一幕和下一幕怎樣接起來。"
      ],
      "save": [
        "留起故事",
        "按「檔案」再選「儲存進度」。保留故事工作檔，下次便可繼續編輯。"
      ],
      "sets": [
        "選一個場景",
        "按「選場景」，先為第一幕選擇背景，再加入角色。"
      ],
      "shelf": [
        "找到素材",
        "選一類素材，再從素材架挑選想放入影片的項目。"
      ],
      "view": [
        "調整畫面",
        "在預覽中選取物件。拖動它改位置，拖動角落的控制點改大小。"
      ],
      "time": [
        "查看時間軸",
        "在時間軸選一個片段。按「時間」可調整它出現的時段。"
      ],
      "watch": [
        "預覽影片",
        "播放影片，看看各個場景怎樣連接。暫停或播放結束後，教學會繼續。"
      ],
      "export": [
        "保留可編輯版本",
        "從「檔案」儲存電影作品檔。需要影片時，才按「匯出」選擇輸出範圍。"
      ],
      "fileMovie": [
        "留起電影作品",
        "按「檔案」儲存可編輯的電影作品。想播放影片，才選擇匯出。"
      ],
      "storyboard": [
        "排好分鏡",
        "簡易模式每格四秒。點選另一格查看場景，或拖動分鏡改變播放次序。"
      ]
    }
  },
  "en": {
    "name": "Tutorial",
    "next": "Next",
    "prev": "Back",
    "locate": "Locate",
    "locateLabel": "Go to the highlighted control",
    "finish": "Finish",
    "exit": "Exit tutorial",
    "fold": "Collapse tutorial",
    "resume": "Resume",
    "unavailable": [
      "Return to the activity",
      "Go back to the activity to see this control, or choose Next to continue."
    ],
    "tips": {
      "scene": [
        "Choose a scene",
        "Select a thumbnail to switch scenes. Look for the main puppet and the backdrop."
      ],
      "step": [
        "Find the three steps",
        "Start with the route, add a line of dialogue, then watch the film."
      ],
      "route": [
        "Draw a route",
        "Hold the main puppet, draw a path across the stage and release. You can also choose a preset motion."
      ],
      "routeTab": [
        "Open the route step",
        "Choose the first step, then drag from the main puppet to draw a path."
      ],
      "rehearse": [
        "Play one scene",
        "Play this scene and notice where the character stops. The guide returns when playback ends."
      ],
      "speak": [
        "Give the puppet a line",
        "Choose the second step, then type a short line. Recording a voice is optional."
      ],
      "caption": [
        "Write a subtitle",
        "Enter a short line, then play this scene to check the subtitle. A microphone is optional."
      ],
      "film": [
        "Watch the full story",
        "Play the whole story. Do the lines match the action? When it ends, select a scene to edit."
      ],
      "watchTab": [
        "Watch from the start",
        "Choose the third step and play from the beginning to see how the scenes fit together."
      ],
      "actor": [
        "Choose a puppet",
        "Open the cast from the portrait. Close it to keep your current actors."
      ],
      "viewStage": [
        "Move a puppet",
        "Drag a puppet on the stage to set its starting position."
      ],
      "move": [
        "Record a motion",
        "Choose Record action when ready. Move the puppet on the stage and choose Stop to finish."
      ],
      "line": [
        "Write the subtitle",
        "Type a short line for this scene. Each scene can have a different subtitle."
      ],
      "one": [
        "Play the scene",
        "Play the current scene and check the motion and subtitle. Use the time slider to revisit a moment."
      ],
      "full": [
        "Play the film",
        "Watch how this scene leads into the next."
      ],
      "save": [
        "Save the story",
        "Open Files and choose Save progress. Keep the story project so you can edit it again."
      ],
      "sets": [
        "Choose a set",
        "Choose a background for the first scene, then add a character."
      ],
      "shelf": [
        "Browse materials",
        "Choose a category and look for the object you want in the film."
      ],
      "view": [
        "Arrange the shot",
        "Select an object in the preview. Drag it to move it or use a corner handle to resize it."
      ],
      "time": [
        "Find a clip",
        "Select a clip on the timeline. Choose the timing control to adjust when it appears."
      ],
      "watch": [
        "Preview the film",
        "Play the film to see how the scenes fit together. The guide returns when you pause or the film ends."
      ],
      "export": [
        "Keep an editable film",
        "Save the movie project from Files. When you need a video, use Export and choose the range."
      ],
      "fileMovie": [
        "Save the project",
        "Open Files and save the editable movie. Use export when you need a video."
      ],
      "storyboard": [
        "Arrange the storyboard",
        "In easy mode each scene lasts four seconds. Select a scene to preview it or drag to reorder the scenes."
      ]
    }
  }
} as const
