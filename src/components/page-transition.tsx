'use client'
import { ReactNode, useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { playSound } from '@/lib/sound-effects'

/**
 * 页面切换的入场位移。原来是 motion 的 initial/animate，
 * 改成 CSS keyframe：合成层动画，不需要下载动画库，也不需要水合后才知道初始态。
 */
export default function PageTransition({ children }: { children: ReactNode }) {
	const pathname = usePathname() || '/'
	const firstRender = useRef(true)

	useEffect(() => {
		if (firstRender.current) {
			firstRender.current = false
			return
		}
		playSound('page')
	}, [pathname])

	return (
		<div key={pathname} className='page-enter'>
			{children}
		</div>
	)
}
