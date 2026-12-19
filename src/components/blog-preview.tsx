'use client'

import { motion } from 'motion/react'
import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { BookMarked } from 'lucide-react'
import { INIT_DELAY } from '@/consts'
import { useMarkdownRender } from '@/hooks/use-markdown-render'
import { useSize } from '@/hooks/use-size'
import { useBlogIndex } from '@/hooks/use-blog-index'
import { seriesContext } from '@/lib/series'
import { useTocProgress } from '@/hooks/use-toc-progress'
import { usePostShortcuts } from '@/hooks/use-post-shortcuts'
import { loadAnchor, saveAnchor } from '@/lib/reading-anchor'
import ArticleSkeleton from '@/components/article-skeleton'
import PostNav from '@/components/post-nav'
import RelatedPosts from '@/components/related-posts'
import MobileToc from '@/components/mobile-toc'
import { BlogSidebar } from '@/components/blog-sidebar'
import { useConfigStore } from '@/app/(home)/stores/config-store'

type BlogPreviewProps = {
	markdown: string
	title: string
	tags: string[]
	date: string
	summary?: string
	cover?: string
	slug?: string
	category?: string
	onEdit?: () => void
}

export function BlogPreview({ markdown, title, tags, date, summary, cover, slug, category, onEdit }: BlogPreviewProps) {
	const { maxSM: isMobile } = useSize()
	const { content, toc, loading } = useMarkdownRender(markdown)
	const { siteContent } = useConfigStore()
	const summaryInContent = siteContent.summaryInContent ?? false
	const { items } = useBlogIndex()
	const series = useMemo(() => (slug ? seriesContext(items, slug) : null), [items, slug])
	// 目录进度与当前章节在 BlogPreview 里算一次，桌面侧边栏与移动抽屉共用同一份
	const { activeId, progress } = useTocProgress(toc.map(t => t.id))
	usePostShortcuts(slug)

	// 上次读到哪一节：进入文章时读一次 localStorage
	const [resume, setResume] = useState<{ id: string; text: string } | null>(null)
	useEffect(() => {
		if (!slug || toc.length === 0) return
		const a = loadAnchor(slug)
		const hit = a ? toc.find(t => t.id === a.id) : null
		if (hit) setResume({ id: hit.id, text: hit.text })
	}, [slug, toc])

	// 边读边记：当前章节变了才写（saveAnchor 内部还有 1.2s 节流）
	useEffect(() => {
		if (!slug || !activeId || progress < 0.02) return
		const item = toc.find(t => t.id === activeId)
		if (item) saveAnchor(slug, { id: item.id, text: item.text, ratio: progress })
	}, [slug, activeId, progress, toc])

	// 字数与阅读时长（中文按 400 字/分钟）
	const stats = useMemo(() => {
		const plain = markdown
			.replace(/```[\s\S]*?```/g, '')
			.replace(/!\[[^\]]*\]\([^)]*\)/g, '')
			.replace(/[#>*_`~\-\[\]()]/g, '')
			.replace(/\s/g, '')
		const chars = plain.length
		return { chars, minutes: Math.max(1, Math.ceil(chars / 400)) }
	}, [markdown])

	if (loading) {
		return <ArticleSkeleton />
	}

	return (
		<div className='x-article-shell mx-auto flex justify-center gap-7 pt-28 pb-14 max-sm:gap-0 max-sm:px-0'>
			<motion.article
				initial={{ opacity: 0 }}
				animate={{ opacity: 1 }}
				transition={{ delay: INIT_DELAY }}
				className='x-article-stage static flex-1 overflow-auto'>
				<div className='x-article-stage__inner'>
					{series && series.total > 1 && (
						<Link href={`/series/${encodeURIComponent(series.group.slug)}`} className='ink-chip mx-auto mb-4 flex w-fit items-center gap-1.5 px-3 py-1'>
							<BookMarked className='h-3 w-3' />
							{series.group.name} · 第 {series.index + 1} / {series.total} 篇
						</Link>
					)}

					{/* 文章的 h1 只能是标题本身，正文标题已在渲染时降到 h2 */}
					<div className='x-article-head'>
						<div className='ink-kicker x-article-head__kicker'>
							<span>{date}</span>
							<span>{stats.chars.toLocaleString()} 字</span>
							<span>约 {stats.minutes} 分钟</span>
						</div>
						<h1 className='x-article-head__title'>{title}</h1>
						{tags.length > 0 && (
							<div className='x-article-head__tags'>
								{tags.map(t => (
									<Link key={t} href={`/blog/tag/${encodeURIComponent(t)}`} className='ink-chip'>
										<span className='x-article-head__tag-hash'>#</span>
										{t}
									</Link>
								))}
							</div>
						)}
						{onEdit && (
							<button type='button' className='ink-btn ink-btn--sm ink-btn--glass x-article-head__edit' onClick={onEdit}>
								编辑
							</button>
						)}
					</div>

					{summary && summaryInContent && <div className='x-article-abstract cursor-text'>“{summary}”</div>}

					<div className='prose x-prose w-full cursor-text'>{content}</div>

					{slug && <PostNav slug={slug} />}
					{slug && <RelatedPosts slug={slug} tags={tags} category={category} title={title} />}
				</div>
			</motion.article>

			{!isMobile && (
				<BlogSidebar
					cover={cover}
					summary={summary}
					toc={toc}
					slug={slug}
					activeId={activeId}
					progress={progress}
					resume={resume}
					onResume={() => setResume(null)}
				/>
			)}
			{isMobile && <MobileToc toc={toc} activeId={activeId} progress={progress} resume={resume} onResume={() => setResume(null)} />}
		</div>
	)
}
