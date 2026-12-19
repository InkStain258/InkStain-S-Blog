'use client'

import Link from 'next/link'
import dayjs from 'dayjs'
import { motion } from 'motion/react'
import {} from 'lucide-react'
import type { BlogIndexItem } from '@/app/blog/types'
import EmptyState from '@/components/empty-state'

type Props = {
	items: BlogIndexItem[]
	/** 是否显示标签（标签页里隐藏，避免自我重复） */
	showTags?: boolean
	/** 行前缀：章节号 / 日期等 */
	prefix?: (item: BlogIndexItem, index: number) => string
	empty?: string
	/** 紧凑行高，用于首页侧栏这类信息密度高的位置 */
	dense?: boolean
}

/**
 * 通用文章列表。分类页、标签页、归档页、系列页共用一套排版，
 * 与 /blog 主列表视觉一致（日期 + 圆点 + 标题 + 标签）。
 */
export default function PostList({ items, showTags = true, prefix, empty = '这里还没有文章', dense = false }: Props) {
	if (!items.length) {
		return <EmptyState title={empty} hint='换个分类或标签看看，或者去归档按时间翻。' action={{ label: '看全部文章', href: '/blog' }} />
	}

	return (
		<div className='x-timeline divide-border/60 divide-y'>
			{items.map((it, i) => (
				<motion.div
					key={it.slug}
					initial={{ opacity: 0, y: 6 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ delay: Math.min(i * 0.03, 0.3), duration: 0.35, ease: [0.22, 1, 0.36, 1] }}>
					<Link href={`/blog/${it.slug}`} className='x-entry group'>
						<span className='x-entry__date handwriting tabular-nums'>{prefix ? prefix(it, i) : dayjs(it.date).format('MM-DD')}</span>

						<span className='x-entry__node' aria-hidden>
							<span className='x-entry__dot' />
						</span>

						<span className='x-entry__title'>{it.title || it.slug}</span>

						{showTags && !dense && (
							<span className='x-entry__tags'>
								{(it.tags || []).slice(0, 2).map(t => (
									<span key={t} className='opacity-60'>
										#{t}
									</span>
								))}
							</span>
						)}
					</Link>
				</motion.div>
			))}
		</div>
	)
}
