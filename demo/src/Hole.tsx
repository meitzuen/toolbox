import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowLeft, Search } from 'lucide-react';
import { TOOLS } from './registry';
import { calm, type ShellProps } from './types';

const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
// Light rays are integrated around a unit-radius horizon, so the disc bends over the top by itself.
const FRAG = `precision highp float;
uniform vec2 R,C;uniform float T,D,G,Z;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec3 disc(vec3 p,vec3 v){float r=length(p.xz);if(r<2.5||r>9.)return vec3(0);
 float a=atan(p.z,p.x)+T*3.2/pow(r,1.5);
 vec2 q=vec2(cos(a),sin(a))*r;
 float s=n(vec2(r*5.,0.)+q*.55)*.6+n(q*1.7+r*3.)*.4;
 float e=smoothstep(2.5,3.1,r)*pow(1.-smoothstep(3.,9.,r),1.6);
 vec3 c=mix(vec3(.95,.22,.08),vec3(1.,.62,.24),smoothstep(7.,4.,r));c=mix(c,vec3(1.,.93,.82),smoothstep(4.,2.6,r));
 float dop=1.+.62*dot(normalize(vec3(-p.z,0.,p.x)),normalize(-v));
 return c*e*(.25+1.5*s*s)*dop*dop*2.1;}
void main(){vec2 u=(gl_FragCoord.xy-.5*R)/min(R.x,R.y)-C;u/=Z;
 float t=G;vec3 o=vec3(0.,sin(t)*D,-cos(t)*D),f=normalize(-o),r=normalize(cross(vec3(.16,1.,0.),f)),w=cross(f,r);
 vec3 v=normalize(f*1.5+u.x*r+u.y*w),p=o,c=vec3(0);vec3 k=cross(p,v);float H=dot(k,k);bool in_=false;
 for(int i=0;i<110;i++){float l=length(p);if(l<1.){in_=true;break;}if(l>D*1.4&&dot(p,v)>0.)break;
  float d=clamp(l*.13,.04,1.4);vec3 q=p;v+=-1.5*H*p/pow(l,5.)*d;p+=v*d;
  if(q.y*p.y<0.){vec3 m=mix(q,p,q.y/(q.y-p.y));c+=disc(m,v);}}
 if(!in_){vec3 d=normalize(v);vec2 s=vec2(atan(d.z,d.x)*38.,asin(clamp(d.y,-1.,1.))*38.);vec2 g=floor(s);float x=h(g);
  vec2 j=fract(s)-.5-(vec2(h(g+7.),h(g+13.))-.5)*.7;c+=vec3(.8,.87,1.)*step(.8,x)*smoothstep(.09,.0,length(j))*(x-.75)*3.;}
 c=1.-exp(-c*1.25);gl_FragColor=vec4(c,1.);}`;

interface View { x: number; y: number; d: number; tilt: number; zoom: number }
const viewFor = (tool: boolean, fall: boolean): View => {
  const slim = innerWidth < 860;
  if (fall) return { x: 0, y: 0, d: 13, tilt: 0.16, zoom: 26 };
  if (tool) return slim ? { x: 0, y: 1.15, d: 15, tilt: 0.14, zoom: 0.9 } : { x: -innerWidth / Math.min(innerWidth, innerHeight) / 2 + 0.02, y: 0, d: 15, tilt: 0.2, zoom: 1.15 };
  return slim ? { x: 0, y: 0.42, d: 15, tilt: 0.17, zoom: 1.15 } : { x: 0, y: 0, d: 15, tilt: 0.15, zoom: 1.02 };
};

function Field({ tool, fall }: { tool: boolean; fall: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const want = useRef({ tool, fall });
  const kick = useRef<() => void>(() => undefined);
  const [flat, setFlat] = useState(false);
  useEffect(() => { want.current = { tool, fall }; kick.current(); }, [tool, fall]);
  useEffect(() => {
    const cv = ref.current!;
    const gl = cv.getContext('webgl', { antialias: false, powerPreference: 'high-performance' });
    if (!gl) { queueMicrotask(() => setFlat(true)); return; }
    const pr = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(pr, s);
    }
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { queueMicrotask(() => setFlat(true)); return; }
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p');
    gl.vertexAttribPointer(gl.getAttribLocation(pr, 'p'), 2, gl.FLOAT, false, 0, 0);
    const at = Object.fromEntries(['R', 'C', 'T', 'D', 'G', 'Z'].map(k => [k, gl.getUniformLocation(pr, k)]));
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    let raf = 0, last = 0, time = 40, slow = 0, q = 0.75, mx = 0, my = 0;
    let v = viewFor(want.current.tool, false);
    const size = () => { cv.width = Math.max(1, innerWidth * q); cv.height = Math.max(1, innerHeight * q); };
    const frame = (now: number) => {
      const dt = Math.min(100, now - last || 16); last = now;
      const to = viewFor(want.current.tool, want.current.fall);
      if (still.matches) v = to;
      else {
        time += dt / 1000;
        const k = 1 - Math.exp(-dt / (want.current.fall ? 260 : 380));
        v = { x: v.x + (to.x - v.x) * k, y: v.y + (to.y - v.y) * k, d: v.d + (to.d - v.d) * k, tilt: v.tilt + (to.tilt + my * 0.06 - v.tilt) * k, zoom: v.zoom + (to.zoom - v.zoom) * k };
        // Weak GPU: trade resolution for frame rate.
        slow = dt > 30 ? slow + 1 : Math.max(0, slow - 1);
        if (slow > 14 && q > 0.3) { q *= 0.75; slow = 0; size(); }
      }
      gl.viewport(0, 0, cv.width, cv.height);
      gl.uniform2f(at.R, cv.width, cv.height); gl.uniform2f(at.C, v.x + mx * 0.012, v.y);
      gl.uniform1f(at.T, time); gl.uniform1f(at.D, v.d); gl.uniform1f(at.G, v.tilt); gl.uniform1f(at.Z, v.zoom);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!still.matches) raf = requestAnimationFrame(frame);
    };
    const go = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); };
    const resize = () => { size(); go(); };
    const move = (e: PointerEvent) => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; };
    kick.current = go;
    resize();
    addEventListener('resize', resize); addEventListener('pointermove', move); still.addEventListener('change', go);
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', resize); removeEventListener('pointermove', move); still.removeEventListener('change', go); };
  }, []);
  return flat ? <div className="flat-hole" aria-hidden /> : <canvas ref={ref} className="field" aria-hidden />;
}

/** Tools ride two orbits: JWT inside, JSON outside. Orbits pause while you aim. */
function Orbits({ fall, enter }: { fall: boolean; enter: (id: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    const items = [...el.querySelectorAll<HTMLElement>('button')];
    let raf = 0, last = 0, t = 0;
    const place = (now: number) => {
      const dt = Math.min(60, now - last || 16); last = now;
      if (!el.matches(':has(button:hover, button:focus-visible)')) t += dt / 1000;
      const w = el.clientWidth, h = el.clientHeight;
      items.forEach(b => {
        const inner = b.dataset.g === 'jwt';
        const n = Number(b.dataset.n), i = Number(b.dataset.i);
        const a = i / n * 2 * Math.PI + (inner ? 0 : 0.95) + t * (inner ? 0.05 : -0.035);
        const x = Math.cos(a) * Math.min(w * (inner ? 0.24 : 0.395), 640), y = Math.sin(a) * h * (inner ? 0.24 : 0.385);
        b.style.setProperty('--x', `${x.toFixed(1)}px`);
        b.style.setProperty('--y', `${y.toFixed(1)}px`);
      });
      if (!still.matches) raf = requestAnimationFrame(place);
    };
    const go = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(place); };
    go();
    addEventListener('resize', go); still.addEventListener('change', go);
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', go); still.removeEventListener('change', go); };
  }, []);
  return (
    <div className="orbits" ref={ref} data-fall={fall || undefined}>
      {TOOLS.map(t => {
        const ring = TOOLS.filter(x => x.group === t.group);
        return <button key={t.id} data-g={t.group} data-i={ring.indexOf(t)} data-n={ring.length} onClick={() => enter(t.id)}><t.icon size={18} aria-hidden />{t.label}</button>;
      })}
    </div>
  );
}

export default function Hole({ tool, body, open, home, search }: ShellProps) {
  const [fall, setFall] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const enter = (id: string) => {
    if (calm()) { open(id); return; }
    if (fall) return;
    setFall(true);
    timer.current = window.setTimeout(() => { open(id); setFall(false); }, 850);
  };
  return (
    <>
      <Field tool={!!tool} fall={fall} />
      <header>
        {tool ? <button onClick={home}><ArrowLeft size={18} aria-hidden />Back to orbit</button> : <h1>Dev Tools</h1>}
        <button className="find" onClick={search}><Search size={18} aria-hidden />Search <kbd>⌘K</kbd></button>
      </header>
      {tool ? (
        <div className="horizon">
          <nav aria-label="Tools">
            {TOOLS.map((t, i) => (
              <button key={t.id} data-g={t.group} aria-current={t === tool || undefined} onClick={() => open(t.id)}
                style={{ '--in': `${Math.round((1 - Math.cos((i - (TOOLS.length - 1) / 2) * 0.33)) * 150)}px` } as CSSProperties}>{t.label}</button>
            ))}
          </nav>
          <main className="panel">{body}</main>
        </div>
      ) : <main><Orbits fall={fall} enter={enter} /></main>}
    </>
  );
}
