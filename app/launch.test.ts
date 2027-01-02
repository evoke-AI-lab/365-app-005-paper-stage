import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { activityText } from '@/lib/i18n'

describe('Classroom 003', () => {
  it('uses the new brand on the toolbar, projection and printout', () => {
    for (const file of ['frame', 'board', 'records']) {
      const source = readFileSync('lesson/room/' + file + '.mjs', 'utf-8')
      expect(source.includes('alt="Open Starling 365"')).toBe(true)
      expect(source.includes('alt="DD365"')).toBe(false)
    }
    for (const variant of ['logo', 'reverse']) {
      const svg = readFileSync('lesson/room/' + variant + '.svg', 'utf8')
      expect(svg).toContain('viewBox="0 0 440 160"')
      expect(svg).toContain('aria-label="Open Starling 365"')
    }
  })

  it('renders the activity controls in either language and keeps unknown labels', () => {
    const labels = [
      [
        '複製這格',
        'Duplicate'
      ],
      [
        '畫路線',
        'Draw path'
      ],
      [
        '電車夜遊',
        'Night tram'
      ],
      [
        '音效',
        'Sounds'
      ]
    ]
    for (const [zh, en] of labels) {
      expect(activityText('en', zh)).toBe(en)
      expect(activityText('zh-HK', zh)).toBe(zh)
    }
    expect(activityText('en', '已開啟作品')).toBe('Project opened')
    expect(activityText('en', '你好！')).toBe('Hello!')
    expect(activityText('en', '好主意！')).toBe('Great idea!')
    expect(activityText('en', '試聽電車叮叮 B')).toBe('Preview Tram Bell B')
    expect(activityText('en', '第 2 格，海旁吹風，4 秒')).toBe('Shot 2, Seafront, 4 s')
    expect(activityText('en', 'A-7')).toBe('A-7')
  })
})
