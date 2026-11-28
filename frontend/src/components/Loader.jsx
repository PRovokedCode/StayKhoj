export default function Loader({ count = 3, label = 'Loading listings…' }) {
  return (
    <div role="status" aria-live="polite" className="space-y-4">
      <p className="font-mono text-label uppercase text-ink-2">{label}</p>
      <div className="grid grid-cols-1 gap-4">
        {Array.from({ length: count }, (_, idx) => (
          <div
            key={idx}
            aria-hidden="true"
            className="border-2 border-ink bg-cream-2 p-4 motion-safe:animate-pulse"
          >
            <div className="h-36 w-full border-2 border-ink bg-cream" />
            <div className="mt-4 h-5 w-2/3 bg-ink/20" />
            <div className="mt-2 h-4 w-1/2 bg-ink/15" />
            <div className="mt-4 h-7 w-1/3 bg-ink/20" />
          </div>
        ))}
      </div>
    </div>
  );
}
