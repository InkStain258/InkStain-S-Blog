'use client'

import { create } from 'zustand'

export type SoundName = 'tap' | 'hover' | 'open' | 'close' | 'toggle' | 'success' | 'error' | 'page'

export const SOUND_STORAGE_KEY = 'inkstain:sound-enabled'

export const SOUND_ASSETS: Record<SoundName, string> = {
	tap: '/sounds/ui-tap.mp3?v=3',
	hover: '/sounds/ui-hover.mp3?v=3',
	open: '/sounds/ui-open.mp3?v=3',
	close: '/sounds/ui-close.mp3?v=3',
	toggle: '/sounds/ui-toggle.mp3?v=3',
	success: '/sounds/ui-success.mp3?v=3',
	error: '/sounds/ui-error.mp3?v=3',
	page: '/sounds/ui-page.mp3?v=3'
}

// 素材来自真实中国乐器录音，按瞬态与持续型音色的感知差异做轻量混音。
const SOUND_GAIN: Record<SoundName, number> = {
	hover: 0.34,
	tap: 0.4,
	open: 0.52,
	close: 0.5,
	toggle: 0.56,
	success: 0.68,
	error: 0.42,
	page: 0.46
}

const MIN_INTERVAL: Record<SoundName, number> = {
	hover: 70,
	tap: 32,
	open: 45,
	close: 45,
	toggle: 60,
	success: 90,
	error: 90,
	page: 180
}

type SoundStore = {
	enabled: boolean
	hydrated: boolean
	hydrate: () => void
	setEnabled: (enabled: boolean) => void
	toggle: () => boolean
}

export const useSoundStore = create<SoundStore>((set, get) => ({
	enabled: true,
	hydrated: false,
	hydrate: () => {
		if (get().hydrated) return
		let enabled = true
		try {
			const saved = localStorage.getItem(SOUND_STORAGE_KEY)
			if (saved === '0') enabled = false
		} catch {
			/* storage may be unavailable */
		}
		set({ enabled, hydrated: true })
	},
	setEnabled: enabled => {
		set({ enabled })
		try {
			localStorage.setItem(SOUND_STORAGE_KEY, enabled ? '1' : '0')
		} catch {
			/* ignore */
		}
	},
	toggle: () => {
		const next = !get().enabled
		get().setEnabled(next)
		return next
	}
}))

let audioContext: AudioContext | null = null
let outputBus: AudioNode | null = null
let loadingPromise: Promise<void> | null = null
let loadFailed = false
let unlocked = false
let pointerPosition = { x: 0, y: 0 }
const buffers = new Map<SoundName, AudioBuffer>()
const lastPlayedAt = new Map<SoundName, number>()
const pendingNames = new Set<SoundName>()

type AudioContextCtor = typeof AudioContext

function getAudioContext(): AudioContext | null {
	if (typeof window === 'undefined') return null
	if (audioContext) return audioContext
	const Ctor = (window.AudioContext || (window as unknown as { webkitAudioContext?: AudioContextCtor }).webkitAudioContext) as AudioContextCtor | undefined
	if (!Ctor) return null
	try {
		audioContext = new Ctor({ latencyHint: 'interactive' })
		const master = audioContext.createGain()
		master.gain.value = 0.9
		const compressor = audioContext.createDynamicsCompressor()
		compressor.threshold.value = -18
		compressor.knee.value = 18
		compressor.ratio.value = 4
		compressor.attack.value = 0.003
		compressor.release.value = 0.14
		master.connect(compressor)
		compressor.connect(audioContext.destination)
		outputBus = master
	} catch {
		audioContext = null
		outputBus = null
	}
	return audioContext
}

export function markSoundPointer(x: number, y: number) {
	pointerPosition = { x, y }
}

export function unlockSound() {
	const context = getAudioContext()
	if (!context) return
	unlocked = true
	if (context.state === 'suspended') void context.resume().catch(() => {})
}

export function setSoundVisibility(visible: boolean) {
	if (!audioContext || typeof window === 'undefined') return
	if (!visible) {
		void audioContext.suspend().catch(() => {})
	} else if (unlocked) {
		void audioContext.resume().catch(() => {})
	}
}

export function preloadSounds(): Promise<void> {
	if (loadFailed) return Promise.resolve()
	if (loadingPromise) return loadingPromise
	const context = getAudioContext()
	if (!context) {
		loadFailed = true
		return Promise.resolve()
	}

	loadingPromise = Promise.all(
		(Object.entries(SOUND_ASSETS) as Array<[SoundName, string]>).map(async ([name, url]) => {
			try {
				const response = await fetch(url, { cache: 'force-cache' })
				if (!response.ok) throw new Error(`HTTP ${response.status}`)
				const encoded = await response.arrayBuffer()
				const decoded = await context.decodeAudioData(encoded)
				buffers.set(name, decoded)
			} catch {
				// 单个声音失败不影响整包和其它交互。
			}
		})
	).then(() => {
		if (buffers.size === 0) loadFailed = true
	})

	return loadingPromise
}

export function playSound(name: SoundName, options: { force?: boolean; x?: number; y?: number; gain?: number } = {}) {
	if (typeof window === 'undefined') return
	const state = useSoundStore.getState()
	if (!state.enabled && !options.force) return

	const now = performance.now()
	const last = lastPlayedAt.get(name) ?? -Infinity
	if (!options.force && now - last < MIN_INTERVAL[name]) return
	lastPlayedAt.set(name, now)

	if (!buffers.has(name)) {
		if (!loadFailed && !pendingNames.has(name)) {
			pendingNames.add(name)
			void preloadSounds().then(() => {
				pendingNames.delete(name)
				if (buffers.has(name)) playSound(name, { ...options, force: true })
			})
		}
		return
	}

	const context = getAudioContext()
	const buffer = buffers.get(name)
	if (!context || !buffer || !outputBus) return
	if (!unlocked && context.state !== 'running') return
	if (context.state === 'suspended') void context.resume().catch(() => {})

	const source = context.createBufferSource()
	const gain = context.createGain()
	source.buffer = buffer
	gain.gain.value = (options.gain ?? 1) * SOUND_GAIN[name]
	source.connect(gain)
	gain.connect(outputBus)
	source.start(0)

	const x = options.x ?? pointerPosition.x
	const y = options.y ?? pointerPosition.y
	window.dispatchEvent(new CustomEvent('inkstain:sfx', { detail: { name, x, y } }))
}
