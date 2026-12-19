'use client'

import { useMemo } from 'react'
import Link from 'next/link'
import dayjs from 'dayjs'
import { motion } from 'motion/react'
import { BookMarked, ChevronRight } from 'lucide-react'
import { useBlogIndex } from '@/hooks/use-blog-index'
import { groupSeries } from '@/lib/series'
import { PageHeader, PageShell } from '@/components/ui/page-shell'
import { StateView } from '@/components/ui/state-view'

export default function SeriesIndexPage() {
	const { items, loading } = useBlogIndex()
	const groups = useMemo(() => groupSeries(items), [items])

	return (
		<PageShell width='standard'>
			<PageHeader
				back={{ href: '/blog', label: '返回博客' }}
				eyebrow='Series'
				icon={BookMarked}
				title='按系列读'
				description='成组的笔记按章节顺序排好了，从第一篇往下读不会断线。每一组都属于「汉语言文学的波纹」下面的某个子类。'
				count={loading ? '…' : `${groups.length} 组`}
			/>

			<div className='mt-8 space-y-4'>
				{groups.map((g, i) => {
					const last = g.items[g.items.length - 1]
					return (
						<motion.div
							key={g.slug}
							initial={{ opacity: 0, y: 14 }}
							animate={{ opacity: 1, y: 0 }}
							transition={{ delay: 0.06 + i * 0.05, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
							<Link
								href={`/series/${encodeURIComponent(g.slug)}`}
								className='card group hover:border-brand/35 relative block w-full px-6 py-5 transition-colors'>
								<div className='flex items-center justify-between gap-4'>
									<div className='min-w-0'>
										<div className='group-hover:text-brand-ink flex items-center gap-2 text-[15px] font-semibold transition-colors'>
											{g.name}
											<ChevronRight className='h-3.5 w-3.5 -translate-x-1 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-60' />
										</div>
										{g.categoryPath.length > 0 && <div className='text-brand-ink/80 mt-1.5 text-[10.5px] tracking-[0.06em]'>{g.categoryPath.join(' · ')}</div>}
										<div className='text-secondary mt-1 truncate text-[11.5px]'>
											共 {g.items.length} 篇 · 最近更新 {dayjs(last.date).format('YYYY-MM-DD')}
										</div>
									</div>
									<div className='text-brand-ink shrink-0 text-2xl leading-none font-semibold tabular-nums opacity-80'>{g.items.length}</div>
								</div>
								<div className='bg-brand/8 mt-4 h-1 overflow-hidden rounded-full'>
									<div className='from-brand to-brand-secondary h-full w-full rounded-full bg-gradient-to-r opacity-70' />
								</div>
							</Link>
						</motion.div>
					)
				})}

				{!loading && !groups.length && <StateView kind='empty' title='还没有识别到系列' hint='系列标题需要按「第 N 篇」这类格式组织。' />}
			</div>
		</PageShell>
	)
}
