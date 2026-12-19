'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import '@/styles/ambient-stage.css'

export type AmbientStageTheme = 'light' | 'sepia' | 'dark'

type AmbientStageProps = {
	theme: AmbientStageTheme
	interactive?: boolean
	pulses?: boolean
	className?: string
}

type Pulse = {
	x: number
	y: number
	strength: number
	hueShift: number
	age: number
	life: number
}

type RenderState = {
	gl: WebGLRenderingContext
	program: WebGLProgram
	uniforms: {
		resolution: WebGLUniformLocation | null
		time: WebGLUniformLocation | null
		pointer: WebGLUniformLocation | null
		pointerStrength: WebGLUniformLocation | null
		theme: WebGLUniformLocation | null
		pulses: WebGLUniformLocation | null
		pulseCount: WebGLUniformLocation | null
	}
	resizeObserver: ResizeObserver
	frame: number
	startedAt: number
}

const VERTEX_SOURCE = `
attribute vec2 position;
void main() {
  gl_Position = vec4(position, 0.0, 1.0);
}
`

const FRAGMENT_SOURCE = `
precision mediump float;

uniform vec2 uResolution;
uniform float uTime;
uniform vec2 uPointer;
uniform float uPointerStrength;
uniform float uTheme;
uniform vec4 uPulses[4];
uniform int uPulseCount;

float hash(vec2 value) {
  return fract(sin(dot(value, vec2(127.1, 311.7))) * 43758.5453123);
}

float valueNoise(vec2 value) {
  vec2 cell = floor(value);
  vec2 local = value - cell;
  vec2 smooth = local * local * (3.0 - 2.0 * local);
  float a = hash(cell);
  float b = hash(cell + vec2(1.0, 0.0));
  float c = hash(cell + vec2(0.0, 1.0));
  float d = hash(cell + vec2(1.0, 1.0));
  return mix(mix(a, b, smooth.x), mix(c, d, smooth.x), smooth.y);
}

float fbm(vec2 value) {
  float sum = 0.0;
  float amplitude = 0.52;
  float frequency = 1.0;
  for (int index = 0; index < 4; index++) {
    sum += valueNoise(value * frequency) * amplitude;
    value += vec2(3.7, 1.4) + value * 0.22;
    amplitude *= 0.52;
    frequency *= 2.06;
  }
  return sum;
}

float grain(vec2 uv) {
  return (hash(uv * uResolution + uTime * 0.06) - 0.5) * 0.018;
}

vec3 themeA(float amount) { return mix(vec3(0.012, 0.019, 0.042), vec3(0.086, 0.286, 0.333), amount); }
vec3 themeB(float amount) { return mix(vec3(0.027, 0.031, 0.062), vec3(0.192, 0.325, 0.871), amount); }
vec3 themeC(float amount) { return mix(vec3(0.066, 0.043, 0.011), vec3(0.871, 0.705, 0.388), amount); }

void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;
  vec2 centered = uv - 0.5;
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 field = vec2(centered.x * aspect, centered.y);

  float slow = uTime * 0.036;
  vec2 drift = vec2(
    fbm(field * 1.7 + vec2(slow, slow * 0.72)) - 0.5,
    fbm(field * 1.8 - vec2(slow * 0.66, slow * 1.04)) - 0.5
  );
  vec2 warped = field * 1.55 + drift * 0.44 + uPointer * 0.075;

  float tide = fbm(warped + slow * 0.32);
  float ribbon = pow(max(0.0, 1.0 - abs(tide - 0.54) * 3.4), 2.1);
  float veil = fbm(warped * 0.76 + vec2(-slow * 0.5, slow * 0.24));

  float pulseEnergy = 0.0;
  float pulseHue = 0.0;
  for (int index = 0; index < 4; index++) {
    if (index >= uPulseCount) break;
    vec4 pulse = uPulses[index];
    float distance = length((uv - pulse.xy) * vec2(aspect, 1.0));
    float age = pulse.z;
    float radius = 0.09 + age * 0.3;
    float falloff = exp(-distance * 9.5) * exp(-age * 3.1);
    pulseEnergy += falloff * pulse.w * (0.55 + 0.45 * sin(distance * 34.0 - age * 12.0));
    pulseHue += pulse.x * falloff * pulse.w;
  }

  float pointerGlow = exp(-length((uv - uPointer) * vec2(aspect, 1.0)) * 5.5) * uPointerStrength;
  float depth = tide * 0.52 + veil * 0.3 + ribbon * 0.18 + pointerGlow * 0.24;

  vec3 low;
  vec3 high;
  if (uTheme < 0.5) {
    low = vec3(0.925, 0.960, 0.956);
    high = vec3(0.560, 0.880, 0.820);
  } else if (uTheme < 1.5) {
    low = vec3(0.945, 0.918, 0.858);
    high = vec3(0.820, 0.730, 0.570);
  } else {
    low = vec3(0.024, 0.039, 0.089);
    high = vec3(0.329, 0.741, 0.921);
  }
  vec3 ink = mix(low, high, clamp(depth, 0.0, 1.0));

  float accentMix = clamp(veil * 0.46 + ribbon * 0.34 + pulseEnergy * 0.8, 0.0, 1.0);
  vec3 accent;
  if (uTheme < 0.5) {
    accent = vec3(0.950, 0.880, 0.720);
  } else if (uTheme < 1.5) {
    accent = vec3(0.930, 0.820, 0.580);
  } else {
    accent = vec3(0.537, 0.357, 0.879);
  }
  ink = mix(ink, accent, accentMix * (uTheme > 1.5 ? 0.24 : 0.15));

  float stars = smoothstep(0.982, 1.0, hash(floor(uv * uResolution * 0.42) + floor(uTime * 0.15) * 0.01));
  ink += stars * (uTheme > 1.5 ? 0.085 : 0.022);
  ink += pulseEnergy * (uTheme > 1.5 ? vec3(0.13, 0.20, 0.29) : vec3(0.13, 0.17, 0.17));
  ink += grain(uv);

  float vignette = smoothstep(1.18, 0.28, length(centered * vec2(aspect * 0.86, 1.0)));
  ink *= 0.88 + vignette * 0.12;

  gl_FragColor = vec4(ink, 1.0);
}
`

const MAX_PULSES = 4

function isWebglSupported(canvas: HTMLCanvasElement) {
	return Boolean(canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' }))
}

function compileShader(gl: WebGLRenderingContext, type: number, source: string) {
	const shader = gl.createShader(type)
	if (!shader) return null
	gl.shaderSource(shader, source)
	gl.compileShader(shader)
	if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
		gl.deleteShader(shader)
		return null
	}
	return shader
}

function createProgram(gl: WebGLRenderingContext) {
	const vertexShader = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SOURCE)
	const fragmentShader = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SOURCE)
	if (!vertexShader || !fragmentShader) return null
	const program = gl.createProgram()
	if (!program) return null
	gl.attachShader(program, vertexShader)
	gl.attachShader(program, fragmentShader)
	gl.linkProgram(program)
	gl.deleteShader(vertexShader)
	gl.deleteShader(fragmentShader)
	if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
		gl.deleteProgram(program)
		return null
	}
	return program
}

function pulseParameters(name?: string) {
	switch (name) {
		case 'open':
		case 'success':
		case 'page':
		case 'ui-open':
		case 'ui-success':
		case 'ui-page':
			return { strength: 0.85, hue: 0.76 }
		case 'error':
		case 'ui-error':
			return { strength: 0.78, hue: 0.13 }
		case 'close':
		case 'ui-close':
			return { strength: 0.34, hue: 0.38 }
		case 'hover':
		case 'ui-hover':
			return { strength: 0.22, hue: 0.58 }
		case 'tap':
		case 'toggle':
		case 'ui-tap':
			return { strength: 0.56, hue: 0.52 }
		default:
			return { strength: 0.46, hue: 0.52 }
	}
}

export default function AmbientStage({ theme, interactive = true, pulses = true, className }: AmbientStageProps) {
	const rootRef = useRef<HTMLDivElement>(null)
	const canvasRef = useRef<HTMLCanvasElement>(null)
	const [ready, setReady] = useState(false)
	const [cssMode, setCssMode] = useState(false)

	useEffect(() => {
		const canvas = canvasRef.current
		const root = rootRef.current
		if (!canvas || !root) return

		const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
		if (!isWebglSupported(canvas) || reducedMotion) {
			setCssMode(true)
			return
		}

		const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' })
		if (!gl) {
			setCssMode(true)
			return
		}

		const program = createProgram(gl)
		if (!program) {
			setCssMode(true)
			return
		}

		gl.useProgram(program)
		const buffer = gl.createBuffer()
		gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
		const positionLocation = gl.getAttribLocation(program, 'position')
		gl.enableVertexAttribArray(positionLocation)
		gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0)

		const state: RenderState = {
			gl,
			program,
			uniforms: {
				resolution: gl.getUniformLocation(program, 'uResolution'),
				time: gl.getUniformLocation(program, 'uTime'),
				pointer: gl.getUniformLocation(program, 'uPointer'),
				pointerStrength: gl.getUniformLocation(program, 'uPointerStrength'),
				theme: gl.getUniformLocation(program, 'uTheme'),
				pulses: gl.getUniformLocation(program, 'uPulses'),
				pulseCount: gl.getUniformLocation(program, 'uPulseCount')
			},
			resizeObserver: new ResizeObserver(() => scheduleResize()),
			frame: 0,
			startedAt: performance.now()
		}

		const pointer = { x: 0.5, y: 0.55, targetX: 0.5, targetY: 0.55, strength: 0, targetStrength: interactive ? 0.26 : 0 }
		const pulseBuffer = new Float32Array(MAX_PULSES * 4)
		const pulseQueue: Pulse[] = []
		const pausedElapsedRef = { current: 0 }

		const addPulse = (x: number, y: number, strength: number, hue: number) => {
			pulseQueue.push({ x, y, strength, hueShift: hue, age: 0, life: 1.55 })
			if (pulseQueue.length > MAX_PULSES) pulseQueue.shift()
		}

		const updatePointer = (event: PointerEvent | MouseEvent) => {
			pointer.targetX = event.clientX / Math.max(1, window.innerWidth)
			pointer.targetY = 1 - event.clientY / Math.max(1, window.innerHeight)
			pointer.targetStrength = interactive ? 0.3 : 0
		}

		const onPointerDown = (event: PointerEvent) => {
			if (!pulses) return
			const x = event.clientX / Math.max(1, window.innerWidth)
			const y = 1 - event.clientY / Math.max(1, window.innerHeight)
			addPulse(x, y, 0.58, 0.52)
		}

		const onCustomPulse = (event: Event) => {
			if (!pulses) return
			const detail = (event as CustomEvent<{ name?: string; x?: number; y?: number }>).detail || {}
			const parameters = pulseParameters(detail.name)
			const x = typeof detail.x === 'number' ? detail.x / Math.max(1, window.innerWidth) : pointer.targetX
			const y = typeof detail.y === 'number' ? 1 - detail.y / Math.max(1, window.innerHeight) : pointer.targetY
			addPulse(x, y, parameters.strength, parameters.hue)
		}

		const onVisibility = () => {
			if (document.hidden) {
				pausedElapsedRef.current = performance.now() - state.startedAt
				cancelAnimationFrame(state.frame)
			} else {
				state.startedAt = performance.now() - (pausedElapsedRef.current || 0)
				state.frame = requestAnimationFrame(render)
			}
		}

		let lastFrameAt = 0
		let minFrameInterval = 1000 / (window.innerWidth <= 768 ? 40 : 60)

		const scheduleResize = () => {
			const dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth <= 768 ? 1 : 1.5)
			const width = Math.max(1, Math.round(root.clientWidth * dpr))
			const height = Math.max(1, Math.round(root.clientHeight * dpr))
			if (canvas.width !== width || canvas.height !== height) {
				canvas.width = width
				canvas.height = height
				gl.viewport(0, 0, width, height)
			}
		}

		const render = (now: number) => {
			if (document.hidden) return
			if (now - lastFrameAt < minFrameInterval) {
				state.frame = requestAnimationFrame(render)
				return
			}
			lastFrameAt = now

			pointer.x += (pointer.targetX - pointer.x) * 0.055
			pointer.y += (pointer.targetY - pointer.y) * 0.055
			pointer.strength += (pointer.targetStrength - pointer.strength) * 0.06

			for (let index = pulseQueue.length - 1; index >= 0; index--) {
				const pulse = pulseQueue[index]
				pulse.age += Math.min(1 / 30, 0.048)
				if (pulse.age > pulse.life) pulseQueue.splice(index, 1)
			}

			for (let index = 0; index < MAX_PULSES; index++) {
				const pulse = pulseQueue[index]
				if (!pulse) {
					pulseBuffer.fill(0, index * 4, index * 4 + 4)
					continue
				}
				const fade = Math.max(0, 1 - pulse.age / pulse.life)
				pulseBuffer[index * 4] = pulse.hueShift
				pulseBuffer[index * 4 + 1] = pulse.y
				pulseBuffer[index * 4 + 2] = pulse.age
				pulseBuffer[index * 4 + 3] = pulse.strength * fade * fade
			}

			const elapsed = (now - state.startedAt) / 1000
			gl.uniform2f(state.uniforms.resolution, canvas.width, canvas.height)
			gl.uniform1f(state.uniforms.time, elapsed)
			gl.uniform2f(state.uniforms.pointer, pointer.x, pointer.y)
			gl.uniform1f(state.uniforms.pointerStrength, pointer.strength)
			gl.uniform1f(state.uniforms.theme, theme === 'sepia' ? 1 : theme === 'dark' ? 2 : 0)
			gl.uniform4fv(state.uniforms.pulses, pulseBuffer)
			gl.uniform1i(state.uniforms.pulseCount, Math.min(pulseQueue.length, MAX_PULSES))
			gl.drawArrays(gl.TRIANGLES, 0, 3)
			state.frame = requestAnimationFrame(render)
		}

		scheduleResize()
		state.frame = requestAnimationFrame(render)
		setReady(true)

		if (interactive) window.addEventListener('pointermove', updatePointer, { passive: true })
		window.addEventListener('pointerdown', onPointerDown, { passive: true })
		window.addEventListener('inkstain:sfx', onCustomPulse)
		document.addEventListener('visibilitychange', onVisibility)
		state.resizeObserver.observe(root)

		return () => {
			cancelAnimationFrame(state.frame)
			window.removeEventListener('pointermove', updatePointer)
			window.removeEventListener('pointerdown', onPointerDown)
			window.removeEventListener('inkstain:sfx', onCustomPulse)
			document.removeEventListener('visibilitychange', onVisibility)
			state.resizeObserver.disconnect()
			gl.deleteBuffer(buffer)
			gl.deleteProgram(program)
		}
	}, [interactive, pulses, theme])

	const classes = ['ambient-stage', `ambient-stage--${theme}`, ready ? 'is-ready' : '', cssMode ? 'is-css-mode' : '', className].filter(Boolean).join(' ')

	const fallbackStyle: CSSProperties = {
		transitionDelay: cssMode ? '0ms' : '450ms'
	}

	return (
		<div ref={rootRef} className={classes} aria-hidden>
			<canvas ref={canvasRef} className='ambient-stage__gl' />
			<div className='ambient-stage__fallback' style={fallbackStyle} />
			<div className='ambient-stage__veil' />
			<div className='ambient-stage__grain' />
		</div>
	)
}
