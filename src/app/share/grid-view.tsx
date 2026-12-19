'use client'

import { useState, type ReactNode } from 'react'
import { type LogoItem } from './components/logo-upload-dialog'
import { ShareCard, type Share } from './components/share-card'
import { Button } from '@/components/ui/button'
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

			<div className='mb-8 space-y-4'>
				<input
					type='text'
					placeholder='搜索资源...'
					aria-label='搜索友链'
					value={searchTerm}
					onChange={e => setSearchTerm(e.target.value)}
					className='bg-bg/60 focus:border-brand/50 w-full max-w-md rounded-xl border px-3.5 py-2.5 text-[12.5px] transition-colors outline-none'
				/>

				<div className='flex flex-wrap justify-start gap-2'>
					<Button variant={selectedTag === 'all' ? 'primary' : 'ghost'} size='sm' onClick={() => setSelectedTag('all')}>
						全部
					</Button>
					{allTags.map(tag => (
						<Button key={tag} variant={selectedTag === tag ? 'primary' : 'ghost'} size='sm' onClick={() => setSelectedTag(tag)}>
							{tag}
						</Button>
					))}
				</div>
			</div>

			<div className='grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3'>
				{filteredShares.map(share => (
					<ShareCard key={share.url} share={share} isEditMode={isEditMode} onUpdate={onUpdate} onDelete={() => onDelete?.(share)} />
				))}
			</div>

			{filteredShares.length === 0 && <StateView kind='empty' title='没有找到相关资源' hint='换个关键词或分类试试。' />}
		</PageShell>
	)
}
