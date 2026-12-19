export const SITE_TIME_ZONE = 'Asia/Shanghai'

export type SiteClock = {
	year: number
	month: number
	day: number
	hour: number
	minute: number
	second: number
	dateKey: string
	monthKey: string
	dateLabel: string
}

const partsFormatter = new Intl.DateTimeFormat('en-GB', {
	timeZone: SITE_TIME_ZONE,
	year: 'numeric',
	month: '2-digit',
	day: '2-digit',
	hour: '2-digit',
	minute: '2-digit',
	second: '2-digit',
	hourCycle: 'h23'
})

const pad = (value: string | number) => String(value).padStart(2, '0')

export function getSiteClock(date: Date = new Date()): SiteClock {
	const parts = Object.fromEntries(partsFormatter.formatToParts(date).map(part => [part.type, part.value]))
	const year = Number(parts.year)
	const month = Number(parts.month)
	const day = Number(parts.day)
	const dateKey = `${year}-${pad(month)}-${pad(day)}`

	return {
		year,
		month,
		day,
		hour: Number(parts.hour),
		minute: Number(parts.minute),
		second: Number(parts.second),
		dateKey,
		monthKey: `${year}-${pad(month)}`,
		dateLabel: `${year} 年 ${month} 月 ${day} 日`
	}
}

export function getSiteDateKey(date: Date = new Date()) {
	return getSiteClock(date).dateKey
}

export function getSiteYear(date: Date = new Date()) {
	return getSiteClock(date).year
}
