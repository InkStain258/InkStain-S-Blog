'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Minus, Plus, RotateCcw, X } from 'lucide-react'
import { playSound } from '@/lib/sound-effects'

const MIN_SCALE = 1
const MAX_SCALE = 6

/**
 * 图片灯箱：点击正文中的图片全屏放大。
 * 支持滚轮缩放、拖拽平移、双击复位、键盘 +/-/0、Esc 关闭。
 * 只作用于 .prose 内的图片，不影响头像、封面等装饰图。
 */
export default function ImageLightbox() {
	const [src, setSrc] = useState<string | null>(null)
	const [scale, setScale] = useState(1)
	const [offset, setOffset] = useState({ x: 0, y: 0 })
	const dragRef = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null)
	const triggerRef = useRef<HTMLElement | null>(null)
	const lightboxRef = useRef<HTMLDivElement>(null)
	const imageRef = useRef<HTMLImageElement>(null)
	const pointerState = useRef<{ id: number; x: number; y: number } | null>(null)
	const pointers = useRef(new Map<number, { x: number; y: number }>())
	const pinchState = useRef<{ distance: number; scale: number } | null>(null)

	const reset = useCallback(() => {
		setScale(1)
		setOffset({ x: 0, y: 0 })
	}, [])

	const getGallery = useCallback(() => {
		return [...document.querySelectorAll<HTMLImageElement>('.prose img')].filter(i => i.naturalWidth >= 120)
	}, [])

	const goToImage = useCallback(
		(target: HTMLImageElement) => {
			playSound('hover')
			setSrc(target.currentSrc || target.src)
			reset()
		},
		[reset]
	)

	const close = useCallback(() => {
		playSound('close')
		setSrc(null)
		reset()
	}, [reset])

	const zoomBy = useCallback((factor: number) => {
		setScale(s => {
			const next = Math.min(MAX_SCALE, Math.max(MIN_SCALE, s * factor))
			if (next === 1) setOffset({ x: 0, y: 0 })
			return next
		})
	}, [])

	useEffect(() => {
		const onClick = (e: MouseEvent) => {
			const target = e.target as HTMLElement | null
			if (!target || target.tagName !== 'IMG') return
			if (!target.closest('.prose')) return
			const img = target as HTMLImageElement
			// 内容图才放大，图标/表情/加载失败图跳过
			if (img.naturalWidth < 120) return
			e.preventDefault()
			triggerRef.current = target
			playSound('open')
			setSrc(img.currentSrc || img.src)
		}
		document.addEventListener('click', onClick)
		return () => document.removeEventListener('click', onClick)
	}, [])

	useEffect(() => {
		if (!src) return
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape') {
				e.preventDefault()
				close()
			} else if (e.key === '+' || e.key === '=') {
				e.preventDefault()
				zoomBy(1.25)
			} else if (e.key === '-' || e.key === '_') {
				e.preventDefault()
				zoomBy(0.8)
			} else if (e.key === '0') {
				e.preventDefault()
				reset()
			}
		}
		const prevOverflow = document.body.style.overflow
		document.body.style.overflow = 'hidden'
		window.addEventListener('keydown', onKey)
		return () => {
			document.body.style.overflow = prevOverflow
			window.removeEventListener('keydown', onKey)
		}
	}, [close, reset, src, zoomBy])

	// ← / → 在同篇文章的正文图之间切换（跳过小图标与加载失败的图）
	useEffect(() => {
		if (!src) return
		const step = (dir: 1 | -1) => {
			const imgs = [...document.querySelectorAll<HTMLImageElement>('.prose img')].filter(i => i.naturalWidth >= 120)
			if (imgs.length < 2) return null
			const norm = (u: string) => {
				try {
					return new URL(u, location.href).pathname
				} catch {
					return u
				}
			}
			const cur = imgs.findIndex(i => norm(i.currentSrc || i.src) === norm(src))
			if (cur < 0) return null
			return imgs[(cur + dir + imgs.length) % imgs.length]
		}
		const onKey = (e: KeyboardEvent) => {
			if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
			const target = step(e.key === 'ArrowRight' ? 1 : -1)
			if (!target) return
			e.preventDefault()
			playSound('hover')
			setSrc(target.currentSrc || target.src)
			reset()
		}
		window.addEventListener('keydown', onKey)
		return () => window.removeEventListener('keydown', onKey)
	}, [reset, src])

	useEffect(() => {
		if (!src) return
		const previous = document.activeElement as HTMLElement | null
		const focusable = lightboxRef.current?.querySelector<HTMLElement>('[data-autofocus]')
		focusable?.focus({ preventScroll: true })
		return () => {
			;(triggerRef.current || previous)?.focus?.({ preventScroll: true })
		}
	}, [src])

	// 缩放时用 wheel 需要 passive: false 才能阻止页面滚动
	useEffect(() => {
		if (!src) return
		const onWheel = (e: WheelEvent) => {
			e.preventDefault()
			const factor = e.deltaY < 0 ? 1.12 : 0.89
			zoomBy(factor)
		}
		window.addEventListener('wheel', onWheel, { passive: false })
		return () => window.removeEventListener('wheel', onWheel)
	}, [src, zoomBy])

	if (!src) return null

	const changeImage = (dir: 1 | -1) => {
		const gallery = getGallery()
		const norm = (u: string) => {
			try {
				return new URL(u, location.href).pathname
			} catch {
				return u
			}
		}
		const curIdx = gallery.findIndex(i => norm(i.currentSrc || i.src) === norm(src))
		if (curIdx < 0) return
		const target = gallery[(curIdx + dir + gallery.length) % gallery.length]
		if (target) goToImage(target)
	}

	const dragging = !!dragRef.current

	// 同篇文章里的正文图，用来做 ← → 翻图与角标
	const normPath = (u: string) => {
		try {
			return new URL(u, location.href).pathname
		} catch {
			return u
		}
	}
	const gallery = [...document.querySelectorAll<HTMLImageElement>('.prose img')].filter(i => i.naturalWidth >= 120)
	const curIdx = gallery.findIndex(i => normPath(i.currentSrc || i.src) === normPath(src))
	const multi = gallery.length > 1 && curIdx >= 0
	const goto = (dir: 1 | -1) => {
		const t = gallery[(curIdx + dir + gallery.length) % gallery.length]
		if (!t) return
		playSound('hover')
		setSrc(t.currentSrc || t.src)
		reset()
	}

	return (
		<div
			className='fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden bg-black/85 p-6 backdrop-blur-md'
			style={{ animation: 'lb-fade 220ms ease-out', cursor: dragging ? 'grabbing' : scale > 1 ? 'grab' : 'zoom-in' }}
			role='dialog'
			aria-modal='true'
			aria-label='图片预览'
			ref={lightboxRef}
			onKeyDown={e => {
				if (e.key !== 'Tab') return
				const nodes = [...(lightboxRef.current?.querySelectorAll<HTMLElement>('button:not([disabled])') || [])]
				if (!nodes.length) return
				const first = nodes[0]
				const last = nodes[nodes.length - 1]
				if (!e.shiftKey && document.activeElement === last) {
					e.preventDefault()
					first.focus()
				} else if (e.shiftKey && (document.activeElement === first || document.activeElement === lightboxRef.current)) {
					e.preventDefault()
					last.focus()
				}
			}}
			onClick={close}
			onPointerMove={e => {
				const d = dragRef.current
				if (!d) return
				setOffset({ x: d.ox + (e.clientX - d.x), y: d.oy + (e.clientY - d.y) })
			}}
			onPointerUp={() => {
				dragRef.current = null
			}}
			onPointerLeave={() => {
				dragRef.current = null
			}}>
			<img
				src={src}
				ref={imageRef}
				alt=''
				draggable={false}
				className='elev-4 max-h-full max-w-full touch-pan-y rounded-xl select-none'
				style={{
					animation: 'lb-zoom 280ms cubic-bezier(0.2, 0.9, 0.3, 1)',
					transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
					transition: dragRef.current ? 'none' : 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1)'
				}}
				onClick={e => e.stopPropagation()}
				onDoubleClick={e => {
					e.stopPropagation()
					if (scale > 1) reset()
					else setScale(2.2)
				}}
				onPointerDown={e => {
					pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
					if (pointers.current.size === 2) {
						const [a, b] = [...pointers.current.values()]
						pinchState.current = { distance: Math.hypot(a.x - b.x, a.y - b.y), scale }
						dragRef.current = null
						return
					}
					if (pointers.current.size > 1) return
					if (scale <= 1) return
					e.stopPropagation()
					dragRef.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y }
					e.currentTarget.setPointerCapture(e.pointerId)
				}}
				onPointerMove={e => {
					if (!pointers.current.has(e.pointerId)) return
					pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })

					if (pointers.current.size === 2 && pinchState.current) {
						const [a, b] = [...pointers.current.values()]
						const distance = Math.hypot(a.x - b.x, a.y - b.y)
						if (pinchState.current.distance > 0) {
							const factor = distance / pinchState.current.distance
							setScale(Math.min(MAX_SCALE, Math.max(MIN_SCALE, pinchState.current.scale * factor)))
						}
						return
					}

					const d = dragRef.current
					if (!d) return
					setOffset({ x: d.ox + (e.clientX - d.x), y: d.oy + (e.clientY - d.y) })
				}}
				onPointerUp={e => {
					pointers.current.delete(e.pointerId)
					if (pointers.current.size < 2) pinchState.current = null
					if (!pointers.current.size) dragRef.current = null
				}}
				onPointerCancel={e => {
					pointers.current.delete(e.pointerId)
					pinchState.current = null
					dragRef.current = null
				}}
				onTouchStart={e => {
					if (pointers.current.size !== 1 || e.touches.length !== 1) return
					const touch = e.touches[0]
					pointerState.current = { id: touch.identifier, x: touch.clientX, y: touch.clientY }
				}}
				onTouchMove={e => {
					const start = pointerState.current
					if (!start || e.touches.length !== 1) return
					const touch = Array.from(e.touches).find(t => t.identifier === start.id)
					if (!touch) return
					const dx = touch.clientX - start.x
					const dy = touch.clientY - start.y
					if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.4) {
						e.preventDefault()
						pointerState.current = null
						changeImage(dx < 0 ? 1 : -1)
					}
				}}
				onTouchEnd={() => {
					pointerState.current = null
				}}
			/>

			<button
				type='button'
				data-autofocus
				onClick={e => {
					e.stopPropagation()
					close()
				}}
				aria-label='关闭'
				className='absolute top-6 right-6 grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white backdrop-blur transition-colors hover:bg-white/25'>
				<X className='h-5 w-5' />
			</button>

			{/* 缩放控件 */}
			<div
				className='absolute top-6 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full bg-black/45 px-2 py-1.5 text-white/85 backdrop-blur'
				onClick={e => e.stopPropagation()}>
				<button type='button' onClick={() => zoomBy(0.8)} aria-label='缩小' className='grid h-8 w-8 place-items-center rounded-full hover:bg-white/15'>
					<Minus className='h-4 w-4' />
				</button>
				<span className='w-12 text-center text-[11px] tabular-nums'>{Math.round(scale * 100)}%</span>
				<button type='button' onClick={() => zoomBy(1.25)} aria-label='放大' className='grid h-8 w-8 place-items-center rounded-full hover:bg-white/15'>
					<Plus className='h-4 w-4' />
				</button>
				<button
					type='button'
					onClick={reset}
					aria-label='复位'
					className='grid h-8 w-8 place-items-center rounded-full hover:bg-white/15 disabled:opacity-30'
					disabled={scale === 1 && offset.x === 0 && offset.y === 0}>
					<RotateCcw className='h-3.5 w-3.5' />
				</button>
			</div>

			{multi && (
				<>
					<button
						type='button'
						onClick={e => {
							e.stopPropagation()
							goto(-1)
						}}
						aria-label='上一张'
						className='absolute top-1/2 left-4 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white backdrop-blur transition-colors hover:bg-white/25'>
						<svg viewBox='0 0 24 24' className='h-5 w-5' fill='none' stroke='currentColor' strokeWidth={2} strokeLinecap='round'>
							<path d='M15 18l-6-6 6-6' />
						</svg>
					</button>
					<button
						type='button'
						onClick={e => {
							e.stopPropagation()
							goto(1)
						}}
						aria-label='下一张'
						className='absolute top-1/2 right-4 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white backdrop-blur transition-colors hover:bg-white/25'>
						<svg viewBox='0 0 24 24' className='h-5 w-5' fill='none' stroke='currentColor' strokeWidth={2} strokeLinecap='round'>
							<path d='M9 6l6 6-6 6' />
						</svg>
					</button>
				</>
			)}

			<div className='pointer-events-none absolute bottom-6 left-1/2 z-10 -translate-x-1/2 rounded-full bg-black/40 px-4 py-1.5 text-center text-xs whitespace-nowrap text-white/70 backdrop-blur'>
				{multi ? `第 ${curIdx + 1} / ${gallery.length} 张 · 方向键切换 · ` : ''}滚轮缩放 · 放大后拖拽移动 · 双击复位 · Esc 关闭
			</div>
		</div>
	)
}
