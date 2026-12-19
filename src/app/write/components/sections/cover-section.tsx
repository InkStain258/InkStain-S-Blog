'use client'

import { useRef } from 'react'
import { motion } from 'motion/react'
import { toast } from 'sonner'
import { useWriteStore } from '../../stores/write-store'

type CoverSectionProps = {
	delay?: number
}

export function CoverSection({ delay = 0 }: CoverSectionProps) {
	const { images, setCover, cover, addFiles } = useWriteStore()
	const fileInputRef = useRef<HTMLInputElement>(null)

	const coverPreviewUrl = cover ? (cover.type === 'url' ? cover.url : cover.previewUrl) : null

	const handleCoverDrop = async (event: React.DragEvent<HTMLDivElement>) => {
		event.preventDefault()

		// 处理从图片列表中拖入的情况
		const markdown = event.dataTransfer.getData('text/markdown') || event.dataTransfer.getData('text/plain') || ''
		const match = /!\[\]\(([^)]+)\)/.exec(markdown.trim())
		if (match) {
			const target = match[1]
			let foundImage

			if (target.startsWith('local-image:')) {
				const id = target.replace(/^local-image:/, '')
				foundImage = images.find(item => item.id === id)
			} else {
				foundImage = images.find(item => item.type === 'url' && item.url === target)
			}

			if (foundImage) {
				setCover(foundImage)
				toast.success('已设置封面')
				return
			}
		}

		// 处理直接拖入文件的情况
		const files = event.dataTransfer.files
		if (files && files.length > 0) {
			const imageFiles = Array.from(files).filter(file => file.type.startsWith('image/'))
			if (imageFiles.length === 0) {
				toast.error('请拖入图片文件')
				return
			}

			const resultImages = await addFiles(imageFiles as unknown as FileList)
			if (resultImages && resultImages.length > 0) {
				setCover(resultImages[0])
				toast.success('已设置封面')
			}
		}
	}

	const handleClickUpload = () => {
		fileInputRef.current?.click()
	}

	const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
		const files = event.target.files
		if (!files || files.length === 0) return

		const resultImages = await addFiles(files)
		if (resultImages && resultImages.length > 0) {
			setCover(resultImages[0])
			toast.success('已设置封面')
		}

		event.target.value = ''
	}

	return (
		<motion.section initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay }} className='x-write-panel'>
			<div className='x-panel-head'>
				<h2 className='x-panel-title'>封面</h2>
				<span className='x-panel-count'>拖入或点击</span>
			</div>

			<input ref={fileInputRef} type='file' aria-label='选择文件' accept='image/*' className='hidden' onChange={handleFileChange} />
			<div className='x-cover-stage' onDragOver={event => event.preventDefault()} onDrop={handleCoverDrop}>
				{!!coverPreviewUrl ? (
					<img src={coverPreviewUrl} alt='封面预览' />
				) : (
					<button type='button' className='x-cover-placeholder' onClick={handleClickUpload}>
						上传封面
					</button>
				)}
			</div>
		</motion.section>
	)
}
