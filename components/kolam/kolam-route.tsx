import type { CSSProperties } from "react"

import { cn } from "@/lib/utils"

type KolamStage = { label: string; detail?: string }
type StageState = "done" | "live" | "pending"

/** `gap` is how far a loop swings from the line; `rings` are multiples of it. */
type Scale = { gap: number; rings: number[]; dot: number }

const STEP = 100
const NORMAL: Scale = { gap: 22, rings: [-2.6, -1, 1, 2.6], dot: 1.6 }
const HERO: Scale = { gap: 40, rings: [-3.4, -2.15, -1, 1, 2.15, 3.4], dot: 2.6 }

const halfWidth = ({ gap, rings }: Scale) => gap * (Math.max(...rings) + 0.6)
const crossRatio = (scale: Scale) => (halfWidth(scale) * 2) / STEP

const stageState = (index: number, current: number): StageState =>
  index < current ? "done" : index === current ? "live" : "pending"

const stateText = { done: "done", live: "in progress", pending: "not yet" }

/**
 * A rescue drawn as one kolam line looping past a dot per stage.
 * Stages before `current` are done, so `current === stages.length` is complete.
 */
export function KolamRoute({
  variant,
  stages,
  current,
  label,
}: {
  variant: "strip" | "list" | "hero"
  stages: readonly KolamStage[]
  current: number
  label: string
}) {
  if (variant === "strip") {
    return (
      <div
        role="img"
        aria-label={label}
        className="mx-auto w-full"
        style={{
          maxWidth: `${stages.length * 7}rem`,
          aspectRatio: `${stages.length} / ${crossRatio(NORMAL)}`,
        }}
      >
        <KolamDrawing count={stages.length} current={current} scale={NORMAL} />
      </div>
    )
  }

  const list = { stages, current, label }
  const detailed = stages.some(({ detail }) => detail)

  return variant === "hero" ? (
    <div className="lg:pl-8">
      <KolamList {...list} scale={NORMAL} row="6rem" animate className="sm:hidden" />
      <KolamList
        {...list}
        scale={HERO}
        row="clamp(5rem, 11vh, 7rem)"
        animate
        className="hidden text-xl sm:grid"
      />
    </div>
  ) : (
    <KolamList {...list} scale={NORMAL} row={detailed ? "6rem" : "3.25rem"} />
  )
}

function KolamList({
  stages,
  current,
  label,
  scale,
  row,
  animate = false,
  className,
}: {
  stages: readonly KolamStage[]
  current: number
  label: string
  scale: Scale
  row: string
  animate?: boolean
  className?: string
}) {
  // A finished list illustrates the route, so its stages have no state to read.
  const complete = current >= stages.length

  return (
    <div
      className={cn("grid gap-x-4 sm:gap-x-6", className)}
      style={{
        gridTemplateColumns: `calc(${row} * ${crossRatio(scale)}) minmax(0, 1fr)`,
      }}
    >
      <div style={{ height: `calc(${row} * ${stages.length})` }}>
        <KolamDrawing
          count={stages.length}
          current={current}
          scale={scale}
          vertical
          animate={animate}
        />
      </div>
      <ol
        aria-label={label}
        className="grid"
        style={{ gridTemplateRows: `repeat(${stages.length}, ${row})` }}
      >
        {stages.map((stage, index) => {
          const state = stageState(index, current)

          return (
            <li key={stage.label} className="flex min-w-0 flex-col justify-center gap-0.5">
              <span className={cn("leading-tight font-semibold", state === "pending" && "opacity-75")}>
                {stage.label}
                {complete ? null : <span className="sr-only">, {stateText[state]}</span>}
              </span>
              {stage.detail ? (
                <span className="text-[0.9em] leading-snug opacity-80">{stage.detail}</span>
              ) : null}
            </li>
          )
        })}
      </ol>
    </div>
  )
}

/** The loop between two stages: three quarters of the way around a dot. */
function loop(index: number, gap: number) {
  const side = index % 2 === 0 ? -1 : 1
  const start = index * STEP
  const dot = { x: start + STEP / 2, y: side * gap }
  const radius = gap * 0.95
  const offset = radius * Math.SQRT1_2
  const pull = radius * 0.6
  const y = dot.y - side * offset
  const entry = dot.x - offset
  const exit = dot.x + offset

  return {
    dot,
    path:
      `C ${start + STEP * 0.3} 0 ${entry + pull} ${y - side * pull} ${entry} ${y} ` +
      `A ${radius} ${radius} 0 1 ${side === -1 ? 1 : 0} ${exit} ${y} ` +
      `C ${exit - pull} ${y - side * pull} ${start + STEP * 0.7} 0 ${start + STEP} 0`,
  }
}

function KolamDrawing({
  count,
  current,
  scale,
  vertical = false,
  animate = false,
}: {
  count: number
  current: number
  scale: Scale
  vertical?: boolean
  animate?: boolean
}) {
  const half = halfWidth(scale)
  const length = count * STEP
  const loops = Array.from({ length: count - 1 }, (_, index) => loop(index, scale.gap))
  const line = (segments: typeof loops) => `M 0 0 ${segments.map(({ path }) => path).join(" ")}`
  const drawn = loops.slice(0, current)
  const lattice = Array.from({ length: count * 2 + 1 }, (_, column) =>
    scale.rings.map((ring) => ({ x: (column - 1) * (STEP / 2), y: ring * scale.gap })),
  ).flat()

  return (
    <svg
      viewBox={
        vertical
          ? `${-half} ${-STEP / 2} ${half * 2} ${length}`
          : `${-STEP / 2} ${-half} ${length} ${half * 2}`
      }
      className="block size-full overflow-visible"
      aria-hidden="true"
    >
      <g transform={vertical ? "rotate(90) scale(1 -1)" : undefined}>
        <g className="fill-current opacity-35">
          {lattice.map(({ x, y }) => (
            <circle key={`${x}:${y}`} cx={x} cy={y} r={scale.dot} />
          ))}
        </g>
        <g className="fill-current opacity-60">
          {loops.map(({ dot }) => (
            <circle key={dot.x} cx={dot.x} cy={dot.y} r={2.4} />
          ))}
        </g>
        <path
          d={line(loops)}
          className="fill-none stroke-current opacity-25"
          strokeWidth={2}
          strokeDasharray="1.5 5"
          strokeLinecap="round"
        />
        {drawn.length > 0 ? (
          <path
            d={line(drawn)}
            pathLength={1}
            className={cn("fill-none stroke-current", animate && "kolam-draw")}
            strokeWidth={animate ? 5 : 3.5}
            strokeLinecap="round"
          />
        ) : null}
        {Array.from({ length: count }, (_, index) => (
          <g
            key={index}
            className={cn(animate && "kolam-dot-in")}
            style={{ "--stage": index } as CSSProperties}
          >
            <StageDot x={index * STEP} state={stageState(index, current)} />
          </g>
        ))}
      </g>
    </svg>
  )
}

function StageDot({ x, state }: { x: number; state: StageState }) {
  switch (state) {
    case "done":
      return <circle cx={x} r={7.5} className="fill-current" />
    case "live":
      return (
        <>
          <circle cx={x} r={12} className="stroke-warning fill-none" strokeWidth={2.5} />
          <circle cx={x} r={5.5} className="fill-warning" />
        </>
      )
    case "pending":
      return <circle cx={x} r={6} className="fill-none stroke-current opacity-60" strokeWidth={1.5} />
  }
}
