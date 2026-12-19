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
	primary: 'bg-brand border-[1.5px] border-brand text-white elev-1 hover:bg-brand/90',
	secondary: 'glass-1 text-primary hover:border-brand/40 hover:text-brand-ink',
	ghost: 'text-secondary hover:bg-brand/8 hover:text-brand-ink border border-transparent',
	danger: 'border border-red-500/25 bg-red-500/10 text-red-600 hover:bg-red-500/15 dark:text-red-400'
}

const sizeClass: Record<ButtonSize, string> = {
	sm: 'h-8 rounded-lg px-3 text-[11.5px]',
	md: 'h-10 rounded-xl px-4 text-[12.5px]',
	icon: 'h-10 w-10 rounded-xl p-0'
}

export function buttonClass({ variant = 'secondary', size = 'md', className }: ButtonStyleOptions = {}) {
	return cn(
		'inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 font-medium transition-[color,background-color,border-color,transform,box-shadow] duration-200 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transform-none',
		variantClass[variant],
		sizeClass[size],
		className
	)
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
