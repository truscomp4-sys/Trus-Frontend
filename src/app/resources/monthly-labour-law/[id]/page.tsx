import type { Metadata } from 'next'
import { fetchSEOMeta } from '@/lib/seo'
import MonthlyLabourLawDetail from '@/components/resources/MonthlyLabourLawDetail'

const normalizeReferenceId = (id: string) => id.replace(/^labour-/, '')

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  const referenceId = normalizeReferenceId(id)
  return fetchSEOMeta('labour_law_update', referenceId)
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <MonthlyLabourLawDetail id={id} />
}
