import { getIcon } from "@/components/aptwork/ui/icons";
import { NODE_SIZE, TOOL_Y_OFFSET, type Flow, type FlowNode, type NodeTone } from "@/lib/aptwork/data/workflows";

const TONES: Record<NodeTone, string> = {
  fire: "#ff9b4a",
  violet: "#b69cff",
  blue: "#6aa8ff",
  rose: "#ff7a9c",
  green: "#45dda0",
  plain: "#e9e4f0",
};

const H = NODE_SIZE.height;
const widthOf = (n: FlowNode) => (n.shape === "wide" ? NODE_SIZE.wide : NODE_SIZE.square);

/** A horizontal cubic Bézier from one node's output handle to the next node's input handle. */
export function edgeD(a: FlowNode, b: FlowNode) {
  const x1 = a.x + widthOf(a) / 2;
  const x2 = b.x - widthOf(b) / 2;
  const dx = Math.max(28, (x2 - x1) * 0.5);
  return `M ${x1} ${a.y} C ${x1 + dx} ${a.y}, ${x2 - dx} ${b.y}, ${x2} ${b.y}`;
}

function toolD(n: FlowNode, tx: number) {
  const w = widthOf(n);
  const sx = Math.min(Math.max(tx, n.x - w / 2 + 18), n.x + w / 2 - 18);
  const sy = n.y + H / 2;
  const ty = n.y + TOOL_Y_OFFSET - NODE_SIZE.tool;
  return `M ${sx} ${sy} C ${sx} ${sy + 34}, ${tx} ${ty - 34}, ${tx} ${ty}`;
}

/**
 * The workflow drawn as one scalable SVG. Every animatable part carries a data attribute
 * (`data-edge`, `data-ring`, `data-check`, `data-tool`, `data-note`, `data-packet`) for the run timeline.
 */
export function WorkflowCanvas({ flow, uid }: { flow: Flow; uid: string }) {
  const byId = Object.fromEntries(flow.nodes.map((n) => [n.id, n]));

  return (
    <svg
      viewBox={`0 0 ${flow.view?.w ?? 1000} ${flow.view?.h ?? 400}`}
      preserveAspectRatio="xMidYMid meet"
      className="block size-full"
      role="img"
      aria-label={`${flow.name} workflow`}
    >
      <defs>
        <linearGradient id={`${uid}-lit`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={flow.view?.w ?? 1000} y2="0">
          <stop stopColor="#ffc187" />
          <stop offset="0.5" stopColor="#ff8a3d" />
          <stop offset="1" stopColor="#ff4d2e" />
        </linearGradient>
        <linearGradient id={`${uid}-node`} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#2a2340" />
          <stop offset="1" stopColor="#1c172b" />
        </linearGradient>
        <filter id={`${uid}-blur`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
      </defs>

      {/* tool links (dashed) */}
      {flow.nodes.flatMap((n) =>
        (n.tools ?? []).map((t) => (
          <path key={`${n.id}-${t.label}`} data-tool-link={n.id} d={toolD(n, t.x)} fill="none" stroke="#ffffff38" strokeWidth={1.5} strokeDasharray="3 5" />
        )),
      )}

      {/* edges: a dim base line, the lit line drawn by the run, and branch labels */}
      {flow.edges.map((e) => {
        const a = byId[e.from];
        const b = byId[e.to];
        const d = edgeD(a, b);
        const mx = (a.x + widthOf(a) / 2 + b.x - widthOf(b) / 2) / 2;
        const my = (a.y + b.y) / 2;
        return (
          <g key={`${e.from}-${e.to}`}>
            <path d={d} fill="none" stroke="#ffffff2e" strokeWidth={2} />
            <path data-edge={`${e.from}>${e.to}`} d={d} fill="none" stroke={`url(#${uid}-lit)`} strokeWidth={2.6} strokeLinecap="round" opacity={0} />
            {e.label && (
              <g transform={`translate(${mx} ${my})`}>
                <rect x={-(e.label.length * 3.6 + 9)} y={-10} width={e.label.length * 7.2 + 18} height={20} rx={10} fill="#120e1c" stroke="#ffffff24" />
                <text textAnchor="middle" y={4} fontSize={11} fill="#a39fae" fontFamily="var(--font-code)">
                  {e.label}
                </text>
              </g>
            )}
          </g>
        );
      })}

      {/* tools */}
      {flow.nodes.flatMap((n) =>
        (n.tools ?? []).map((t) => {
          const Icon = getIcon(t.icon);
          const ty = n.y + TOOL_Y_OFFSET;
          return (
            <g key={`${n.id}-${t.label}-tool`} data-tool={n.id}>
              <circle cx={t.x} cy={ty} r={NODE_SIZE.tool} fill="#1a1528" stroke="#ffffff30" strokeWidth={1.2} />
              <Icon x={t.x - 9} y={ty - 9} width={18} height={18} color="#cfc8dc" strokeWidth={1.7} />
              <text x={t.x} y={ty + 40} textAnchor="middle" className="wf-sub" fill="#8f8a9c">
                {t.label}
              </text>
            </g>
          );
        }),
      )}

      {/* nodes */}
      {flow.nodes.map((n) => {
        const w = widthOf(n);
        const x0 = n.x - w / 2;
        const y0 = n.y - H / 2;
        const Icon = getIcon(n.icon);
        const color = TONES[n.tone];
        const shape =
          n.shape === "trigger" ? (
            <path
              d={`M ${x0 + 32} ${y0} H ${x0 + w - 14} Q ${x0 + w} ${y0} ${x0 + w} ${y0 + 14} V ${y0 + H - 14} Q ${x0 + w} ${y0 + H} ${x0 + w - 14} ${y0 + H} H ${x0 + 32} A 32 32 0 0 1 ${x0 + 32} ${y0} Z`}
              fill={`url(#${uid}-node)`}
              stroke="#ffffff2e"
              strokeWidth={1.2}
            />
          ) : (
            <rect x={x0} y={y0} width={w} height={H} rx={14} fill={`url(#${uid}-node)`} stroke="#ffffff2e" strokeWidth={1.2} />
          );
        return (
          <g key={n.id} data-node={n.id}>
            <rect
              data-ring={n.id}
              x={x0 - 6}
              y={y0 - 6}
              width={w + 12}
              height={H + 12}
              rx={n.shape === "trigger" ? 38 : 19}
              fill="none"
              stroke="#ff8a3d"
              strokeWidth={2}
              opacity={0}
            />
            <rect data-halo={n.id} x={x0 - 4} y={y0 - 4} width={w + 8} height={H + 8} rx={18} fill="#ff6a2b" opacity={0} filter={`url(#${uid}-blur)`} />
            {shape}
            <path d={`M ${x0 + (n.shape === "trigger" ? 30 : 14)} ${y0 + 1} H ${x0 + w - 14}`} stroke="#ffffff1f" strokeWidth={1} />
            {n.shape === "trigger" && (
              <path
                transform={`translate(${x0 - 30} ${n.y - 9})`}
                d="M7.5 0 1 10h5l-1 8 6.5-10h-5z"
                fill="#ff9b26"
              />
            )}
            {n.shape === "wide" ? (
              <>
                <Icon x={x0 + 16} y={n.y - 13} width={26} height={26} color={color} strokeWidth={1.6} />
                <text x={x0 + 52} y={n.y - 2} className="wf-label" fill="#fff">
                  {n.label}
                </text>
                <text x={x0 + 52} y={n.y + 15} className="wf-sub" fill="#9d97aa">
                  {n.sub}
                </text>
              </>
            ) : (
              <>
                <Icon x={n.x - 14} y={n.y - 14} width={28} height={28} color={color} strokeWidth={1.6} />
                <text x={n.x} y={y0 + H + 22} textAnchor="middle" className="wf-label" fill="#fff">
                  {n.label}
                </text>
                {n.sub && (
                  <text x={n.x} y={y0 + H + 38} textAnchor="middle" className="wf-sub" fill="#9d97aa">
                    {n.sub}
                  </text>
                )}
              </>
            )}
            {/* handles */}
            <circle cx={x0 + w} cy={n.y} r={4.5} fill="#2c2541" stroke="#ffffff55" strokeWidth={1} />
            {n.shape !== "trigger" && <circle cx={x0} cy={n.y} r={4.5} fill="#2c2541" stroke="#ffffff55" strokeWidth={1} />}
            {/* done badge */}
            <g transform={`translate(${x0 + w - 3} ${y0 + 3})`}>
              <g data-check={n.id} opacity={0}>
                <circle r={10} fill="#22c55e" stroke="#120e1c" strokeWidth={2.5} />
                <path d="M-4.2 0.2 -1.2 3.2 4.4 -2.8" fill="none" stroke="#fff" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
              </g>
              <g data-fail={n.id} opacity={0}>
                <circle r={10} fill="#ef4444" stroke="#120e1c" strokeWidth={2.5} />
                <path d="M-3.4 -3.4 3.4 3.4 M3.4 -3.4 -3.4 3.4" fill="none" stroke="#fff" strokeWidth={2} strokeLinecap="round" />
              </g>
            </g>
          </g>
        );
      })}

      {/* floating notes (e.g. an approval) */}
      {flow.run
        .filter((s) => s.note)
        .map((s) => {
          const n = byId[s.node];
          const w = s.note!.length * 7.4 + 40;
          return (
            <g key={`note-${s.node}`} transform={`translate(${n.x} ${n.y - H / 2 - 26})`}>
              <g data-note={s.node} opacity={0}>
                <rect x={-w / 2} y={-15} width={w} height={30} rx={15} fill="#ff6a2b" />
                <path d="M-5.5 -0.2 -2 3.3 5 -3.6" transform={`translate(${-w / 2 + 18} 0)`} fill="none" stroke="#fff" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
                <text x={-w / 2 + 30} y={4.5} fontSize={13} fill="#fff">
                  {s.note}
                </text>
              </g>
            </g>
          );
        })}

      {/* "Re-run this step" above a step that failed */}
      {flow.run
        .filter((s) => s.fail)
        .map((s) => {
          const n = byId[s.node];
          const w = 150;
          return (
            <g key={`rerun-${s.node}`} transform={`translate(${n.x} ${n.y - H / 2 - 30})`}>
              <g data-rerun={s.node} opacity={0}>
                <rect x={-w / 2} y={-16} width={w} height={32} rx={16} fill="#ff5a1e" />
                <rect x={-w / 2} y={-16} width={w} height={32} rx={16} fill="none" stroke="#ffffff" strokeOpacity={0.35} />
                <path
                  transform={`translate(${-w / 2 + 14} -7) scale(0.6)`}
                  d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8M3 3v5h5"
                  fill="none"
                  stroke="#fff"
                  strokeWidth={3}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <text x={-w / 2 + 36} y={5} fontSize={14} fill="#fff">
                  Re-run this step
                </text>
              </g>
            </g>
          );
        })}

      {/* the data packet that travels along the edges */}
      <g data-packet opacity={0}>
        <circle r={11} fill="#ff7a2e" opacity={0.55} filter={`url(#${uid}-blur)`} />
        <circle r={4.6} fill="#ffe7cf" />
      </g>
    </svg>
  );
}
