'use client'

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import dayjs from 'dayjs'
import { Loader2, Search as SearchIcon } from 'lucide-react'
import { PageHeader, PageShell } from '@/components/ui/page-shell'
import { StateView } from '@/components/ui/state-view'
import { Button } from '@/components/ui/button'
import { playSound } from '@/lib/sound-effects'

type Hit = {
	s: string
	t: string
	d: string
	c?: string
	g?: string[]
	snippet?: string
	score?: number
}

function SearchInner() {
	const router = useRouter()
	const searchParams = useSearchParams()
	const urlQuery = searchParams.get('q') ?? ''
	const [text, setText] = useState(urlQuery)
	const [hits, setHits] = useState<Hit[]>([])
	const [total, setTotal] = useState(0)
	const [took, setTook] = useState<number | null>(null)
	const [loading, setLoading] = useState(false)
	const [error, setError] = useState<string | null>(null)
	const requestRef = useRef(0)

	useEffect(() => setText(urlQuery), [urlQuery])

	const run = useCallback(async (queryText: string, signal?: AbortSignal) => {
		const query = queryText.trim()
		const requestId = ++requestRef.current
		if (!query) {
			setHits([])
			setTotal(0)
			setTook(null)
			setError(null)
			setLoading(false)
			return
		}

		setLoading(true)
		setError(null)
		try {
			const response = await fetch(`/api/search?q=${encodeURIComponent(query)}`, { signal })
			if (!response.ok) throw new Error(`HTTP ${response.status}`)
			const data = (await response.json()) as { hits?: Hit[]; total?: number; took?: number }
			if (requestId !== requestRef.current) return
			setHits(data.hits ?? [])
			setTotal(data.total ?? data.hits?.length ?? 0)
			setTook(typeof data.took === 'number' ? data.took : null)
		} catch (cause) {
			if ((cause as Error)?.name === 'AbortError' || requestId !== requestRef.current) return
			setHits([])
			setTotal(0)
			setTook(null)
			setError('搜索服务暂时没有响应，请稍后重试。')
			playSound('error')
		} finally {
			if (requestId === requestRef.current) setLoading(false)
		}
	}, [])

	useEffect(() => {
		const controller = new AbortController()
		void run(urlQuery, controller.signal)
		return () => controller.abort()
	}, [urlQuery, run])

	const submit = (event: React.FormEvent) => {
		event.preventDefault()
		const query = text.trim()
		if (!query) {
			router.push('/search')
			return
		}
		if (query === urlQuery.trim()) {
			void run(query)
			return
		}
		router.push(`/search?q=${encodeURIComponent(query)}`)
	}

	const meta = useMemo(() => {
		if (!urlQuery.trim()) return '等待输入'
		if (loading) return '检索中…'
		if (error) return '请求失败'
		const parts = [`${total} 条结果`]
		if (took !== null) parts.push(`${took} ms`)
		return parts.join(' · ')
	}, [urlQuery, loading, error, total, took])

	const hasQuery = Boolean(urlQuery.trim())

	return (
		<PageShell width='reading'>
			<PageHeader
				back={{ href: '/blog', label: '返回博客' }}
				eyebrow='Search'
				title='搜索'
				description='标题、标签、摘要与正文一起检索；也可以按 ⌘ / Ctrl + K 随时唤起。'
				count={meta}
			/>

			<form onSubmit={submit} role='search' className='glass-1 mt-6 flex items-center gap-2 rounded-2xl px-4 py-2.5'>
				<SearchIcon className='text-secondary h-4 w-4 shrink-0' />
				<input
					autoFocus
					value={text}
					onChange={event => setText(event.target.value)}
					placeholder='搜标题、标签、摘要或正文…'
					aria-label='搜索关键词'
					className='placeholder:text-secondary/70 min-w-0 flex-1 bg-transparent text-[14px] outline-none'
				/>
				{loading ? <Loader2 className='text-secondary h-4 w-4 animate-spin' aria-label='检索中' /> : null}
				<Button type='submit' variant='secondary' size='sm'>
					搜索
				</Button>
			</form>

			<div className='mt-6 space-y-2.5' aria-live='polite'>
				{loading &&
					Array.from({ length: 3 }, (_, index) => (
						<div key={index} className='glass-1 rounded-xl px-4 py-4' aria-hidden>
							<div className='skeleton-bar h-3 w-28' />
							<div className='skeleton-bar mt-3 h-5 w-2/3' />
							<div className='skeleton-bar mt-3 h-3 w-full' />
						</div>
					))}

				{!loading && error && (
					<div className='glass-1 rounded-2xl'>
						<StateView kind='error' title='搜索暂时不可用' hint={error} action='重新搜索' onAction={() => void run(urlQuery)} />
					</div>
				)}

				{!loading && !error && hasQuery && hits.length === 0 && (
					<StateView kind='empty' title={`没有找到「${urlQuery}」`} hint='换个更短的词试试，或只保留两三个关键字。' action='去归档翻翻' href='/archive' />
				)}

				{!loading && !error && !hasQuery && <StateView kind='empty' title='输入关键词开始搜索' hint='支持标题、标签、分类、摘要和正文；结果会按相关度排序。' />}

				{!loading &&
					!error &&
					hits.map(hit => (
						<Link key={hit.s} href={`/blog/${hit.s}`} className='glass-1 hover:border-brand/40 group block rounded-xl px-4 py-3.5 transition-colors'>
							<div className='text-secondary flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px]'>
								<span className='handwriting tabular-nums'>{dayjs(hit.d).format('YYYY-MM-DD')}</span>
								{hit.c ? <span className='text-brand-ink/80'>{hit.c}</span> : null}
								{(hit.g || []).slice(0, 3).map(tag => (
									<span key={tag} className='text-secondary/80'>
										#{tag}
									</span>
								))}
							</div>
							<h2 className='group-hover:text-brand-ink mt-1.5 text-[15.5px] font-medium transition-colors'>{hit.t}</h2>
							{hit.snippet ? <p className='text-secondary mt-1 line-clamp-2 text-[12.5px] leading-relaxed'>{hit.snippet}</p> : null}
						</Link>
					))}
			</div>
		</PageShell>
	)
}

export default function SearchPage() {
	return (
		<Suspense
			fallback={
				<PageShell width='reading'>
					<div className='glass-1 rounded-2xl'>
						<StateView kind='loading' title='正在准备搜索…' />
					</div>
				</PageShell>
			}>
			<SearchInner />
		</Suspense>
	)
}
