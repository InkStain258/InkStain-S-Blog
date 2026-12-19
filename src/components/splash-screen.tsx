'use client'

import { useEffect, useState } from 'react'

/**
 * 首访墨幕：只做一次很短的品牌揭示，不阻塞内容加载。
 * 关闭透明度遮罩后立即回到页面；reduced-motion 下直接跳过。
 */
export default function SplashScreen() {
	const [show, setShow] = useState(false)
	const [leaving, setLeaving] = useState(false)

	useEffect(() => {
		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
		try {
			if (sessionStorage.getItem('splash-seen')) return
		} catch {
			return
		}

		setShow(true)
		const leaveTimer = window.setTimeout(() => setLeaving(true), 720)
		const doneTimer = window.setTimeout(() => {
			setShow(false)
			try {
				sessionStorage.setItem('splash-seen', 'true')
			} catch {
				/* ignore */
			}
		}, 1060)
		return () => {
			window.clearTimeout(leaveTimer)
			window.clearTimeout(doneTimer)
		}
	}, [])

	if (!show) return null

	return (
		<div aria-hidden='true' className={`ink-veil ${leaving ? 'is-leaving' : ''}`}>
			<div className='ink-veil__halo' />
			<div className='ink-veil__inner'>
				<div className='ink-veil__mark'>
					<span className='ink-veil__ring' />
					<img src='/images/avatar.png' alt='' />
				</div>
				<div className='ink-veil__brand'>InkStain</div>
				<div className='ink-veil__motto'>赋术予文 · 泼墨为痕</div>
				<div className='ink-veil__rule'>
					<i />
				</div>
			</div>
		</div>
	)
}
