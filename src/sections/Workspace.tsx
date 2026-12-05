import { ImagePlus } from 'lucide-react'
import { workspaceCopy as W, workspaceItems } from '../content/workspace'
import { words } from '../content/content'
import { FadeUp, Headline } from '../components/ui'

/** "Inside our workspace" — a slowly spinning 3D ring of workspace photos; hover pauses it and pops a photo forward with details. */
export function Workspace() {
  const n = workspaceItems.length
  return (
    <section id="workspace" className="section overflow-hidden bg-white" aria-labelledby="workspace-title">
      <div className="shell">
        <div className="mirror ws-box grid items-center gap-6 overflow-hidden rounded-[2rem] p-6 sm:p-10 lg:grid-cols-[minmax(0,.9fr)_minmax(0,1.3fr)]">
          <div>
            <p className="eyebrow mb-5">{W.eyebrow}</p>
            <Headline id="workspace-title" text={W.title} highlight={words(W.highlight)} className="h-lg" />
            <FadeUp><p className="mt-5 max-w-md text-base leading-relaxed text-graphite">{W.intro}</p></FadeUp>
            <ul className="mt-6 space-y-2.5 text-sm font-medium text-ink">
              {W.points.map((p) => (
                <li key={p} className="flex items-center gap-3"><span className="size-1.5 rounded-full bg-[#e85222]" />{p}</li>
              ))}
            </ul>
          </div>

          <div className="ws-stage" aria-label="Photos of the Expert workspace">
            <div className="ws-ring" style={{ ['--n' as string]: n }}>
              {workspaceItems.map((it, i) => (
                <figure key={it.title} tabIndex={0} className="ws-card" style={{ ['--i' as string]: i }}>
                  {it.src
                    ? <img src={it.src} alt={it.title} loading="lazy" className="size-full object-cover" />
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
