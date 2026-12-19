'use client'
import { useState, useEffect } from 'react'
import { Cloud, Sun, CloudRain, Snowflake, CloudLightning, Loader2 } from 'lucide-react'

export default function WeatherWidget() {
	const [w, setW] = useState<{ temp: string; text: string; icon: string; mock: boolean } | null>(null)
	const [loading, setLoading] = useState(true)

	useEffect(() => {
		fetch('/api/weather')
			.then(r => r.json())
			.then(d => {
				if (d.code === '200' && d.now) {
					setW({ temp: d.now.temp, text: d.now.text, icon: d.now.icon, mock: false })
				} else {
					setW({ temp: '22', text: '晴', icon: '100', mock: true })
				}
			})
			.catch(() => setW({ temp: '22', text: '晴', icon: '100', mock: true }))
			.finally(() => setLoading(false))
	}, [])

	const icon = (code: string) => {
		const n = parseInt(code)
		if (n === 100) return <Sun className='text-[var(--x-gold-bright)]' size={24} />
		if (n >= 101 && n <= 104) return <Cloud className='text-[var(--x-jade-bright)]' size={24} />
		if (n >= 300 && n <= 399) return <CloudRain className='text-[var(--x-jade-bright)]' size={24} />
		if (n >= 400 && n <= 499) return <Snowflake className='text-[var(--x-gold-soft)]' size={24} />
		if (n === 302 || n === 304) return <CloudLightning className='text-[var(--x-gold-bright)]' size={24} />
		return <Cloud className='text-[var(--x-ink-faint)]' size={24} />
	}

	return (
		<div className='x-weather ink-card ink-card--dark flex h-full flex-col items-center justify-center gap-1 p-3'>
			{loading ? (
				<Loader2 className='animate-spin text-[var(--x-ink-faint)]' size={22} />
			) : w ? (
				<>
					<div className='flex items-center gap-3'>
						{icon(w.icon)}
						<div className='flex flex-col'>
							<span className='x-weather__temp'>{w.temp}°</span>
							<span className='x-weather__text'>{w.text}</span>
						</div>
					</div>
					<span className='x-weather__place'>绵阳涪城{w.mock ? ' · 模拟' : ''}</span>
				</>
			) : null}
		</div>
	)
}
