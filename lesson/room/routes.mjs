export const design = {
  main: {
    head: '#app > header.mast',
    guide: 'w:learn',
    demo: 'w:stage',
    nav: ['w:pExperiment', 'w:pToggle', '[data-m=toMovie]'],
    // Both story views edit the same film. Use its persistent controls,
    // not a copy recreated only when the small stage refreshes.
    undo: 'd:undo',
    redo: 'd:redo',
    files: [{ action: 'w:pFile', caption: { 'zh-HK': '短片、劇照與故事檔', en: 'Film, stills and story files' } }],
    save: 'w:pFile>[data-w=pDo][data-v=save]',
    open: 'w:pFile>[data-w=pDo][data-v=load]',
    alternate: {
      when: 'body:not(.pKids)',
      nav: ['w:pToggle', 'd:addActor', 'w:pExperiment', '[data-m=toMovie]'],
      files: [
        { action: 'd:export', caption: { 'zh-HK': '匯出紙偶短片', en: 'Export your film' } },
        { action: 'd:files', caption: { 'zh-HK': '進階片場檔案', en: 'Studio files' } },
      ],
    },
    movie: {
      when: 'body.mvEdit',
      nav: ['[data-m=toLegacy]', '[data-m=bringStory]', '[data-m=export]'],
      guide: '[data-m=help]',
      demo: null,
      undo: '[data-m=undo]',
      redo: '[data-m=redo]',
      save: '[data-m=save]',
      open: '[data-m=file]>dialog[open] [data-m=open]',
      files: [
        { action: '[data-m=file]', caption: { 'zh-HK': '我的電影、素材與範例', en: 'My film, media and examples' } },
        { action: '[data-m=export]', caption: { 'zh-HK': '匯出影片', en: 'Export film' } },
      ],
    },
  },
}
