'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'
import { cn } from '@/lib/utils'
import { playSound } from '@/lib/sound-effects'

interface DialogModalProps {
	open: boolean
	onClose: () => void
	children: ReactNode
	className?: string
	overlayClassName?: string
	disableCloseOnOverlay?: boolean
	lockScroll?: boolean
	closeOnEsc?: boolean
}

export function DialogModal({ open, onClose, children, className, disableCloseOnOverlay = false, lockScroll = true, closeOnEsc = true }: DialogModalProps) {
	const [mounted, setMounted] = useState(false)
	const dialogRef = useRef<HTMLDivElement>(null)
	const previousFocusRef = useRef<HTMLElement | null>(null)

	useEffect(() => {
		setMounted(true)
	}, [])

	useEffect(() => {
		if (!lockScroll || !open) return
		const previous = document.body.style.overflow
		document.body.style.overflow = 'hidden'
		return () => {
			document.body.style.overflow = previous
		}
	}, [lockScroll, open])

	useEffect(() => {
		if (!closeOnEsc || !open) return
		const handler = (event: KeyboardEvent) => {
			if (event.key === 'Escape') {
				onClose()
			}
		}
		window.addEventListener('keydown', handler)
		return () => {
			window.removeEventListener('keydown', handler)
		}
	}, [closeOnEsc, onClose, open])

	useEffect(() => {
		if (!open) return
		previousFocusRef.current = document.activeElement as HTMLElement | null
		const timer = window.setTimeout(() => {
			const root = dialogRef.current
			if (!root) return
			const firstField = root.querySelector<HTMLElement>(
				'input:not([type="hidden"]):not([disabled]), textarea:not([disabled]), select:not([disabled]), [autofocus]'
			)
			const firstControl = root.querySelector<HTMLElement>('button:not([disabled]), a[href]')
			;(firstField || firstControl)?.focus({ preventScroll: true })
		}, 30)
		return () => {
			window.clearTimeout(timer)
			previousFocusRef.current?.focus?.({ preventScroll: true })
		}
	}, [open])

	useEffect(() => {
		if (!open) return
		playSound('open')
		return () => playSound('close')
	}, [open])

	if (!mounted) return null

	return createPortal(
		<AnimatePresence>
			{open && (
				<motion.div
					initial={{ opacity: 0, scale: 1.01 }}
					animate={{ opacity: 1, scale: 1 }}
					exit={{ opacity: 0, scale: 1.01 }}
					transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
					className={'modal-veil modal-veil--liquid fixed inset-0 z-50 flex items-center justify-center p-4'}
					onClick={disableCloseOnOverlay ? undefined : onClose}>
					<motion.div
						ref={dialogRef}
						role='dialog'
						aria-modal='true'
						initial={{ opacity: 0, scale: 0.96, y: 18, filter: 'blur(7px)' }}
						animate={{ opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }}
						exit={{ opacity: 0, scale: 0.97, y: 12, filter: 'blur(5px)' }}
						transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
						className={cn('ink-dialog x-dialog static', className)}
						onClick={e => e.stopPropagation()}
						onKeyDown={event => {
							if (event.key !== 'Tab') return
							const controls = [
								...(dialogRef.current?.querySelectorAll<HTMLElement>(
									'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled])'
								) ?? [])
							]
							if (!controls.length) return
							const first = controls[0]
							const last = controls[controls.length - 1]
							if (!event.shiftKey && document.activeElement === last) {
								event.preventDefault()
								first.focus()
							} else if (event.shiftKey && document.activeElement === first) {
								event.preventDefault()
								last.focus()
							}
						}}>
						{children}
					</motion.div>
				</motion.div>
			)}
		</AnimatePresence>,
		document.body
	)
}
