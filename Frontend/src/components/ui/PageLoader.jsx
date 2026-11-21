// three bouncing dots in the brand colors
export default function PageLoader() {
  return (
    <div role="status" className="flex min-h-[40vh] items-center justify-center gap-2">
      <span className="h-3 w-3 animate-bounce rounded-full bg-dye-600 [animation-delay:-0.3s]" />
      <span className="h-3 w-3 animate-bounce rounded-full bg-madder-500 [animation-delay:-0.15s]" />
      <span className="h-3 w-3 animate-bounce rounded-full bg-turmeric-400" />
      <span className="sr-only">Loading</span>
    </div>
  );
}
