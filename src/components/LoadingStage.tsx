/** Quiet placeholder while a screen loads. */
export function LoadingStage() {
  return (
    <div className="grid min-h-[60dvh] place-items-center" role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-3">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-line border-t-cyan" />
        <span className="font-display text-xl text-mute">Loading</span>
      </div>
    </div>
  );
}
