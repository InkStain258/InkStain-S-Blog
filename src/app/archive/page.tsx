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
				<div className='mt-5 flex flex-wrap gap-2'>
					{years.map(([year, list]) => (
						<a
							key={year}
							href={`#y-${year}`}
							className='glass-1 text-secondary hover:border-brand/40 hover:text-brand-ink rounded-full px-3 py-1 text-[11.5px] transition-colors'>
							{year}
							<span className='ml-1 opacity-50'>{list.length}</span>
						</a>
					))}
				</div>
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
					<section
						key={year}
						id={`y-${year}`}
						className='glass-1 ink-fade-up card-content relative w-full scroll-mt-24 rounded-[20px] px-6 py-4'
						style={{ animationDelay: `${0.04 + index * 0.04}s` }}>
						<div className='mb-1 flex items-baseline justify-between'>
							<h2 className='text-[17px] font-medium tracking-wide'>{year} 年</h2>
							<span className='text-secondary text-[11px]'>{list.length} 篇</span>
						</div>
						<PostList items={list} />
					</section>
				))}

				{!loading && !total && <StateView kind='empty' title='还没有文章' hint='写完第一篇后，这里会自动生成时间线。' />}
			</div>
		</PageShell>
	)
}
