import { dd365Files } from '../../lib/i18n.ts'

export const design = {
  main: {
    head: '#app > header.mast',
    guide: 'w:learn',
    demo: 'w:stage',
    nav: ['w:pToggle'],
    undo: 'w:pUndo',
    files: [
      {
        action: 'w:pFile',
        caption: dd365Files.main_primary_1,
      },
    ],
    save: 'w:pFile>[data-w=pDo][data-v=save]',
    open: 'w:pFile>[data-w=pDo][data-v=load]',
    alternate: {
      when: 'body:not(.pKids)',
      nav: ['w:pToggle', 'd:addActor'],
      undo: 'd:undo',
      files: [
        {
          action: 'd:export',
          caption: dd365Files.main_alternate_1,
        },
        {
          action: 'd:files',
          caption: dd365Files.main_alternate_2,
        },
      ],
      save: null,
      open: null,
    },
  },
}
