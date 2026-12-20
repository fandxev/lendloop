// hand made svg neighbours, no image assets needed.
// a person is drawn with feet at (0,0) facing right, about 130 units tall

type Pose = "reach" | "wave" | "down" | "hold";

type PersonProps = {
  x: number;
  y: number;
  scale?: number;
  facing?: 1 | -1;
  skin: string;
  hair: string;
  hairStyle?: "short" | "long" | "bun";
  shirt: string;
  sleeve: string;
  pants: string;
  pose?: Pose;
};

export function Person({
  x,
  y,
  scale = 1,
  facing = 1,
  skin,
  hair,
  hairStyle = "short",
  shirt,
  sleeve,
  pants,
  pose = "down",
}: PersonProps) {
  const arm = { stroke: sleeve, strokeWidth: 9, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };
  return (
    <g transform={`translate(${x} ${y}) scale(${scale * facing} ${scale})`}>
      {/* back arm */}
      <path d="M-12 -86 L-17 -52" {...arm} />
      <circle cx={-17} cy={-50} r={4.5} fill={skin} />
      {/* legs + shoes */}
      <rect x={-11} y={-40} width={9} height={39} rx={4} fill={pants} />
      <rect x={2} y={-40} width={9} height={39} rx={4} fill={pants} />
      <ellipse cx={-5} cy={-1.5} rx={7} ry={3.5} fill="#3a3330" />
      <ellipse cx={8} cy={-1.5} rx={7} ry={3.5} fill="#3a3330" />
      {/* long hair hangs behind the head, drawn before the body so the shirt covers the ends */}
      {hairStyle === "long" && <rect x={-20} y={-122} width={26} height={36} rx={11} fill={hair} />}
      {/* body */}
      <rect x={-17} y={-97} width={34} height={63} rx={15} fill={shirt} />
      {/* hair behind the head */}
      {hairStyle === "bun" && <circle cx={-6} cy={-131} r={7.5} fill={hair} />}
      {/* head */}
      <circle cx={0} cy={-113} r={16} fill={skin} />
      <path d="M-16.5 -114 a16.5 16.5 0 0 1 33 -1 q-9 -7 -19 -3 q-7 3 -14 4 z" fill={hair} />
      <circle cx={3} cy={-113} r={1.9} fill="#2b2a28" />
      <circle cx={10} cy={-113} r={1.9} fill="#2b2a28" />
      <path d="M3 -106 q4 3.5 8 0" stroke="#2b2a28" strokeWidth={1.6} fill="none" strokeLinecap="round" />
      <circle cx={13} cy={-107} r={2.6} fill="#f39a92" opacity={0.55} />
      {/* front arm */}
      {pose === "reach" && (
        <>
          <path d="M10 -86 L28 -68 L41 -71" {...arm} />
          <circle cx={42} cy={-71} r={5} fill={skin} />
        </>
      )}
      {pose === "hold" && (
        <>
          <path d="M10 -86 L20 -62 L9 -57" {...arm} />
          <circle cx={8} cy={-57} r={5} fill={skin} />
        </>
      )}
      {pose === "down" && (
        <>
          <path d="M12 -86 L17 -52" {...arm} />
          <circle cx={17} cy={-50} r={4.5} fill={skin} />
        </>
      )}
      {pose === "wave" && (
        <g transform="translate(10 -86)">
          <g className="anim-wave">
            <path d="M0 0 L14 -18 L18 -38" {...arm} />
            <circle cx={18} cy={-40} r={5} fill={skin} />
          </g>
        </g>
      )}
    </g>
  );
}

function House({ x, w, h, wall, roof, door, ground = 300 }: { x: number; w: number; h: number; wall: string; roof: string; door: string; ground?: number }) {
  const top = ground - h;
  return (
    <g>
      <rect x={x + w * 0.68} y={top - 52} width={16} height={40} rx={2} fill={door} />
      <polygon points={`${x - 10},${top + 6} ${x + w / 2},${top - 68} ${x + w + 10},${top + 6}`} fill={roof} strokeLinejoin="round" stroke={roof} strokeWidth={6} />
      <rect x={x} y={top} width={w} height={h} rx={4} fill={wall} />
      <rect x={x + w * 0.55} y={ground - 66} width={30} height={66} rx={4} fill={door} />
      <circle cx={x + w * 0.55 + 24} cy={ground - 33} r={2} fill="#fbf6ee" />
      <rect x={x + 14} y={top + 22} width={34} height={30} rx={4} fill="#cfe9f3" />
      <path d={`M${x + 31} ${top + 22} v30 M${x + 14} ${top + 37} h34`} stroke={wall} strokeWidth={3} />
    </g>
  );
}

function Smoke({ x, y }: { x: number; y: number }) {
  return (
    <g fill="#e7e1d8">
      <circle cx={x} cy={y} r={7} className="anim-smoke" />
      <circle cx={x + 4} cy={y - 4} r={6} className="anim-smoke" style={{ animationDelay: "1.1s" }} />
      <circle cx={x - 3} cy={y - 2} r={5} className="anim-smoke" style={{ animationDelay: "2.2s" }} />
    </g>
  );
}

function Cloud({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill="#ffffff">
      <ellipse cx={0} cy={0} rx={26} ry={11} />
      <ellipse cx={-12} cy={-6} rx={13} ry={10} />
      <ellipse cx={8} cy={-10} rx={15} ry={12} />
    </g>
  );
}

function Heart({ x, y, delay = "0s" }: { x: number; y: number; delay?: string }) {
  return (
    <path
      className="anim-float"
      style={{ animationDelay: delay }}
      transform={`translate(${x} ${y})`}
      d="M0 3 C-6 -3 -9 -8 -5 -11 C-2 -13 0 -11 0 -9 C0 -11 2 -13 5 -11 C9 -8 6 -3 0 3 Z"
      fill="#ee8b3a"
    />
  );
}

// landing hero: two neighbours handing a drill over the fence
export function NeighbourScene({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 600 340" className={className} role="img" aria-label="Two neighbours lending a drill to each other">
      <circle cx={505} cy={62} r={30} fill="#fde3b5" />
      <g className="anim-drift">
        <Cloud x={130} y={60} />
        <Cloud x={380} y={40} s={0.8} />
      </g>
      {/* ground */}
      <path d="M0 300 Q300 284 600 300 V340 H0 Z" fill="#cfe6c4" />
      {/* tree behind left house */}
      <g className="anim-sway">
        <rect x={16} y={200} width={10} height={100} rx={4} fill="#9b6b48" />
        <circle cx={21} cy={176} r={30} fill="#7cc08f" />
        <circle cx={40} cy={196} r={20} fill="#6ab17e" />
      </g>
      <House x={44} w={150} h={128} wall="#ffe8c7" roof="#ee8b3a" door="#c4683d" />
      <Smoke x={154} y={100} />
      <House x={408} w={140} h={116} wall="#e4f1e8" roof="#2f7d5b" door="#23614a" />
      {/* fence */}
      <g fill="#f3e3c3">
        {Array.from({ length: 14 }, (_, i) => (
          <rect key={i} x={202 + i * 14} y={262} width={9} height={38} rx={3} />
        ))}
        <rect x={198} y={272} width={204} height={6} rx={3} />
      </g>
      <g fill="#8cc79a">
        <ellipse cx={200} cy={298} rx={22} ry={12} />
        <ellipse cx={402} cy={298} rx={20} ry={11} />
      </g>
      <Person x={250} y={302} skin="#f2c9a5" hair="#3b2a20" shirt="#ee8b3a" sleeve="#d9762a" pants="#465a7a" pose="reach" />
      <Person x={352} y={302} facing={-1} skin="#b97a56" hair="#1f1a17" hairStyle="bun" shirt="#3e9a6e" sleeve="#2f7d5b" pants="#6b4f3a" pose="reach" />
      {/* the drill */}
      <g className="anim-bob">
        <rect x={287} y={222} width={24} height={11} rx={4} fill="#f2c94c" />
        <rect x={311} y={225} width={7} height={5} rx={1} fill="#5b5b5b" />
        <rect x={292} y={231} width={8} height={13} rx={2} fill="#3a3a3a" />
      </g>
      <Heart x={300} y={196} />
      <Heart x={312} y={204} delay="1.6s" />
    </svg>
  );
}

// small scenes for empty states
export function EmptyArt({ kind = "box" }: { kind?: "box" | "wave" | "wait" }) {
  return (
    <svg viewBox="0 0 200 150" className="mx-auto h-32 w-auto" aria-hidden>
      <ellipse cx={100} cy={142} rx={70} ry={7} fill="#e9e1d3" />
      {kind === "box" && (
        <>
          <Person x={86} y={140} scale={0.95} skin="#f2c9a5" hair="#7a4a2a" hairStyle="long" shirt="#3e9a6e" sleeve="#2f7d5b" pants="#465a7a" pose="hold" />
          <g className="anim-bob">
            <rect x={98} y={70} width={34} height={28} rx={3} fill="#e2b57f" />
            <path d="M98 80 h34 M115 70 v10" stroke="#c99356" strokeWidth={2} />
          </g>
        </>
      )}
      {kind === "wave" && (
        <>
          <Person x={100} y={140} scale={0.95} skin="#b97a56" hair="#1f1a17" hairStyle="bun" shirt="#ee8b3a" sleeve="#d9762a" pants="#6b4f3a" pose="wave" />
          <Heart x={138} y={40} />
        </>
      )}
      {kind === "wait" && (
        <>
          <rect x={136} y={86} width={6} height={56} rx={2} fill="#9b6b48" />
          <rect x={122} y={66} width={34} height={24} rx={8} fill="#ee8b3a" />
          <rect x={150} y={56} width={3} height={14} fill="#c4683d" />
          <rect x={150} y={56} width={10} height={6} fill="#c4683d" />
          <Person x={86} y={140} scale={0.95} skin="#f2c9a5" hair="#3b2a20" shirt="#5b8bd6" sleeve="#4472bd" pants="#465a7a" pose="down" />
        </>
      )}
    </svg>
  );
}
