import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'
import { useWriteStore } from '../stores/write-store'
import { usePreviewStore } from '../stores/preview-store'
import { usePublish } from '../hooks/use-publish'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'

type ActionDialog = 'cancel' | 'delete' | null

export function WriteActions() {
	const { loading, mode, form, originalSlug, updateForm, images } = useWriteStore()
	const { openPreview } = usePreviewStore()
	const { isAuth, onChoosePrivateKey, onPublish, onDelete } = usePublish()
	const [dialog, setDialog] = useState<ActionDialog>(null)
	const keyInputRef = useRef<HTMLInputElement>(null)
	const mdInputRef = useRef<HTMLInputElement>(null)
	const router = useRouter()

	/** 发布前检查，避免推送出错后才在 Vercel 上看到问题 */
	const validate = () => {
		if (!form.title.trim()) {
			toast.error('请先填写标题')
			return false
		}
		const slug = form.slug.trim()
		if (!slug) {
			toast.error('请填写 slug（建议格式 xx-xx）')
			return false
		}
		if (/\s/.test(slug)) {
			toast.error('slug 不能包含空格，请用短横线连接')
			return false
		}
		if (!/^[\w-]+$/.test(slug)) {
			toast.error('slug 只能包含字母、数字、下划线或短横线')
			return false
		}
		if (!form.md.trim()) {
			toast.error('正文还是空的')
			return false
		}

		const referenced = Array.from(form.md.matchAll(/local-image:([\w-]+)/g)).map(match => match[1])
		if (referenced.length) {
			const valid = new Set(images.filter(image => image.type === 'file').map(image => image.id))
			const missing = referenced.filter(id => !valid.has(id))
			if (missing.length) {
				toast.error(`有 ${missing.length} 张图片已被删除，请先清理正文中的引用`)
				return false
			}
		}

		return true
	}

	const handleImportOrPublish = () => {
		if (!isAuth) {
			keyInputRef.current?.click()
			return
		}
		if (validate()) onPublish()
	}

	const handleCancel = () => {
		setDialog(null)
		if (mode === 'edit' && originalSlug) {
			router.push(`/blog/${originalSlug}`)
		} else {
			router.push('/')
		}
	}

	const buttonText = isAuth ? (mode === 'edit' ? '更新' : '发布') : '导入密钥'

	const handleDelete = () => {
		if (!isAuth) {
			toast.info('请先导入密钥')
			return
		}
		setDialog('delete')
	}

	const handleImportMarkdown = () => {
		mdInputRef.current?.click()
	}

	const handleMarkdownFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
		const file = event.target.files?.[0]
		if (!file) return

		try {
			const text = await file.text()
			updateForm({ md: text })
			toast.success('已导入 Markdown 文件')
		} catch {
			toast.error('导入失败，请重试')
		} finally {
			if (event.currentTarget) event.currentTarget.value = ''
		}
	}

	return (
		<>
			<input
				ref={keyInputRef}
				type='file'
				aria-label='选择文件'
				accept='.pem'
				className='hidden'
				onChange={async event => {
					const file = event.target.files?.[0]
					if (file) await onChoosePrivateKey(file)
					if (event.currentTarget) event.currentTarget.value = ''
				}}
			/>
			<input ref={mdInputRef} type='file' accept='.md' className='hidden' onChange={handleMarkdownFileChange} />

			<div className='x-action-dock'>
				<ul className='x-action-list'>
					{mode === 'edit' && (
						<>
							<li className='x-action-mode'>编辑模式</li>
							<li>
								<button type='button' className='ink-btn ink-btn--sm ink-btn--danger' disabled={loading} onClick={handleDelete}>
									删除
								</button>
							</li>
							<li>
								<button type='button' className='ink-btn ink-btn--sm ink-btn--ghost' onClick={() => setDialog('cancel')}>
									取消
								</button>
							</li>
						</>
					)}

					<li>
						<button type='button' className='ink-btn ink-btn--sm ink-btn--glass' disabled={loading} onClick={handleImportMarkdown}>
							导入 MD
						</button>
					</li>
					<li>
						<button type='button' className='ink-btn ink-btn--sm ink-btn--glass' disabled={loading} onClick={openPreview}>
							预览
						</button>
					</li>
					<li>
						<button type='button' className='ink-btn ink-btn--sm ink-btn--primary' disabled={loading} onClick={handleImportOrPublish}>
							{buttonText}
						</button>
					</li>
				</ul>
			</div>

			<ConfirmDialog
				open={dialog === 'cancel'}
				title='放弃本次修改？'
				description='离开后未发布的内容不会被保留。'
				confirmLabel='放弃修改'
				onConfirm={handleCancel}
				onClose={() => setDialog(null)}
			/>
			<ConfirmDialog
				open={dialog === 'delete'}
				title={form?.title ? `删除《${form.title}》？` : '删除当前文章？'}
				description='该操作不可恢复。'
				confirmLabel='删除'
				destructive
				loading={loading}
				onConfirm={onDelete}
				onClose={() => setDialog(null)}
			/>
		</>
	)
}
