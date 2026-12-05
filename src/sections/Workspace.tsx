import { ImagePlus } from 'lucide-react'
import { content, words, img } from '../content/content'
import { FadeUp, Headline } from '../components/ui'

/** "Inside our workspace" — a slowly spinning 3D ring of workspace photos; hover pauses it and pops a photo forward with details. */
export function Workspace() {
  const W = content.workspace
  const workspaceItems = W.items as { title: string; text: string; image?: string }[]
  if (!workspaceItems.length) return null
  // repeat the set so the ring is full (about 15° between photos)
  const reps = Math.max(1, Math.ceil(24 / workspaceItems.length))
  const list = Array.from({ length: reps }, () => workspaceItems).flat()
  const n = list.length
  return (
    <section id="workspace" className="section overflow-hidden bg-white" aria-labelledby="workspace-title">
      <div className="shell">
        <div className="max-w-2xl">
          <p className="eyebrow mb-5">{W.eyebrow}</p>
          <Headline id="workspace-title" text={W.title} highlight={words(W.highlight)} className="h-lg" />
          <FadeUp><p className="mt-5 max-w-xl text-base leading-relaxed text-graphite">{W.intro}</p></FadeUp>
          <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-ink">
            {W.points.split('\n').filter(Boolean).map((p) => (
              <li key={p} className="flex items-center gap-2.5"><span className="size-1.5 rounded-full bg-[#e85222]" />{p}</li>
            ))}
          </ul>
        </div>

        <div className="mirror ws-box mt-10 overflow-hidden rounded-[2rem]">
          <div className="ws-stage" aria-label="Photos of the Expert workspace">
            <div className="ws-ring" style={{ ['--n' as string]: n }}>
              {list.map((it, i) => (
                <figure key={i} tabIndex={0} className="ws-card" style={{ ['--i' as string]: i }}>
                  {it.image
                    ? <img src={img(it.image)} alt={it.title} loading="lazy" className="size-full object-cover" />
                    : <span className="ws-ph"><ImagePlus className="size-6" aria-hidden /><span>{it.title}</span></span>}
                  <figcaption className="ws-cap">
                    <strong>{it.title}</strong>
                    <span>{it.text}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
