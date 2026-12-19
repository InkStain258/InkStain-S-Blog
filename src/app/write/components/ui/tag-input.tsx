import { useState } from 'react'

type TagInputProps = {
	tags: string[]
	onChange: (tags: string[]) => void
}

export function TagInput({ tags, onChange }: TagInputProps) {
	const [tagInput, setTagInput] = useState('')

	const addTag = () => {
		const tag = tagInput.trim()
		if (tag && !tags.includes(tag)) {
			onChange([...tags, tag])
			setTagInput('')
		}
	}

	const removeTag = (index: number) => {
		onChange(tags.filter((_, currentIndex) => currentIndex !== index))
	}

	return (
		<div className='ink-field w-full p-3'>
			{tags.length > 0 && (
				<div className='mb-2.5 flex flex-wrap gap-1.5'>
					{tags.map((tag, index) => (
						<span key={tag} className='ink-chip'>
							<span className='opacity-70'>#</span>
							{tag}
							<button type='button' aria-label={`删除标签 ${tag}`} className='opacity-70 transition-opacity hover:opacity-100' onClick={() => removeTag(index)}>
								×
							</button>
						</span>
					))}
				</div>
			)}
			<input
				type='text'
				placeholder='添加标签（按回车）'
				className='w-full border-0 bg-transparent text-sm outline-none'
				value={tagInput}
				onChange={event => setTagInput(event.target.value)}
				onKeyDown={event => {
					if (event.key === 'Enter') {
						event.preventDefault()
						addTag()
					}
				}}
			/>
		</div>
	)
}
