import type { ReactNode } from 'react'
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

type PageWidth = 'reading' | 'standard' | 'wide'

const widthClass: Record<PageWidth, string> = {
	reading: 'max-w-[760px]',
	standard: 'max-w-[1040px]',
	wide: 'max-w-[1180px]'
}

export function PageShell({ children, width = 'standard', className }: { children: ReactNode; width?: PageWidth; className?: string }) {
	return <div className={cn('mx-auto w-full px-6 pt-24 pb-16 max-sm:px-4 max-sm:pb-12', widthClass[width], className)}>{children}</div>
}

export function PageHeader({
	eyebrow,
	title,
	description,
	count,
	icon: Icon,
	back,
	actions,
	className
}: {
	eyebrow: string
	title: ReactNode
	description?: ReactNode
	count?: ReactNode
	icon?: LucideIcon
	back?: { href: string; label: string }
	actions?: ReactNode
	className?: string
}) {
	return (
		<header className={cn('ink-fade-up w-full', className)}>
			{back && (
				<Link href={back.href} className='text-secondary hover:text-brand-ink mb-4 inline-flex items-center gap-1.5 text-xs transition-colors'>
					<ChevronLeft className='h-3.5 w-3.5' />
					{back.label}
				</Link>
			)}
			<div className='border-border/60 relative flex items-center justify-between gap-4 border-b pb-3'>
				<span className='text-brand-ink flex items-center gap-1.5 text-[10.5px] tracking-[0.3em] uppercase'>
					{Icon && <Icon className='h-3 w-3' />}
					{eyebrow}
				</span>
				{count != null && <span className='text-secondary text-[10.5px] tabular-nums opacity-60'>{count}</span>}
				<span aria-hidden className='from-brand via-brand-secondary to-brand/0 absolute -bottom-px left-0 h-px w-24 bg-gradient-to-r opacity-75' />
			</div>
			<div className='mt-5 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between'>
				<div className='min-w-0'>
					<h1 className='text-[27px] leading-[1.3] font-semibold tracking-[-0.015em] max-sm:text-[23px]'>{title}</h1>
					{description && <p className='text-secondary mt-2 max-w-[560px] text-[12.5px] leading-[1.9] opacity-80'>{description}</p>}
				</div>
				{actions && <div className='flex shrink-0 flex-wrap items-center gap-2'>{actions}</div>}
			</div>
		</header>
	)
}
