'use client'

import { useState, type ReactNode } from 'react'
import { type LogoItem } from './components/logo-upload-dialog'
import { ShareCard, type Share } from './components/share-card'
import { PageHeader, PageShell } from '@/components/ui/page-shell'
import { StateView } from '@/components/ui/state-view'
import { Loader2 } from 'lucide-react'

interface GridViewProps {
	shares: Share[]
	isEditMode?: boolean
	onUpdate?: (share: Share, oldShare: Share, logoItem?: LogoItem) => void
	onDelete?: (share: Share) => void
	headerAction?: ReactNode
}

export default function GridView({ shares, isEditMode = false, onUpdate, onDelete, headerAction }: GridViewProps) {
	const [searchTerm, setSearchTerm] = useState('')
	const [selectedTag, setSelectedTag] = useState<string>('all')

	const allTags = Array.from(new Set(shares.flatMap(share => share.tags)))

	const filteredShares = shares.filter(share => {
		const matchesSearch = share.name.toLowerCase().includes(searchTerm.toLowerCase()) || share.description.toLowerCase().includes(searchTerm.toLowerCase())
		const matchesTag = selectedTag === 'all' || share.tags.includes(selectedTag)
		return matchesSearch && matchesTag
	})

	return (
		<PageShell width='standard'>
			<PageHeader eyebrow='Links' title='友链' description='大家走个面儿，多看看这些，比我的垃圾更有趣' count={`${shares.length} 个`} actions={headerAction} />

			<div className='x-toolbar glass-2 mb-8'>
				<div className='x-toolbar__search'>
					<input type='text' placeholder='搜索资源...' aria-label='搜索友链' value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
				</div>

				<div className='x-toolbar__tags'>
					<button type='button' className='ink-chip x-tag-btn' data-active={selectedTag === 'all'} onClick={() => setSelectedTag('all')}>
						全部
					</button>
					{allTags.map(tag => (
						<button key={tag} type='button' className='ink-chip x-tag-btn' data-active={selectedTag === tag} onClick={() => setSelectedTag(tag)}>
							{tag}
						</button>
					))}
				</div>
			</div>

			<ul className='x-card-grid grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3'>
				{filteredShares.map(share => (
					<li key={share.url}>
						<ShareCard share={share} isEditMode={isEditMode} onUpdate={onUpdate} onDelete={() => onDelete?.(share)} />
					</li>
				))}
			</ul>

			{filteredShares.length === 0 && <StateView kind='empty' title='没有找到相关资源' hint='换个关键词或分类试试。' />}
		</PageShell>
	)
}
