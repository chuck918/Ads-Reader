import logoImage from '../../../Assets/images/Picture1.png'

// The calm frame around the sign-in and account help pages.
export default function AuthShell({ title, subtitle, children }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-12 bg-canvas">
      <div className="w-full max-w-[380px]">
        <div className="flex items-center gap-2.5 mb-8">
          <img src={logoImage} alt="" className="h-9 w-9 object-contain invert dark:invert-0" />
          <span className="font-semibold tracking-tight text-ink">AdsReader</span>
        </div>
        <div className="bg-surface rounded-2xl shadow-card p-7">
          <h1 className="text-xl font-semibold tracking-tight text-ink">{title}</h1>
          {subtitle && <p className="mt-1.5 text-sm text-muted leading-relaxed">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </div>
        <p className="mt-6 text-center text-xs text-faint">Ad performance reporting by CE Digital</p>
      </div>
    </div>
  )
}
