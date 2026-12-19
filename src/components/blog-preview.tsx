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
import { Button } from '@/components/ui/button'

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
		<div className='mx-auto flex max-w-[1140px] justify-center gap-6 px-6 pt-28 pb-12 max-sm:px-0'>
			<motion.article
				initial={{ opacity: 0 }}
				animate={{ opacity: 1 }}
				transition={{ delay: INIT_DELAY }}
				className='card card-content bg-article static flex-1 overflow-auto p-8'>
				<div>
					{series && series.total > 1 && (
						<Link
							href={`/series/${encodeURIComponent(series.group.slug)}`}
							className='text-secondary hover:border-brand/40 hover:text-brand-ink mx-auto mb-3 flex w-fit items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] transition-colors'>
							<BookMarked className='h-3 w-3' />
							{series.group.name} · 第 {series.index + 1} / {series.total} 篇
						</Link>
					)}

					{/* 文章的 h1 只能是标题本身，正文标题已在渲染时降到 h2 */}
					<h1 className='text-center text-2xl font-semibold'>{title}</h1>

					<div className='text-secondary mt-4 flex flex-wrap items-center justify-center gap-3 px-8 text-center text-sm'>
						{tags.map(t => (
							<Link key={t} href={`/blog/tag/${encodeURIComponent(t)}`} className='hover:text-brand-ink transition-colors'>
								#{t}
							</Link>
						))}
					</div>

					<div className='text-secondary mt-3 flex flex-wrap items-center justify-center gap-2 text-center text-sm'>
						<span>{date}</span>
						<span className='opacity-40'>·</span>
						<span>{stats.chars.toLocaleString()} 字</span>
						<span className='opacity-40'>·</span>
						<span>约 {stats.minutes} 分钟</span>
						{onEdit && (
							<Button variant='ghost' size='sm' className='ml-1' onClick={onEdit}>
								编辑
							</Button>
						)}
					</div>

					{summary && summaryInContent && <div className='text-secondary mt-6 cursor-text text-center text-sm'>“{summary}”</div>}

					<div className='prose mt-6 w-full cursor-text'>{content}</div>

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
