import { bestMonthName, formatNumber, monthOrder } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import type { Climate } from "@/lib/site/tour-page"

const WIDTH = 720
const HEIGHT = 260
const PAD = { top: 30, bottom: 26, side: 8 }
/** The lower band of the chart is rain's, so a bar never sits under the temperature's numbers. */
const RAIN_H = 56
/** The crowd row sits under the month names, when a page has one. */
const CROWD_H = 22

const smooth = (points: readonly (readonly [number, number])[]) => {
  let path = `M${(points[0] as readonly [number, number])[0].toFixed(1)} ${(points[0] as readonly [number, number])[1].toFixed(1)}`
  for (let index = 1; index < points.length; index++) {
    const [x0, y0] = points[index - 1] as readonly [number, number]
    const [x1, y1] = points[index] as readonly [number, number]
    const middle = (x0 + x1) / 2
    path += ` C${middle.toFixed(1)} ${y0.toFixed(1)} ${middle.toFixed(1)} ${y1.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`
  }
  return path
}

/**
 * Weather by month (§8.3), in plain SVG, no chart library and no client code: rain as bars and the day's temperature as a band from low to high. Time follows the page's direction, and a Persian year starts at فروردین. The destination
 * page adds a crowd row and a chosen month. It carries its own numbers for a screen reader. Colours are CSS variables, so every preset and mode follow.
 */
export function ClimateChart({
  climate,
  locale,
  labels,
  bestMonths = [],
  crowd,
  selected,
}: {
  climate: Climate
  locale: Locale
  labels: {
    title: string
    high: string
    low: string
    rain: string
    degrees: (value: string) => string
    rainValue: (value: string) => string
    best: string
    /** The crowd row's words, when it has one: quiet, in between, busy. */
    crowd?: { title: string; levels: readonly [string, string, string] }
  }
  bestMonths?: readonly number[]
  /** One level per month, January first: 0 quiet, 1 in between, 2 busy. */
  crowd?: readonly number[]
  /** 1 to 12, the month a picker beside the chart has chosen. */
  selected?: number
}) {
  const rtl = locale === "fa"
  const months = monthOrder(locale).map((month) => month - 1)
  const height = HEIGHT + (crowd ? CROWD_H : 0)
  const step = (WIDTH - PAD.side * 2) / 12
  const x = (index: number) => {
    const position = PAD.side + step * months.indexOf(index) + step / 2
    return rtl ? WIDTH - position : position
  }
  const maxTemp = Math.max(...climate.high) + 2
  const minTemp = Math.min(...climate.low) - 2
  const plot = HEIGHT - PAD.top - PAD.bottom - RAIN_H - 8
  const y = (temp: number) => PAD.top + ((maxTemp - temp) / Math.max(1, maxTemp - minTemp)) * plot
  const maxRain = Math.max(1, ...climate.rainMm)
  const highs = months.map((index) => [x(index), y(climate.high[index] as number)] as const)
  const lows = months.map((index) => [x(index), y(climate.low[index] as number)] as const)
  const band = `${smooth(highs)} L${(lows[11] as readonly [number, number])[0].toFixed(1)} ${(lows[11] as readonly [number, number])[1].toFixed(1)} ${smooth([...lows].reverse()).replace(/^M[^C]*/, "")} Z`
  const format = (value: number) => formatNumber(locale, Math.round(value))
  return (
    <figure className="climate-chart" data-climate-chart="">
      <figcaption className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <span className="text-sm font-medium">{labels.title}</span>
        <span className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span aria-hidden="true" className="climate-key climate-key-temp" />
            {`${labels.low} – ${labels.high}`}
          </span>
          <span className="flex items-center gap-1.5">
            <span aria-hidden="true" className="climate-key climate-key-rain" />
            {labels.rain}
          </span>
          {bestMonths.length ? (
            <span className="flex items-center gap-1.5">
              <span aria-hidden="true" className="climate-key climate-key-best" />
              {labels.best}
            </span>
          ) : null}
          {crowd && labels.crowd ? (
            <span className="flex items-center gap-1.5">
              <span aria-hidden="true" className="climate-key climate-key-crowd" />
              {labels.crowd.title}
            </span>
          ) : null}
        </span>
      </figcaption>
      <svg
        viewBox={`0 0 ${WIDTH} ${height}`}
        className="mt-2 w-full"
        aria-hidden="true"
        preserveAspectRatio="xMidYMid meet"
      >
        {months.map((index) =>
          bestMonths.includes(index + 1) ? (
            <rect
              key={`best-${index}`}
              x={x(index) - step / 2 + 1}
              y={PAD.top - 12}
              width={step - 2}
              height={plot + RAIN_H + 20}
              rx="6"
              className="climate-best"
            />
          ) : null,
        )}
        {selected ? <rect x={x(selected - 1) - step / 2 + 1} y={PAD.top - 16} width={step - 2} height={height - PAD.top + 14} rx="7" className="climate-selected" /> : null}
        {months.map((index) => {
          const bar = ((climate.rainMm[index] as number) / maxRain) * RAIN_H
          return (
            <rect
              key={`rain-${index}`}
              x={x(index) - step * 0.2}
              y={HEIGHT - PAD.bottom - bar}
              width={step * 0.4}
              height={bar}
              rx="3"
              className="climate-rain"
            />
          )
        })}
        <path d={band} className="climate-band" />
        <path d={smooth(highs)} className="climate-line" fill="none" />
        <path d={smooth(lows)} className="climate-line climate-line-low" fill="none" />
        {months.map((index) => (
          <text
            key={`high-${index}`}
            x={x(index)}
            y={y(climate.high[index] as number) - 8}
            textAnchor="middle"
            className="climate-value"
          >
            {format(climate.high[index] as number)}
          </text>
        ))}
        {months.map((index) => (
          <text key={`month-${index}`} x={x(index)} y={HEIGHT - 8} textAnchor="middle" className="climate-month">
            {bestMonthName(locale, index + 1).slice(0, rtl ? 8 : 3)}
          </text>
        ))}
        {crowd
          ? months.map((index) => (
              <rect key={`crowd-${index}`} x={x(index) - step * 0.34} y={HEIGHT + 3} width={step * 0.68} height={8} rx="4" className="climate-crowd" data-level={crowd[index]} />
            ))
          : null}
      </svg>
      {/* `sr-only` on the table itself doesn't work: a table ignores `width: 1px` and stays as wide as its text, and on a Persian phone that scrolled the whole page sideways (docs/LESSONS.md, P4b.4). */}
      <div className="sr-only">
        <table>
          <caption>{labels.title}</caption>
          <tbody>
            {months.map((index) => (
              <tr key={index}>
                <th scope="row">{bestMonthName(locale, index + 1)}</th>
                <td>{`${labels.high}: ${labels.degrees(format(climate.high[index] as number))}`}</td>
                <td>{`${labels.low}: ${labels.degrees(format(climate.low[index] as number))}`}</td>
                <td>{`${labels.rain}: ${labels.rainValue(format(climate.rainMm[index] as number))}`}</td>
                {crowd && labels.crowd ? <td>{`${labels.crowd.title}: ${labels.crowd.levels[crowd[index] as 0 | 1 | 2]}`}</td> : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  )
}
