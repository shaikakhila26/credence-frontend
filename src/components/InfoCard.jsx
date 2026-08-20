export default function InfoCard({ title, children }) {
  return (
    <div className="rounded-xl bg-navy/[0.04] border border-navy/10 px-4 py-3.5 mb-6">
      <p className="text-sm font-semibold text-navy mb-1">{title}</p>
      <p className="text-sm text-muted leading-relaxed">{children}</p>
    </div>
  );
}
