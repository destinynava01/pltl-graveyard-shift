import { choiceLabel } from './questions/choiceUtils'
import { CHALLENGES } from './config'

// The results as a spreadsheet: Standings (everyone's night) and Questions (every question with how the class did).
// The Excel library loads only when someone downloads.
export async function downloadResults(report) {
  const XLSX = await import('xlsx')
  const book = XLSX.utils.book_new()
  const add = (name, rows, widths) => {
    const sheet = XLSX.utils.json_to_sheet(rows.length ? rows : [{ Note: 'Nothing to show.' }])
    sheet['!cols'] = widths.map((wch) => ({ wch }))
    XLSX.utils.book_append_sheet(book, sheet, name)
  }
  const { game, standings, rounds } = report
  add('Standings', standings.map((p, i) => ({
    Place: i + 1, Student: p.name, Escaped: p.position > game.gate ? 'Yes' : 'No', Step: Math.min(p.position, game.gate), 'Gate locks': p.locks ?? 0, 'Ended as': p.alive ? 'Alive' : 'Ghost', Points: p.score,
    'Became a ghost in round': p.died_round ?? '',
  })), [6, 24, 8, 6, 9, 8, 22])
  add('Questions', rounds.map((r) => ({
    Round: r.kind === 'gate' ? `Gate ${r.no}` : r.kind === 'finale' ? `Race ${r.no}` : r.no, Question: r.text, Answer: choiceLabel(r.answer, r.choices), Answered: r.answered, Right: r.right,
    'Right %': r.answered ? Math.round((r.right / r.answered) * 100) : '', Challenge: r.challenge ? CHALLENGES[r.challenge]?.name : '', 'New ghosts': r.lost ?? '', 'Came back': r.revived ?? '',
  })), [8, 60, 30, 9, 7, 8, 14, 10, 10])
  const today = new Date().toISOString().slice(0, 10)
  XLSX.writeFile(book, `Graveyard-Shift-results-${today}.xlsx`)
}
