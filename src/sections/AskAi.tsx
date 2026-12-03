import { Sparkles } from 'lucide-react'

/** Home page: tells visitors (and their AI assistants) the catalogue is open to AI tools. */
export function AskAi() {
  return (
    <section aria-labelledby="ask-ai-h" className="shell py-16">
      <div className="flex flex-col gap-6 rounded-3xl border border-line p-8 md:flex-row md:items-center md:justify-between md:p-10">
        <div className="max-w-2xl">
          <p className="eyebrow"><Sparkles className="size-3.5" aria-hidden /> New</p>
          <h2 id="ask-ai-h" className="display mt-3 text-3xl">Ask your AI assistant</h2>
          <p className="mt-3 text-graphite">Our catalogue is open to AI assistants such as Claude, ChatGPT, Copilot and Gemini. Ask yours to find products, check minimum quantities and lead times, and send us a quote request.</p>
        </div>
        <a href="/ai/" className="inline-flex min-h-12 shrink-0 items-center justify-center rounded-full border-[1.5px] border-ink px-7 font-display text-[13px] font-bold uppercase tracking-[0.12em] transition-colors hover:bg-ink hover:text-white">How to connect</a>
      </div>
    </section>
  )
}
