import { CURRICULUM_MODULES } from '../lib/samples';

export function CurriculumView({ onStartVerify }: { onStartVerify: () => void }) {
  return (
    <section className="max-w-4xl mx-auto px-6 py-10 space-y-10">
      <div className="pb-6 border-b border-[#E2DED6] space-y-3">
        <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#171715] tracking-tight">
          Verification Methodology
        </h1>
        <p className="text-base text-[#57534E] max-w-2xl leading-relaxed">
          Proofline separates image forensics, visual interpretation, linguistic claim decomposition,
          live web retrieval, and editorial verdict synthesis so every conclusion remains auditable.
        </p>
      </div>

      <div className="space-y-10">
        {CURRICULUM_MODULES.map((mod) => (
          <article key={mod.stageKey} className="pb-10 border-b border-[#E2DED6] space-y-5">
            <header className="space-y-1.5">
              <p className="text-xs font-mono-data text-[#78716C]">Module {mod.number}</p>
              <h2 className="font-editorial text-2xl font-semibold text-[#171715]">{mod.title}</h2>
              <p className="text-sm text-[#57534E]">{mod.subtitle}</p>
            </header>

            <p className="text-sm sm:text-[15px] text-[#292524] leading-relaxed max-w-prose">
              {mod.objective}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-[#FBFAF7] border border-[#E2DED6] rounded-xl p-5">
              <div>
                <h3 className="text-xs font-semibold text-[#57534E] mb-2">Stage inputs</h3>
                <ul className="space-y-1 text-sm text-[#171715] list-disc pl-4">
                  {mod.inputs.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-xs font-semibold text-[#57534E] mb-2">Stage outputs</h3>
                <ul className="space-y-1 text-sm text-[#171715] list-disc pl-4">
                  {mod.outputs.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div>
                <h3 className="text-xs font-semibold text-[#57534E] mb-2">Procedure</h3>
                <ol className="space-y-2 text-sm text-[#171715] leading-relaxed list-decimal pl-4">
                  {mod.methodology.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ol>
              </div>
              <div>
                <h3 className="text-xs font-semibold text-[#92400E] mb-2">Known failure modes</h3>
                <ul className="space-y-2 text-sm text-[#57534E] leading-relaxed list-disc pl-4">
                  {mod.failureModes.map((mode, i) => (
                    <li key={i}>{mode}</li>
                  ))}
                </ul>
              </div>
            </div>
          </article>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
        <p className="text-sm text-[#57534E]">
          Ready to run a live investigation across all five stages?
        </p>
        <button
          type="button"
          onClick={onStartVerify}
          className="px-4 py-2 text-sm font-medium text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Open Verification Workbench
        </button>
      </div>
    </section>
  );
}
