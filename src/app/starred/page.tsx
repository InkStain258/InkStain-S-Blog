import type { Metadata } from 'next'
import starredFallback from '@/generated/starred.json'
import { PageHeader, PageShell } from '@/components/ui/page-shell'
import { RepoCard } from '@/components/repo-card'

export const revalidate = 3600

export const metadata: Metadata = {
	title: '我 star 的项目',
	description: 'GitHub 上收藏过的仓库，随手点星，慢慢看。'
}

type Repo = {
	name: string
	url: string
	desc: string
	lang: string
	stars: number
	pushed: string
}

async function getStarred(): Promise<Repo[]> {
	try {
		const res = await fetch('https://api.github.com/users/InkStain258/starred?per_page=100&sort=created', {
			headers: {
				Accept: 'application/vnd.github+json',
				...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {})
			},
			next: { revalidate: 3600 }
		})
		if (!res.ok) throw new Error(`github ${res.status}`)
		const raw = (await res.json()) as Record<string, unknown>[]
		const list: Repo[] = raw.map(r => ({
			name: String(r.full_name ?? ''),
			url: String(r.html_url ?? ''),
			desc: String(r.description ?? '').trim(),
			lang: String(r.language ?? ''),
			stars: Number(r.stargazers_count ?? 0),
			pushed: String(r.pushed_at ?? '').slice(0, 10)
		}))
		return list.sort((a, b) => b.pushed.localeCompare(a.pushed))
	} catch {
		// GitHub 挂了或者被限流时，用仓库里预生成的一份，页面不会空
		return (starredFallback as { items: Repo[] }).items
	}
}

export default async function Page() {
	const repos = await getStarred()

	return (
		<PageShell width='wide'>
			<PageHeader eyebrow='Starred' title='我 star 的项目' description='多看多学，闭门造车不可取' count={`${repos.length} 个`} className='mb-9' />

			<div className='grid gap-4 md:grid-cols-2 xl:grid-cols-3'>
				{repos.map(repo => (
					<RepoCard
						key={repo.name}
						title={repo.name.split('/')[1] ?? repo.name}
						subtitle={repo.name.split('/')[0]}
						description={repo.desc}
						url={repo.url}
						language={repo.lang}
						stars={repo.stars}
						pushed={repo.pushed}
					/>
				))}
			</div>
		</PageShell>
	)
}
