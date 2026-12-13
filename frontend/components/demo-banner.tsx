/**
 * Persistent demo-environment banner. Rendered in the root layout so every
 * page (including sign-in) carries the synthetic-data notice.
 */
export function DemoBanner() {
  if (process.env.NEXT_PUBLIC_DEMO_MODE !== "true") {
    return null;
  }
  return (
    <div
      role="status"
      className="sticky top-0 z-[60] border-b border-warning/40 bg-warning/15 px-4 py-1.5 text-center text-xs font-medium text-warning"
    >
      Demo environment - synthetic data only
    </div>
  );
}
