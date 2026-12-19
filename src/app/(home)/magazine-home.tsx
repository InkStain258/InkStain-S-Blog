'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import dayjs from 'dayjs'
import { ArrowRight, ArrowUpRight, BookMarked, ChevronRight, Clock3, PenLine } from 'lucide-react'
import { useBlogIndex } from '@/hooks/use-blog-index'
import { groupSeries } from '@/lib/series'
import { plainInline } from '@/lib/utils'
import PostList from '@/components/post-list'
import { SmartImage } from '@/components/smart-image'
import InlinePlayer from '@/components/inline-player'
import MonthCalendar from '@/components/month-calendar'
import pictures from '@/app/pictures/list.json'
import { getSiteClock, type SiteClock } from '@/lib/site-time'
import { Reveal, TiltSurface } from '@/components/ui/motion-primitives'

const CN_NUM = ['壹', '贰', '叁', '肆']

function SectionHead({
	seal,
	kicker,
	title,
	href,
	link,
	compact = false
}: {
	seal: string
	kicker: string
	title: string
	href?: string
	link?: string
	compact?: boolean
}) {
	return (
		<div className={compact ? 'x-section-head x-section-head--compact' : 'x-section-head'}>
			<div className='x-section-head__title'>
				<span className='x-section-head__seal' aria-hidden>
					{seal}
				</span>
				<div>
					<span className='ink-kicker'>{kicker}</span>
					<h2>{title}</h2>
				</div>
			</div>
			{href && link && (
				<Link href={href} className='x-section-head__link'>
					{link}
					<ChevronRight className='h-3.5 w-3.5' />
				</Link>
			)}
		</div>
	)
}

export default function MagazineHome() {
	const { items, loading } = useBlogIndex()
	const [siteNow, setSiteNow] = useState<SiteClock | null>(null)
	const router = useRouter()

	useEffect(() => {
		setSiteNow(getSiteClock())
	}, [])

	const goToDay = (day: string) => {
		const hit = items.find(it => dayjs(it.date).format('YYYY-MM-DD') === day)
		if (hit) router.push(`/blog/${hit.slug}`)
	}

	const sorted = useMemo(() => [...items].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()), [items])
	const hero = sorted[0]
	const quick = sorted.slice(1, 5)
	const big = sorted[5]
	const small = sorted.slice(6, 8)
	const rest = sorted.slice(8, 18)

	const seriesGroups = useMemo(() => {
		const map = new Map<string, ReturnType<typeof groupSeries>>()
		for (const g of groupSeries(items)) {
			const root = g.categoryPath?.[0] || '未归类'
			map.set(root, [...(map.get(root) ?? []), g])
		}
		return [...map.entries()].sort((a, b) => b[1].length - a[1].length)
	}, [items])
	const seriesCount = useMemo(() => seriesGroups.reduce((n, [, list]) => n + list.length, 0), [seriesGroups])

	const tags = useMemo(() => {
		const m = new Map<string, number>()
		for (const it of items) for (const t of it.tags || []) m.set(t, (m.get(t) ?? 0) + 1)
		return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
	}, [items])

	const tagTotal = useMemo(() => {
		const set = new Set<string>()
		for (const it of items) for (const t of it.tags || []) set.add(t)
		return set.size
	}, [items])

	const categoryCount = useMemo(() => {
		const set = new Set<string>()
		for (const it of items) {
			const leaf = it.categoryPath?.length ? it.categoryPath[it.categoryPath.length - 1] : it.category
			if (leaf) set.add(leaf)
		}
		return set.size
	}, [items])

	const { monthly, monthMax, latestLabel } = useMemo(() => {
		if (!siteNow) return { monthly: [], monthMax: 1, latestLabel: '—' }
		const buckets: { key: string; label: string; n: number }[] = []
		const now = dayjs(`${siteNow.dateKey}T12:00:00`)
		for (let i = 11; i >= 0; i--) {
			const d = now.subtract(i, 'month')
			buckets.push({ key: d.format('YYYY-MM'), label: d.format('M 月'), n: 0 })
		}
		const index = new Map(buckets.map((b, i) => [b.key, i]))
		for (const it of items) {
			const k = dayjs(it.date).format('YYYY-MM')
			const i = index.get(k)
			if (i !== undefined) buckets[i].n += 1
		}
		const latest = items.reduce((acc, it) => (it.date > acc ? it.date : acc), '')
		return {
			monthly: buckets,
			monthMax: Math.max(1, ...buckets.map(b => b.n)),
			latestLabel: latest ? dayjs(latest).format('M 月 D 日') : '—'
		}
	}, [items, siteNow])

	const explore = [
		{ href: '/archive', glyph: '档', title: '归档', sub: '按时间翻' },
		{ href: '/series', glyph: '卷', title: '系列', sub: '依题成卷' },
		{ href: '/projects', glyph: '作', title: '项目', sub: '造物手记' },
		{ href: '/guestbook', glyph: '笺', title: '留言', sub: '题壁留声' }
	]

	return (
		<div className='x-home'>
			<header className='x-masthead ink-fade-up'>
				<span aria-hidden className='x-masthead__mist' />
				<div className='x-masthead__top'>
					<span className='x-masthead__wordmark'>
						<i aria-hidden />
						InkStain
						<em>墨痕 · 手记</em>
					</span>
					<span className='x-masthead__date'>{siteNow?.dateLabel ?? ' '}</span>
				</div>

				<div className='x-masthead__body'>
					<div className='x-masthead__copy'>
						<span className='ink-kicker'>墨潮 · 卷首</span>
						<h1 className='x-masthead__title ink-title-gold'>
							赋术予文
							<br />
							<span>泼墨为痕</span>
						</h1>
						<p className='x-masthead__lede'>原想着给未来脑腐的自己留下一片清醒的慰藉，实际上只是一个可怜虫找的一片栖身之所罢。</p>
					</div>

					<aside className='x-masthead__issue' aria-label='卷首信息'>
						<span className='x-masthead__seal'>墨</span>
						<span className='ink-vertical x-masthead__vertical'>墨潮 · 卷首</span>
						<span className='x-masthead__issue-meta'>
							{loading ? '—' : `${items.length} 篇`}
							<i aria-hidden />
							{seriesCount} 卷系列
						</span>
					</aside>

					<span aria-hidden className='x-masthead__watermark'>
						潮
					</span>
				</div>

				<div className='x-masthead__bottom'>
					<div className='x-masthead__actions'>
						<Link href={hero ? `/blog/${hero.slug}` : '/blog'} data-sfx='tap' className='ink-btn ink-btn--primary ink-btn--md'>
							读最新一篇
							<ArrowUpRight className='h-4 w-4' />
						</Link>
						<Link href='/blog' className='ink-btn ink-btn--glass x-masthead__button-on-dark ink-btn--md'>
							按时间翻
						</Link>
						<Link href='/series' className='x-masthead__textlink'>
							<BookMarked className='h-3.5 w-3.5' />
							按系列读
						</Link>
						<Link href='/write' className='x-masthead__textlink'>
							<PenLine className='h-3.5 w-3.5' />
							写文章
						</Link>
					</div>
					<div className='x-masthead__meta'>
						<span>
							<b>{loading ? '…' : items.length}</b> 篇手记
						</span>
						<i aria-hidden />
						<span>{loading ? '…' : `${seriesCount} 卷系列`}</span>
						<i aria-hidden />
						<span>
							<Clock3 className='h-3 w-3' />
							{loading ? '…' : `${latestLabel} 新墨`}
						</span>
					</div>
				</div>
			</header>

			<div className='x-home__deck'>
				<div className='x-home__main'>
					{hero && (
						<Reveal delay={0.05}>
							<Link href={`/blog/${hero.slug}`} data-sfx='tap' className='x-feature group'>
								<TiltSurface tilt intensity={3.2} spotlight dataSfx='hover' className='x-feature__tilt'>
									<div className='x-feature__media'>
										{hero.cover ? (
											<SmartImage
												src={hero.cover.startsWith('http') ? hero.cover : hero.cover}
												slug={hero.slug}
												alt={hero.title}
												priority
												sizes='(max-width: 1024px) 100vw, 760px'
												className='x-feature__image'
											/>
										) : (
											<div className='x-feature__fallback' aria-hidden>
												墨
											</div>
										)}
										<span aria-hidden className='x-feature__wash' />
										<span aria-hidden className='x-corner x-corner--tl' />
										<span aria-hidden className='x-corner x-corner--tr' />
										<span aria-hidden className='x-corner x-corner--bl' />
										<span aria-hidden className='x-corner x-corner--br' />
										<span className='x-feature__badge'>卷首 · 新墨</span>
									</div>
									<div className='x-feature__caption'>
										<div className='x-feature__meta'>
											{hero.category && <span>{hero.category}</span>}
											<span>{dayjs(hero.date).format('YYYY · MM · DD')}</span>
										</div>
										<h2 id='ink-feature-title'>{hero.title}</h2>
										<p>{plainInline(hero.summary)}</p>
										<div className='x-feature__foot'>
											<span>展开卷轴</span>
											<span className='x-feature__arrow'>
												<ArrowUpRight className='h-4 w-4' />
											</span>
										</div>
									</div>
								</TiltSurface>
							</Link>
						</Reveal>
					)}

					<div className='x-quick-grid'>
						{quick.map((it, index) => (
							<Reveal key={it.slug} delay={0.08 + index * 0.035}>
								<Link href={`/blog/${it.slug}`} data-sfx='tap' className='x-quick group'>
									<span className='x-quick__num' aria-hidden>
										{CN_NUM[index] ?? String(index + 1).padStart(2, '0')}
									</span>
									<span className='x-quick__thumb'>
										{it.cover ? (
											<SmartImage src={it.cover} slug={it.slug} alt={it.title} sizes='88px' className='h-full w-full object-cover' />
										) : (
											<span className='x-quick__thumbmark' aria-hidden>
												文
											</span>
										)}
									</span>
									<span className='x-quick__copy'>
										<span className='x-quick__meta'>
											<span>{dayjs(it.date).format('MM-DD')}</span>
											{it.category && <span>{it.category}</span>}
										</span>
										<strong>{it.title}</strong>
										<small>{plainInline(it.summary)}</small>
									</span>
									<ArrowUpRight className='x-quick__arrow h-4 w-4' />
								</Link>
							</Reveal>
						))}
					</div>

					<section className='x-rail-panel x-rail-panel--links'>
						<SectionHead compact seal='游' kicker='Wander' title='游卷' />
						<div className='x-explore-grid'>
							{explore.map(item => (
								<Link key={item.href} href={item.href} className='x-explore'>
									<span className='x-explore__glyph'>{item.glyph}</span>
									<span className='x-explore__copy'>
										<strong>{item.title}</strong>
										<small>{item.sub}</small>
									</span>
									<ChevronRight className='x-explore__arrow h-3.5 w-3.5' />
								</Link>
							))}
						</div>
					</section>
				</div>

				<Reveal delay={0.12} className='x-home-rail'>
					<aside className='x-rail__stack'>
						<section className='x-ledger ink-card ink-card--dark'>
							<div className='x-ledger__head'>
								<span className='ink-seal x-ledger__seal'>衡</span>
								<div>
									<span className='ink-kicker'>Ledger</span>
									<h2>卷帙</h2>
								</div>
								<Link href='/about' className='x-ledger__link'>
									关于
								</Link>
							</div>
							<div className='x-ledger__hero'>
								<strong>{loading ? '—' : items.length}</strong>
								<span>篇手记 · 卷帙渐丰</span>
							</div>
							<dl className='x-ledger__stats'>
								<div>
									<dt>标签</dt>
									<dd>{tagTotal}</dd>
								</div>
								<div>
									<dt>分类</dt>
									<dd>{categoryCount}</dd>
								</div>
								<div>
									<dt>系列</dt>
									<dd>{seriesCount}</dd>
								</div>
							</dl>
							<div className='x-ledger__chart'>
								<div className='x-ledger__chart-head'>
									<span>近十二月墨迹</span>
									<span>最近 {latestLabel}</span>
								</div>
								<div className='x-ledger__bars' aria-busy={loading || !siteNow}>
									{loading || !siteNow || !monthly.length
										? Array.from({ length: 12 }, (_, index) => (
												<span key={index} className='x-ledger__bar-slot'>
													<i className='skeleton-bar' style={{ height: `${20 + ((index * 17) % 45)}%` }} />
												</span>
											))
										: monthly.map(m => (
												<span key={m.key} className='x-ledger__bar-slot' title={`${m.label} · ${m.n} 篇`}>
													<i style={{ height: `${Math.max(m.n > 0 ? 12 : 4, (m.n / monthMax) * 100)}%` }} />
												</span>
											))}
								</div>
								<div className='x-ledger__axis'>
									<span>{monthly[0]?.label ?? ' '}</span>
									<span>{monthly[11]?.label ?? ' '}</span>
								</div>
							</div>
						</section>

						<section className='x-rail-panel'>
							<SectionHead compact seal='岁' kicker='Seasons' title='岁时' href='/archive' link='归档' />
							<MonthCalendar dates={items.map(it => it.date)} onPick={goToDay} />
						</section>

						<section className='x-rail-panel'>
							<SectionHead compact seal='音' kicker='Listening' title='听泉' href='/music' link='曲库' />
							<InlinePlayer />
						</section>
					</aside>
				</Reveal>
			</div>

			{big && (
				<section className='x-section x-section--stories'>
					<SectionHead seal='札' kicker='Recent Notes' title='近作手记' href='/blog' link='全部文章' />
					<div className='x-stories'>
						<Reveal delay={0.04}>
							<Link href={`/blog/${big.slug}`} data-sfx='tap' className='x-story x-story--lead group'>
								<div className='x-story__media'>
									{big.cover ? (
										<SmartImage
											src={big.cover}
											slug={big.slug}
											alt={big.title}
											sizes='(max-width: 768px) 100vw, 420px'
											className='h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.035]'
										/>
									) : (
										<div className='x-story__fallback' aria-hidden>
											书
										</div>
									)}
									<span className='x-story__stamp'>读</span>
								</div>
								<div className='x-story__copy'>
									<div className='x-story__meta'>
										{big.category && <span>{big.category}</span>}
										<span>{dayjs(big.date).format('YYYY-MM-DD')}</span>
									</div>
									<h3>{big.title}</h3>
									<p>{plainInline(big.summary)}</p>
									<span className='x-story__cta'>
										展卷细读
										<ArrowRight className='h-3.5 w-3.5' />
									</span>
								</div>
							</Link>
						</Reveal>
						<div className='x-story-list'>
							{small.map((it, index) => (
								<Reveal key={it.slug} delay={0.09 + index * 0.05}>
									<Link href={`/blog/${it.slug}`} data-sfx='tap' className='x-story x-story--side group'>
										<span className='x-story__number' aria-hidden>
											{CN_NUM[index + 2]}
										</span>
										<div className='x-story__sidecopy'>
											<div className='x-story__meta'>
												<span>{dayjs(it.date).format('YYYY-MM-DD')}</span>
												{it.category && <span>{it.category}</span>}
											</div>
											<h3>{it.title}</h3>
											<p>{plainInline(it.summary)}</p>
										</div>
										<ArrowUpRight className='x-story__sidearrow h-4 w-4' />
									</Link>
								</Reveal>
							))}
						</div>
					</div>
				</section>
			)}

			<div className='x-split'>
				{seriesGroups.length > 0 && (
					<section className='x-section x-series'>
						<SectionHead seal='卷' kicker='Collections' title='卷目' href='/series' link='全部系列' />
						<div className='x-series-groups'>
							{seriesGroups.map(([root, list]) => (
								<div key={root} className='x-series-group'>
									<div className='x-series-group__root'>
										<span>{root}</span>
										<small>{list.length} 卷</small>
									</div>
									<div className='x-series-group__links'>
										{list.map(g => (
											<Link key={g.slug} href={`/series/${encodeURIComponent(g.slug)}`} className='x-series-link group'>
												<span className='x-series-link__mark' aria-hidden>
													卷
												</span>
												<span className='x-series-link__copy'>
													<strong>{g.name}</strong>
													<small>
														{g.items.length} 篇 · 最近 {dayjs(g.items[g.items.length - 1].date).format('M 月 D 日')}
													</small>
												</span>
												<ChevronRight className='x-series-link__arrow h-3.5 w-3.5' />
											</Link>
										))}
									</div>
								</div>
							))}
						</div>
					</section>
				)}

				<section className='x-section x-archive'>
					<SectionHead seal='旧' kicker='Earlier' title='再往前' href='/archive' link='全部归档' />
					<div className='x-archive-paper ink-card'>
						<PostList items={rest} dense showTags={false} empty={loading ? '加载中…' : '还没有文章'} />
					</div>
				</section>
			</div>

			{tags.length > 0 && (
				<section className='x-section x-topics'>
					<SectionHead seal='题' kicker='Topics' title='话题' />
					<div className='x-tag-cloud'>
						{tags.map(([t, n], index) => (
							<Link key={t} href={`/blog/tag/${encodeURIComponent(t)}`} className='x-tag' data-featured={index < 5 ? 'true' : undefined}>
								<span className='x-tag__hash'>#</span>
								<span>{t}</span>
								{n > 1 && <sup>{n}</sup>}
							</Link>
						))}
					</div>
				</section>
			)}

			<section className='x-section x-gallery'>
				<SectionHead seal='画' kicker='Gallery' title='相册' href='/pictures' link={`全部 ${pictures.length} 帧`} />
				<div className='x-gallery-grid'>
					{(pictures as Array<{ id: string; description?: string; images: string[] }>).slice(0, 8).map((pic, index) => (
						<Link
							key={pic.id}
							href='/pictures'
							aria-label={pic.description || '相册'}
							className='x-gallery-item group'
							data-large={index === 0 || index === 5 ? 'true' : undefined}>
							<SmartImage
								src={pic.images[0]}
								alt={pic.description || '相册'}
								sizes={index === 0 || index === 5 ? '(max-width: 640px) 100vw, 580px' : '(max-width: 640px) 50vw, 300px'}
								className='x-gallery-item__image'
							/>
							<span aria-hidden className='x-gallery-item__veil' />
							<span className='x-gallery-item__index'>{String(index + 1).padStart(2, '0')}</span>
							<span className='x-gallery-item__caption'>{pic.description || '墨海一帧'}</span>
						</Link>
					))}
				</div>
			</section>

			<footer className='x-home__closing ink-card--dark'>
				<div className='x-home__closing-copy'>
					<span className='ink-kicker'>Colophon</span>
					<h2>卷末 · 随意漫游</h2>
					<p>订阅，或者随便逛逛。文字慢慢写，墨迹自然长。</p>
				</div>
				<div className='x-home__closing-links'>
					<a href='/rss.xml' className='ink-btn ink-btn--glass x-home__footer-btn ink-btn--sm'>
						RSS
					</a>
					<a href='https://github.com/InkStain258' target='_blank' rel='noreferrer' className='ink-btn ink-btn--glass x-home__footer-btn ink-btn--sm'>
						GitHub
					</a>
					<Link href='/about' className='ink-btn ink-btn--glass x-home__footer-btn ink-btn--sm'>
						关于本站
					</Link>
				</div>
			</footer>
		</div>
	)
}
