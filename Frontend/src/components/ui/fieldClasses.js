export const fieldClasses = (error) =>
  `block w-full rounded-xl border bg-white px-3.5 py-3 text-sm text-ink shadow-xs transition placeholder:text-mute/60 hover:border-dye-300 focus:border-dye-600 ${
    error ? 'border-madder-500' : 'border-line'
  }`;
