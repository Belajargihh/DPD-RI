export default function Loading() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 animate-pulse space-y-8">
      <div className="space-y-3 max-w-2xl">
        <div className="h-3 w-36 bg-surface-soft rounded-full" />
        <div className="h-9 w-3/4 bg-surface-soft rounded-xl" />
        <div className="h-4 w-full bg-surface-soft rounded-lg" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="h-64 bg-surface-soft rounded-2xl border border-surface-border" />
        <div className="h-64 bg-surface-soft rounded-2xl border border-surface-border" />
        <div className="h-64 bg-surface-soft rounded-2xl border border-surface-border" />
      </div>
    </div>
  );
}
