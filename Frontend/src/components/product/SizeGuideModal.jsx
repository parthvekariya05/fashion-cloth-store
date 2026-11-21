import Overlay from '../ui/Overlay';

export default function SizeGuideModal({ open, onClose, guide }) {
  if (!guide) return null;

  return (
    <Overlay open={open} onClose={onClose} title={guide.title || 'Size guide'} width="max-w-xl">
      <div className="overflow-x-auto p-5">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">{guide.title}</caption>
          <thead>
            <tr className="border-b-2 border-dye-200">
              {guide.columns.map((c) => (
                <th key={c} scope="col" className="px-3 py-2 font-display font-bold">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {guide.rows.map((row) => (
              <tr key={row.join('-')} className="border-b border-line odd:bg-dye-50/60">
                {row.map((cell, i) => (
                  <td key={i} className={`px-3 py-2.5 ${i === 0 ? 'font-bold' : ''}`}>
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-4 text-xs text-mute">Measurements are in inches or centimetres as shown in the column name. If you are between two sizes, choose the larger one.</p>
      </div>
    </Overlay>
  );
}
