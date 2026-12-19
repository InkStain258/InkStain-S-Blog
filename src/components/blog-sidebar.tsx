'use client'

import { motion } from 'motion/react'
import { ANIMATION_DELAY, INIT_DELAY } from '@/consts'
import LikeButton from '@/components/like-button'
import { BlogToc } from '@/components/blog-toc'
import { plainInline } from '@/lib/utils'
import { useConfigStore } from '@/app/(home)/stores/config-store'
import { SmartImage } from '@/components/smart-image'

type TocItem = {
	id: string
	text: string
	level: number
}

type BlogSidebarProps = {
	cover?: string
	summary?: string
	toc: TocItem[]
	slug?: string
	activeId?: string
	progress?: number
	resume?: { id: string; text: string } | null
	onResume?: () => void
}

export function BlogSidebar({ cover, summary, toc, slug, activeId, progress, resume, onResume }: BlogSidebarProps) {
	const { siteContent } = useConfigStore()
	const summaryInContent = siteContent.summaryInContent ?? false

	return (
		<motion.aside
			initial={{ opacity: 0, x: 18 }}
			animate={{ opacity: 1, x: 0 }}
			transition={{ delay: INIT_DELAY, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
			className='x-reading-cabinet scrollbar-none sticky max-h-[calc(100vh-3rem)] w-[240px] shrink-0 self-start overflow-y-auto max-sm:hidden'
			style={{ top: 28 }}>
			<div className='x-reading-cabinet__halo' aria-hidden />

			<div className='x-reading-cabinet__section x-reading-cabinet__section--cover'>
				{cover && (
					<motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: INIT_DELAY + ANIMATION_DELAY * 1 }}>
						<SmartImage src={cover} slug={slug} alt='cover' sizes='240px' className='x-cabinet-cover' />
					</motion.div>
				)}

				{summary && !summaryInContent && (
					<motion.div
						initial={{ opacity: 0, y: 10 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ delay: INIT_DELAY + ANIMATION_DELAY * 2 }}
						className='x-cabinet-digest'>
						<div className='x-cabinet-digest__head'>
							<span className='x-cabinet-label'>文摘</span>
							<span className='x-cabinet-seal' aria-hidden />
						</div>
						<div className='x-cabinet-digest__body scrollbar-none max-h-[220px] cursor-text overflow-auto'>{plainInline(summary)}</div>
					</motion.div>
				)}
			</div>

			<BlogToc toc={toc} delay={INIT_DELAY + ANIMATION_DELAY * 3} activeId={activeId} progress={progress} resume={resume} onResume={onResume} />

			<div className='x-reading-cabinet__section x-reading-cabinet__section--like'>
				<LikeButton slug={slug} delay={(INIT_DELAY + ANIMATION_DELAY * 4) * 1000} />
			</div>
		</motion.aside>
	)
}
