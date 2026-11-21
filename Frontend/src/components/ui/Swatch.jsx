// A coloured block with a printed pattern that slowly drifts. Put the content inside as children.
export default function Swatch({ bg = 'bg-dye-700', pattern = 'pattern-bandhani', moving = true, className = '', children }) {
  return (
    <div className={`relative overflow-hidden ${bg} ${className}`}>
      <span aria-hidden="true" className={`pointer-events-none absolute -inset-80 ${pattern} ${moving ? 'animate-drift' : ''}`} />
      {children}
    </div>
  );
}
