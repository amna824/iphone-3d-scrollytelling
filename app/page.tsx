import SolisScrollCanvas from "@/components/SolisScrollCanvas";

const ARCHITECTURE_SPECS = [
  {
    code: "01",
    label: "Chassis",
    value: "Grade 5 Titanium",
    detail: "Micro-blasted structural mid-frame paired with ceramic-infused Ember shell.",
  },
  {
    code: "02",
    label: "Compute",
    value: "S1 Neural Silicon",
    detail: "3nm stacked logic architecture with 45 TOPS dedicated neural inference.",
  },
  {
    code: "03",
    label: "Optics",
    value: "Tri-Lens Periscope",
    detail: "48MP main + 120mm folded telephoto with 3-axis sensor-shift stabilization.",
  },
  {
    code: "04",
    label: "Energy",
    value: "5,420 mAh Dual Cell",
    detail: "L-geometry silicon-carbon battery with braided copper Qi2 inductive coil.",
  },
];

export default function HomePage() {
  return (
    <main className="relative min-h-screen bg-[#000000] text-white/90">
      {/* Minimal Floating Header */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between px-6 py-5 sm:px-10">
        <a
          href="#teardown"
          className="pointer-events-auto flex items-center gap-2.5 text-sm font-semibold tracking-tight text-white/90"
        >
          <span className="h-2 w-2 rounded-full bg-[#F26B2B]" />
          <span className="tracking-[0.18em]">SOLIS</span>
        </a>

        <nav className="pointer-events-auto flex items-center gap-6 text-xs tracking-tight text-white/60">
          <a href="#teardown" className="transition-colors hover:text-white/90">
            Teardown
          </a>
          <a href="#architecture" className="transition-colors hover:text-white/90">
            Specs
          </a>
        </nav>
      </header>

      {/* Primary Scroll-Linked Exploded Canvas Experience */}
      <SolisScrollCanvas />

      {/* Minimalist Architectural Specification Band */}
      <section
        id="architecture"
        className="relative z-10 border-t border-white/10 bg-[#000000] px-6 py-24 sm:px-12 lg:px-20"
      >
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col justify-between gap-6 border-b border-white/10 pb-12 md:flex-row md:items-end">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.26em] text-[#F26B2B]">
                TECHNICAL DOSSIER
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-white/90 sm:text-5xl">
                Engineered to be opened.
              </h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed tracking-tight text-white/60">
              Every internal module on Solis Pro is fastened with precision micro-torx hardware for
              effortless thermal conductivity and modular longevity.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {ARCHITECTURE_SPECS.map((spec) => (
              <div
                key={spec.code}
                className="group border-l border-white/10 pl-5 transition-colors hover:border-[#F26B2B]/60"
              >
                <span className="font-mono text-[11px] tracking-[0.2em] text-white/40">
                  {spec.code} // {spec.label.toUpperCase()}
                </span>
                <h3 className="mt-3 text-lg font-medium tracking-tight text-white/90">
                  {spec.value}
                </h3>
                <p className="mt-2 text-sm leading-relaxed tracking-tight text-white/60">
                  {spec.detail}
                </p>
              </div>
            ))}
          </div>

          <footer className="mt-20 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-8 text-xs text-white/40 sm:flex-row sm:items-center">
            <p className="font-mono tracking-wider">SOLIS LABS // EDITION 01</p>
            <p>Crafted for zero-seam scrollytelling performance.</p>
          </footer>
        </div>
      </section>
    </main>
  );
}
