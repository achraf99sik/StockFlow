/**
 * Fixed ambient backdrop that gives the frosted glass surfaces something
 * soft and monochrome to refract. Purely decorative.
 */
export function LiquidBackdrop() {
  return (
    <div aria-hidden="true" className="liquid-backdrop">
      <span className="liquid-backdrop__blob liquid-backdrop__blob--a" />
      <span className="liquid-backdrop__blob liquid-backdrop__blob--b" />
      <span className="liquid-backdrop__blob liquid-backdrop__blob--c" />
      <span className="liquid-backdrop__grain" />
    </div>
  );
}
