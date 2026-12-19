import type { ReactNode } from 'react'
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

type PageWidth = 'reading' | 'standard' | 'wide'

const widthClass: Record<PageWidth, string> = {
	reading: 'ink-page-shell--reading',
	standard: '',
	wide: 'ink-page-shell--wide'
}

export function PageShell({ children, width = 'standard', className }: { children: ReactNode; width?: PageWidth; className?: string }) {
	return <div className={cn('ink-page-shell mx-auto w-full', widthClass[width], className)}>{children}</div>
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
	const glyph = typeof title === 'string' ? title.replace(/[《》\s·]/g, '').slice(0, 1) || '墨' : '墨'

	return (
		<header className={cn('ink-page-hero ink-fade-up w-full', className)}>
			{back && (
				<Link href={back.href} className='ink-page-hero__back'>
					<ChevronLeft className='h-3.5 w-3.5' />
					{back.label}
				</Link>
			)}
			<div className='ink-page-hero__main'>
				<span className='ink-seal ink-page-hero__seal' aria-hidden>
					{Icon ? <Icon className='h-5 w-5' strokeWidth={1.5} /> : glyph}
				</span>
				<div className='min-w-0'>
					<span className='ink-kicker ink-page-hero__eyebrow'>{eyebrow}</span>
					<h1 className='ink-page-hero__title'>{title}</h1>
					{description && <p className='ink-page-hero__desc'>{description}</p>}
				</div>
				{count != null && <span className='ink-page-hero__count'>{count}</span>}
			</div>
			<div className='ink-page-hero__rule' />
			{actions && <div className='ink-page-hero__actions'>{actions}</div>}
		</header>
	)
}
