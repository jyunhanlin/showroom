(()=>{"use strict";(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,68125,a=>{var b=a.i(13337),c=a.i(22890),d=a.i(95662),e=a.i(97857),f=a.i(82654),g=a.i(39359),h=a.i(40732),i=a.i(91582),j=a.i(77164);let k=(0,c.f)({u_tex_1:null,u_tex_2:null,u_duration:2,u_time:0},`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
  }
  `,`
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
  `);function l(){let a=(0,h.useRef)(1),c=(0,h.useRef)(null),d=(0,e.f)(i.H5,`${j.f}/img/ripple-blend/ripple1.jpeg`),g=(0,e.f)(i.H5,`${j.f}/img/ripple-blend/ripple2.jpeg`);return(0,h.useEffect)(()=>{c.current&&(c.current.u_tex_1=d,c.current.u_tex_2=g)},[c,d,g]),(0,f.f)((a,b)=>{c.current.u_time<c.current.u_duration&&(c.current.u_time+=b)}),(0,b.jsxs)("mesh",{onClick:()=>{c.current.u_time=0,1===a.current?(c.current.u_tex_1=g,c.current.u_tex_2=d,a.current=2):(c.current.u_tex_1=d,c.current.u_tex_2=g,a.current=1)},children:[(0,b.jsx)("planeGeometry",{args:[10,7.5]}),(0,b.jsx)("rippleImageMaterial",{ref:c})]})}(0,g.f)({RippleImageMaterial:k}),a.s(["RippleBlend",0,function(){return(0,b.jsx)(d.f,{children:(0,b.jsx)(h.Suspense,{fallback:null,children:(0,b.jsx)(l,{})})})}])},77164,a=>{a.s(["f",0,"/showroom/nextjs-playground"])},22890,a=>{var b=a.i(91582);a.s(["f",0,function(a,c,d,e){var f;return(f=class extends b.Zg{constructor(f){for(let e in super({vertexShader:c,fragmentShader:d,...f}),a)this.uniforms[e]=new b.MY(a[e]),Object.defineProperty(this,e,{get(){return this.uniforms[e].value},set(a){this.uniforms[e].value=a}});this.uniforms=b.SP.clone(this.uniforms),null==e||e(this)}}).key=b.rB.generateUUID(),f}])},97857,a=>{var b=a.i(49234);a.s(["f",()=>b.H])},39359,a=>{var b=a.i(49234);a.s(["f",()=>b.e])}]);})()