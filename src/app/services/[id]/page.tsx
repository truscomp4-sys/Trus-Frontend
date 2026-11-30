import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { fetchSEOMeta } from '@/lib/seo'
import ServiceDetail, { type ServiceData } from '@/_views/ServiceDetail'
import JsonLd from '@/components/JsonLd'

const REVALIDATE_SECONDS = 3600

type ServiceResult =
  | { status: 'ok'; data: ServiceData }
  | { status: 'not-found' }
  | { status: 'unavailable' }

type JsonLdData = Record<string, unknown>

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  return fetchSEOMeta('service', id)
}

async function getService(id: string): Promise<ServiceResult> {
  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || ''

  try {
    const res = await fetch(`${apiBase}/services/${id}`, {
      next: { revalidate: REVALIDATE_SECONDS },
    })

    if (res.status === 404) return { status: 'not-found' }
    if (!res.ok) return { status: 'unavailable' }

    const data = await res.json()
    if (!data || typeof data !== 'object' || Array.isArray(data) || !data.title) {
      return { status: 'unavailable' }
    }

    return { status: 'ok', data }
  } catch {
    return { status: 'unavailable' }
  }
}

function normaliseSchemaJson(value: unknown): JsonLdData | null {
  let schema = value

  if (typeof schema === 'string') {
    try {
      schema = JSON.parse(schema)
    } catch {
      return null
    }
  }

  if (Array.isArray(schema)) {
    return {
      '@context': 'https://schema.org',
      '@graph': schema,
    }
  }

  return schema && typeof schema === 'object' ? schema as JsonLdData : null
}

async function getManagedServiceSchema(id: string): Promise<JsonLdData | null> {
  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || ''

  try {
    const url = new URL(`${apiBase}/seo/public`)
    url.searchParams.set('page_type', 'service')
    url.searchParams.set('page_reference_id', id)

    const res = await fetch(url.toString(), {
      next: { revalidate: REVALIDATE_SECONDS },
    })
    if (!res.ok) return null

    const data = await res.json()
    return normaliseSchemaJson(data?.schema_json)
  } catch {
    return null
  }
}

function hasSchemaType(value: unknown, expectedType: string): boolean {
  if (Array.isArray(value)) {
    return value.some((item) => hasSchemaType(item, expectedType))
  }

  if (!value || typeof value !== 'object') return false

  const record = value as Record<string, unknown>
  const type = record['@type']
  if (type === expectedType || (Array.isArray(type) && type.includes(expectedType))) {
    return true
  }

  return Object.values(record).some((item) => hasSchemaType(item, expectedType))
}

function plainText(value: unknown): string {
  return typeof value === 'string'
    ? value.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()
    : ''
}

function createServiceSchema(service: ServiceData, id: string): JsonLdData {
  const url = `https://www.truscomp.com/services/${id}`
  const description = plainText(service.short_overview || service.overview || service.long_overview)
  const serviceType = service.service_type || service.serviceType || service.title || service.category

  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    '@id': `${url}#service`,
    name: service.title,
    serviceType,
    ...(description ? { description } : {}),
    url,
    areaServed: { '@type': 'Country', name: 'India' },
    provider: { '@id': 'https://www.truscomp.com/#organization' },
  }
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const serviceResult = await getService(id)

  if (serviceResult.status === 'not-found') {
    notFound()
  }

  const service = serviceResult.status === 'ok' ? serviceResult.data : null
  const managedSchema = service ? await getManagedServiceSchema(id) : null
  const generatedSchema = service && !hasSchemaType(managedSchema, 'Service')
    ? createServiceSchema(service, id)
    : null

  return (
    <>
      {managedSchema && <JsonLd data={managedSchema} />}
      {generatedSchema && <JsonLd data={generatedSchema} />}
      <ServiceDetail id={id} initialService={service} />
    </>
  )
}
