'use client'

import Link from 'next/link'
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/utils'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'icon'

type ButtonStyleOptions = {
	variant?: ButtonVariant
	size?: ButtonSize
	className?: string
}

const variantClass: Record<ButtonVariant, string> = {
	primary: 'ink-btn--primary',
	secondary: 'ink-btn--glass',
	ghost: 'ink-btn--ghost',
	danger: 'ink-btn--danger'
}

const sizeClass: Record<ButtonSize, string> = {
	sm: 'ink-btn--sm',
	md: 'ink-btn--md',
	icon: 'ink-btn--icon'
}

export function buttonClass({ variant = 'secondary', size = 'md', className }: ButtonStyleOptions = {}) {
	return cn('ink-btn shrink-0 cursor-pointer motion-reduce:transform-none', variantClass[variant], sizeClass[size], className)
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & ButtonStyleOptions & { children: ReactNode }

export function Button({ variant, size, className, type = 'button', children, ...props }: ButtonProps) {
	return (
		<button type={type} className={buttonClass({ variant, size, className })} {...props}>
			{children}
		</button>
	)
}

type ButtonLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & ButtonStyleOptions & { href: string; children: ReactNode }

export function ButtonLink({ variant, size, className, href, children, ...props }: ButtonLinkProps) {
	return (
		<Link href={href} className={buttonClass({ variant, size, className })} {...props}>
			{children}
		</Link>
	)
}
