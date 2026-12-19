'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ExternalLink, Music2, Pause, Play, SkipBack, SkipForward } from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader, PageShell } from '@/components/ui/page-shell'
import { StateView } from '@/components/ui/state-view'
import { Button } from '@/components/ui/button'

type Track = {
	file: string
	title: string
	artist?: string
	license?: string
	source?: string
	duration?: number
	genre?: string
}

function formatTime(seconds?: number) {
	if (!seconds || !Number.isFinite(seconds)) return '00:00'
	return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`
}

function licenseLabel(url?: string) {
	if (!url) return '未标注'
	if (url.includes('publicdomain/zero')) return 'CC0'
	if (url.includes('publicdomain')) return '公有领域'
	const match = url.match(/licenses\/([a-z-]+)\/([\d.]+)/)
	if (match) return `CC ${match[1].toUpperCase()} ${match[2]}`
	return 'Creative Commons'
}

export default function MusicPage() {
	const [tracks, setTracks] = useState<Track[]>([])
	const [loading, setLoading] = useState(true)
	const [error, setError] = useState<string | null>(null)
	const [current, setCurrent] = useState<number | null>(null)
	const [playing, setPlaying] = useState(false)
	const [elapsed, setElapsed] = useState(0)
	const [duration, setDuration] = useState(0)
	const audioRef = useRef<HTMLAudioElement | null>(null)

	const load = useCallback(async (signal?: AbortSignal) => {
		setLoading(true)
		setError(null)
		try {
			const response = await fetch('/music/bgm/playlist.json', { cache: 'no-cache', signal })
			if (!response.ok) throw new Error(`HTTP ${response.status}`)
			const data = await response.json()
			if (!Array.isArray(data)) throw new Error('播放列表格式错误')
			setTracks(data as Track[])
		} catch (cause) {
			if ((cause as Error)?.name === 'AbortError') return
			setError('播放列表加载失败，请稍后重试。')
			setTracks([])
		} finally {
			if (!signal?.aborted) setLoading(false)
		}
	}, [])

	useEffect(() => {
		const controller = new AbortController()
		void load(controller.signal)
		return () => {
			controller.abort()
			audioRef.current?.pause()
		}
	}, [load])

	const selectTrack = async (index: number) => {
		const audio = audioRef.current
		const track = tracks[index]
		if (!audio || !track) return

		if (current === index) {
			if (audio.paused) {
				try {
					await audio.play()
					setPlaying(true)
				} catch {
					toast.error('浏览器阻止了播放，请再点一次播放按钮。')
				}
			} else {
				audio.pause()
				setPlaying(false)
			}
			return
		}

		audio.src = track.file
		audio.currentTime = 0
		setCurrent(index)
		setElapsed(0)
		setDuration(track.duration ?? 0)
		try {
			await audio.play()
			setPlaying(true)
		} catch {
			setPlaying(false)
			toast.error('播放失败，请检查浏览器音频权限或稍后重试。')
		}
	}

	const stepTrack = (direction: 1 | -1) => {
		if (!tracks.length) return
		const next = current === null ? 0 : (current + direction + tracks.length) % tracks.length
		void selectTrack(next)
	}

	const activeTrack = current === null ? null : tracks[current]
	const trackDuration = duration || activeTrack?.duration || 0

	return (
		<PageShell width='standard'>
			<PageHeader
				icon={Music2}
				eyebrow='Music'
				title='背景音乐'
				description='边写边听。所有曲目均为 Creative Commons / 公有领域授权，来源与许可证逐条标明。'
				count={loading ? '…' : `${tracks.length} 首`}
				className='mb-8'
			/>

			<audio
				ref={audioRef}
				preload='none'
				onPlay={() => setPlaying(true)}
				onPause={() => setPlaying(false)}
				onEnded={() => {
					if (tracks.length > 1) stepTrack(1)
					else setPlaying(false)
				}}
				onTimeUpdate={event => setElapsed(event.currentTarget.currentTime)}
				onLoadedMetadata={event => {
					const nextDuration = event.currentTarget.duration
					if (Number.isFinite(nextDuration)) setDuration(nextDuration)
				}}
			/>

			{activeTrack && (
				<div className='glass-2 ink-fade-up mb-5 rounded-2xl p-4'>
					<div className='flex items-center gap-4'>
						<Button variant='ghost' size='icon' onClick={() => stepTrack(-1)} aria-label='上一首'>
							<SkipBack className='h-4 w-4' />
						</Button>
						<Button variant='primary' size='icon' onClick={() => void selectTrack(current ?? 0)} aria-label={playing ? '暂停' : '播放'}>
							{playing ? <Pause className='h-4 w-4' /> : <Play className='ml-0.5 h-4 w-4' />}
						</Button>
						<Button variant='ghost' size='icon' onClick={() => stepTrack(1)} aria-label='下一首'>
							<SkipForward className='h-4 w-4' />
						</Button>
						<div className='min-w-0 flex-1'>
							<div className='flex items-baseline justify-between gap-3'>
								<div className='min-w-0'>
									<div className='truncate text-[13px] font-medium'>{activeTrack.title}</div>
									<div className='text-secondary mt-0.5 truncate text-[10.5px]'>{activeTrack.artist || '未知艺术家'}</div>
								</div>
								<span className='text-secondary shrink-0 text-[10.5px] tabular-nums'>
									{formatTime(elapsed)} / {formatTime(trackDuration)}
								</span>
							</div>
							<input
								type='range'
								min={0}
								max={Math.max(trackDuration, 1)}
								step={1}
								value={Math.min(elapsed, trackDuration || 1)}
								aria-label='播放进度'
								onChange={event => {
									const nextTime = Number(event.target.value)
									if (audioRef.current) audioRef.current.currentTime = nextTime
									setElapsed(nextTime)
								}}
								className='range-track mt-2 w-full'
							/>
						</div>
					</div>
				</div>
			)}

			{loading && (
				<div className='space-y-2' aria-hidden>
					{Array.from({ length: 5 }, (_, index) => (
						<div key={index} className='glass-1 h-[68px] rounded-2xl p-3'>
							<div className='skeleton-bar h-9 w-9 rounded-full' />
						</div>
					))}
				</div>
			)}

			{!loading && error && tracks.length === 0 && (
				<div className='glass-1 rounded-2xl'>
					<StateView kind='error' title='音乐暂时没有加载出来' hint={error} action='重新加载' onAction={() => void load()} />
				</div>
			)}

			{!loading && !error && tracks.length === 0 && <StateView kind='empty' title='播放列表为空' hint='往 public/music/bgm/playlist.json 里添加曲目后刷新。' />}

			{!loading && tracks.length > 0 && (
				<div className='space-y-2'>
					{tracks.map((track, index) => {
						const active = current === index
						return (
							<div
								key={track.file}
								className={`glass-1 flex items-center gap-3 rounded-2xl p-3 transition-colors ${active ? 'border-brand/50' : 'hover:border-brand/25'}`}>
								<Button
									variant={active ? 'primary' : 'secondary'}
									size='icon'
									onClick={() => void selectTrack(index)}
									aria-label={active && playing ? `暂停 ${track.title}` : `播放 ${track.title}`}
									title={active && playing ? '暂停' : '播放'}>
									{active && playing ? <Pause className='h-3.5 w-3.5' /> : <Play className='ml-0.5 h-3.5 w-3.5' />}
								</Button>

								<div className='min-w-0 flex-1'>
									<div className='truncate text-[13px] font-medium'>{track.title}</div>
									<div className='text-secondary mt-0.5 truncate text-[11px]'>
										{track.artist || '未知艺术家'}
										{track.genre ? ` · ${track.genre}` : ''}
									</div>
								</div>

								<span className='text-secondary hidden shrink-0 text-[11px] tabular-nums sm:inline'>{formatTime(track.duration)}</span>
								<span className='border-brand/20 bg-brand/5 text-brand-ink hidden shrink-0 rounded-full border px-2 py-0.5 text-[10px] sm:inline'>
									{licenseLabel(track.license)}
								</span>
								{track.source && (
									<a
										href={track.source}
										target='_blank'
										rel='noreferrer'
										className='text-secondary hover:text-brand-ink shrink-0 transition-colors'
										title='查看来源与授权'
										aria-label={`${track.title} 的来源与授权`}>
										<ExternalLink className='h-3.5 w-3.5' />
									</a>
								)}
							</div>
						)
					})}
				</div>
			)}

			<p className='text-secondary mt-6 text-[11px] leading-relaxed opacity-70'>
				所有曲目均来自 archive.org 的开放授权音频，作者信息与许可证见每行右侧链接。若你是权利人且不希望作品在此展示，请联系我删除。
			</p>
		</PageShell>
	)
}
