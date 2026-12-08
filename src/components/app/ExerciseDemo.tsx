import { useMemo } from "react";
import { ArrowDown, ArrowLeftRight, ArrowUp, MoveHorizontal } from "lucide-react";
import { normalizeExerciseName } from "@/data/exercise-library";

type Point = [number, number];
type Pose = { head: Point; neck: Point; shoulder: Point; elbow: Point; hand: Point; hip: Point; knee: Point; foot: Point; otherElbow: Point; otherHand: Point; otherKnee: Point; otherFoot: Point };
type Pattern = { label: string; direction: "up" | "down" | "side" | "hold"; start: Pose; end: Pose };

const upright: Pose = { head:[80,18], neck:[80,29], shoulder:[80,39], elbow:[62,52], hand:[56,67], hip:[80,75], knee:[69,99], foot:[65,119], otherElbow:[98,52], otherHand:[104,67], otherKnee:[91,99], otherFoot:[95,119] };
const patterns = {
  squat: { label:"Agachar e levantar", direction:"down", start:upright, end:{...upright, hip:[80,83], knee:[64,91], foot:[58,113], otherKnee:[96,91], otherFoot:[102,113], shoulder:[80,46], elbow:[61,57], otherElbow:[99,57]} },
  chestPress: { label:"Empurrar à frente", direction:"side", start:{...upright,elbow:[60,47],hand:[69,55],otherElbow:[100,47],otherHand:[91,55]}, end:{...upright,elbow:[38,43],hand:[20,43],otherElbow:[122,43],otherHand:[140,43]} },
  incline: { label:"Descer e subir com apoio elevado", direction:"down", start:{head:[43,44],neck:[53,50],shoulder:[63,57],elbow:[68,76],hand:[80,87],hip:[99,78],knee:[117,93],foot:[133,108],otherElbow:[68,76],otherHand:[80,87],otherKnee:[117,93],otherFoot:[133,108]}, end:{head:[43,53],neck:[53,57],shoulder:[63,63],elbow:[68,81],hand:[80,91],hip:[99,84],knee:[117,96],foot:[133,109],otherElbow:[68,81],otherHand:[80,91],otherKnee:[117,96],otherFoot:[133,109]} },
  push: { label:"Flexionar e estender", direction:"down", start:{head:[29,65],neck:[40,66],shoulder:[49,68],elbow:[52,83],hand:[62,93],hip:[91,75],knee:[116,76],foot:[137,77],otherElbow:[51,83],otherHand:[62,93],otherKnee:[116,76],otherFoot:[137,77]}, end:{head:[29,76],neck:[40,76],shoulder:[49,77],elbow:[54,90],hand:[62,100],hip:[91,81],knee:[116,81],foot:[137,82],otherElbow:[54,90],otherHand:[62,100],otherKnee:[116,81],otherFoot:[137,82]} },
  curl: { label:"Flexionar o braço", direction:"up", start:upright, end:{...upright, elbow:[61,51],hand:[66,37],otherElbow:[99,51],otherHand:[94,37]} },
  row: { label:"Puxar em direção ao tronco", direction:"side", start:{...upright, shoulder:[80,43],elbow:[55,58],hand:[43,70],otherElbow:[105,58],otherHand:[117,70]}, end:{...upright, shoulder:[80,43],elbow:[66,47],hand:[73,60],otherElbow:[94,47],otherHand:[87,60]} },
  press: { label:"Empurrar para cima", direction:"up", start:{...upright,elbow:[58,43],hand:[57,28],otherElbow:[102,43],otherHand:[103,28]}, end:{...upright,elbow:[62,22],hand:[62,5],otherElbow:[98,22],otherHand:[98,5]} },
  triceps: { label:"Estender os cotovelos", direction:"down", start:{...upright,elbow:[65,31],hand:[70,20],otherElbow:[95,31],otherHand:[90,20]}, end:{...upright,elbow:[65,47],hand:[65,67],otherElbow:[95,47],otherHand:[95,67]} },
  pull: { label:"Abrir os braços", direction:"side", start:{...upright,elbow:[67,42],hand:[70,43],otherElbow:[93,42],otherHand:[90,43]}, end:{...upright,elbow:[35,41],hand:[18,42],otherElbow:[125,41],otherHand:[142,42]} },
  plank: { label:"Manter o alinhamento", direction:"hold", start:{head:[27,66],neck:[39,67],shoulder:[48,68],elbow:[48,85],hand:[59,94],hip:[88,74],knee:[115,75],foot:[137,76],otherElbow:[48,85],otherHand:[59,94],otherKnee:[115,75],otherFoot:[137,76]}, end:{head:[27,66],neck:[39,67],shoulder:[48,68],elbow:[48,85],hand:[59,94],hip:[88,74],knee:[115,75],foot:[137,76],otherElbow:[48,85],otherHand:[59,94],otherKnee:[115,75],otherFoot:[137,76]} },
  lunge: { label:"Flexionar as pernas", direction:"down", start:upright, end:{...upright,hip:[80,78],knee:[59,100],foot:[45,118],otherKnee:[102,88],otherFoot:[119,110]} },
  hinge: { label:"Levar o quadril para trás", direction:"down", start:upright, end:{...upright,head:[67,31],neck:[73,40],shoulder:[78,48],hip:[93,75],knee:[76,99],foot:[72,119],otherElbow:[96,58],otherHand:[104,75],otherKnee:[97,99],otherFoot:[100,119]} },
  bridge: { label:"Elevar o quadril", direction:"up", start:{head:[35,91],neck:[45,89],shoulder:[55,88],elbow:[47,101],hand:[45,112],hip:[91,104],knee:[113,88],foot:[132,111],otherElbow:[47,101],otherHand:[45,112],otherKnee:[113,88],otherFoot:[132,111]}, end:{head:[35,91],neck:[45,89],shoulder:[55,88],elbow:[47,101],hand:[45,112],hip:[88,78],knee:[113,88],foot:[132,111],otherElbow:[47,101],otherHand:[45,112],otherKnee:[113,88],otherFoot:[132,111]} },
  jumping: { label:"Abrir e fechar", direction:"side", start:upright, end:{...upright,elbow:[48,22],hand:[37,8],otherElbow:[112,22],otherHand:[123,8],knee:[56,101],foot:[43,119],otherKnee:[104,101],otherFoot:[117,119]} },
  raise: { label:"Elevar os braços", direction:"up", start:upright, end:{...upright,elbow:[53,28],hand:[43,17],otherElbow:[107,28],otherHand:[117,17]} },
  stretch: { label:"Movimento suave e controlado", direction:"side", start:upright, end:{...upright,elbow:[43,35],hand:[28,27],otherElbow:[117,35],otherHand:[132,27]} },
  cardio: { label:"Movimento alternado", direction:"up", start:upright, end:{...upright,knee:[60,83],foot:[49,97],otherKnee:[93,99],otherFoot:[95,119]} },
  core: { label:"Elevar levemente o tronco", direction:"up", start:{head:[34,68],neck:[45,72],shoulder:[54,77],elbow:[45,91],hand:[39,101],hip:[91,91],knee:[116,92],foot:[136,105],otherElbow:[62,91],otherHand:[69,101],otherKnee:[116,92],otherFoot:[136,105]}, end:{head:[43,44],neck:[52,53],shoulder:[61,61],elbow:[49,79],hand:[43,91],hip:[91,91],knee:[116,92],foot:[136,105],otherElbow:[67,79],otherHand:[74,91],otherKnee:[116,92],otherFoot:[136,105]} },
  quadruped: { label:"Estender braço e perna opostos", direction:"side", start:{head:[48,38],neck:[58,46],shoulder:[67,53],elbow:[55,78],hand:[54,99],hip:[98,61],knee:[110,82],foot:[113,101],otherElbow:[82,78],otherHand:[82,99],otherKnee:[124,82],otherFoot:[126,101]}, end:{head:[48,38],neck:[58,46],shoulder:[67,53],elbow:[32,44],hand:[14,35],hip:[98,61],knee:[119,46],foot:[139,36],otherElbow:[82,78],otherHand:[82,99],otherKnee:[124,82],otherFoot:[126,101]} },
  leg: { label:"Estender e flexionar o joelho", direction:"up", start:{head:[80,18],neck:[80,29],shoulder:[80,39],elbow:[62,52],hand:[56,67],hip:[80,75],knee:[65,98],foot:[54,109],otherElbow:[98,52],otherHand:[104,67],otherKnee:[95,98],otherFoot:[105,109]}, end:{head:[80,18],neck:[80,29],shoulder:[80,39],elbow:[62,52],hand:[56,67],hip:[80,75],knee:[51,88],foot:[35,88],otherElbow:[98,52],otherHand:[104,67],otherKnee:[95,98],otherFoot:[105,109]} },
  hip: { label:"Abrir e fechar a perna", direction:"side", start:upright, end:{...upright,knee:[48,91],foot:[31,110]} },

} satisfies Record<string, Pattern>;

function getPattern(name: string): Pattern {
  const n = normalizeExerciseName(name);
  if (/chest press|supino/.test(n)) return patterns.chestPress;
  if (/flexao inclinada|incline push/.test(n)) return patterns.incline;
  if (/flexao|push up|pushup/.test(n)) return patterns.push;
  if (/agachamento|squat/.test(n)) return patterns.squat;
  if (/rosca|biceps curl|hammer curl/.test(n)) return patterns.curl;
  if (/remada|row|puxada|pulldown/.test(n)) return patterns.row;
  if (/desenvolvimento|shoulder press|overhead press/.test(n)) return patterns.press;
  if (/triceps/.test(n)) return patterns.triceps;
  if (/pull apart|face pull/.test(n)) return patterns.pull;
  if (/prancha|plank/.test(n)) return patterns.plank;
  if (/afundo|lunge|passada/.test(n)) return patterns.lunge;
  if (/ponte|glute bridge|elevacao pelvica/.test(n)) return patterns.bridge;
  if (/abdominal|crunch|dead bug/.test(n)) return patterns.core;
  if (/bird dog|passaro cao/.test(n)) return patterns.quadruped;
  if (/cadeira extensora|mesa flexora|leg extension|leg curl|hamstring curl/.test(n)) return patterns.leg;
  if (/abducao|adducao|hip abduction|hip adduction/.test(n)) return patterns.hip;
  if (/polichinelo|jumping jack/.test(n)) return patterns.jumping;
  if (/elevacao lateral|elevacao frontal|raise|panturrilha|calf/.test(n)) return patterns.raise;
  if (/terra|stiff|good morning|superman/.test(n)) return patterns.hinge;
  if (/step up|subida no banco/.test(n)) return patterns.lunge;
  if (/caminhada|corrida|jogging|running/.test(n)) return patterns.cardio;
  if (/alongamento|mobilidade|gato vaca|cat cow/.test(n)) return patterns.stretch;
  if (/abdominal|crunch|dead bug/.test(n)) return patterns.bridge;
  return patterns.stretch;
}

function Figure({ pose }: { pose: Pose }) {
  const limb = (a: Point, b: Point, key: string, width = 12) => (
    <g key={key}>
      <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#4c1d95" strokeWidth={width + 4} strokeLinecap="round" opacity=".18" />
      <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="url(#orbitaSuit)" strokeWidth={width} strokeLinecap="round" />
      <circle cx={b[0]} cy={b[1]} r={width * .42} fill="#a78bfa" stroke="#5b21b6" strokeWidth="1.5" />
    </g>
  );
  const torso = "M " + (pose.shoulder[0]-10) + " " + (pose.shoulder[1]-3) + " Q " + pose.shoulder[0] + " " + (pose.shoulder[1]-9) + " " + (pose.shoulder[0]+10) + " " + (pose.shoulder[1]-3) + " L " + (pose.hip[0]+9) + " " + (pose.hip[1]-1) + " Q " + pose.hip[0] + " " + (pose.hip[1]+7) + " " + (pose.hip[0]-9) + " " + (pose.hip[1]-1) + " Z";
  const hair = "M " + (pose.head[0]-8) + " " + (pose.head[1]-2) + " Q " + (pose.head[0]-7) + " " + (pose.head[1]-12) + " " + (pose.head[0]+2) + " " + (pose.head[1]-10) + " Q " + (pose.head[0]+10) + " " + (pose.head[1]-8) + " " + (pose.head[0]+8) + " " + (pose.head[1]-1) + " Q " + (pose.head[0]+2) + " " + (pose.head[1]-5) + " " + (pose.head[0]-8) + " " + (pose.head[1]-2);
  return <svg viewBox="0 0 160 130" role="img" aria-label="Personagem demonstrando a execução do exercício" className="h-32 w-full overflow-visible">
    <defs><linearGradient id="orbitaSuit" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#a78bfa" /><stop offset=".55" stopColor="#7c3aed" /><stop offset="1" stopColor="#4c1d95" /></linearGradient><linearGradient id="orbitaSkin" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#f4c7a1" /><stop offset="1" stopColor="#d99a78" /></linearGradient></defs>
    {limb(pose.hip, pose.knee, "leg1", 14)}{limb(pose.knee, pose.foot, "leg2", 11)}{limb(pose.hip, pose.otherKnee, "leg3", 14)}{limb(pose.otherKnee, pose.otherFoot, "leg4", 11)}
    <g fill="#312e81"><ellipse cx={pose.foot[0]+4} cy={pose.foot[1]+2} rx="9" ry="4" /><ellipse cx={pose.otherFoot[0]+4} cy={pose.otherFoot[1]+2} rx="9" ry="4" /></g>
    {limb(pose.shoulder, pose.elbow, "arm1", 12)}{limb(pose.elbow, pose.hand, "arm2", 10)}{limb(pose.shoulder, pose.otherElbow, "arm3", 12)}{limb(pose.otherElbow, pose.otherHand, "arm4", 10)}
    <circle cx={pose.hand[0]} cy={pose.hand[1]} r="4.5" fill="url(#orbitaSkin)" /><circle cx={pose.otherHand[0]} cy={pose.otherHand[1]} r="4.5" fill="url(#orbitaSkin)" />
    <path d={torso} fill="url(#orbitaSuit)" stroke="#5b21b6" strokeWidth="1.8" /><path d={"M "+pose.shoulder[0]+" "+(pose.shoulder[1]+2)+" L "+pose.hip[0]+" "+(pose.hip[1]-3)} stroke="#ddd6fe" strokeWidth="2" opacity=".75" strokeLinecap="round" />
    <path d={"M "+(pose.neck[0]-4)+" "+(pose.neck[1]-1)+" L "+(pose.neck[0]+4)+" "+(pose.neck[1]-1)+" L "+(pose.shoulder[0]+4)+" "+(pose.shoulder[1]+1)+" L "+(pose.shoulder[0]-4)+" "+(pose.shoulder[1]+1)+" Z"} fill="url(#orbitaSkin)" />
    <circle cx={pose.head[0]} cy={pose.head[1]} r="9" fill="url(#orbitaSkin)" stroke="#b77958" strokeWidth="1.4" /><path d={hair} fill="#312e81" /><circle cx={pose.head[0]+3} cy={pose.head[1]+1} r="1" fill="#4c1d95" />
    <path d={"M "+(pose.shoulder[0]-5)+" "+(pose.shoulder[1]+5)+" Q "+pose.shoulder[0]+" "+(pose.shoulder[1]+2)+" "+(pose.shoulder[0]+5)+" "+(pose.shoulder[1]+5)} fill="none" stroke="#ede9fe" strokeWidth="1.5" strokeLinecap="round" />
  </svg>;
}

export function ExerciseDemo({ name }: { name: string }) {
  const pattern = useMemo(() => getPattern(name), [name]);
  const Arrow = pattern.direction === "up" ? ArrowUp : pattern.direction === "down" ? ArrowDown : pattern.direction === "side" ? ArrowLeftRight : MoveHorizontal;
  return <div className="mt-3 overflow-hidden rounded-xl border border-violet-200 bg-gradient-to-br from-white to-violet-50 p-3 dark:border-violet-900 dark:from-slate-950 dark:to-violet-950/30">
    <div className="mb-2 flex items-center justify-between gap-2">
      <span className="text-[11px] font-semibold uppercase tracking-wide text-violet-700 dark:text-violet-300">Demonstração ilustrada</span>
      <span className="flex items-center gap-1 text-[11px] text-violet-700 dark:text-violet-300"><Arrow className="size-4" /> {pattern.label}</span>
    </div>
    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
      <div className="rounded-lg bg-white/90 p-1 text-center dark:bg-slate-900/70"><Figure pose={pattern.start} /><span className="text-[10px] font-semibold text-slate-600 dark:text-slate-300">INÍCIO</span></div>
      <Arrow className="size-5 text-violet-600" />
      <div className="rounded-lg bg-white/90 p-1 text-center dark:bg-slate-900/70"><Figure pose={pattern.end} /><span className="text-[10px] font-semibold text-slate-600 dark:text-slate-300">MOVIMENTO</span></div>
    </div>
  </div>;
}
