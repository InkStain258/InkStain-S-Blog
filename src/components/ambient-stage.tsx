'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import '@/styles/ambient-stage.css'
import { AmbientParticleLayer, type AmbientRipple } from './ambient-particles'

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
		ripples: WebGLUniformLocation | null
		rippleCount: WebGLUniformLocation | null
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
uniform vec4 uRipples[10];
uniform int uRippleCount;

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

void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;
  vec2 centered = uv - 0.5;
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 field = vec2(centered.x * aspect, centered.y);

  vec2 ripplePush = vec2(0.0);
  float rippleOsc = 0.0;
  float rippleCrest = 0.0;
  for (int index = 0; index < 10; index++) {
    if (index >= uRippleCount) break;
    vec4 ripple = uRipples[index];
    vec2 delta = (uv - ripple.xy) * vec2(aspect, 1.0);
    float rippleDistance = length(delta);
    float age = clamp(ripple.z, 0.0, 1.0);
    float strength = clamp(ripple.w, 0.0, 0.6);
    float reach = 0.068 + strength * 0.07;
    float radius = 0.008 + age * reach;
    float width = 0.003 + age * 0.0055;
    float ring = exp(-pow((rippleDistance - radius) / width, 2.0));
    float echoRadius = max(radius - 0.015, 0.0);
    float echo = exp(-pow((rippleDistance - echoRadius) / (width * 1.42), 2.0)) * 0.18;
    float fade = pow(1.0 - age, 2.2) * smoothstep(0.0, 0.12, age) * ripple.w;
    float wave = (ring + echo) * sin((rippleDistance - radius) * 72.0 - age * 5.2) * fade;
    rippleOsc += wave;
    rippleCrest += (ring + echo) * fade;
    ripplePush += (delta / max(rippleDistance, 0.0001)) * wave * 0.016;
  }

  float slow = uTime * 0.05;
  vec2 drift = vec2(
    fbm(field * 1.7 + vec2(slow, slow * 0.72)) - 0.5,
    fbm(field * 1.8 - vec2(slow * 0.66, slow * 1.04)) - 0.5
  );
  vec2 pointerVector = (uv - uPointer) * vec2(aspect, 1.0);
  float pointerDistance = length(pointerVector);
  vec2 pointerWarp = -pointerVector * exp(-pointerDistance * pointerDistance * 16.0) * uPointerStrength * 0.08;
  vec2 warped = field * 1.55 + drift * 0.44 + pointerWarp + ripplePush;

  float tide = fbm(warped + vec2(slow * 0.34, -slow * 0.22));
  float current = fbm(warped * 2.08 + vec2(-slow * 0.72, slow * 0.55) + vec2(3.7, 1.4));
  float veil = fbm(warped * 0.76 + vec2(-slow * 0.5, slow * 0.24));
  float fine = fbm(warped * 3.35 + vec2(slow * 0.9, slow * 0.74) + vec2(6.1, 2.3));
  float ribbon = pow(max(0.0, 1.0 - abs(tide - 0.54) * 3.1), 2.2);
  float braid = pow(max(0.0, 1.0 - abs(current - 0.52) * 5.8), 3.1);
  float thread = pow(max(0.0, 1.0 - abs(fine - 0.49) * 9.5), 4.0);
  float lace = pow(1.0 - abs(sin(warped.x * 5.2 + warped.y * 3.6 + current * 9.0 - slow * 8.0)), 10.0);
  lace *= smoothstep(0.32, 0.72, veil);

  float pulseEnergy = 0.0;
  float pulseHue = 0.0;
  float pulseWeight = 0.0;
  for (int index = 0; index < 4; index++) {
    if (index >= uPulseCount) break;
    vec4 pulse = uPulses[index];
    float pulseDistance = length((uv - pulse.xy) * vec2(aspect, 1.0));
    float age = pulse.z;
    float falloff = exp(-pulseDistance * 9.5) * exp(-age * 3.1);
    pulseEnergy += falloff * pulse.w * (0.55 + 0.45 * sin(pulseDistance * 34.0 - age * 12.0));
    pulseWeight += falloff * pulse.w;
    pulseHue += pulse.x * falloff * pulse.w;
  }

  float depth = tide * 0.38 + veil * 0.23 + ribbon * 0.16 + current * 0.12 + rippleOsc * 0.09 + rippleCrest * 0.018;

  vec3 low;
  vec3 high;
  if (uTheme < 0.5) {
    low = vec3(0.943, 0.970, 0.995);
    high = vec3(0.455, 0.665, 0.895);
  } else if (uTheme < 1.5) {
    low = vec3(0.950, 0.935, 0.900);
    high = vec3(0.690, 0.760, 0.860);
  } else {
    low = vec3(0.014, 0.028, 0.070);
    high = vec3(0.165, 0.375, 0.720);
  }
  vec3 ink = mix(low, high, smoothstep(0.12, 0.92, clamp(depth, 0.0, 1.0)));

  float veinGlow = clamp(braid * 0.54 + thread * 0.38 + ribbon * 0.22 + lace * 0.18 + max(rippleOsc, 0.0) * 0.16, 0.0, 1.0);
  vec3 vein;
  if (uTheme < 0.5) {
    vein = vec3(0.115, 0.355, 0.720);
  } else if (uTheme < 1.5) {
    vein = vec3(0.285, 0.475, 0.735);
  } else {
    vein = vec3(0.545, 0.790, 1.000);
  }
  ink = mix(ink, vein, veinGlow * (uTheme > 1.5 ? 0.32 : 0.27));

  float accentMix = clamp(veil * 0.34 + ribbon * 0.26 + pulseEnergy * 0.72 + rippleCrest * 0.1 + max(rippleOsc, 0.0) * 0.065, 0.0, 1.0);
  vec3 accent;
  if (uTheme < 0.5) {
    accent = vec3(0.975, 0.988, 1.000);
  } else if (uTheme < 1.5) {
    accent = vec3(0.910, 0.950, 0.995);
  } else {
    accent = vec3(0.770, 0.900, 1.000);
  }
  ink = mix(ink, accent, accentMix * (uTheme > 1.5 ? 0.28 : 0.18));

  vec2 motePos = uv * vec2(24.0 * aspect, 16.0) + vec2(slow * 0.5, -slow * 0.34);
  vec2 moteCell = floor(motePos);
  vec2 moteLocal = fract(motePos) - 0.5;
  float moteSeed = hash(moteCell + vec2(9.1, 4.3));
  moteLocal += 0.16 * vec2(cos(uTime * 0.48 + moteSeed * 6.2831), sin(uTime * 0.37 + moteSeed * 4.7));
  float mote = (1.0 - smoothstep(0.012, 0.085, length(moteLocal))) * step(0.956, moteSeed);
  float twinkle = 0.42 + 0.58 * sin(uTime * 1.05 + moteSeed * 19.0);
  vec3 moteTint = uTheme < 0.5 ? vec3(0.115, 0.355, 0.720) : uTheme < 1.5 ? vec3(0.285, 0.475, 0.735) : vec3(0.820, 0.935, 1.000);
  ink = mix(ink, moteTint, clamp(mote * twinkle * (uTheme > 1.5 ? 0.56 : 0.42), 0.0, 0.7));

  float pulseTone = clamp(pulseHue / max(pulseWeight, 0.001), 0.0, 1.0);
  vec3 pulseColor = mix(vec3(0.830, 0.455, 0.280), vec3(0.330, 0.635, 0.985), smoothstep(0.18, 0.74, pulseTone));
  ink += pulseColor * pulseEnergy * 0.38;
  vec3 rippleTint = uTheme < 0.5 ? vec3(0.12, 0.37, 0.72) : uTheme < 1.5 ? vec3(0.27, 0.46, 0.73) : vec3(0.68, 0.87, 1.0);
  ink = mix(ink, rippleTint, clamp(rippleCrest * 0.14 + abs(rippleOsc) * 0.1, 0.0, 0.36));
  ink += accent * max(rippleOsc, 0.0) * 0.11;
  ink += grain(uv);

  float vignette = smoothstep(1.18, 0.28, length(centered * vec2(aspect * 0.86, 1.0)));
  ink *= 0.88 + vignette * 0.12;

  gl_FragColor = vec4(ink, 1.0);
}
`

const MAX_PULSES = 4
const MAX_RIPPLES = 10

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

function clampDelta(seconds: number) {
	return Math.min(0.06, Math.max(0.001, seconds))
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
				pulseCount: gl.getUniformLocation(program, 'uPulseCount'),
				ripples: gl.getUniformLocation(program, 'uRipples'),
				rippleCount: gl.getUniformLocation(program, 'uRippleCount')
			},
			resizeObserver: new ResizeObserver(() => scheduleResize()),
			frame: 0,
			startedAt: performance.now()
		}

		const pointer = { x: 0.5, y: 0.55, targetX: 0.5, targetY: 0.55, strength: 0, targetStrength: interactive ? 0.16 : 0 }
		const pulseBuffer = new Float32Array(MAX_PULSES * 4)
		const pulseQueue: Pulse[] = []
		const rippleBuffer = new Float32Array(MAX_RIPPLES * 4)
		const rippleQueue: AmbientRipple[] = []
		const pausedElapsedRef = { current: 0 }

		const addPulse = (x: number, y: number, strength: number, hue: number) => {
			pulseQueue.push({ x, y, strength, hueShift: hue, age: 0, life: 1.55 })
			if (pulseQueue.length > MAX_PULSES) pulseQueue.shift()
		}

		const addRipple = (x: number, y: number, strength: number, life = 1.45) => {
			if (rippleQueue.length >= MAX_RIPPLES) {
				if (strength < 0.28) return
				rippleQueue.shift()
			}
			rippleQueue.push({ x, y, age: 0, life, strength })
		}

		const particleLayer = new AmbientParticleLayer(gl, theme, window.innerWidth <= 768, addRipple)

		const updatePointer = (event: PointerEvent | MouseEvent) => {
			pointer.targetX = event.clientX / Math.max(1, window.innerWidth)
			pointer.targetY = 1 - event.clientY / Math.max(1, window.innerHeight)
			pointer.targetStrength = interactive ? 0.16 : 0
		}

		const onPointerDown = (event: PointerEvent) => {
			if (!pulses) return
			if (event.target instanceof Element && event.target.closest('a[href], button, summary, [role="button"], input[type="checkbox"], input[type="radio"]'))
				return
			const x = event.clientX / Math.max(1, window.innerWidth)
			const y = 1 - event.clientY / Math.max(1, window.innerHeight)
			addPulse(x, y, 0.58, 0.52)
			addRipple(x, y, 0.3, 1.45)
		}

		const onCustomPulse = (event: Event) => {
			if (!pulses) return
			const detail = (event as CustomEvent<{ name?: string; x?: number; y?: number }>).detail || {}
			const parameters = pulseParameters(detail.name)
			const x = typeof detail.x === 'number' ? detail.x / Math.max(1, window.innerWidth) : pointer.targetX
			const y = typeof detail.y === 'number' ? 1 - detail.y / Math.max(1, window.innerHeight) : pointer.targetY
			addPulse(x, y, parameters.strength, parameters.hue)
			if (detail.name !== 'hover' && detail.name !== 'ui-hover') {
				const strength = Math.min(0.26, parameters.strength * 0.3)
				addRipple(x, y, strength, 1.28 + strength * 0.8)
			}
		}

		let lastFrameAt = 0
		let previousFrameAt = 0

		const onVisibility = () => {
			if (document.hidden) {
				pausedElapsedRef.current = performance.now() - state.startedAt
				previousFrameAt = 0
				cancelAnimationFrame(state.frame)
			} else {
				state.startedAt = performance.now() - (pausedElapsedRef.current || 0)
				previousFrameAt = 0
				state.frame = requestAnimationFrame(render)
			}
		}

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
			const delta = previousFrameAt ? clampDelta((now - previousFrameAt) / 1000) : 0.016
			previousFrameAt = now
			lastFrameAt = now

			pointer.x += (pointer.targetX - pointer.x) * 0.055
			pointer.y += (pointer.targetY - pointer.y) * 0.055
			pointer.strength += (pointer.targetStrength - pointer.strength) * 0.06

			for (let index = pulseQueue.length - 1; index >= 0; index--) {
				const pulse = pulseQueue[index]
				pulse.age += Math.min(1 / 30, 0.048)
				if (pulse.age > pulse.life) pulseQueue.splice(index, 1)
			}

			for (let index = rippleQueue.length - 1; index >= 0; index--) {
				const ripple = rippleQueue[index]
				ripple.age += delta
				if (ripple.age >= ripple.life) rippleQueue.splice(index, 1)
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
			particleLayer.update(delta, elapsed, canvas.width / Math.max(1, canvas.height), pointer, rippleQueue)

			for (let index = 0; index < MAX_RIPPLES; index++) {
				const ripple = rippleQueue[index]
				if (!ripple) {
					rippleBuffer.fill(0, index * 4, index * 4 + 4)
					continue
				}
				rippleBuffer[index * 4] = ripple.x
				rippleBuffer[index * 4 + 1] = ripple.y
				rippleBuffer[index * 4 + 2] = Math.min(1, ripple.age / ripple.life)
				rippleBuffer[index * 4 + 3] = ripple.strength
			}

			gl.useProgram(program)
			gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
			gl.enableVertexAttribArray(positionLocation)
			gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0)
			gl.disable(gl.BLEND)
			gl.uniform2f(state.uniforms.resolution, canvas.width, canvas.height)
			gl.uniform1f(state.uniforms.time, elapsed)
			gl.uniform2f(state.uniforms.pointer, pointer.x, pointer.y)
			gl.uniform1f(state.uniforms.pointerStrength, pointer.strength)
			gl.uniform1f(state.uniforms.theme, theme === 'sepia' ? 1 : theme === 'dark' ? 2 : 0)
			gl.uniform4fv(state.uniforms.pulses, pulseBuffer)
			gl.uniform1i(state.uniforms.pulseCount, Math.min(pulseQueue.length, MAX_PULSES))
			gl.uniform4fv(state.uniforms.ripples, rippleBuffer)
			gl.uniform1i(state.uniforms.rippleCount, Math.min(rippleQueue.length, MAX_RIPPLES))
			gl.drawArrays(gl.TRIANGLES, 0, 3)
			particleLayer.draw(elapsed, canvas.width, canvas.height)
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
			particleLayer.dispose()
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
