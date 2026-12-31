import { useEffect, useRef, useState } from 'react';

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

export type Scene = 'home' | 'group' | 'tool' | 'fall';
interface View { x: number; y: number; tilt: number; zoom: number }

const DISTANCE = 15;
const viewFor = (scene: Scene): View => {
  const slim = innerWidth < 860;
  if (scene === 'fall') return { x: 0, y: 0, tilt: 0.16, zoom: 26 };
  if (scene === 'tool') {
    return slim
      ? { x: 0, y: 1.15, tilt: 0.14, zoom: 0.9 }
      : { x: -innerWidth / Math.min(innerWidth, innerHeight) / 2 + 0.02, y: 0, tilt: 0.2, zoom: 1.15 };
  }
  if (slim) return { x: 0, y: 0.42, tilt: 0.17, zoom: 1.15 };
  return scene === 'group' ? { x: 0, y: 0, tilt: 0.42, zoom: 1.12 } : { x: 0, y: 0, tilt: 0.15, zoom: 1.02 };
};

/** Decorative WebGL backdrop. Falls back to a still CSS drawing without WebGL. */
export default function BlackHole({ scene }: { scene: Scene }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const want = useRef(scene);
  const kick = useRef<() => void>(() => undefined);
  const [flat, setFlat] = useState(false);
  useEffect(() => { want.current = scene; kick.current(); }, [scene]);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const giveUp = () => queueMicrotask(() => setFlat(true));
    const gl = canvas.getContext('webgl', { antialias: false });
    const program = gl?.createProgram();
    if (!gl || !program) { giveUp(); return; }
    for (const [type, source] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
      const shader = gl.createShader(type);
      if (!shader) { giveUp(); return; }
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { giveUp(); return; }
    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const corner = gl.getAttribLocation(program, 'p');
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    const at = Object.fromEntries(['R', 'C', 'T', 'D', 'G', 'Z'].map(k => [k, gl.getUniformLocation(program, k)]));

    const still = matchMedia('(prefers-reduced-motion: reduce)');
    let raf = 0, last = 0, drawn = 0, time = 40, slow = 0, quality = 0.75, mx = 0, my = 0;
    let v = viewFor(want.current);
    const size = () => {
      canvas.width = Math.max(1, Math.round(innerWidth * quality));
      canvas.height = Math.max(1, Math.round(innerHeight * quality));
    };
    const frame = (now: number) => {
      const to = viewFor(want.current);
      const settled = Math.abs(to.zoom - v.zoom) + Math.abs(to.x - v.x) + Math.abs(to.y - v.y) < 0.02;
      // Behind an open tool the backdrop only idles, so spare the GPU: about 15 fps.
      const idle = want.current === 'tool' && settled;
      const gap = last ? now - last : 16;
      last = now;
      if (!still.matches) raf = requestAnimationFrame(frame);
      if (idle && !still.matches && now - drawn < 62) return;
      const dt = Math.min(100, drawn ? now - drawn : 16);
      drawn = now;
      if (still.matches) v = to;
      else {
        time += dt / 1000;
        const k = 1 - Math.exp(-dt / (want.current === 'fall' ? 220 : 380));
        v = {
          x: v.x + (to.x - v.x) * k, y: v.y + (to.y - v.y) * k,
          tilt: v.tilt + (to.tilt + my * 0.06 - v.tilt) * k, zoom: v.zoom + (to.zoom - v.zoom) * k,
        };
        // Weak GPU: trade resolution for frame rate. Gaps over 250 ms are a hidden tab, not a slow frame.
        slow = !idle && gap > 30 && gap < 250 ? slow + 1 : Math.max(0, slow - 1);
        if (slow > 14 && quality > 0.3) { quality *= 0.75; slow = 0; size(); }
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(at.R, canvas.width, canvas.height);
      gl.uniform2f(at.C, v.x + mx * 0.012, v.y);
      gl.uniform1f(at.T, time);
      gl.uniform1f(at.D, DISTANCE);
      gl.uniform1f(at.G, v.tilt);
      gl.uniform1f(at.Z, v.zoom);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const go = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); };
    const resize = () => { size(); go(); };
    const move = (e: PointerEvent) => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; };
    const lost = () => { cancelAnimationFrame(raf); setFlat(true); };
    kick.current = go;
    resize();
    addEventListener('resize', resize);
    addEventListener('pointermove', move);
    still.addEventListener('change', go);
    canvas.addEventListener('webglcontextlost', lost);
    return () => {
      cancelAnimationFrame(raf);
      kick.current = () => undefined;
      removeEventListener('resize', resize);
      removeEventListener('pointermove', move);
      still.removeEventListener('change', go);
      canvas.removeEventListener('webglcontextlost', lost);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    };
  }, []);
  return flat
    ? <div className="flat-hole" data-scene={scene} aria-hidden />
    : <canvas ref={ref} className="field" aria-hidden />;
}
