'use client'

import { AlertTriangle } from 'lucide-react'
import { DialogModal } from '@/components/dialog-modal'
import { Button } from '@/components/ui/button'

export function ConfirmDialog({
	open,
	title,
	description,
	confirmLabel = '确认',
	cancelLabel = '取消',
	destructive = false,
	loading = false,
	onConfirm,
	onClose
}: {
	open: boolean
	title: string
	description?: string
	confirmLabel?: string
	cancelLabel?: string
	destructive?: boolean
	loading?: boolean
	onConfirm: () => void | Promise<void>
	onClose: () => void
}) {
	return (
		<DialogModal
			open={open}
			onClose={() => {
				if (!loading) onClose()
			}}
			disableCloseOnOverlay={loading}
			closeOnEsc={!loading}
			className='glass-overlay w-[420px] max-w-[92vw] rounded-2xl p-6'>
			<div className='flex items-start gap-3'>
				<span className='grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-red-500/10 text-red-500'>
					<AlertTriangle className='h-4.5 w-4.5' />
				</span>
				<div className='min-w-0'>
					<h2 className='text-base font-medium'>{title}</h2>
					{description && <p className='text-secondary mt-2 text-[12.5px] leading-relaxed'>{description}</p>}
				</div>
			</div>
			<div className='mt-6 flex justify-end gap-2'>
				<Button variant='ghost' onClick={onClose} disabled={loading}>
					{cancelLabel}
				</Button>
				<Button variant={destructive ? 'danger' : 'primary'} onClick={onConfirm} disabled={loading}>
					{loading ? '处理中…' : confirmLabel}
				</Button>
			</div>
		</DialogModal>
	)
}
