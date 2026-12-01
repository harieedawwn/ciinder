import { describe, expect, it } from 'vitest'
import { parse } from './timeline'

const run = (s: string) => parse(s.trim().split('\n'), {}, 10)

describe('timeline', () => {
  it('parses the spec example', () => {
    const { model, issues } = run(`1858 | Pháp nổ súng xâm lược Đà Nẵng
1884 | Hiệp ước Patơnốt
19/8/1945 | Tổng khởi nghĩa giành chính quyền ở Hà Nội
1945 – 1954 | Kháng chiến chống thực dân Pháp`)
    expect(issues).toEqual([])
    expect(model.events.map((e) => [e.date, e.range])).toEqual([['1858', false], ['1884', false], ['19/8/1945', false], ['1945 – 1954', true]])
    expect(model.events[2].text).toBe('Tổng khởi nghĩa giành chính quyền ở Hà Nội')
  })
  it('accepts `date: text` and `- date: text`, but not any colon', () => {
    const { model } = run('- 1954: Điện Biên Phủ\n2/9/1945: Quốc khánh\nGhi chú: không phải ngày')
    expect(model.events.map((e) => e.date)).toEqual(['1954', '2/9/1945'])
    expect(model.events[1].text).toBe('Quốc khánh Ghi chú: không phải ngày')
  })
  it('keeps | inside text and reports a leading unlabeled line', () => {
    const { model, issues } = run('Lạc đề\n1930 | Đảng ra đời | 3/2')
    expect(issues[0].line).toBe(10)
    expect(model.events[0].text).toBe('Đảng ra đời | 3/2')
  })
})
