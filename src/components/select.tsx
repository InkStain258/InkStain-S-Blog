'use client'

import { cn } from '@/lib/utils'
import type { ReactNode } from 'react'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

interface SelectOption {
	value: string
	label: ReactNode
}

interface SelectProps {
	value: string
	onChange: (value: string) => void
	options: SelectOption[]
	className?: string
	disabled?: boolean
}

export function Select({ value, onChange, options, className, disabled }: SelectProps) {
	const [open, setOpen] = useState(false)
	const [mounted, setMounted] = useState(false)
	const [focusedIndex, setFocusedIndex] = useState(-1)
	const [position, setPosition] = useState({ top: 0, left: 0, width: 0 })
	const triggerRef = useRef<HTMLButtonElement>(null)
	const dropdownRef = useRef<HTMLDivElement>(null)

	const selectedOption = options.find(option => option.value === value) || options[0]

	useEffect(() => {
		setMounted(true)
	}, [])

	const updatePosition = useCallback(() => {
		const rect = triggerRef.current?.getBoundingClientRect()
		if (!rect) return
		const menuHeight = dropdownRef.current?.offsetHeight || options.length * 40 + 14
		const viewportHeight = window.innerHeight
		const preferredTop = rect.bottom + 8
		const top = preferredTop + menuHeight > viewportHeight - 12 ? Math.max(12, rect.top - menuHeight - 8) : preferredTop
		const left = Math.min(rect.left, Math.max(12, window.innerWidth - rect.width - 12))

		setPosition({ top, left, width: rect.width })
	}, [options.length])

	useLayoutEffect(() => {
		if (open) updatePosition()
	}, [open, updatePosition])

	useEffect(() => {
		if (focusedIndex < 0) return
		dropdownRef.current?.children[focusedIndex]?.scrollIntoView({ block: 'nearest' })
	}, [focusedIndex])

	useEffect(() => {
		if (!open) {
			setFocusedIndex(-1)
			return
		}
		setFocusedIndex(
			Math.max(
				0,
				options.findIndex(option => option.value === value)
			)
		)
	}, [open, options, value])

	useEffect(() => {
		if (!open) return

		const handleClickOutside = (event: MouseEvent) => {
			const target = event.target as Node
			if (!triggerRef.current?.contains(target) && !dropdownRef.current?.contains(target)) {
				setOpen(false)
			}
		}

		const handleResize = () => updatePosition()
		const handleScroll = () => updatePosition()

		document.addEventListener('mousedown', handleClickOutside)
		window.addEventListener('scroll', handleScroll, true)
		window.addEventListener('resize', handleResize)

		return () => {
			document.removeEventListener('mousedown', handleClickOutside)
			window.removeEventListener('scroll', handleScroll, true)
			window.removeEventListener('resize', handleResize)
		}
	}, [open, updatePosition])

	const handleTriggerKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
		if (disabled) return

		if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Enter' || event.key === ' ') {
			event.preventDefault()
			setOpen(true)
		}
	}

	const handleMenuKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
		if (event.key === 'Escape') {
			event.preventDefault()
			setOpen(false)
			triggerRef.current?.focus()
			return
		}

		if (event.key === 'Home') {
			event.preventDefault()
			setFocusedIndex(0)
			return
		}

		if (event.key === 'End') {
			event.preventDefault()
			setFocusedIndex(options.length - 1)
			return
		}

		if (event.key === 'ArrowDown') {
			event.preventDefault()
			setFocusedIndex(index => Math.min(options.length - 1, index + 1))
			return
		}

		if (event.key === 'ArrowUp') {
			event.preventDefault()
			setFocusedIndex(index => Math.max(0, index - 1))
			return
		}

		if ((event.key === 'Enter' || event.key === ' ') && focusedIndex >= 0) {
			event.preventDefault()
			onChange(options[focusedIndex].value)
			setOpen(false)
			triggerRef.current?.focus()
		}
	}

	const handleSelect = (optionValue: string) => {
		onChange(optionValue)
		setOpen(false)
		triggerRef.current?.focus()
	}

	return (
		<>
			<button
				ref={triggerRef}
				type='button'
				onClick={() => !disabled && setOpen(current => !current)}
				onKeyDown={handleTriggerKeyDown}
				disabled={disabled}
				aria-haspopup='listbox'
				aria-expanded={open}
				className={cn('x-select-trigger', disabled && 'cursor-not-allowed opacity-50', className)}>
				<span className='flex-1 truncate text-left'>{selectedOption?.label}</span>
				<svg
					aria-hidden
					className={cn('h-3.5 w-3.5 shrink-0 transition-transform', open && 'rotate-180')}
					fill='none'
					viewBox='0 0 24 24'
					stroke='currentColor'
					strokeWidth={2}>
					<path strokeLinecap='round' strokeLinejoin='round' d='M19 9l-7 7-7-7' />
				</svg>
			</button>

			{mounted &&
				createPortal(
					open ? (
						<div
							ref={dropdownRef}
							role='listbox'
							aria-label='选项列表'
							tabIndex={-1}
							onKeyDown={handleMenuKeyDown}
							className='x-select-menu'
							style={{
								top: position.top,
								left: position.left,
								width: position.width,
								maxHeight: 'min(16rem, 62vh)'
							}}>
							<div className='scrollbar-none max-h-[inherit] overflow-y-auto p-1.5'>
								{options.map((option, index) => {
									const isSelected = option.value === value
									return (
										<button
											key={option.value}
											type='button'
											role='option'
											aria-selected={isSelected}
											className={cn('x-select-option', isSelected && 'is-selected', index === focusedIndex && 'is-focused')}
											onMouseEnter={() => setFocusedIndex(index)}
											onFocus={() => setFocusedIndex(index)}
											onClick={() => handleSelect(option.value)}>
											{option.label}
										</button>
									)
								})}
							</div>
						</div>
					) : null,
					document.body
				)}
		</>
	)
}
