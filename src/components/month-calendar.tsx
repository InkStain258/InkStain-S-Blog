'use client'

import { useMemo, useState } from 'react'
import dayjs from 'dayjs'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { getSiteDateKey } from '@/lib/site-time'

type Props = {
	/** ISO 日期字符串数组（文章发布日期） */
	dates: string[]
	/** 点击某天时回调（带上给那天准备的 yyyy-MM-dd） */
	onPick?: (day: string) => void
}

const WEEK = ['一', '二', '三', '四', '五', '六', '日']

/**
 * 月历：把已有文章的日期标成纸色圆点。默认落在最近一次发文的那个月，
 * 而不是当前月——博客常常隔几个月才写，落在当前月会是一片空白。
 */
export default function MonthCalendar({ dates, onPick }: Props) {
	const published = useMemo(() => new Set(dates.map(d => dayjs(d).format('YYYY-MM-DD'))), [dates])

	// 最近发文的月份。数据没到时先保持同样的骨架，不把构建期/浏览器当前月写进 HTML。
	const latestMonth = useMemo(() => {
		if (!dates.length) return ''
		return dates
			.map(d => dayjs(d).format('YYYY-MM'))
			.sort()
			.at(-1) as string
	}, [dates])

	// 用「手动翻页」状态包一层：数据是 SWR 异步到的，items 一开始是空数组，
	// 如果直接把 latestMonth 当 state 初始值，会永久锁在「当前月」这个空页上。
	const [picked, setPicked] = useState<string | null>(null)
	const month = picked ?? latestMonth
	const cursor = dayjs(month ? `${month}-01` : '1970-01-01')
	const today = getSiteDateKey()

	// 周一开头的日历格：前面补齐上月末、后面补齐下月初
	const cells = useMemo(() => {
		if (!month) return []
		const start = cursor.startOf('month')
		const lead = (start.day() + 6) % 7
		const daysInMonth = cursor.daysInMonth()
		const list: { day: string; inMonth: boolean; has: boolean }[] = []
		for (let i = 0; i < lead; i++) {
			const d = start.subtract(lead - i, 'day')
			list.push({ day: d.format('YYYY-MM-DD'), inMonth: false, has: published.has(d.format('YYYY-MM-DD')) })
		}
		for (let i = 1; i <= daysInMonth; i++) {
			const d = start.date(i)
			list.push({ day: d.format('YYYY-MM-DD'), inMonth: true, has: published.has(d.format('YYYY-MM-DD')) })
		}
		while (list.length % 7 !== 0) {
			const d = start.add(list.length - lead + 1, 'day')
			list.push({ day: d.format('YYYY-MM-DD'), inMonth: false, has: published.has(d.format('YYYY-MM-DD')) })
		}
		return list
	}, [month, cursor, published])

	if (!dates.length || !month) {
		return (
			<div className='x-calendar x-calendar--loading' role='status' aria-label='发文日历加载中'>
				<div className='skeleton-bar mx-auto h-4 w-28' />
				<div className='mt-3 grid grid-cols-7 gap-1.5'>
					{Array.from({ length: 35 }, (_, index) => (
						<div key={index} className='skeleton-bar aspect-square rounded-md' />
					))}
				</div>
			</div>
		)
	}

	const countThisMonth = cells.filter(c => c.inMonth && c.has).length

	return (
		<div className='x-calendar'>
			<div className='x-calendar__head'>
				<button type='button' aria-label='上个月' onClick={() => setPicked(cursor.subtract(1, 'month').format('YYYY-MM'))} className='x-calendar__nav'>
					<ChevronLeft className='h-3.5 w-3.5' />
				</button>
				<div className='x-calendar__month'>
					<span>{cursor.format('YYYY 年 M 月')}</span>
					{countThisMonth > 0 && <small>{countThisMonth} 篇</small>}
				</div>
				<button type='button' aria-label='下个月' onClick={() => setPicked(cursor.add(1, 'month').format('YYYY-MM'))} className='x-calendar__nav'>
					<ChevronRight className='h-3.5 w-3.5' />
				</button>
			</div>

			<div className='x-calendar__week'>
				{WEEK.map(w => (
					<span key={w}>{w}</span>
				))}
			</div>

			<div className='x-calendar__grid'>
				{cells.map(c => {
					const isToday = c.day === today
					const cls = `x-calendar__day ${!c.inMonth ? 'is-out' : ''} ${c.has ? 'has-post cursor-pointer' : ''} ${isToday ? 'is-today' : ''}`
					return (
						<button
							key={c.day}
							type='button'
							disabled={!c.has || !onPick}
							onClick={() => onPick?.(c.day)}
							aria-label={`${c.day}${c.has ? ' 有文章' : ''}`}
							className={cls}>
							{dayjs(c.day).date()}
							{c.has && <i aria-hidden />}
						</button>
					)
				})}
			</div>
		</div>
	)
}
