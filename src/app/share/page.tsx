'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { toast } from 'sonner'
import GridView from './grid-view'
import CreateDialog from './components/create-dialog'
import { pushShares } from './services/push-shares'
import { useAuthStore } from '@/hooks/use-auth'
import { useConfigStore } from '@/app/(home)/stores/config-store'
import initialList from './list.json'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { RetryButton } from '@/components/ui/state-view'
import { playSound } from '@/lib/sound-effects'
import type { Share } from './components/share-card'
import type { LogoItem } from './components/logo-upload-dialog'

// Load from GitHub raw via nginx proxy on CF Tunnel
const LIST_URL = 'https://raw.githubusercontent.com/InkStain258/InkStain-S-Blog/main/src/app/share/list.json'

export default function Page() {
	const [shares, setShares] = useState<Share[]>([])
	const [loadedShares, setLoadedShares] = useState<Share[]>([])
	const [originalShares, setOriginalShares] = useState<Share[]>([])
	const [isEditMode, setIsEditMode] = useState(false)
	const [isSaving, setIsSaving] = useState(false)
	const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
	const [isLoading, setIsLoading] = useState(true)
	const [loadError, setLoadError] = useState(false)
	const [editingShare, setEditingShare] = useState<Share | null>(null)
	const [pendingDelete, setPendingDelete] = useState<Share | null>(null)
	const [logoItems, setLogoItems] = useState<Map<string, LogoItem>>(new Map())
	const keyInputRef = useRef<HTMLInputElement>(null)

	const { isAuth, setPrivateKey } = useAuthStore()
	const { siteContent } = useConfigStore()
	const hideEditButton = siteContent.hideEditButton ?? false

	const loadShares = useCallback(async () => {
		setIsLoading(true)
		try {
			const res = await fetch(LIST_URL)
			if (!res.ok) throw new Error()
			const data = await res.json()
			const nextShares = Array.isArray(data) ? data : []
			setShares(nextShares)
			setLoadedShares(nextShares)
			setOriginalShares(nextShares)
			setLoadError(false)
		} catch {
			setShares(initialList)
			setLoadedShares(initialList)
			setOriginalShares(initialList)
			setLoadError(true)
		} finally {
			setIsLoading(false)
		}
	}, [])

	useEffect(() => {
		loadShares()
	}, [loadShares])

	const handleUpdate = (u: Share, o: Share, l?: LogoItem) => {
		setShares(p => p.map(s => (s.url === o.url ? u : s)))
		if (l)
			setLogoItems(p => {
				const n = new Map(p)
				n.set(u.url, l)
				return n
			})
	}

	const handleSaveShare = (u: Share) => {
		if (editingShare) setShares(p => p.map(s => (s.url === editingShare.url ? u : s)))
		else setShares(p => [...p, u])
	}
	const handleDelete = (s: Share) => {
		setPendingDelete(s)
	}
	const handleChoosePrivateKey = async (f: File) => {
		try {
			setPrivateKey(await f.text())
			await handleSave()
		} catch {
			toast.error('密钥文件错误')
		}
	}
	const handleSaveClick = () => {
		if (!isAuth) keyInputRef.current?.click()
		else handleSave()
	}
	const handleSave = async () => {
		setIsSaving(true)
		try {
			await pushShares({ shares, logoItems })
			setOriginalShares(shares)
			setLogoItems(new Map())
			setIsEditMode(false)
			toast.success('保存成功！')
			playSound('success')
		} catch (e: any) {
			toast.error('保存失败: ' + (e?.message || '未知错误'))
			playSound('error')
		} finally {
			setIsSaving(false)
		}
	}
	const handleCancel = () => {
		setShares(originalShares)
		setLogoItems(new Map())
		setIsEditMode(false)
	}
	const buttonText = isAuth ? '保存' : '导入密钥'

	useEffect(() => {
		const h = (e: KeyboardEvent) => {
			if (!isEditMode && (e.ctrlKey || e.metaKey) && e.key === ',') {
				e.preventDefault()
				setIsEditMode(true)
			}
		}
		window.addEventListener('keydown', h)
		return () => window.removeEventListener('keydown', h)
	}, [isEditMode])

	return (
		<>
			<input
				ref={keyInputRef}
				type='file'
				aria-label='选择文件'
				accept='.pem'
				className='hidden'
				onChange={async e => {
					const f = e.target.files?.[0]
					if (f) await handleChoosePrivateKey(f)
					if (e.currentTarget) e.currentTarget.value = ''
				}}
			/>
			{isLoading ? (
				<StateLoading />
			) : (
				<GridView
					shares={shares}
					isEditMode={isEditMode}
					onUpdate={handleUpdate}
					onDelete={handleDelete}
					headerAction={
						!isEditMode && !hideEditButton ? (
							<Button variant='secondary' onClick={() => setIsEditMode(true)}>
								编辑
							</Button>
						) : undefined
					}
				/>
			)}
			{isEditMode && (
				<div className='bg-card border-backdrop elev-3 fixed inset-x-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-50 flex flex-wrap items-center justify-center gap-2 rounded-2xl border p-3 backdrop-blur-md sm:inset-x-auto sm:right-6 sm:bottom-4'>
					<Button variant='ghost' onClick={handleCancel} disabled={isSaving}>
						取消
					</Button>
					<Button
						variant='secondary'
						onClick={() => {
							setEditingShare(null)
							setIsCreateDialogOpen(true)
						}}>
						添加
					</Button>
					<Button variant='primary' onClick={handleSaveClick} disabled={isSaving}>
						{isSaving ? '保存中...' : buttonText}
					</Button>
				</div>
			)}
			{loadError && !isEditMode && (
				<div
					role='alert'
					className='bg-card border-backdrop elev-2 fixed inset-x-4 bottom-4 z-40 flex items-center justify-between gap-3 rounded-xl border px-3 py-2 text-[11.5px] sm:right-auto sm:left-6 sm:max-w-[320px]'>
					<span className='text-secondary'>友链列表拉取失败，已使用本地备份。</span>
					<RetryButton onRetry={() => void loadShares()} loading={isLoading} />
				</div>
			)}
			{isSaving && (
				<div aria-live='polite' className='sr-only'>
					保存中
				</div>
			)}
			<ConfirmDialog
				open={!!pendingDelete}
				title='删除友链？'
				description={pendingDelete?.name}
				confirmLabel='删除'
				destructive
				onConfirm={() => {
					if (!pendingDelete) return
					setShares(prev => prev.filter(item => item.url !== pendingDelete.url))
					setPendingDelete(null)
				}}
				onClose={() => setPendingDelete(null)}
			/>
			{isCreateDialogOpen && <CreateDialog share={editingShare} onClose={() => setIsCreateDialogOpen(false)} onSave={handleSaveShare} />}
		</>
	)
}

function StateLoading() {
	return (
		<div className='flex min-h-[70vh] items-center justify-center'>
			<div role='status' className='text-secondary flex items-center gap-2 text-sm'>
				<span className='h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent' />
				加载友链数据…
			</div>
		</div>
	)
}
