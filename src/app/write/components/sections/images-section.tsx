'use client'

import { useRef, useState } from 'react'
import { motion } from 'motion/react'
import { Copy, Trash2, Link2 } from 'lucide-react'
import { toast } from 'sonner'
import { useWriteStore } from '../../stores/write-store'
import { formatBytes } from '@/lib/image-compress'

type ImagesSectionProps = {
	delay?: number
}

export function ImagesSection({ delay = 0 }: ImagesSectionProps) {
	const { images, cover, addUrlImage, addFiles, deleteImage } = useWriteStore()
	const [urlInput, setUrlInput] = useState('')
	const [busy, setBusy] = useState(false)
	const fileInputRef = useRef<HTMLInputElement>(null)

	const coverId = cover?.id ?? null
	const fileImages = images.filter(image => image.type === 'file')
	const totalBytes = fileImages.reduce((sum, image) => sum + (image.type === 'file' ? image.file.size : 0), 0)

	const handleAddFiles = async (files: FileList | File[]) => {
		setBusy(true)
		try {
			const added = await addFiles(files)
			if (added.length) {
				const bytes = added.reduce((sum, image) => sum + (image.type === 'file' ? image.file.size : 0), 0)
				toast.success(`已添加 ${added.length} 张，压缩后 ${formatBytes(bytes)}`)
			}
		} finally {
			setBusy(false)
		}
	}

	const copyMarkdown = async (markdown: string) => {
		try {
			await navigator.clipboard.writeText(markdown)
			toast.success('已复制 Markdown')
		} catch {
			toast.error('复制失败，请手动选择')
		}
	}

	const addUrl = () => {
		const url = urlInput.trim()
		if (!url) return
		addUrlImage(url)
		setUrlInput('')
	}

	return (
		<motion.section initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay }} className='x-write-panel'>
			<div className='x-panel-head'>
				<h2 className='x-panel-title'>图片管理</h2>
				{fileImages.length > 0 && <span className='x-panel-count'>共 {formatBytes(totalBytes)}</span>}
			</div>

			<div className='x-media-form'>
				<input
					type='text'
					placeholder='粘贴图片链接 https://...'
					className='ink-field'
					value={urlInput}
					onChange={event => setUrlInput(event.target.value)}
					onKeyDown={event => {
						if (event.key === 'Enter') addUrl()
					}}
				/>
				<button type='button' className='ink-btn ink-btn--sm ink-btn--glass' onClick={addUrl}>
					<Link2 className='h-3.5 w-3.5' />
					添加
				</button>
			</div>

			<input
				ref={fileInputRef}
				type='file'
				aria-label='选择文件'
				accept='image/*'
				multiple
				className='hidden'
				onChange={event => {
					const files = event.target.files
					if (files && files.length > 0) handleAddFiles(files)
					if (event.currentTarget) event.currentTarget.value = ''
				}}
			/>

			<div className='x-thumb-grid'>
				<div
					role='button'
					tabIndex={0}
					aria-label='上传图片'
					className={`x-thumb-slot x-thumb-slot--upload ${busy ? 'is-busy' : ''}`}
					onClick={() => !busy && fileInputRef.current?.click()}
					onKeyDown={event => {
						if (event.key === 'Enter' || event.key === ' ') {
							event.preventDefault()
							if (!busy) fileInputRef.current?.click()
						}
					}}
					onDragOver={event => event.preventDefault()}
					onDrop={event => {
						event.preventDefault()
						const files = event.dataTransfer.files
						if (files && files.length) handleAddFiles(files)
					}}>
					{busy ? <span className='text-[10px]'>压缩中…</span> : <span className='text-2xl leading-none'>+</span>}
				</div>

				{images.map(item => {
					const isUrl = item.type === 'url'
					const source = isUrl ? item.url : item.previewUrl
					const markdown = isUrl ? `![](${item.url})` : `![](local-image:${item.id})`
					const isCover = coverId === item.id
					const size = item.type === 'file' ? item.file.size : 0

					return (
						<div key={item.id} className={`x-thumb-slot ${isCover ? 'x-thumb-slot--cover' : ''}`}>
							<img
								src={source}
								alt='文章图片'
								draggable
								onDragStart={event => {
									event.dataTransfer.setData('text/plain', markdown)
									event.dataTransfer.setData('text/markdown', markdown)
								}}
								onClick={() => copyMarkdown(markdown)}
								title='单击复制 Markdown，或拖入编辑器'
							/>

							{isCover && <span className='x-thumb-seal'>封面</span>}
							{size > 0 && <span className='x-thumb-size'>{formatBytes(size)}</span>}

							<div className='x-thumb-actions'>
								<button type='button' title='复制 Markdown' className='x-thumb-action' onClick={() => copyMarkdown(markdown)}>
									<Copy className='h-3 w-3' />
								</button>
								<button type='button' title='删除' className='x-thumb-action x-thumb-action--danger' onClick={() => deleteImage(item.id)}>
									<Trash2 className='h-3 w-3' />
								</button>
							</div>
						</div>
					)
				})}
			</div>

			<p className='text-secondary mt-3 text-[10px] leading-relaxed opacity-70'>拖入图片自动压缩为 WebP；单击缩略图或拖到编辑器即可插入。</p>
		</motion.section>
	)
}
