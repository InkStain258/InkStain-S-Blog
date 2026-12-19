import { motion } from 'motion/react'
import { BlogPreview } from '@/components/blog-preview'
import { useWriteData } from '../hooks/use-write-data'
import type { PublishForm } from '../types'

type WritePreviewProps = {
	form: PublishForm
	coverPreviewUrl: string | null
	onClose: () => void
	slug?: string
}

export function WritePreview({ form, coverPreviewUrl, onClose, slug }: WritePreviewProps) {
	const previewData = useWriteData()

	return (
		<div className='x-preview-shell' onClick={event => event.stopPropagation()}>
			<div className='x-preview-topbar'>
				<motion.button
					initial={{ opacity: 0, scale: 0.9 }}
					animate={{ opacity: 1, scale: 1 }}
					whileHover={{ scale: 1.05 }}
					whileTap={{ scale: 0.95 }}
					className='ink-btn ink-btn--sm ink-btn--glass'
					onClick={onClose}>
					关闭预览
				</motion.button>
			</div>

			<article className='x-preview-sheet'>
				<header className='x-preview-hero'>
					<div className='x-preview-hero__meta'>
						<span className='ink-kicker'>Ink Preview</span>
						<span className='ink-chip'>{previewData.date}</span>
						{form.tags.slice(0, 3).map(tag => (
							<span key={tag} className='ink-chip'>
								#{tag}
							</span>
						))}
					</div>
					<h1 className='x-preview-hero__title'>{previewData.title}</h1>
					{form.summary && <p className='x-preview-hero__summary'>{form.summary}</p>}
				</header>

				<div className='x-preview-body'>
					<BlogPreview
						markdown={previewData.markdown}
						title={previewData.title}
						tags={form.tags}
						date={previewData.date}
						summary={form.summary}
						cover={coverPreviewUrl || undefined}
						slug={slug}
					/>
				</div>
			</article>
		</div>
	)
}
