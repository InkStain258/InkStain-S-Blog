'use client'

import clsx from 'clsx'
import { motion } from 'motion/react'
import { Bookmark, ChevronRight } from 'lucide-react'
import { useEffect, useRef } from 'react'

type TocItem = {
	id: string
	text: string
	level: number
}

type BlogTocProps = {
	toc: TocItem[]
	delay?: number
	/** 当前章节，由 useTocProgress 统一算好后传下来 */
	activeId?: string
	/** 0–1 阅读进度 */
	progress?: number
	/** 上次读到的那一节（localStorage 记忆），点一下跳回去 */
	resume?: { id: string; text: string } | null
	onResume?: () => void
}

const RAIL_LEFT = 3

export function BlogToc({ toc, delay = 0, activeId = '', progress = 0, resume, onResume }: BlogTocProps) {
	const listRef = useRef<HTMLDivElement>(null)
	const itemRefs = useRef<Record<string, HTMLAnchorElement | null>>({})
	const percent = Math.round(Math.min(Math.max(progress, 0), 1) * 100)
	const activeIndex = activeId ? toc.findIndex(t => t.id === activeId) : -1

	// 当前章节滚出目录可视区时把目录本身滚过去，长目录也不会「高亮飘在上面看不见」
	useEffect(() => {
		const el = activeId ? itemRefs.current[activeId] : null
		const box = listRef.current
		if (!el || !box) return
		const top = el.offsetTop
		const bottom = top + el.offsetHeight
		if (top < box.scrollTop + 4 || bottom > box.scrollTop + box.clientHeight - 4) {
			box.scrollTo({ top: Math.max(0, top - box.clientHeight / 2 + el.offsetHeight / 2), behavior: 'smooth' })
		}
	}, [activeId])

	const head = (
		<div className='x-toc-head'>
			<h2 className='x-cabinet-label'>目录</h2>
			<span className='x-toc-percent'>{percent}%</span>
		</div>
	)

	if (toc.length === 0) {
		return (
			<motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay }} className='x-toc-ink x-toc-ink--empty'>
				{head}
				<div className='x-toc-empty'>暂无</div>
			</motion.div>
		)
	}

	return (
		<motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay }} className='x-toc-ink'>
			{head}

			{resume && resume.id !== activeId && (
				<button
					type='button'
					onClick={() => {
						document.getElementById(resume.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
						onResume?.()
					}}
					className='x-resume-capsule mb-3 flex w-full items-center gap-2 px-3 py-2 text-left'>
					<Bookmark className='h-3 w-3 shrink-0' />
					<span className='truncate'>上次读到 · {resume.text}</span>
					<ChevronRight className='x-resume-arrow h-3 w-3 shrink-0' />
				</button>
			)}

			<div ref={listRef} className='x-toc-scroll scrollbar-none relative max-h-[310px] overflow-auto'>
				<div className='relative'>
					{/* 轨道 */}
					<div className='x-toc-rail pointer-events-none absolute top-0 bottom-0' style={{ left: RAIL_LEFT }} />
					{/* 已读进度 */}
					<div
						className='x-toc-rail-progress pointer-events-none absolute top-0'
						style={{ left: RAIL_LEFT, height: `${percent}%`, transition: 'height 150ms linear' }}
					/>

					<div className='space-y-1'>
						{toc.map(item => {
							const active = item.id === activeId
							return (
								<a
									key={item.id}
									ref={node => {
										itemRefs.current[item.id] = node
									}}
									href={`#${item.id}`}
									aria-current={active ? 'location' : undefined}
									className={clsx('x-toc-item relative block leading-snug', active && 'is-active')}
									style={{ paddingLeft: 14 + (item.level - 1) * 8 }}>
									<span className={clsx('x-toc-node absolute transition-all', active && 'is-active')} style={{ left: RAIL_LEFT - 3 }} />
									{item.text}
								</a>
							)
						})}
					</div>
				</div>
			</div>

			<div className='x-toc-foot'>
				<span className='tabular-nums'>{activeIndex >= 0 ? `第 ${activeIndex + 1} / ${toc.length} 节` : `共 ${toc.length} 节`}</span>
				<span className='opacity-60'>点击跳转</span>
			</div>
		</motion.div>
	)
}
