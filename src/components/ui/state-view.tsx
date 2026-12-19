'use client'

import type { ReactNode } from 'react'
import { AlertTriangle, Inbox, Loader2, RotateCcw } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button, ButtonLink } from '@/components/ui/button'

type StateKind = 'loading' | 'error' | 'empty'

const iconMap = {
	loading: Loader2,
	error: AlertTriangle,
	empty: Inbox
} as const

export function StateView({
	kind = 'empty',
	title,
	hint,
	action,
	href,
	onAction,
	dense = false,
	className
}: {
	kind?: StateKind
	title: string
	hint?: ReactNode
	action?: string
	href?: string
	onAction?: () => void
	dense?: boolean
	className?: string
}) {
	const Icon = iconMap[kind]
	const actionNode = action ? (
		href ? (
			<ButtonLink href={href} size='sm'>
				{action}
			</ButtonLink>
		) : onAction ? (
			<Button size='sm' onClick={onAction}>
				{action}
			</Button>
		) : null
	) : null

	return (
		<div
			role={kind === 'error' ? 'alert' : 'status'}
			className={cn(
				'ink-state flex flex-col items-center justify-center text-center',
				dense ? 'gap-2 !border-0 !bg-transparent !py-8 !shadow-none' : 'gap-3 py-14',
				className
			)}>
			<div className='ink-state__icon'>
				<Icon className={cn('h-4.5 w-4.5', kind === 'loading' && 'animate-spin')} />
			</div>
			<div className='font-display text-[15px] font-normal tracking-[0.06em]'>{title}</div>
			{hint && <div className='text-secondary max-w-[42ch] text-[12px] leading-relaxed'>{hint}</div>}
			{actionNode}
		</div>
	)
}

export function RetryButton({ onRetry, loading = false }: { onRetry: () => void; loading?: boolean }) {
	return (
		<Button variant='secondary' size='sm' onClick={onRetry} disabled={loading}>
			<RotateCcw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
			{loading ? '重试中…' : '重新加载'}
		</Button>
	)
}
