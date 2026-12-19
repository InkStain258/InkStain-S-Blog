import type { BlogConfig } from '@/app/blog/types'

export type { BlogConfig } from '@/app/blog/types'

export type LoadedBlog = {
	slug: string
	config: BlogConfig
	markdown: string
	cover?: string
}

// nginx proxies /blogs/ to GitHub raw on CF Tunnel

export async function loadBlog(slug: string): Promise<LoadedBlog> {
	if (!slug) {
		throw new Error('Slug is required')
	}

	// Load config.json
	let config: BlogConfig = {}
	const loadConfig = async () => fetch(`/blogs/${encodeURIComponent(slug)}/config.json`, { cache: 'no-store' }).catch(() => null)
	let configRes = await loadConfig()
	if (!configRes || !configRes.ok) configRes = await loadConfig()
	if (configRes?.ok) {
		try {
			config = await configRes.json()
		} catch {
			config = {}
		}
	}

	// Load index.md
	const loadMarkdown = async () => fetch(`/blogs/${encodeURIComponent(slug)}/index.md`, { cache: 'no-store' }).catch(() => null)
	let mdRes = await loadMarkdown()
	if (!mdRes || !mdRes.ok) mdRes = await loadMarkdown()
	if (!mdRes?.ok) {
		throw new Error(mdRes?.status === 404 ? '文章不存在' : '文章加载失败，请稍后重试')
	}
	const markdown = await mdRes.text()

	return {
		slug,
		config,
		markdown,
		cover: config.cover
	}
}
