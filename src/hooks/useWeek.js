import { useState, useMemo, useEffect } from 'react'
import { weekDates, weekLabel, dk, todayStr, getMonday } from '../utils/dateUtils'

export function useWeek() {
  const [offset, setOffset] = useState(0)
  // virou o dia com o sistema aberto (ou ele voltou do segundo plano no dia seguinte): vai para hoje
  const [today, setToday] = useState(todayStr)
  useEffect(() => {
    const ver = () => { const d = todayStr(); if (!document.hidden && d !== today) { setToday(d); setOffset(0) } }
    const t = setInterval(ver, 60000)
    document.addEventListener('visibilitychange', ver)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', ver) }
  }, [today])

  const dates = useMemo(() => weekDates(offset), [offset, today]) // eslint-disable-line
  const label = useMemo(() => weekLabel(offset), [offset, today]) // eslint-disable-line
  const from = useMemo(() => dk(dates[0]), [dates])
  const to = useMemo(() => dk(dates[6]), [dates])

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
