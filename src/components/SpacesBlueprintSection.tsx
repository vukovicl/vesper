import { ArrowUp } from 'lucide-react'
import { useState } from 'react'
import { TABLES, ZONE_DISPLAY_NAMES } from '../data/tables.ts'
import { useBookingStore } from '../store/useBookingStore.ts'
import type { ZoneId } from '../types/reservation.ts'
import {
  getTableStatus,
  getZoneAvailableCounts,
} from '../utils/availability.ts'
import { Reveal } from './Reveal.tsx'
import { SmoothHeight } from './SmoothHeight.tsx'

interface SpaceSpec {
  id: ZoneId
  index: string
  name: string
  capacity: string
  sightline: string
  materials: readonly [string, string, string]
  coordTag: string
  atmosphere: string
}

const SPACES: readonly SpaceSpec[] = [
  {
    id: 'window',
    index: '01',
    name: 'Window Alcove',
    capacity: '2 GUESTS · 3 TABLES',
    sightline: 'Brera Arched Promenade',
    materials: ['Honed Travertine', 'Smoked Walnut', 'Blackened Steel'],
    coordTag: 'WEST ELEVATION · X -5.2M',
    atmosphere:
      'Three tall arched windows frame twilight across Via Brera, bathing private two-top walnut tables in golden sunset reflections and candlelit stillness.',
  },
  {
    id: 'main',
    index: '02',
    name: 'Main Dining Hall',
    capacity: '2–4 GUESTS · 5 TABLES',
    sightline: 'Full Gallery & Open Hearth',
    materials: ['Herringbone Walnut', 'Brushed Brass', 'Cognac Leather'],
    coordTag: 'CENTRAL GALLERY · X 0.0M',
    atmosphere:
      'The acoustic heart of VESPER — wide architectural sightlines beneath suspended alabaster-brass lamps casting warm pools over every progression.',
  },
  {
    id: 'counter',
    index: '03',
    name: "Chef's Counter",
    capacity: '2 SEATS / PAIR · 2 PAIRS',
    sightline: 'Live Plating & Ember Pass',
    materials: ['Nero Marquina Marble', 'Brushed Brass Hood', 'Binchotan Hearth'],
    coordTag: 'NORTH MARBLE PASS · Z -3.8M',
    atmosphere:
      'Seated directly along our six-meter monolithic dark marble pass, watch the brigade finish each omakase course inches from the hearth.',
  },
  {
    id: 'vault',
    index: '04',
    name: 'Private Vault',
    capacity: '6–8 GUESTS · 2 TABLES',
    sightline: 'Cellar Niches & Hall Axis',
    materials: ['Elevated Stone (+0.15m)', 'Brass Filigree Rods', 'Travertine Marble'],
    coordTag: 'EAST DAIS +0.15M · X +5.2M',
    atmosphere:
      'Raised above the dining floor behind slender vertical brass rods and flanked by illuminated vintage wine niches for unhurried private banquets.',
  },
]

// Exact 16m x 12m room -> SVG coordinate projection (30px = 1.0m, room center at 312, 246)
const SCALE = 30
const ORIGIN_X = 312
const ORIGIN_Y = 246
const toSvgX = (x: number) => ORIGIN_X + x * SCALE
const toSvgY = (z: number) => ORIGIN_Y + z * SCALE

interface ZoneRect {
  id: ZoneId
  x: number
  y: number
  w: number
  h: number
  labelX: number
  labelY: number
  shortTag: string
}

const BLUEPRINT_ZONES: readonly ZoneRect[] = [
  {
    id: 'window',
    x: toSvgX(-7.95),
    y: toSvgY(-4.1),
    w: (7.95 - 3.75) * SCALE,
    h: (5.45 + 4.1) * SCALE,
    labelX: toSvgX(-5.85),
    labelY: toSvgY(-3.55),
    shortTag: '01 WINDOW',
  },
  {
    id: 'counter',
    x: toSvgX(-3.75),
    y: toSvgY(-5.95),
    w: (3.15 + 3.75) * SCALE,
    h: (5.95 - 2.35) * SCALE,
    labelX: toSvgX(-0.3),
    labelY: toSvgY(-5.38),
    shortTag: "03 CHEF'S COUNTER",
  },
  {
    id: 'main',
    x: toSvgX(-3.75),
    y: toSvgY(-2.35),
    w: (3.15 + 3.75) * SCALE,
    h: (5.45 + 2.35) * SCALE,
    labelX: toSvgX(-0.3),
    labelY: toSvgY(-1.82),
    shortTag: '02 MAIN HALL',
  },
  {
    id: 'vault',
    x: toSvgX(3.2),
    y: toSvgY(-4.35),
    w: (7.9 - 3.2) * SCALE,
    h: (5.4 + 4.35) * SCALE,
    labelX: toSvgX(5.55),
    labelY: toSvgY(-3.8),
    shortTag: '04 PRIVATE VAULT',
  },
]

const ARCH_Z = [-2.5, 0.7, 3.9] as const

export function SpacesBlueprintSection() {
  const {
    date,
    timeSlot,
    partySize,
    userReservations,
    enter3DMode,
  } = useBookingStore()

  // Strict separation: hoveredZoneId only previews on the SVG; activeZoneId changes strictly on click
  const [activeZoneId, setActiveZoneId] = useState<ZoneId>('window')
  const [hoveredZoneId, setHoveredZoneId] = useState<ZoneId | null>(null)

  const zoneCounts = getZoneAvailableCounts(
    date,
    timeSlot,
    partySize,
    userReservations,
  )
  const activeSpec =
    SPACES.find((s) => s.id === activeZoneId) ?? SPACES[0]
  const activeAvailableCount = zoneCounts[activeZoneId]

  return (
    <section
      id="spaces"
      aria-labelledby="spaces-heading"
      className="relative border-t border-[#C8A26A]/15 px-5 py-24 sm:px-9 lg:py-32"
    >
      <div className="mx-auto max-w-6xl">
        {/* Editorial Section Header */}
        <Reveal>
          <div className="grid grid-cols-1 gap-8 border-b border-[#C8A26A]/15 pb-12 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <p className="font-mono text-[10px] tracking-[0.28em] text-[#C8A26A]">
                02 · SPATIAL ARCHITECTURE
              </p>
              <h2
                id="spaces-heading"
                className="mt-4 font-serif text-[48px] font-normal leading-[0.95] tracking-[0.02em] text-[#F4EFEA] sm:text-[66px]"
              >
                Four Distinct
                <span className="block italic text-[#D9C7B0]">Spaces</span>
              </h2>
            </div>

            <div className="lg:col-span-5 lg:pb-1">
              <p className="text-[14px] leading-relaxed text-[#C9BEB0] sm:text-[15px]">
                Every table inside our 16 × 12 meter dining room is calibrated
                for twilight geometry, acoustic privacy, and unbroken sightlines.
                Hover to preview on the plan, click any zone to inspect its
                details and enter in 3D.
              </p>
            </div>
          </div>
        </Reveal>

        {/* 12-Column Interactive Blueprint + 4-Zone Editorial Index */}
        <Reveal delayMs={100} className="mt-12 lg:mt-16">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-10">
            {/* Left Column (7 cols): Live Architectural CAD Blueprint SVG + Technical Spec Bar */}
            <div className="lg:col-span-7">
              <div className="relative rounded-[2px] border border-[#C8A26A]/20 bg-[#120F0D]/90">
                {/* Top CAD Sheet Title Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C8A26A]/15 px-5 py-3 font-mono text-[9.5px] tracking-[0.2em] text-[#C9BEB0]/80">
                  <span>PLAN 01 · VIA BRERA 24 · 16.0M × 12.0M</span>
                  <span
                    key={`coord-${activeZoneId}`}
                    className="animate-content-fade-slide text-[#C8A26A]"
                  >
                    {activeSpec.coordTag}
                  </span>
                </div>

                {/* Procedural Architectural SVG Floorplan */}
                <div
                  className="p-4 sm:p-6"
                  onMouseLeave={() => setHoveredZoneId(null)}
                >
                  <svg
                    viewBox="0 0 624 476"
                    role="img"
                    aria-label="Interactive architectural blueprint of VESPER dining room"
                    className="h-auto w-full select-none"
                  >
                    <defs>
                      <pattern
                        id="vesper-cad-grid"
                        width="30"
                        height="30"
                        patternUnits="userSpaceOnUse"
                      >
                        <path
                          d="M 30 0 L 0 0 0 30"
                          fill="none"
                          stroke="#C8A26A"
                          strokeOpacity="0.06"
                          strokeWidth="0.75"
                        />
                      </pattern>
                    </defs>

                    {/* Architectural Grid Backdrop */}
                    <rect
                      x={toSvgX(-8)}
                      y={toSvgY(-6)}
                      width={16 * SCALE}
                      height={12 * SCALE}
                      fill="url(#vesper-cad-grid)"
                    />

                    {/* Top 16.0M Dimension Line */}
                    <g stroke="#C8A26A" strokeOpacity="0.32" strokeWidth="0.8">
                      <line x1={toSvgX(-8)} y1="36" x2={toSvgX(8)} y2="36" />
                      <line x1={toSvgX(-8)} y1="31" x2={toSvgX(-8)} y2="41" />
                      <line x1={toSvgX(8)} y1="31" x2={toSvgX(8)} y2="41" />
                    </g>
                    <text
                      x={ORIGIN_X}
                      y="28"
                      textAnchor="middle"
                      fill="#C8A26A"
                      fillOpacity="0.65"
                      fontSize="9"
                      fontFamily="JetBrains Mono, monospace"
                      letterSpacing="2.4"
                    >
                      16.0 M
                    </text>

                    {/* Right 12.0M Dimension Line */}
                    <g stroke="#C8A26A" strokeOpacity="0.32" strokeWidth="0.8">
                      <line x1="578" y1={toSvgY(-6)} x2="578" y2={toSvgY(6)} />
                      <line x1="573" y1={toSvgY(-6)} x2="583" y2={toSvgY(-6)} />
                      <line x1="573" y1={toSvgY(6)} x2="583" y2={toSvgY(6)} />
                    </g>
                    <text
                      x="596"
                      y={ORIGIN_Y}
                      textAnchor="middle"
                      fill="#C8A26A"
                      fillOpacity="0.65"
                      fontSize="9"
                      fontFamily="JetBrains Mono, monospace"
                      letterSpacing="2.4"
                      transform={`rotate(90 596 ${ORIGIN_Y})`}
                    >
                      12.0 M
                    </text>

                    {/* Interactive Zone Hit Areas (Hover = Preview Highlight Only; Click = Switch Active) */}
                    {BLUEPRINT_ZONES.map((zone) => {
                      const isActive = zone.id === activeZoneId
                      const isHovered = zone.id === hoveredZoneId && !isActive
                      return (
                        <g
                          key={zone.id}
                          onClick={() => setActiveZoneId(zone.id)}
                          onMouseEnter={() => setHoveredZoneId(zone.id)}
                          onMouseLeave={() =>
                            setHoveredZoneId((prev) =>
                              prev === zone.id ? null : prev,
                            )
                          }
                          className="cursor-pointer"
                        >
                          <rect
                            x={zone.x}
                            y={zone.y}
                            width={zone.w}
                            height={zone.h}
                            fill="#C8A26A"
                            fillOpacity={
                              isActive ? 0.11 : isHovered ? 0.06 : 0.015
                            }
                            stroke="#C8A26A"
                            strokeOpacity={
                              isActive ? 0.78 : isHovered ? 0.5 : 0.2
                            }
                            strokeWidth={isActive ? 1.25 : isHovered ? 1 : 0.75}
                            strokeDasharray={isActive ? undefined : '4 4'}
                            className="transition-all duration-350 ease-out"
                          />
                          <text
                            x={zone.labelX}
                            y={zone.labelY}
                            textAnchor="middle"
                            fill={
                              isActive
                                ? '#FFF1D6'
                                : isHovered
                                  ? '#F4EFEA'
                                  : '#C9BEB0'
                            }
                            fillOpacity={
                              isActive ? 0.94 : isHovered ? 0.76 : 0.42
                            }
                            fontSize="8.5"
                            fontFamily="JetBrains Mono, monospace"
                            letterSpacing="1.8"
                            className="transition-all duration-350 ease-out"
                          >
                            {zone.shortTag}
                          </text>
                        </g>
                      )
                    })}

                    {/* Outer Architectural Walls */}
                    <rect
                      x={toSvgX(-8)}
                      y={toSvgY(-6)}
                      width={16 * SCALE}
                      height={12 * SCALE}
                      fill="none"
                      stroke="#C8A26A"
                      strokeOpacity="0.35"
                      strokeWidth="1"
                      className="pointer-events-none"
                    />
                    <line
                      x1={toSvgX(-8)}
                      y1={toSvgY(-6)}
                      x2={toSvgX(8)}
                      y2={toSvgY(-6)}
                      stroke="#C9BEB0"
                      strokeOpacity="0.65"
                      strokeWidth="3.5"
                      className="pointer-events-none"
                    />
                    <line
                      x1={toSvgX(-8)}
                      y1={toSvgY(-6)}
                      x2={toSvgX(-8)}
                      y2={toSvgY(6)}
                      stroke="#C9BEB0"
                      strokeOpacity="0.65"
                      strokeWidth="3.5"
                      className="pointer-events-none"
                    />

                    {/* 3 Tall Arched Windows on Left Wall */}
                    {ARCH_Z.map((wz) => {
                      const cy = toSvgY(wz)
                      const halfW = 1.05 * SCALE
                      const isHighlighted =
                        activeZoneId === 'window' || hoveredZoneId === 'window'
                      return (
                        <g key={wz} className="pointer-events-none">
                          <line
                            x1={toSvgX(-8)}
                            y1={cy - halfW}
                            x2={toSvgX(-8)}
                            y2={cy + halfW}
                            stroke="#0E0C0B"
                            strokeWidth="4.5"
                          />
                          <line
                            x1={toSvgX(-8)}
                            y1={cy - halfW}
                            x2={toSvgX(-8)}
                            y2={cy + halfW}
                            stroke={isHighlighted ? '#FFAE52' : '#C8A26A'}
                            strokeOpacity={
                              activeZoneId === 'window'
                                ? 0.95
                                : hoveredZoneId === 'window'
                                  ? 0.78
                                  : 0.5
                            }
                            strokeWidth="1.6"
                            className="transition-all duration-350 ease-out"
                          />
                          <path
                            d={`M ${toSvgX(-8) - 2} ${cy - halfW} Q ${toSvgX(-8) - 18} ${cy} ${toSvgX(-8) - 2} ${cy + halfW}`}
                            fill="none"
                            stroke={isHighlighted ? '#FFAE52' : '#C8A26A'}
                            strokeOpacity={
                              activeZoneId === 'window'
                                ? 0.75
                                : hoveredZoneId === 'window'
                                  ? 0.52
                                  : 0.28
                            }
                            strokeWidth="1"
                            strokeDasharray="2 2"
                            className="transition-all duration-350 ease-out"
                          />
                        </g>
                      )
                    })}

                    {/* Back Wall Wine Niches */}
                    <rect
                      x={toSvgX(-7.15)}
                      y={toSvgY(-5.9)}
                      width={3.2 * SCALE}
                      height={10}
                      fill="rgba(255, 174, 82, 0.14)"
                      stroke="#C8A26A"
                      strokeOpacity="0.45"
                      strokeWidth="0.8"
                      className="pointer-events-none"
                    />
                    <rect
                      x={toSvgX(3.4)}
                      y={toSvgY(-5.9)}
                      width={3.6 * SCALE}
                      height={10}
                      fill="rgba(255, 174, 82, 0.14)"
                      stroke="#C8A26A"
                      strokeOpacity="0.45"
                      strokeWidth="0.8"
                      className="pointer-events-none"
                    />

                    {/* 6m Monolithic Dark Marble Chef's Counter */}
                    <rect
                      x={toSvgX(-3.45)}
                      y={toSvgY(-4.52)}
                      width={6.1 * SCALE}
                      height={0.96 * SCALE}
                      fill={
                        activeZoneId === 'counter'
                          ? 'rgba(200, 162, 106, 0.22)'
                          : hoveredZoneId === 'counter'
                            ? 'rgba(200, 162, 106, 0.12)'
                            : 'rgba(42, 36, 32, 0.85)'
                      }
                      stroke="#C8A26A"
                      strokeOpacity={
                        activeZoneId === 'counter'
                          ? 0.92
                          : hoveredZoneId === 'counter'
                            ? 0.72
                            : 0.48
                      }
                      strokeWidth="1.2"
                      className="pointer-events-none transition-all duration-350 ease-out"
                    />

                    {/* Private Vault Step Edge & Brass Rod Screen Segments */}
                    <line
                      x1={toSvgX(3.2)}
                      y1={toSvgY(-4.35)}
                      x2={toSvgX(3.2)}
                      y2={toSvgY(5.4)}
                      stroke="#C8A26A"
                      strokeOpacity={
                        activeZoneId === 'vault'
                          ? 0.88
                          : hoveredZoneId === 'vault'
                            ? 0.65
                            : 0.38
                      }
                      strokeWidth="1"
                      strokeDasharray="3 3"
                      className="pointer-events-none transition-all duration-350 ease-out"
                    />
                    {[
                      [-4.15, -2.05],
                      [2.6, 4.7],
                    ].map(([z0, z1], sIdx) => (
                      <line
                        key={sIdx}
                        x1={toSvgX(3.2)}
                        y1={toSvgY(z0)}
                        x2={toSvgX(3.2)}
                        y2={toSvgY(z1)}
                        stroke="#C8A26A"
                        strokeOpacity={
                          activeZoneId === 'vault'
                            ? 1
                            : hoveredZoneId === 'vault'
                              ? 0.85
                              : 0.6
                        }
                        strokeWidth="3"
                        strokeDasharray="2 5"
                        className="pointer-events-none transition-all duration-350 ease-out"
                      />
                    ))}

                    {/* All 12 Real Tables with Live Availability & Smooth Hover/Active Emphasis */}
                    {TABLES.map((table) => {
                      const cx = toSvgX(table.position[0])
                      const cy = toSvgY(table.position[2])
                      const inActiveZone = table.zone === activeZoneId
                      const inHoveredZone =
                        table.zone === hoveredZoneId && !inActiveZone
                      const availability = getTableStatus(
                        table,
                        date,
                        timeSlot,
                        partySize,
                        userReservations,
                      )
                      const isAvailable = availability === 'available'
                      const groupOpacity = inActiveZone
                        ? 1
                        : inHoveredZone
                          ? 0.72
                          : 0.34
                      const strokeColor = isAvailable ? '#C8A26A' : '#574B44'
                      const fillColor = isAvailable
                        ? 'rgba(200, 162, 106, 0.16)'
                        : 'rgba(38, 32, 29, 0.7)'

                      return (
                        <g
                          key={table.id}
                          style={{ opacity: groupOpacity }}
                          onClick={() => setActiveZoneId(table.zone)}
                          onMouseEnter={() => setHoveredZoneId(table.zone)}
                          className="cursor-pointer transition-opacity duration-350 ease-out"
                        >
                          {table.shape === 'round' ? (
                            <circle
                              cx={cx}
                              cy={cy}
                              r={15.5}
                              fill={fillColor}
                              stroke={strokeColor}
                              strokeWidth={inActiveZone ? 1.35 : 1}
                              className="transition-all duration-350 ease-out"
                            />
                          ) : table.shape === 'counter' ? (
                            <g>
                              <circle
                                cx={cx - 12.5}
                                cy={cy + 19}
                                r={6.2}
                                fill={fillColor}
                                stroke={strokeColor}
                                strokeWidth="1.1"
                                className="transition-all duration-350 ease-out"
                              />
                              <circle
                                cx={cx + 12.5}
                                cy={cy + 19}
                                r={6.2}
                                fill={fillColor}
                                stroke={strokeColor}
                                strokeWidth="1.1"
                                className="transition-all duration-350 ease-out"
                              />
                            </g>
                          ) : (
                            (() => {
                              const w =
                                (table.capacity === 8
                                  ? 1.52
                                  : table.capacity === 6
                                    ? 1.46
                                    : 1.34) * SCALE
                              const h =
                                (table.capacity === 8
                                  ? 2.76
                                  : table.capacity === 6
                                    ? 2.16
                                    : 0.92) * SCALE
                              return (
                                <rect
                                  x={cx - w / 2}
                                  y={cy - h / 2}
                                  width={w}
                                  height={h}
                                  rx="4"
                                  fill={fillColor}
                                  stroke={strokeColor}
                                  strokeWidth={inActiveZone ? 1.35 : 1}
                                  className="transition-all duration-350 ease-out"
                                />
                              )
                            })()
                          )}

                          {/* Live availability center dot */}
                          <circle
                            cx={cx}
                            cy={table.shape === 'counter' ? cy + 4 : cy}
                            r={
                              isAvailable
                                ? inActiveZone || inHoveredZone
                                  ? 3.4
                                  : 2.8
                                : 2.2
                            }
                            fill={isAvailable ? '#FFBE6B' : '#574B44'}
                            className="transition-all duration-350 ease-out"
                          />

                          {/* Table ID micro-label */}
                          <text
                            x={cx}
                            y={
                              table.shape === 'counter'
                                ? cy + 36
                                : table.capacity >= 6
                                  ? cy + 16
                                  : cy + 26
                            }
                            textAnchor="middle"
                            fill={
                              inActiveZone || inHoveredZone
                                ? '#F4EFEA'
                                : '#C9BEB0'
                            }
                            fillOpacity={
                              inActiveZone ? 0.9 : inHoveredZone ? 0.78 : 0.52
                            }
                            fontSize="7.5"
                            fontFamily="JetBrains Mono, monospace"
                            letterSpacing="0.8"
                            className="transition-all duration-350 ease-out"
                          >
                            {table.id}
                          </text>
                        </g>
                      )
                    })}

                    {/* North Indicator & Scale Mark */}
                    <g
                      transform="translate(26, 444)"
                      className="pointer-events-none"
                    >
                      <line
                        x1="0"
                        y1="10"
                        x2="0"
                        y2="-6"
                        stroke="#C8A26A"
                        strokeOpacity="0.6"
                        strokeWidth="1"
                      />
                      <path
                        d="M -3 -2 L 0 -8 L 3 -2"
                        fill="none"
                        stroke="#C8A26A"
                        strokeOpacity="0.6"
                        strokeWidth="1"
                      />
                      <text
                        x="10"
                        y="6"
                        fill="#C9BEB0"
                        fillOpacity="0.55"
                        fontSize="8"
                        fontFamily="JetBrains Mono, monospace"
                        letterSpacing="1.6"
                      >
                        N · SCALE 1:100
                      </text>
                    </g>
                  </svg>
                </div>

                {/* Blueprint Bottom Action Strip */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#C8A26A]/15 px-5 py-3.5">
                  <div className="flex items-center gap-4 font-mono text-[9.5px] tracking-[0.16em] text-[#C9BEB0]/80">
                    <span className="flex items-center gap-1.5">
                      <span
                        className="h-2 w-2 rounded-full bg-[#FFBE6B]"
                        aria-hidden="true"
                      />
                      AVAILABLE
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span
                        className="h-2 w-2 rounded-full bg-[#574B44]"
                        aria-hidden="true"
                      />
                      RESERVED
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => enter3DMode({ zone: activeZoneId })}
                    className="flex min-h-9 cursor-pointer items-center gap-2 rounded-[2px] border border-[#C8A26A]/65 bg-[#C8A26A]/14 px-4 font-mono text-[10px] font-medium tracking-[0.16em] text-[#FFF1D6] transition-all duration-250 ease-out hover:bg-[#C8A26A] hover:text-[#0E0C0B]"
                  >
                    <span
                      key={`cta-${activeZoneId}`}
                      className="animate-content-fade-slide"
                    >
                      INSPECT {ZONE_DISPLAY_NAMES[activeZoneId]} IN 3D
                    </span>
                    <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Technical Spec Strip Below Blueprint (SmoothHeight avoids layout push when lines wrap) */}
              <div className="mt-4 border border-[#C8A26A]/15 bg-[#120F0D]/70">
                <SmoothHeight durationMs={300}>
                  <dl className="grid grid-cols-2 sm:grid-cols-4">
                    <div className="border-r border-b border-[#C8A26A]/15 p-3.5 sm:border-b-0">
                      <dt className="font-mono text-[8.5px] tracking-[0.2em] text-[#C9BEB0]/60">
                        CAPACITY
                      </dt>
                      <dd
                        key={`cap-${activeZoneId}`}
                        className="animate-content-fade-slide mt-1 font-mono text-[10.5px] tracking-[0.06em] text-[#F4EFEA]"
                      >
                        {activeSpec.capacity}
                      </dd>
                    </div>
                    <div className="border-b border-[#C8A26A]/15 p-3.5 sm:border-r sm:border-b-0">
                      <dt className="font-mono text-[8.5px] tracking-[0.2em] text-[#C9BEB0]/60">
                        AVAILABLE AT {timeSlot}
                      </dt>
                      <dd
                        key={`avail-${activeZoneId}-${activeAvailableCount}`}
                        className="animate-content-fade-slide mt-1 font-mono text-[10.5px] tracking-[0.06em] text-[#C8A26A]"
                      >
                        {activeAvailableCount}{' '}
                        {activeAvailableCount === 1
                          ? 'TABLE OPEN'
                          : 'TABLES OPEN'}
                      </dd>
                    </div>
                    <div className="border-r border-[#C8A26A]/15 p-3.5">
                      <dt className="font-mono text-[8.5px] tracking-[0.2em] text-[#C9BEB0]/60">
                        SIGHTLINE
                      </dt>
                      <dd
                        key={`sight-${activeZoneId}`}
                        className="animate-content-fade-slide mt-1 font-mono text-[10.5px] tracking-[0.04em] text-[#F4EFEA]"
                      >
                        {activeSpec.sightline}
                      </dd>
                    </div>
                    <div className="p-3.5">
                      <dt className="font-mono text-[8.5px] tracking-[0.2em] text-[#C9BEB0]/60">
                        MATERIALS
                      </dt>
                      <dd
                        key={`mat-${activeZoneId}`}
                        className="animate-content-fade-slide mt-1 font-mono text-[10px] leading-snug tracking-[0.04em] text-[#D8CEC2]"
                      >
                        {activeSpec.materials.join(' · ')}
                      </dd>
                    </div>
                  </dl>
                </SmoothHeight>
              </div>
            </div>

            {/* Right Column (5 cols): Editorial 4-Zone Vertical Index / Smooth CSS Grid Accordion */}
            <div
              className="flex flex-col border-t border-[#C8A26A]/15 lg:col-span-5"
              onMouseLeave={() => setHoveredZoneId(null)}
            >
              {SPACES.map((space) => {
                const isActive = space.id === activeZoneId
                const isHovered = space.id === hoveredZoneId && !isActive
                const openCount = zoneCounts[space.id]

                return (
                  <div
                    key={space.id}
                    onMouseEnter={() => setHoveredZoneId(space.id)}
                    onMouseLeave={() =>
                      setHoveredZoneId((prev) =>
                        prev === space.id ? null : prev,
                      )
                    }
                    className={`relative border-b border-[#C8A26A]/15 transition-colors duration-300 ease-out ${
                      isActive
                        ? 'bg-[#15110F]/75'
                        : isHovered
                          ? 'bg-[#13100E]/45'
                          : 'bg-transparent'
                    }`}
                  >
                    {/* Crisp left vertical accent line on active / hovered zone */}
                    <span
                      aria-hidden="true"
                      className={`absolute inset-y-0 left-0 w-[2px] origin-center transition-all duration-350 ease-out ${
                        isActive
                          ? 'scale-y-100 bg-[#C8A26A] opacity-100'
                          : isHovered
                            ? 'scale-y-50 bg-[#C8A26A]/55 opacity-75'
                            : 'scale-y-0 opacity-0'
                      }`}
                    />

                    <button
                      type="button"
                      aria-expanded={isActive}
                      onClick={() => setActiveZoneId(space.id)}
                      className="flex w-full cursor-pointer items-baseline justify-between gap-4 px-5 py-6 text-left"
                    >
                      <div
                        className={`transition-transform duration-300 ease-out ${
                          isActive ? 'translate-x-1' : 'translate-x-0'
                        }`}
                      >
                        <span className="font-mono text-[10px] tracking-[0.22em] text-[#C8A26A]">
                          {space.index} · {space.capacity}
                        </span>
                        <h3
                          className={`mt-1.5 font-serif text-[30px] font-normal leading-tight transition-colors duration-300 ${
                            isActive
                              ? 'text-[#F4EFEA]'
                              : isHovered
                                ? 'text-[#EFE6DC]'
                                : 'text-[#C9BEB0]/65'
                          }`}
                        >
                          {space.name}
                        </h3>
                      </div>

                      <span
                        className={`shrink-0 font-mono text-[10px] tracking-[0.14em] transition-colors duration-250 ${
                          openCount > 0 ? 'text-[#C8A26A]' : 'text-[#574B44]'
                        }`}
                      >
                        {openCount} OPEN
                      </span>
                    </button>

                    {/* Smooth CSS Grid height accordion (never hard conditional unmount) */}
                    <div
                      className={`grid transition-[grid-template-rows,opacity] duration-[400ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isActive
                          ? 'grid-rows-[1fr] opacity-100'
                          : 'grid-rows-[0fr] opacity-0'
                      }`}
                    >
                      <div className="overflow-hidden">
                        <div className="px-5 pb-6">
                          <p className="text-[13.5px] leading-relaxed text-[#C9BEB0]">
                            {space.atmosphere}
                          </p>

                          <div className="mt-4 flex flex-wrap gap-1.5">
                            {space.materials.map((mat) => (
                              <span
                                key={mat}
                                className="border border-[#C8A26A]/20 px-2.5 py-1 font-mono text-[9px] tracking-[0.14em] text-[#D8CEC2]/85"
                              >
                                {mat.toUpperCase()}
                              </span>
                            ))}
                          </div>

                          <button
                            type="button"
                            tabIndex={isActive ? 0 : -1}
                            onClick={() => enter3DMode({ zone: space.id })}
                            className="mt-5 inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-[2px] border border-[#C8A26A]/60 bg-transparent px-4 font-mono text-[10px] font-medium tracking-[0.18em] text-[#FFF1D6] transition-all duration-250 ease-out hover:bg-[#C8A26A] hover:text-[#0E0C0B]"
                          >
                            <span>ENTER ZONE IN 3D</span>
                            <ArrowUp
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
