import { useWriteStore } from '../stores/write-store'
import { useEffect, useMemo, useRef, useState } from 'react'
import { runMdAction, type MdAction } from '@/lib/md-insert'
import type { MdTemplate } from '@/lib/md-templates'
import { DRAFT_KEY } from '@/lib/draft'
import { EditorToolbar } from './editor-toolbar'

export function WriteEditor() {
	const { form, updateForm, images, addFiles } = useWriteStore()
	const textareaRef = useRef<HTMLTextAreaElement>(null)
	const [savedAt, setSavedAt] = useState<string | null>(null)
	const [dragging, setDragging] = useState(false)

	/** 统一的写回入口：更新文本并在下一帧恢复选区 */
	const apply = (next: string, selStart: number, selEnd: number) => {
		const textarea = textareaRef.current
		updateForm({ md: next })
		if (!textarea) return
		requestAnimationFrame(() => {
			textarea.focus()
			textarea.setSelectionRange(selStart, selEnd)
		})
	}

	const handleAction = (action: MdAction) => {
		const textarea = textareaRef.current
		if (!textarea) return
		runMdAction(action, textarea, apply)
	}

	const handleTemplate = (template: MdTemplate) => {
		const textarea = textareaRef.current
		const current = form.md || ''
		const prefix = current && !current.endsWith('\n\n') ? (current.endsWith('\n') ? '\n' : '\n\n') : ''
		const next = current + prefix + template.body
		updateForm({ md: next })
		requestAnimationFrame(() => {
			textarea?.focus()
			textarea?.setSelectionRange(next.length, next.length)
		})
	}

	// 字数统计（去掉代码块与标记符）
	const words = useMemo(() => {
		const plain = (form.md || '')
			.replace(/```[\s\S]*?```/g, '')
			.replace(/!\[[^\]]*\]\([^)]*\)/g, '')
			.replace(/[#>*_`~\-\[\]()]/g, '')
			.replace(/\s/g, '')
		return plain.length
	}, [form.md])

	// 草稿自动保存
	useEffect(() => {
		if (!form.md && !form.title) return
		const timer = setTimeout(() => {
			try {
				localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...form, _savedAt: Date.now() }))
				const now = new Date()
				setSavedAt(`${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`)
			} catch {
				/* 隐私模式下忽略 */
			}
		}, 1200)
		return () => clearTimeout(timer)
	}, [form])

	const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
		const textarea = textareaRef.current
		if (!textarea) return

		if (event.ctrlKey || event.metaKey) {
			if (event.key === 'b') {
				event.preventDefault()
				runMdAction('bold', textarea, apply)
				return
			}
			if (event.key === 'i') {
				event.preventDefault()
				runMdAction('italic', textarea, apply)
				return
			}
			if (event.key === 'k') {
				event.preventDefault()
				runMdAction('link', textarea, apply)
				return
			}
			if (event.key === 's') {
				event.preventDefault()
				return
			}
		}

		// Tab / Shift+Tab 缩进
		if (event.key === 'Tab') {
			event.preventDefault()
			const { selectionStart, selectionEnd, value } = textarea
			if (!event.shiftKey) {
				apply(value.slice(0, selectionStart) + '\t' + value.slice(selectionEnd), selectionStart + 1, selectionStart + 1)
			} else {
				const lineStart = value.lastIndexOf('\n', selectionStart - 1) + 1
				if (value.startsWith('\t', lineStart)) {
					apply(value.slice(0, lineStart) + value.slice(lineStart + 1), Math.max(lineStart, selectionStart - 1), Math.max(lineStart, selectionEnd - 1))
				}
			}
			return
		}

		// Enter 自动延续列表
		if (event.key === 'Enter' && !event.shiftKey) {
			const { selectionStart, value } = textarea
			const lineStart = value.lastIndexOf('\n', selectionStart - 1) + 1
			const line = value.slice(lineStart, selectionStart)
			const marker = line.match(/^(\s*)(- \[[ xX]\] |[-*+] |\d+\. )/)
			if (marker) {
				const [, indent, token] = marker
				// 空列表项回车则结束列表
				if (line.trim() === token.trim()) {
					event.preventDefault()
					apply(value.slice(0, lineStart) + '\n' + value.slice(selectionStart), lineStart + 1, lineStart + 1)
					return
				}
				event.preventDefault()
				const nextMarker = /^\d+\. $/.test(token) ? `${parseInt(token) + 1}. ` : token
				const insert = `\n${indent}${nextMarker}`
				apply(value.slice(0, selectionStart) + insert + value.slice(selectionStart), selectionStart + insert.length, selectionStart + insert.length)
			}
		}
	}

	const handlePaste = async (event: React.ClipboardEvent<HTMLTextAreaElement>) => {
		const items = event.clipboardData.items
		if (!items) return

		const imageFiles: File[] = []
		for (let index = 0; index < items.length; index++) {
			const item = items[index]
			if (item.type.startsWith('image/')) {
				const file = item.getAsFile()
				if (file) imageFiles.push(file)
			}
		}

		if (imageFiles.length > 0) {
			event.preventDefault()
			await insertImages(imageFiles)
		}
	}

	const insertImages = async (files: File[]) => {
		const textarea = textareaRef.current
		const resultImages = await addFiles(files).catch(() => [])
		if (!resultImages?.length || !textarea) return
		const markdowns = resultImages.map(item => (item.type === 'url' ? `![](${item.url})` : `![](local-image:${item.id})`)).join('\n')
		const { selectionStart, selectionEnd, value } = textarea
		const prefix = value && !value.endsWith('\n') ? '\n' : ''
		const text = prefix + markdowns + '\n'
		apply(value.slice(0, selectionStart) + text + value.slice(selectionEnd), selectionStart + text.length, selectionStart + text.length)
	}

	const handleDrop = async (event: React.DragEvent<HTMLTextAreaElement>) => {
		const files = Array.from(event.dataTransfer.files || []).filter(file => file.type.startsWith('image/'))
		if (!files.length) return
		event.preventDefault()
		setDragging(false)
		await insertImages(files)
	}

	return (
		<section className='x-paper'>
			<div className='x-title-grid p-5'>
				<input type='text' placeholder='标题' className='x-title-field' value={form.title} onChange={event => updateForm({ title: event.target.value })} />
				<input
					type='text'
					placeholder='slug（xx-xx）'
					className='x-slug-field'
					value={form.slug}
					onChange={event => updateForm({ slug: event.target.value })}
				/>
			</div>

			<div className='x-paper-head'>
				<EditorToolbar onAction={handleAction} onTemplate={handleTemplate} words={words} savedAt={savedAt} />
			</div>

			<div className='x-paper-body'>
				<textarea
					ref={textareaRef}
					placeholder='Markdown 内容'
					className={`x-editor-textarea ${dragging ? 'is-dragging' : ''}`}
					value={form.md}
					onChange={event => updateForm({ md: event.target.value })}
					onKeyDown={handleKeyDown}
					onPaste={handlePaste}
					onDragOver={event => {
						if (Array.from(event.dataTransfer.items || []).some(item => item.kind === 'file')) {
							event.preventDefault()
							setDragging(true)
						}
					}}
					onDragLeave={() => setDragging(false)}
					onDrop={handleDrop}
				/>

				{dragging && <div className='x-editor-drop'>松开即可插入图片</div>}
			</div>
		</section>
	)
}
