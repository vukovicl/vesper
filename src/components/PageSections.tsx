import { MenusDossierSection } from './MenusDossierSection.tsx'
import { SpacesBlueprintSection } from './SpacesBlueprintSection.tsx'
import { VisitFooterSection } from './VisitFooterSection.tsx'

export function PageSections() {
  return (
    <div className="relative z-20 overflow-hidden bg-[#0E0C0B] text-[#F4EFEA]">
      {/* Subtle Architectural Tactile Grain Layer */}
      <div
        aria-hidden="true"
        className="editorial-grain pointer-events-none absolute inset-0 z-0 opacity-[0.03]"
      />

      {/* Discreet Warm Radial Brass Ambient Glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-48 left-1/2 z-0 h-[620px] w-[960px] -translate-x-1/2 rounded-full opacity-[0.055]"
        style={{
          background:
            'radial-gradient(circle, #C8A26A 0%, rgba(200, 162, 106, 0) 70%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[48%] right-[-18%] z-0 h-[560px] w-[720px] rounded-full opacity-[0.045]"
        style={{
          background:
            'radial-gradient(circle, #C8A26A 0%, rgba(200, 162, 106, 0) 72%)',
        }}
      />

      <div className="relative z-10">
        <MenusDossierSection />
        <SpacesBlueprintSection />
        <VisitFooterSection />
      </div>
    </div>
  )
}
