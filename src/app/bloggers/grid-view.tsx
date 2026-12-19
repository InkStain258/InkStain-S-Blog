'use client'

import { useState } from 'react'

import { type AvatarItem } from './components/avatar-upload-dialog'
import { BloggerCard } from './components/blogger-card'
import { PageShell } from '@/components/ui/page-shell'
import { StateView } from '@/components/ui/state-view'

export type BloggerStatus = 'recent' | 'disconnected'

export interface Blogger {
	name: string
	avatar: string
	url: string
	description: string
	stars: number
	status?: BloggerStatus
}

interface GridViewProps {
	bloggers: Blogger[]
	isEditMode?: boolean
	onUpdate?: (blogger: Blogger, oldBlogger: Blogger, avatarItem?: AvatarItem) => void
	onDelete?: (blogger: Blogger) => void
}

export default function GridView({ bloggers, isEditMode = false, onUpdate, onDelete }: GridViewProps) {
	const [searchTerm, setSearchTerm] = useState('')
	const [selectedCategory, setSelectedCategory] = useState<BloggerStatus>('recent')

	const filteredBloggers = bloggers.filter(blogger => {
		const status = blogger.status ?? 'recent'
		const matchesCategory = status === selectedCategory
		const matchesSearch = blogger.name.toLowerCase().includes(searchTerm.toLowerCase()) || blogger.description.toLowerCase().includes(searchTerm.toLowerCase())
		return matchesCategory && matchesSearch
	})

	return (
		<PageShell width='wide' className='x-page'>
			<div className='x-toolbar glass-2 mb-8'>
				<div className='x-toolbar__search'>
					<input type='text' placeholder='搜索博主...' aria-label='搜索博主' value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
				</div>

				<div className='x-toolbar__tags'>
					<button type='button' className='ink-chip x-tag-btn' data-active={selectedCategory === 'recent'} onClick={() => setSelectedCategory('recent')}>
						近期更新
					</button>
					<button
						type='button'
						className='ink-chip x-tag-btn'
						data-active={selectedCategory === 'disconnected'}
						onClick={() => setSelectedCategory('disconnected')}>
						长期失联
					</button>
				</div>
			</div>

			<ul className='x-card-grid grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3'>
				{filteredBloggers.map(blogger => (
					<li key={blogger.url}>
						<BloggerCard blogger={blogger} isEditMode={isEditMode} onUpdate={onUpdate} onDelete={() => onDelete?.(blogger)} />
					</li>
				))}
			</ul>

			{filteredBloggers.length === 0 && <StateView kind='empty' className='mt-12' title='没有找到相关博主' hint='换个关键词或分类试试。' />}
		</PageShell>
	)
}
