import { motion } from 'motion/react'
import { useWriteStore } from '../../stores/write-store'
import { TagInput } from '../ui/tag-input'
import { useCategories } from '@/hooks/use-categories'
import { useConfigStore } from '@/app/(home)/stores/config-store'
import { Select } from '@/components/select'

type MetaSectionProps = {
	delay?: number
}

export function MetaSection({ delay = 0 }: MetaSectionProps) {
	const { form, updateForm } = useWriteStore()
	const { categories } = useCategories()
	const { siteContent } = useConfigStore()
	const enableCategories = siteContent.enableCategories ?? false

	const categoryOptions = [{ value: '', label: '未分类' }, ...categories.map(category => ({ value: category, label: category }))]

	return (
		<motion.section initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay }} className='x-write-panel'>
			<div className='x-panel-head'>
				<h2 className='x-panel-title'>元信息</h2>
			</div>

			<div className='mt-3 space-y-3'>
				<textarea
					placeholder='为这篇文章写一段简短摘要'
					rows={2}
					className='ink-field w-full resize-none p-3 text-sm'
					value={form.summary}
					onChange={event => updateForm({ summary: event.target.value })}
				/>

				<TagInput tags={form.tags} onChange={tags => updateForm({ tags })} />

				{enableCategories && <Select value={form.category || ''} onChange={value => updateForm({ category: value })} options={categoryOptions} />}

				<input
					type='datetime-local'
					placeholder='日期'
					className='ink-field w-full px-3 py-2 text-sm'
					value={form.date}
					onChange={event => updateForm({ date: event.target.value })}
				/>

				<label className='x-switch' htmlFor='hidden-check'>
					<input type='checkbox' id='hidden-check' checked={form.hidden || false} onChange={event => updateForm({ hidden: event.target.checked })} />
					<span aria-hidden className='x-switch-track' />
					<span className='x-switch-label'>隐藏此文章（仅管理员可见）</span>
				</label>
			</div>
		</motion.section>
	)
}
