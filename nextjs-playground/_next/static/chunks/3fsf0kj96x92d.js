(()=>{"use strict";(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,70574,a=>{var b=a.i(34399),c=a.i(68123),d=a.i(21329),e=a.i(20153),f=a.i(98245),g=a.i(88177),h=a.i(77164);let i=`
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}
`,j=`
#define PI 3.141592653589
#define PI2 6.28318530718

uniform vec2 u_mouse;
uniform vec2 u_resolution;
uniform float u_time;
uniform float u_duration;
uniform sampler2D u_tex_1;
uniform sampler2D u_tex_2;

varying vec2 vUv;

void main (void)
{
  vec2 p = -1.0 + 2.0 * vUv;
  float len = length(p);
  vec2 ripple = vUv + (p/len)*cos(len*12.0-u_time*4.0)*0.03;
  float delta = u_time/u_duration;
  vec2 uv = mix(ripple, vUv, delta);
  vec3 col1 = texture2D(u_tex_1, uv).rgb;
  vec3 col2 = texture2D(u_tex_2, uv).rgb;
  float fade = smoothstep(delta*1.4, delta*2.5, len);
  vec3 color = mix(col2, col1, fade);
  gl_FragColor = vec4(color, 1.0);
}
`;function k(){let a=(0,f.useRef)(1),c=(0,f.useRef)(),k=(0,d.f)(g.H5,`${h.f}/img/ripple-blend/ripple1.jpeg`),l=(0,d.f)(g.H5,`${h.f}/img/ripple-blend/ripple2.jpeg`),m=(0,f.useMemo)(()=>({u_tex_1:{value:null},u_tex_2:{value:null},u_duration:{value:2},u_time:{value:0},u_mouse:{value:{x:0,y:0}},u_resolution:{value:{x:0,y:0}}}),[]);return(0,f.useEffect)(()=>{c.current&&(m.u_tex_1.value=k,m.u_tex_2.value=l)},[c,k,l]),(0,e.f)((a,b)=>{m.u_time.value<m.u_duration.value&&(m.u_time.value+=b)}),(0,b.jsxs)("mesh",{onClick:()=>{m.u_time.value=0,1===a.current?(m.u_tex_1.value=l,m.u_tex_2.value=k,a.current=2):(m.u_tex_1.value=k,m.u_tex_2.value=l,a.current=1)},children:[(0,b.jsx)("planeGeometry",{args:[10,7.5]}),(0,b.jsx)("shaderMaterial",{ref:c,uniforms:m,vertexShader:i,fragmentShader:j})]})}a.s(["RippleBlend",0,function(){return(0,b.jsx)(c.f,{children:(0,b.jsx)(f.Suspense,{fallback:null,children:(0,b.jsx)(k,{})})})}])},77164,a=>{a.s(["f",0,"/showroom/nextjs-playground"])},21329,a=>{var b=a.i(76217);a.s(["f",()=>b.H])}]);})()