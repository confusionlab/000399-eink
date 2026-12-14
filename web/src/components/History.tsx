import { usePaginatedQuery } from 'convex/react'
import { Loader2, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api } from '../../convex/_generated/api'

type Post = { _id: string; _creationTime: number; url: string | null }

const formatDate = (t: number) =>
  new Date(t).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })

export function History({ passcode, onClose }: { passcode: string; onClose: () => void }) {
  const { results, status, loadMore } = usePaginatedQuery(api.posts.list, { passcode }, { initialNumItems: 36 })
  const [open, setOpen] = useState<Post | null>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && (open ? setOpen(null) : onClose())
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return (
    <div className="fixed inset-0 z-20 flex flex-col bg-stone-100">
      <header className="flex items-center justify-between px-5 py-4">
        <h2 className="text-lg font-semibold">History</h2>
        <button type="button" aria-label="Close" onClick={onClose} className="flex size-10 items-center justify-center rounded-full bg-white shadow hover:bg-stone-50">
          <X className="size-5" />
        </button>
      </header>

      <div className="flex-1 overflow-y-auto px-5 pb-8">
        {status === 'LoadingFirstPage' ? (
          <div className="flex h-40 items-center justify-center text-stone-400">
            <Loader2 className="size-6 animate-spin" />
          </div>
        ) : results.length === 0 ? (
          <p className="mt-16 text-center text-stone-500">Nothing posted yet.</p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {results.map((post) => (
                <button key={post._id} type="button" onClick={() => setOpen(post)} className="group text-left">
                  <div className="aspect-[3/2] overflow-hidden rounded-lg bg-white shadow ring-1 ring-black/5 transition group-hover:shadow-lg">
                    {post.url && <img src={post.url} alt="" loading="lazy" className="size-full object-contain" />}
                  </div>
                  <p className="mt-1.5 text-xs text-stone-500">{formatDate(post._creationTime)}</p>
                </button>
              ))}
            </div>
            {status !== 'Exhausted' && (
              <div className="mt-6 flex justify-center">
                <button
                  type="button"
                  disabled={status === 'LoadingMore'}
                  onClick={() => loadMore(36)}
                  className="rounded-full bg-white px-5 py-2 text-sm font-medium shadow hover:bg-stone-50 disabled:opacity-50"
                >
                  {status === 'LoadingMore' ? 'Loading…' : 'Load more'}
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {open && (
        <div className="fixed inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-black/80 p-6" onClick={() => setOpen(null)}>
          {open.url && <img src={open.url} alt="" className="max-h-[80vh] max-w-full rounded-lg bg-white shadow-2xl" />}
          <p className="text-sm text-white/80">{formatDate(open._creationTime)}</p>
        </div>
      )}
    </div>
  )
}
