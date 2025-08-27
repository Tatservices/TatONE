export default function LoginHero() {
  return (
    <section className="w-full xl:w-[54%] p-8 xl:p-12">
      <div className="max-w-xl">
        {/* Wordmark */}
        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight">
          <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-sky-500 bg-clip-text text-transparent">
            TatONE
          </span>
        </h1>

        {/* Tagline */}
        <p className="mt-1 text-lg text-slate-500 dark:text-slate-400">
          One Unified Platform
        </p>

        {/* Mantra / quality seal */}
        <div
          aria-label="Brand mantra"
          className="mt-4 inline-flex items-center gap-2 rounded-full border border-slate-200/70 dark:border-slate-700 px-3 py-1.5"
        >
          <span className="text-[11px] tracking-[0.22em] text-slate-600 dark:text-slate-300">
            OPERATIONS
          </span>
          <span className="size-1 rounded-full bg-slate-300 dark:bg-slate-600" />
          <span className="text-[11px] tracking-[0.22em] text-slate-600 dark:text-slate-300">
            NETWORK
          </span>
          <span className="size-1 rounded-full bg-slate-300 dark:bg-slate-600" />
          <span className="text-[11px] tracking-[0.22em] text-slate-600 dark:text-slate-300">
            EXCELLENCE
          </span>
        </div>

        {/* Quick value tiles (optional) */}
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FeatureTile title="Smart Workflows" desc="Enquiries → Booking → Assignment → Billing with SLAs." />
          <FeatureTile title="Analytics" desc="Real-time KPIs for revenue, SLAs & conversion." />
          <FeatureTile title="Six Sigma" desc="DMAIC dashboards & AI insights for continuous improvement." />
          <FeatureTile title="Enterprise Security" desc="RBAC, audit logs, token auth." />
        </div>
      </div>
    </section>
  );
}

function FeatureTile({ title, desc }: { title: string; desc: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-800/60 p-4">
      <p className="text-sm font-semibold text-slate-800 dark:text-white">{title}</p>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{desc}</p>
    </div>
  );
}