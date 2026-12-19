import type { Metadata } from 'next'
import reposFallback from '@/generated/repos.json'
import manualProjects from './list.json'
import { PageHeader, PageShell } from '@/components/ui/page-shell'
import { RepoCard } from '@/components/repo-card'

export const revalidate = 3600

export const metadata: Metadata = {
	title: '我的项目',
	description: '做过的东西，大多是先有需求才动手。'
}

type Repo = {
	name: string
	url: string
	desc: string
	lang: string
	stars: number
	fork: boolean
	pushed: string
	homepage: string
	topics: string[]
}

type Manual = {
	name: string
	year: number
	description: string
	url: string
	github?: string
	tags?: string[]
}

/** GitHub 仓库 + 手写项目合并：手写的中文名与描述优先，GitHub 上没有的也补上 */
function merge(remote: Repo[]): (Repo & { displayName: string; isManual: boolean })[] {
	const byUrl = new Map(remote.map(r => [r.url.replace(/\/$/, '').toLowerCase(), r]))
	const out: (Repo & { displayName: string; isManual: boolean })[] = []
	const used = new Set<string>()

	for (const m of manualProjects as Manual[]) {
		const key = (m.github || m.url).replace(/\/$/, '').toLowerCase()
		const hit = byUrl.get(key)
		if (hit) {
			used.add(key)
			out.push({ ...hit, desc: m.description || hit.desc, displayName: m.name, isManual: true })
		} else {
			out.push({
				name: m.name,
				url: m.github || m.url,
				desc: m.description,
				lang: (m.tags || [])[0] || '',
				stars: 0,
				fork: false,
				pushed: '',
				homepage: '',
				topics: m.tags || [],
				displayName: m.name,
				isManual: true
			})
		}
	}

	for (const r of remote) {
		const key = r.url.replace(/\/$/, '').toLowerCase()
		if (used.has(key)) continue
		out.push({ ...r, displayName: r.name, isManual: false })
	}
	return out
}

async function getRepos(): Promise<Repo[]> {
	try {
		const res = await fetch('https://api.github.com/users/InkStain258/repos?per_page=100&sort=pushed&affiliation=owner', {
			headers: {
				Accept: 'application/vnd.github+json',
				...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {})
			},
			next: { revalidate: 3600 }
		})
		if (!res.ok) throw new Error(`github ${res.status}`)
		const raw = (await res.json()) as Record<string, unknown>[]
		return raw
			.map(r => ({
				name: String(r.name ?? ''),
				url: String(r.html_url ?? ''),
				desc: String(r.description ?? '').trim(),
				lang: String(r.language ?? ''),
				stars: Number(r.stargazers_count ?? 0),
				fork: Boolean(r.fork),
				pushed: String(r.pushed_at ?? '').slice(0, 10),
				homepage: String(r.homepage ?? ''),
				topics: (r.topics as string[]) ?? []
			}))
			.sort((a, b) => b.pushed.localeCompare(a.pushed))
	} catch {
		return (reposFallback as { items: Repo[] }).items
	}
}

export default async function Page() {
	const remote = await getRepos()
	const list = merge(remote)

	return (
		<PageShell width='wide' className='x-page'>
			<PageHeader eyebrow='Projects' title='我的项目' description='纯粹瞎玩，AI伟力罢了，鄙人就是个臭提需求的' count={`${list.length} 个`} className='mb-9' />

			<div className='x-project-grid grid gap-4 md:grid-cols-2 xl:grid-cols-3'>
				{list.map(p => (
					<RepoCard
						key={p.url}
						title={p.displayName}
						description={p.desc}
						url={p.url}
						language={p.lang}
						stars={p.stars}
						pushed={p.pushed}
						fork={p.fork}
						topics={p.topics}
					/>
				))}
			</div>
		</PageShell>
	)
}
