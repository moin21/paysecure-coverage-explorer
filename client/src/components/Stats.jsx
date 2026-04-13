export default function Stats({ countries, methods, regions }) {
  return (
    <div className="flex items-center justify-center gap-6 py-3 px-4 text-sm text-text-muted border-t border-border">
      <span>
        <strong className="text-accent-white">{countries}</strong> Countries
      </span>
      <span className="text-border">·</span>
      <span>
        <strong className="text-accent-white">{methods}</strong> Methods
      </span>
      <span className="text-border">·</span>
      <span>
        <strong className="text-accent-white">{regions}</strong> Regions
      </span>
    </div>
  );
}
