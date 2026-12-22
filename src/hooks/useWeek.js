import { useState, useMemo } from 'react'
import { weekDates, weekLabel, dk, todayStr, getMonday } from '../utils/dateUtils'

export function useWeek() {
  const [offset, setOffset] = useState(0)

  const dates = useMemo(() => weekDates(offset), [offset])
  const label = useMemo(() => weekLabel(offset), [offset])
  const from = useMemo(() => dk(dates[0]), [dates])
  const to = useMemo(() => dk(dates[4]), [dates])
  const today = todayStr()

  const prev = () => setOffset(o => o - 1)
  const next = () => setOffset(o => o + 1)
  const hoje = () => setOffset(0)

  // mostra a semana de uma data AAAA-MM-DD
  const irPara = s => {
    const [a, m, d] = s.split('-').map(Number)
    const alvo = new Date(a, m - 1, d)
    alvo.setDate(alvo.getDate() - ((alvo.getDay() + 6) % 7))
    setOffset(Math.round((alvo - getMonday(0)) / 6048e5))
  }

  return { offset, dates, label, from, to, today, prev, next, hoje, irPara }
}
