'use client'

import { useEffect } from 'react'
import { SOUND_ASSETS, markSoundPointer, playSound, preloadSounds, setSoundVisibility, unlockSound, useSoundStore, type SoundName } from '@/lib/sound-effects'

const INTERACTIVE_SELECTOR = 'a[href], button, summary, [role="button"], input[type="checkbox"], input[type="radio"]'
const HOVER_SELECTOR =
	'[data-sfx-hover], [data-sfx="hover"], [data-spotlight], .spotlight-surface, .motion-card, a.glass-1[href], a.glass-2[href], button.glass-2'

const SOUND_NAMES = new Set(Object.keys(SOUND_ASSETS))

function isSoundName(value: string | undefined): value is SoundName {
	return !!value && value !== 'none' && SOUND_NAMES.has(value)
}

function targetFromEvent(event: Event): HTMLElement | null {
	const target = event.target
	return target instanceof Element ? (target.closest<HTMLElement>('[data-sfx], ' + INTERACTIVE_SELECTOR) ?? null) : null
}

export default function SoundRuntime() {
	useEffect(() => {
		useSoundStore.getState().hydrate()

		const idleWindow = window as unknown as {
			requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number
			cancelIdleCallback?: (id: number) => void
		}
		const preload = () => void preloadSounds()
		let preloadTimer = 0
		if (typeof idleWindow.requestIdleCallback === 'function') {
			preloadTimer = idleWindow.requestIdleCallback(preload, { timeout: 1600 })
		} else {
			preloadTimer = window.setTimeout(preload, 450)
		}

		const coarsePointer = window.matchMedia('(hover: none), (pointer: coarse)')
		const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
		let lastHoverTarget: Element | null = null

		const playForTarget = (target: HTMLElement | null) => {
			if (!target) return
			if (target.closest('[data-sfx="none"]')) return
			const disabled =
				(target instanceof HTMLButtonElement && target.disabled) || target.getAttribute('aria-disabled') === 'true' || !!target.closest('fieldset[disabled]')
			if (disabled) return
			const named = target.closest<HTMLElement>('[data-sfx]')?.dataset.sfx
			if (named === 'hover' && !target.closest(INTERACTIVE_SELECTOR)) return
			if (isSoundName(named)) {
				playSound(named)
				return
			}
			if (target.closest(INTERACTIVE_SELECTOR)) playSound('tap')
		}

		const onPointerDown = (event: PointerEvent) => {
			markSoundPointer(event.clientX, event.clientY)
			unlockSound()
			if (event.button !== 0) return
			playForTarget(targetFromEvent(event))
		}

		const onKeyDown = (event: KeyboardEvent) => {
			if (event.metaKey || event.ctrlKey || event.altKey) return
			unlockSound()
		}

		const onClick = (event: MouseEvent) => {
			// 键盘 Enter/Space 触发的 click 没有 pointerdown，补一层反馈。
			if (event.detail !== 0) return
			playForTarget(targetFromEvent(event))
		}

		const onPointerOver = (event: PointerEvent) => {
			markSoundPointer(event.clientX, event.clientY)
			if (coarsePointer.matches || reducedMotion.matches) return
			const target = event.target instanceof Element ? event.target.closest<HTMLElement>(HOVER_SELECTOR) : null
			if (!target) {
				lastHoverTarget = null
				return
			}
			if (target === lastHoverTarget || target.closest('[data-sfx="none"]')) return
			lastHoverTarget = target
			const named = target.closest<HTMLElement>('[data-sfx]')?.dataset.sfx
			if (named === 'none') return
			if (isSoundName(named)) playSound(named)
			else playSound('hover')
		}

		const onVisibility = () => setSoundVisibility(!document.hidden)

		window.addEventListener('pointerdown', onPointerDown, { capture: true, passive: true })
		window.addEventListener('keydown', onKeyDown, { capture: true, passive: true })
		window.addEventListener('click', onClick, { capture: true })
		window.addEventListener('pointerover', onPointerOver, { passive: true })
		document.addEventListener('visibilitychange', onVisibility)

		return () => {
			window.removeEventListener('pointerdown', onPointerDown, { capture: true })
			window.removeEventListener('keydown', onKeyDown, { capture: true })
			window.removeEventListener('click', onClick, { capture: true })
			window.removeEventListener('pointerover', onPointerOver)
			document.removeEventListener('visibilitychange', onVisibility)
			if (typeof idleWindow.cancelIdleCallback === 'function' && preloadTimer) idleWindow.cancelIdleCallback(preloadTimer)
			else window.clearTimeout(preloadTimer)
		}
	}, [])

	return null
}
