import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Editor } from '@/components/editor/editor'
import { UUID_RE } from '@/lib/analytics'
import { requireUser } from '@/lib/auth'
import type { ApiDoc, Plan } from '@/lib/editor'
import { createClient } from '@/lib/supabase/server'

export const metadata: Metadata = { title: 'Editor' }

type PageMeta = { status: string; accounts: { plan: string; status: string } | null }

export default async function EditorPage({ params }: { params: Promise<{ pageId: string }> }) {
  const { pageId } = await params
  await requireUser(`/panel/editor/${pageId}`)
  if (!UUID_RE.test(pageId)) notFound()

  // Corre con la sesión de la persona: la base solo devuelve páginas de su cuenta.
  const supabase = await createClient()
  const [{ data: doc }, { data: meta }] = await Promise.all([
    supabase.rpc('get_page_doc', { p_page: pageId }),
    supabase.from('pages').select('status, accounts(plan, status)').eq('id', pageId).maybeSingle(),
  ])
  const page = meta as unknown as PageMeta | null
  if (!doc || !page) notFound()

  const plan = (['inicial', 'pro', 'negocio'] as const).find((p) => p === page.accounts?.plan) ?? 'inicial'
  const lockedReason =
    page.accounts?.status === 'suspendida'
      ? 'Tu cuenta está suspendida, así que por ahora no podés editar. Escribinos a soporte para revisarlo.'
      : page.status === 'suspendida'
        ? 'El equipo de Publi-City suspendió esta página: podés mirarla pero no editarla. Escribinos a soporte.'
        : null

  return <Editor pageId={pageId} slug={(doc as ApiDoc).slug} status={page.status} plan={plan as Plan} lockedReason={lockedReason} initial={doc as ApiDoc} />
}
