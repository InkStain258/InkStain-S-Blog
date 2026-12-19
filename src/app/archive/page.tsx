'use client'

import { useMemo } from 'react'
import dayjs from 'dayjs'
import { useBlogIndex } from '@/hooks/use-blog-index'
import PostList from '@/components/post-list'
import { PageHeader, PageShell } from '@/components/ui/page-shell'
import { StateView } from '@/components/ui/state-view'

export default function ArchivePage() {
	const { items, loading } = useBlogIndex()

	const years = useMemo(() => {
		const grouped = new Map<string, typeof items>()
		for (const item of [...items].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())) {
			const year = dayjs(item.date).format('YYYY')
			grouped.set(year, [...(grouped.get(year) ?? []), item])
		}
		return [...grouped.entries()]
	}, [items])

	const total = items.length

	return (
		<PageShell width='reading'>
			<PageHeader
				back={{ href: '/blog', label: '返回博客' }}
				eyebrow='Archive'
				title='全部文章'
				description='按时间翻，看看这些文字是怎么一点点长出来的。'
				count={loading ? '…' : `${total} 篇 · 跨 ${years.length} 年`}
			/>

			{years.length > 1 && (
				<nav className='x-year-rail' aria-label='按年份跳转'>
					{years.map(([year, list]) => (
						<a key={year} href={`#y-${year}`} className='x-year-rail__item ink-chip'>
							<span className='x-year-rail__year handwriting'>{year}</span>
							<sup className='x-year-rail__count'>{list.length}</sup>
						</a>
					))}
				</nav>
			)}

			<div className='mt-9 space-y-6'>
				{loading && !total && (
					<>
						{Array.from({ length: 2 }, (_, index) => (
							<div key={index} className='glass-1 card-content rounded-[20px] px-6 py-5' aria-hidden>
								<div className='skeleton-bar h-5 w-20' />
								<div className='mt-5 space-y-4'>
									<div className='skeleton-bar h-4 w-2/3' />
									<div className='skeleton-bar h-4 w-5/6' />
									<div className='skeleton-bar h-4 w-1/2' />
								</div>
							</div>
						))}
					</>
				)}

				{years.map(([year, list], index) => (
					<section key={year} id={`y-${year}`} className='x-year glass-1' style={{ animationDelay: `${0.04 + index * 0.04}s` }}>
						<div className='x-year__head'>
							<h2 className='x-year__title handwriting'>{year} 年</h2>
							<span className='ink-meta'>{list.length} 篇</span>
						</div>
						<PostList items={list} />
					</section>
				))}

				{!loading && !total && <StateView kind='empty' title='还没有文章' hint='写完第一篇后，这里会自动生成时间线。' />}
			</div>
		</PageShell>
	)
}
