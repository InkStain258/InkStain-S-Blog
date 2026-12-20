export type AmbientRipple = {
	x: number
	y: number
	age: number
	life: number
	strength: number
}

type AmbientParticleTheme = 'light' | 'sepia' | 'dark'

type PointerField = {
	x: number
	y: number
	strength: number
}

type DriftParticle = {
	kind: 0 | 1
	x: number
	y: number
	vx: number
	vy: number
	size: number
	rotation: number
	spin: number
	seed: number
	fall: number
	flutter: number
	twinkle: number
	baseAlpha: number
	color: [number, number, number]
}

type Meteor = {
	x: number
	y: number
	vx: number
	vy: number
	age: number
	duration: number
	strength: number
	width: number
	tailLength: number
	seed: number
	ripplesEmitted: number
	rippleCount: number
	nextRippleProgress: number
}

type ParticlePalette = {
	petals: Array<[number, number, number]>
	snow: [number, number, number]
	meteorInk: [number, number, number]
	meteorCore: [number, number, number]
}

const PARTICLE_VERTEX_SOURCE = `
attribute vec2 aPosition;
attribute vec2 aUV;
attribute vec4 aColor;
attribute vec2 aMeta;

varying vec2 vUV;
varying vec4 vColor;
varying vec2 vMeta;

void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
  vUV = aUV;
  vColor = aColor;
  vMeta = aMeta;
}
`

const PARTICLE_FRAGMENT_SOURCE = `
precision mediump float;

uniform float uTime;

varying vec2 vUV;
varying vec4 vColor;
varying vec2 vMeta;

void main() {
  float kind = vMeta.x;
  float seed = vMeta.y;
  vec2 uv = vUV;
  vec3 color = vColor.rgb;
  float alpha = vColor.a;

  if (kind < 0.5) {
    vec2 shape = vec2(uv.x, uv.y * 2.15);
    float radius = length(shape);
    float body = 1.0 - smoothstep(0.72, 1.0, radius);
    float vein = exp(-pow(uv.y * 9.0, 2.0)) * body;
    float fold = smoothstep(0.22, 1.0, radius) * 0.28;
    color = mix(color, color * vec3(0.74, 0.86, 1.02), fold);
    color += vec3(0.09, 0.13, 0.18) * vein;
    gl_FragColor = vec4(color, body * alpha);
    return;
  }

  if (kind < 1.5) {
    float radius = length(uv);
    float angle = atan(uv.y, uv.x);
    float arms = pow(max(0.0, cos(angle * 3.0 + seed * 0.9)), 9.0);
    float branches = pow(max(0.0, cos(angle * 6.0 - seed * 2.2)), 16.0);
    float central = 1.0 - smoothstep(0.06, 0.28, radius);
    float rays = arms * smoothstep(1.02, 0.2, radius);
    float twigs = branches * smoothstep(0.84, 0.24, radius) * 0.62;
    float shape = max(central, max(rays, twigs));
    float halo = exp(-radius * radius * 3.8) * 0.28;
    float shimmer = 0.76 + 0.24 * sin(uTime * 1.7 + seed * 18.0);
    vec3 flakeColor = mix(vec3(0.46, 0.68, 0.92), color, shape);
    gl_FragColor = vec4(flakeColor, (shape + halo) * alpha * shimmer);
    return;
  }

  if (kind < 2.5) {
    float progress = uv.x;
    float taper = mix(0.12, 1.0, smoothstep(0.0, 0.82, progress));
    float body = 1.0 - smoothstep(taper * 0.42, taper, abs(uv.y));
    float tail = pow(smoothstep(0.0, 1.0, progress), 1.45);
    float streak = 0.76 + 0.24 * sin(uv.y * 13.0 + progress * 30.0 + seed * 19.0);
    vec3 tailColor = mix(color * 0.58, color + vec3(0.12, 0.17, 0.2) * progress, pow(progress, 2.4));
    gl_FragColor = vec4(tailColor, body * tail * streak * alpha);
    return;
  }

  float radius = length(uv);
  float core = 1.0 - smoothstep(0.08, 0.38, radius);
  float glow = exp(-radius * radius * 3.8);
  vec3 headColor = mix(color, vec3(1.0), core);
  gl_FragColor = vec4(headColor, clamp(core * 0.92 + glow * 0.62, 0.0, 1.0) * alpha);
}
`

const MAX_PARTICLES_DESKTOP = 180
const MAX_PARTICLES_MOBILE = 88
const MAX_METEORS = 10
const MAX_QUADS = 240
const FLOATS_PER_VERTEX = 10
const VERTICES_PER_QUAD = 6
const CORNERS: ReadonlyArray<[number, number]> = [
	[-1, -1],
	[1, -1],
	[-1, 1],
	[-1, 1],
	[1, -1],
	[1, 1]
]
const TAIL_CORNERS: ReadonlyArray<[number, number]> = [
	[0, -1],
	[1, -1],
	[0, 1],
	[0, 1],
	[1, -1],
	[1, 1]
]

const PALETTES: Record<AmbientParticleTheme, ParticlePalette> = {
	light: {
		petals: [
			[0.1, 0.34, 0.69],
			[0.25, 0.49, 0.79],
			[0.9, 0.96, 1]
		],
		snow: [0.98, 0.995, 1],
		meteorInk: [0.05, 0.21, 0.48],
		meteorCore: [0.92, 0.98, 1]
	},
	sepia: {
		petals: [
			[0.29, 0.44, 0.65],
			[0.45, 0.57, 0.73],
			[0.94, 0.96, 0.99]
		],
		snow: [0.99, 0.99, 1],
		meteorInk: [0.24, 0.36, 0.54],
		meteorCore: [0.96, 0.98, 1]
	},
	dark: {
		petals: [
			[0.64, 0.84, 1],
			[0.34, 0.6, 0.92],
			[0.94, 0.98, 1]
		],
		snow: [0.95, 0.99, 1],
		meteorInk: [0.23, 0.48, 0.82],
		meteorCore: [0.88, 0.97, 1]
	}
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
	const vertexShader = compileShader(gl, gl.VERTEX_SHADER, PARTICLE_VERTEX_SOURCE)
	const fragmentShader = compileShader(gl, gl.FRAGMENT_SHADER, PARTICLE_FRAGMENT_SOURCE)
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

function clamp(value: number, minimum: number, maximum: number) {
	return Math.min(maximum, Math.max(minimum, value))
}

export class AmbientParticleLayer {
	private readonly gl: WebGLRenderingContext
	private readonly compact: boolean
	private readonly emitRipple: (x: number, y: number, strength: number, life: number) => void
	private readonly palette: ParticlePalette
	private readonly program: WebGLProgram | null
	private readonly buffer: WebGLBuffer | null
	private readonly positionLocation: number
	private readonly uvLocation: number
	private readonly colorLocation: number
	private readonly metaLocation: number
	private readonly timeLocation: WebGLUniformLocation | null
	private readonly vertices = new Float32Array(MAX_QUADS * VERTICES_PER_QUAD * FLOATS_PER_VERTEX)
	private readonly particles: DriftParticle[] = []
	private readonly meteors: Meteor[] = []
	private readonly pendingMeteors: Array<{ delay: number; meteor: Meteor }> = []
	private nextShowerAt: number
	private vertexCount = 0

	constructor(
		gl: WebGLRenderingContext,
		theme: AmbientParticleTheme,
		compact: boolean,
		emitRipple: (x: number, y: number, strength: number, life: number) => void
	) {
		this.gl = gl
		this.compact = compact
		this.emitRipple = emitRipple
		this.palette = PALETTES[theme]
		this.program = createProgram(gl)
		this.buffer = this.program ? gl.createBuffer() : null
		this.positionLocation = this.program ? gl.getAttribLocation(this.program, 'aPosition') : -1
		this.uvLocation = this.program ? gl.getAttribLocation(this.program, 'aUV') : -1
		this.colorLocation = this.program ? gl.getAttribLocation(this.program, 'aColor') : -1
		this.metaLocation = this.program ? gl.getAttribLocation(this.program, 'aMeta') : -1
		this.timeLocation = this.program ? gl.getUniformLocation(this.program, 'uTime') : null
		this.nextShowerAt = 0.8 + Math.random() * 0.7
		this.createParticles()
	}

	get enabled() {
		return Boolean(this.program && this.buffer)
	}

	update(deltaSeconds: number, elapsed: number, aspect: number, pointer: PointerField, ripples: AmbientRipple[]) {
		if (!this.enabled) return
		const delta = clamp(deltaSeconds, 0.001, 0.06)
		this.updateMeteors(delta, elapsed)

		for (const particle of this.particles) {
			const phase = elapsed * particle.flutter + particle.seed * 6.283185
			const fieldX = Math.sin(particle.y * 6.2 + elapsed * 0.28 + particle.seed * 1.7) * 0.016
			const fieldY = Math.cos(particle.x * aspect * 5.4 + elapsed * 0.23 + particle.seed) * 0.013
			const lateral = particle.kind === 0 ? Math.cos(phase) * 0.044 : Math.sin(phase) * 0.019
			const lift = particle.kind === 0 ? Math.sin(phase) * 0.028 : 0
			const targetVx = fieldX + lateral + Math.sin(particle.y * 4.1 - elapsed * 0.15) * 0.008
			const targetVy = -particle.fall + fieldY + lift
			const response = Math.min(1, delta * (particle.kind === 0 ? 1.35 : 0.95))
			particle.vx += (targetVx - particle.vx) * response
			particle.vy += (targetVy - particle.vy) * Math.min(1, delta * 0.82)

			for (const ripple of ripples) {
				const rippleAge = clamp(ripple.age / ripple.life, 0, 1)
				const dx = (particle.x - ripple.x) * aspect
				const dy = particle.y - ripple.y
				const distance = Math.hypot(dx, dy) || 0.0001
				const reach = 0.045 + clamp(ripple.strength, 0, 0.6) * 0.075
				const front = 0.008 + rippleAge * reach
				const band = 0.004 + rippleAge * 0.006
				const offset = distance - front
				const envelope = Math.exp(-(offset * offset) / (band * band)) * Math.pow(1 - rippleAge, 2.1) * ripple.strength
				const wave = Math.sin(offset * 72 - rippleAge * 5.2) * envelope
				particle.vx += (dx / distance) * wave * 0.18 * delta
				particle.vy += (dy / distance) * wave * 0.18 * delta
			}

			const pointerDx = (particle.x - pointer.x) * aspect
			const pointerDy = particle.y - pointer.y
			const pointerDistance = Math.hypot(pointerDx, pointerDy) || 0.0001
			const pointerForce = Math.exp(-pointerDistance * pointerDistance * 15) * pointer.strength
			particle.vx += (pointerDx / pointerDistance) * pointerForce * 0.14 * delta
			particle.vy += (pointerDy / pointerDistance) * pointerForce * 0.14 * delta

			for (const meteor of this.meteors) {
				const meteorDx = (particle.x - meteor.x) * aspect
				const meteorDy = particle.y - meteor.y
				const meteorDistance = Math.hypot(meteorDx, meteorDy) || 0.0001
				const fade = Math.max(0, 1 - meteor.age / meteor.duration)
				const wake = Math.exp(-meteorDistance * meteorDistance * 25) * fade * meteor.strength
				particle.vx += (meteor.vx * 0.56 + (meteorDx / meteorDistance) * 0.34) * wake * 0.72 * delta
				particle.vy += (meteor.vy * 0.56 + (meteorDy / meteorDistance) * 0.34) * wake * 0.72 * delta
			}

			particle.vx = clamp(particle.vx, -0.16, 0.16)
			particle.vy = clamp(particle.vy, -0.18, 0.18)
			particle.x += particle.vx * delta
			particle.y += particle.vy * delta
			particle.rotation += particle.spin * delta

			if (particle.y < -0.06) {
				particle.y = 1.06
				particle.x = Math.random()
				particle.vy = -Math.abs(particle.vy) * 0.55
			}
			if (particle.x < -0.07) particle.x = 1.07
			if (particle.x > 1.07) particle.x = -0.07
		}
	}

	draw(elapsed: number, width: number, height: number) {
		if (!this.enabled || !this.program || !this.buffer) return
		const aspect = width / Math.max(1, height)
		this.vertexCount = 0

		for (const particle of this.particles) {
			const edgeFade = Math.min(1, (particle.x + 0.035) * 11, (1.035 - particle.x) * 11, (particle.y + 0.035) * 11, (1.035 - particle.y) * 11)
			const wobble = 0.84 + 0.16 * Math.sin(elapsed * particle.twinkle + particle.seed * 13)
			const alpha = clamp(particle.baseAlpha * edgeFade * wobble, 0, 1)
			this.pushParticle(particle, alpha, aspect)
		}

		for (const meteor of this.meteors) {
			const progress = clamp(meteor.age / meteor.duration, 0, 1)
			const fade = Math.pow(Math.sin(Math.PI * progress), 0.55)
			this.pushMeteorTail(meteor, meteor.width * 2.15, this.palette.meteorInk, 0.2 * fade, aspect)
			this.pushMeteorTail(meteor, meteor.width * 0.72, this.palette.meteorCore, 0.7 * fade, aspect)
			this.pushBillboard(3, meteor.x, meteor.y, meteor.width * 1.85, 0, this.palette.meteorCore, 0.84 * fade, meteor.seed, aspect)
		}

		if (!this.vertexCount) return
		const gl = this.gl
		if (this.buffer === null) return
		gl.useProgram(this.program)
		gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer)
		gl.bufferData(gl.ARRAY_BUFFER, this.vertices.subarray(0, this.vertexCount * FLOATS_PER_VERTEX), gl.DYNAMIC_DRAW)
		const stride = FLOATS_PER_VERTEX * Float32Array.BYTES_PER_ELEMENT
		if (this.positionLocation >= 0) {
			gl.enableVertexAttribArray(this.positionLocation)
			gl.vertexAttribPointer(this.positionLocation, 2, gl.FLOAT, false, stride, 0)
		}
		if (this.uvLocation >= 0) {
			gl.enableVertexAttribArray(this.uvLocation)
			gl.vertexAttribPointer(this.uvLocation, 2, gl.FLOAT, false, stride, 2 * Float32Array.BYTES_PER_ELEMENT)
		}
		if (this.colorLocation >= 0) {
			gl.enableVertexAttribArray(this.colorLocation)
			gl.vertexAttribPointer(this.colorLocation, 4, gl.FLOAT, false, stride, 4 * Float32Array.BYTES_PER_ELEMENT)
		}
		if (this.metaLocation >= 0) {
			gl.enableVertexAttribArray(this.metaLocation)
			gl.vertexAttribPointer(this.metaLocation, 2, gl.FLOAT, false, stride, 8 * Float32Array.BYTES_PER_ELEMENT)
		}
		if (this.timeLocation) gl.uniform1f(this.timeLocation, elapsed)
		gl.enable(gl.BLEND)
		gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
		gl.drawArrays(gl.TRIANGLES, 0, this.vertexCount)
		gl.disable(gl.BLEND)
	}

	dispose() {
		if (this.buffer) this.gl.deleteBuffer(this.buffer)
		if (this.program) this.gl.deleteProgram(this.program)
	}

	private createParticles() {
		const count = this.compact ? MAX_PARTICLES_MOBILE : MAX_PARTICLES_DESKTOP
		const petalCount = Math.round(count * 0.42)
		for (let index = 0; index < count; index++) {
			const petal = index < petalCount
			const seed = Math.random()
			const color = petal ? this.palette.petals[Math.floor(Math.random() * this.palette.petals.length)] : this.palette.snow
			this.particles.push({
				kind: petal ? 0 : 1,
				x: Math.random(),
				y: Math.random(),
				vx: (Math.random() - 0.5) * 0.03,
				vy: petal ? -0.022 - Math.random() * 0.018 : -0.03 - Math.random() * 0.022,
				size: petal ? 0.0072 + Math.random() * 0.0052 : 0.0034 + Math.random() * 0.0045,
				rotation: Math.random() * Math.PI * 2,
				spin: petal ? (Math.random() - 0.5) * 1.15 : (Math.random() - 0.5) * 0.32,
				seed,
				fall: petal ? 0.026 + Math.random() * 0.012 : 0.034 + Math.random() * 0.016,
				flutter: petal ? 0.72 + Math.random() * 0.65 : 0.28 + Math.random() * 0.34,
				twinkle: petal ? 0.7 + Math.random() * 0.55 : 1.25 + Math.random() * 1.2,
				baseAlpha: petal ? 0.52 + seed * 0.3 : 0.62 + seed * 0.31,
				color
			})
		}
	}

	private updateMeteors(delta: number, elapsed: number) {
		if (elapsed >= this.nextShowerAt) this.scheduleShower(elapsed)

		for (let index = this.pendingMeteors.length - 1; index >= 0; index--) {
			const pending = this.pendingMeteors[index]
			pending.delay -= delta
			if (pending.delay <= 0) {
				if (this.meteors.length < MAX_METEORS) this.meteors.push(pending.meteor)
				this.pendingMeteors.splice(index, 1)
			}
		}

		for (let index = this.meteors.length - 1; index >= 0; index--) {
			const meteor = this.meteors[index]
			meteor.x += meteor.vx * delta
			meteor.y += meteor.vy * delta
			meteor.age += delta
			const progress = clamp(meteor.age / meteor.duration, 0, 1)
			if (meteor.ripplesEmitted < meteor.rippleCount && progress >= meteor.nextRippleProgress) {
				if (meteor.x > 0.015 && meteor.x < 0.985 && meteor.y > 0.015 && meteor.y < 0.985) {
					const strength = meteor.strength * (1 - meteor.ripplesEmitted * 0.16)
					this.emitRipple(clamp(meteor.x, 0, 1), clamp(meteor.y, 0, 1), strength, 1.15 + meteor.seed * 0.35)
				}
				meteor.ripplesEmitted += 1
				meteor.nextRippleProgress += 0.34 + meteor.seed * 0.08
			}
			if (meteor.age >= meteor.duration || meteor.x < -0.4 || meteor.x > 1.4 || meteor.y < -0.4 || meteor.y > 1.4) {
				this.meteors.splice(index, 1)
			}
		}
	}

	private scheduleShower(elapsed: number) {
		const wanted = this.compact ? 4 + Math.floor(Math.random() * 2) : 7 + Math.floor(Math.random() * 3)
		const room = MAX_METEORS - this.meteors.length - this.pendingMeteors.length
		const count = Math.min(wanted, Math.max(0, room))
		if (count === 0) {
			this.nextShowerAt = elapsed + 1.2
			return
		}

		const fromLeft = Math.random() < 0.5
		for (let index = 0; index < count; index++) {
			const seed = Math.random()
			const lane = count > 1 ? index / (count - 1) - 0.5 : 0
			const startX = fromLeft ? -0.2 - seed * 0.05 : 1.2 + seed * 0.05
			const endX = fromLeft ? 1.18 + seed * 0.04 : -0.18 - seed * 0.04
			const startY = clamp(0.86 + Math.random() * 0.16 + lane * 0.22, 0.66, 1.16)
			const endY = clamp(-0.18 - Math.random() * 0.18 + lane * 0.1, -0.48, 0.08)
			const duration = (this.compact ? 1.9 : 1.55) + Math.random() * (this.compact ? 0.72 : 0.85)
			const delay = index === 0 ? 0 : index * (0.065 + seed * 0.035) + Math.random() * 0.09
			this.pendingMeteors.push({
				delay,
				meteor: {
					x: startX,
					y: startY,
					vx: (endX - startX) / duration,
					vy: (endY - startY) / duration,
					age: 0,
					duration,
					strength: 0.11 + seed * 0.1,
					width: 0.0028 + seed * 0.0023,
					tailLength: 0.14 + Math.random() * 0.1,
					seed,
					ripplesEmitted: 0,
					rippleCount: seed > 0.7 ? 2 : 1,
					nextRippleProgress: 0.3 + Math.random() * 0.18
				}
			})
		}
		this.nextShowerAt = elapsed + (this.compact ? 4.8 : 3.6) + Math.random() * (this.compact ? 2.2 : 2.4)
	}

	private pushParticle(particle: DriftParticle, alpha: number, aspect: number) {
		const cosine = Math.cos(particle.rotation)
		const sine = Math.sin(particle.rotation)
		for (const [cornerX, cornerY] of CORNERS) {
			const localX = cornerX * particle.size
			const localY = cornerY * particle.size
			const rotatedX = localX * cosine - localY * sine
			const rotatedY = localX * sine + localY * cosine
			this.writeVertex(
				particle.x * 2 - 1 + (rotatedX * 2) / aspect,
				particle.y * 2 - 1 + rotatedY * 2,
				cornerX,
				cornerY,
				particle.color[0],
				particle.color[1],
				particle.color[2],
				alpha,
				particle.kind,
				particle.seed
			)
		}
	}

	private pushBillboard(
		kind: number,
		x: number,
		y: number,
		size: number,
		rotation: number,
		color: [number, number, number],
		alpha: number,
		seed: number,
		aspect: number
	) {
		const cosine = Math.cos(rotation)
		const sine = Math.sin(rotation)
		for (const [cornerX, cornerY] of CORNERS) {
			const localX = cornerX * size
			const localY = cornerY * size
			const rotatedX = localX * cosine - localY * sine
			const rotatedY = localX * sine + localY * cosine
			this.writeVertex(x * 2 - 1 + (rotatedX * 2) / aspect, y * 2 - 1 + rotatedY * 2, cornerX, cornerY, color[0], color[1], color[2], alpha, kind, seed)
		}
	}

	private pushMeteorTail(meteor: Meteor, width: number, color: [number, number, number], alpha: number, aspect: number) {
		const directionLength = Math.hypot(meteor.vx * aspect, meteor.vy) || 0.0001
		const directionX = (meteor.vx * aspect) / directionLength
		const directionY = meteor.vy / directionLength
		const normalX = -directionY
		const normalY = directionX
		for (const [progress, side] of TAIL_CORNERS) {
			const along = (progress - 1) * meteor.tailLength
			const across = side * width
			const offsetX = directionX * along + normalX * across
			const offsetY = directionY * along + normalY * across
			this.writeVertex(
				meteor.x * 2 - 1 + (offsetX * 2) / aspect,
				meteor.y * 2 - 1 + offsetY * 2,
				progress,
				side,
				color[0],
				color[1],
				color[2],
				alpha,
				2,
				meteor.seed
			)
		}
	}

	private writeVertex(
		positionX: number,
		positionY: number,
		uvX: number,
		uvY: number,
		red: number,
		green: number,
		blue: number,
		alpha: number,
		kind: number,
		seed: number
	) {
		const offset = this.vertexCount * FLOATS_PER_VERTEX
		this.vertices[offset] = positionX
		this.vertices[offset + 1] = positionY
		this.vertices[offset + 2] = uvX
		this.vertices[offset + 3] = uvY
		this.vertices[offset + 4] = red
		this.vertices[offset + 5] = green
		this.vertices[offset + 6] = blue
		this.vertices[offset + 7] = alpha
		this.vertices[offset + 8] = kind
		this.vertices[offset + 9] = seed
		this.vertexCount += 1
	}
}
