import { PRICE_PRESETS, GENDERS } from '../../lib/constants';
import { listOf, toggled } from '../../lib/filters';

function Section({ title, children }) {
  return (
    <fieldset className="border-b border-line py-5 first:pt-0">
      <legend className="mb-3 font-display text-base font-bold">{title}</legend>
      {children}
    </fieldset>
  );
}

const chip = (active) =>
  `rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${
    active ? 'bg-dye-700 text-white shadow-soft' : 'bg-white text-ink ring-1 ring-line hover:ring-dye-300'
  }`;

function PriceInputs({ params, update }) {
  const apply = (event) => {
    const form = event.currentTarget.form;
    const min = form.minPrice.value.trim();
    const max = form.maxPrice.value.trim();
    update({ minPrice: min || null, maxPrice: max || null });
  };
  const box = 'w-full rounded-xl border border-line bg-white px-3 py-2 text-sm hover:border-dye-300 focus:border-dye-600';

  return (
    <form
      key={`${params.get('minPrice')}-${params.get('maxPrice')}`}
      onSubmit={(e) => {
        e.preventDefault();
        apply({ currentTarget: e.currentTarget.elements.minPrice });
      }}
      className="mt-3 flex items-center gap-2"
    >
      <label className="sr-only" htmlFor="minPrice">Minimum price</label>
      <input id="minPrice" name="minPrice" type="number" min="0" inputMode="numeric" placeholder="Min" defaultValue={params.get('minPrice') || ''} onBlur={apply} className={box} />
      <span aria-hidden="true" className="text-mute">to</span>
      <label className="sr-only" htmlFor="maxPrice">Maximum price</label>
      <input id="maxPrice" name="maxPrice" type="number" min="0" inputMode="numeric" placeholder="Max" defaultValue={params.get('maxPrice') || ''} onBlur={apply} className={box} />
    </form>
  );
}

// Every change is written to the address bar (through update), so filters can be shared and the back button works.
export default function FilterPanel({ params, update, options, categories = [] }) {
  const gender = params.get('gender');
  const selectedMin = params.get('minPrice');
  const selectedMax = params.get('maxPrice');
  const types = categories.find((c) => c.gender === gender)?.children ?? [];

  return (
    <div>
      <Section title="For">
        <div className="flex flex-wrap gap-2">
          <button type="button" aria-pressed={!gender} onClick={() => update({ gender: null, category: null })} className={chip(!gender)}>
            All
          </button>
          {GENDERS.map((g) => (
            <button key={g.value} type="button" aria-pressed={gender === g.value} onClick={() => update({ gender: g.value, category: null })} className={chip(gender === g.value)}>
              {g.label}
            </button>
          ))}
        </div>
      </Section>

      {gender && types.length > 0 && (
        <Section title="Type">
          <div className="flex flex-wrap gap-2">
            <button type="button" aria-pressed={!params.get('category')} onClick={() => update({ category: null })} className={chip(!params.get('category'))}>
              All types
            </button>
            {types.map((c) => (
              <button key={c._id} type="button" aria-pressed={params.get('category') === c.slug} onClick={() => update({ category: c.slug })} className={chip(params.get('category') === c.slug)}>
                {c.name}
              </button>
            ))}
          </div>
        </Section>
      )}

      {options?.brands?.length > 0 && (
        <Section title="Brand">
          <ul className="space-y-2">
            {options.brands.map((b) => (
              <li key={b._id}>
                <label className="flex cursor-pointer items-center gap-3 text-sm font-medium">
                  <input
                    type="checkbox"
                    checked={listOf(params, 'brand').includes(b.slug)}
                    onChange={() => update({ brand: toggled(params, 'brand', b.slug) })}
                    className="h-4 w-4 rounded border-line accent-dye-700"
                  />
                  {b.name}
                </label>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title="Price">
        <div className="flex flex-wrap gap-2">
          {PRICE_PRESETS.map((p) => {
            const active = String(p.min ?? '') === (selectedMin ?? '') && String(p.max ?? '') === (selectedMax ?? '');
            return (
              <button key={p.label} type="button" aria-pressed={active} onClick={() => update(active ? { minPrice: null, maxPrice: null } : { minPrice: p.min, maxPrice: p.max })} className={chip(active)}>
                {p.label}
              </button>
            );
          })}
        </div>
        <PriceInputs params={params} update={update} />
      </Section>

      {options?.sizes?.length > 0 && (
        <Section title="Size">
          <div className="flex flex-wrap gap-2">
            {options.sizes.map((s) => {
              const active = listOf(params, 'size').includes(s);
              return (
                <button key={s} type="button" aria-pressed={active} onClick={() => update({ size: toggled(params, 'size', s) })} className={chip(active)}>
                  {s}
                </button>
              );
            })}
          </div>
        </Section>
      )}

      {options?.colors?.length > 0 && (
        <Section title="Color">
          <div className="flex flex-wrap gap-2.5">
            {options.colors.map((c) => {
              const active = listOf(params, 'color').includes(c.name);
              return (
                <button
                  key={c.name}
                  type="button"
                  title={c.name}
                  aria-label={c.name}
                  aria-pressed={active}
                  onClick={() => update({ color: toggled(params, 'color', c.name) })}
                  style={{ backgroundColor: c.hex || '#ccc' }}
                  className={`h-8 w-8 rounded-full ring-offset-2 transition hover:scale-110 ${active ? 'ring-2 ring-dye-700' : 'ring-1 ring-line'}`}
                />
              );
            })}
          </div>
        </Section>
      )}

      <Section title="Deals">
        <label className="flex cursor-pointer items-center gap-3 text-sm font-medium">
          <input
            type="checkbox"
            checked={params.get('offers') === 'true'}
            onChange={(e) => update({ offers: e.target.checked ? 'true' : null })}
            className="h-4 w-4 rounded border-line accent-dye-700"
          />
          Only items on offer
        </label>
      </Section>
    </div>
  );
}
