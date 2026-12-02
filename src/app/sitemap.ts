import type { MetadataRoute } from 'next'

const BASE_URL = 'https://www.truscomp.com'
const API = process.env.NEXT_PUBLIC_API_BASE_URL

const SERVICE_SLUG_MIGRATIONS: Record<string, string> = {
  'end-to-end-labor-law-compliance-management': 'end-to-end-labour-law-compliance-management',
}

function getCanonicalServiceSlug(slug: string): string {
  return SERVICE_SLUG_MIGRATIONS[slug] || slug
}

async function fetchWithTimeout(url: string, options: RequestInit = {}, timeout = 8000) {
  const controller = new AbortController()
  const id = setTimeout(() => controller.abort(), timeout)
  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    })
    clearTimeout(id)
    return response
  } catch (err) {
    clearTimeout(id)
    console.error(`Fetch timeout/error for ${url}:`, err)
    throw err
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: BASE_URL, priority: 1.0, changeFrequency: 'weekly' },
    { url: `${BASE_URL}/about`, priority: 0.8, changeFrequency: 'monthly' },
    { url: `${BASE_URL}/services`, priority: 0.9, changeFrequency: 'weekly' },
    { url: `${BASE_URL}/services/gcc`, priority: 0.8, changeFrequency: 'monthly' },
    { url: `${BASE_URL}/calculator`, priority: 0.7, changeFrequency: 'monthly' },
    { url: `${BASE_URL}/testimonials`, priority: 0.6, changeFrequency: 'monthly' },
    { url: `${BASE_URL}/resources`, priority: 0.7, changeFrequency: 'weekly' },
    { url: `${BASE_URL}/updates`, priority: 0.7, changeFrequency: 'weekly' },
    { url: `${BASE_URL}/contact`, priority: 0.8, changeFrequency: 'monthly' },
    { url: `${BASE_URL}/privacy-policy`, priority: 0.3, changeFrequency: 'yearly' },
    { url: `${BASE_URL}/terms-conditions`, priority: 0.3, changeFrequency: 'yearly' },
  ]

  if (!API) {
    console.warn('NEXT_PUBLIC_API_BASE_URL is not defined. Returning static routes only.')
    return staticRoutes
  }

  try {
    const [servicesRes, blogsRes, updatesRes, complianceRes] = await Promise.allSettled([
      fetchWithTimeout(`${API}/services?public_view=true`, { next: { revalidate: 3600 } }),
      fetchWithTimeout(`${API}/blogs?status=active&limit=100`, { next: { revalidate: 3600 } }),
      fetchWithTimeout(`${API}/labour-law-updates?status=active&limit=100`, { next: { revalidate: 3600 } }),
      fetchWithTimeout(`${API}/compliance`, { next: { revalidate: 3600 } }),
    ])

    const dynamicRoutes: MetadataRoute.Sitemap = []

    if (servicesRes.status === 'fulfilled' && servicesRes.value.ok) {
      const json = await servicesRes.value.json()
      const list = json.data ?? json
      for (const s of Array.isArray(list) ? list : []) {
        const slug = getCanonicalServiceSlug(String(s.slug ?? s.id))
        dynamicRoutes.push({
          url: `${BASE_URL}/services/${slug}`,
          lastModified: s.updated_at ? new Date(s.updated_at) : new Date(),
          priority: 0.7,
          changeFrequency: 'monthly',
        })
      }
    }

    if (blogsRes.status === 'fulfilled' && blogsRes.value.ok) {
      const json = await blogsRes.value.json()
      const list = json.data ?? json
      for (const b of Array.isArray(list) ? list : []) {
        dynamicRoutes.push({
          url: `${BASE_URL}/blog/${b.slug ?? b.id}`,
          lastModified: b.updated_at ? new Date(b.updated_at) : new Date(),
          priority: 0.6,
          changeFrequency: 'monthly',
        })
      }
    }

    if (updatesRes.status === 'fulfilled' && updatesRes.value.ok) {
      const json = await updatesRes.value.json()
      const list = json.data ?? json
      for (const u of Array.isArray(list) ? list : []) {
        dynamicRoutes.push({
          url: `${BASE_URL}/resources/monthly-labour-law/${u.id}`,
          lastModified: u.updated_at ? new Date(u.updated_at) : new Date(),
          priority: 0.6,
          changeFrequency: 'weekly',
        })
      }
    }

    // /updates/<slug> renders the compliance bulletins.
    if (complianceRes.status === 'fulfilled' && complianceRes.value.ok) {
      const json = await complianceRes.value.json()
      const list = json.data ?? json
      for (const c of Array.isArray(list) ? list : []) {
        if (c.status && c.status !== 'published') continue
        dynamicRoutes.push({
          url: `${BASE_URL}/updates/${c.slug ?? c.id}`,
          lastModified: c.updated_at ? new Date(c.updated_at) : new Date(),
          priority: 0.6,
          changeFrequency: 'weekly',
        })
      }
    }

    // Fetch sitemap customizations from settings API
    let exclusions: string[] = []
    let customRoutes: string[] = []
    try {
      const sitemapSettingsRes = await fetch(`${API}/settings/sitemap_customizations`, { next: { revalidate: 60 } })
      if (sitemapSettingsRes.ok) {
        const data = await sitemapSettingsRes.json()
        if (data && data.value) {
          exclusions = Array.isArray(data.value.exclusions) ? data.value.exclusions : []
          customRoutes = Array.isArray(data.value.customRoutes) ? data.value.customRoutes : []
        }
      }
    } catch (err) {
      console.error('Error fetching sitemap customizations:', err)
    }

    // Combined static and dynamic routes
    let allRoutes = [...staticRoutes, ...dynamicRoutes]

    // Filter out exclusions
    if (exclusions.length > 0) {
      allRoutes = allRoutes.filter((route) => {
        const relativePath = route.url.replace(BASE_URL, '') || '/'
        return !exclusions.some((exc) => exc.toLowerCase().trim() === relativePath.toLowerCase().trim())
      })
    }

    // Append custom routes
    for (const cr of customRoutes) {
      const trimmed = cr.trim()
      if (trimmed) {
        allRoutes.push({
          url: trimmed.startsWith('http') ? trimmed : `${BASE_URL}${trimmed.startsWith('/') ? '' : '/'}${trimmed}`,
          priority: 0.7,
          changeFrequency: 'weekly',
          lastModified: new Date(),
        })
      }
    }

    return allRoutes
  } catch (error) {
    console.error('Error generating dynamic sitemap routes:', error)
    return staticRoutes
  }
}
