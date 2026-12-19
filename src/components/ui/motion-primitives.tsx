'use client'

import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

type TiltSurfaceProps = {
	children: ReactNode
	className?: string
	style?: CSSProperties
	/** 最大倾斜角度；0 档用于只想要聚光的卡片 */
	intensity?: number
	/** 指针聚光层，适合玻璃卡片 */
	spotlight?: boolean
	/** 3D 倾斜，只在桌面精确指针下启用 */
	tilt?: boolean
	dataSfx?: string
}

/**
 * 轻量指针动效容器：一个 ref 上写入 CSS 变量，避免每帧 setState。
 * tilt 只在桌面 hover:hover + pointer:fine 下启用，触屏与 reduced-motion 自动降级。
 */
export function TiltSurface({ children, className, style, intensity = 6, spotlight = true, tilt = false, dataSfx }: TiltSurfaceProps) {
	const surfaceRef = useRef<HTMLDivElement>(null)
	const [active, setActive] = useState(false)
	const [pointerEnabled, setPointerEnabled] = useState(false)

	useEffect(() => {
		if (!tilt && !spotlight) return
		const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
		const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)')
		const update = () => setPointerEnabled(!reducedMotion.matches && finePointer.matches)
		update()
		reducedMotion.addEventListener('change', update)
		finePointer.addEventListener('change', update)
		return () => {
			reducedMotion.removeEventListener('change', update)
			finePointer.removeEventListener('change', update)
		}
	}, [spotlight, tilt])

	const handleMove = useCallback(
		(event: React.PointerEvent<HTMLDivElement>) => {
			const surface = surfaceRef.current
			if (!surface || (!spotlight && !tilt) || !pointerEnabled) return
			const rect = surface.getBoundingClientRect()
			const x = Math.min(Math.max((event.clientX - rect.left) / rect.width, 0), 1)
			const y = Math.min(Math.max((event.clientY - rect.top) / rect.height, 0), 1)
			surface.style.setProperty('--ink-spot-x', `${x * 100}%`)
			surface.style.setProperty('--ink-spot-y', `${y * 100}%`)
			if (tilt && intensity > 0) {
				surface.style.setProperty('--ink-tilt-x', `${(x - 0.5) * intensity * 2}deg`)
				surface.style.setProperty('--ink-tilt-y', `${(0.5 - y) * intensity * 2}deg`)
			}
		},
		[intensity, pointerEnabled, spotlight, tilt]
	)

	const handleLeave = useCallback(() => {
		setActive(false)
		const surface = surfaceRef.current
		if (!surface) return
		surface.style.setProperty('--ink-tilt-x', '0deg')
		surface.style.setProperty('--ink-tilt-y', '0deg')
	}, [])

	return (
		<div
			ref={surfaceRef}
			data-sfx={dataSfx}
			onPointerEnter={pointerEnabled ? () => setActive(true) : undefined}
			onPointerMove={handleMove}
			onPointerLeave={handleLeave}
			className={cn('group relative', className)}
			style={{
				...style,
				transform: tilt && pointerEnabled ? 'perspective(1100px) rotateX(var(--ink-tilt-y,0deg)) rotateY(var(--ink-tilt-x,0deg)) translateZ(0)' : undefined,
				transition: tilt ? 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1)' : undefined,
				willChange: tilt && pointerEnabled ? 'transform' : undefined
			}}>
			{children}
			{spotlight && (
				<span
					aria-hidden
					className={cn(
						'pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300 motion-reduce:hidden',
						active && pointerEnabled ? 'opacity-100' : 'opacity-0'
					)}
					style={{
						background:
							'radial-gradient(260px circle at var(--ink-spot-x, 50%) var(--ink-spot-y, 50%), color-mix(in srgb, var(--color-brand) 12%, transparent), transparent 72%)'
					}}
				/>
			)}
		</div>
	)
}

type RevealProps = {
	children: ReactNode
	className?: string
	style?: CSSProperties
	delay?: number
}

/** 一次性入场揭示；全局 CSS 已在 reduced-motion 下强制显示终态。 */
export function Reveal({ children, className, style, delay = 0 }: RevealProps) {
	return (
		<div className={cn('ink-fade-up', className)} style={{ ...style, animationDelay: `${delay}s` }}>
			{children}
		</div>
	)
}
