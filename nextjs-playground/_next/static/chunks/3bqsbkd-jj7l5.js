(()=>{"use strict";(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,67187,a=>{var b=a.i(34399),c=a.i(26414),d=a.i(6399),e=a.i(98245),f=a.i(88177),g=a.i(30604),h=Object.defineProperty,i=(a,b,c)=>{let d;return(d="symbol"!=typeof b?b+"":b)in a?h(a,d,{enumerable:!0,configurable:!0,writable:!0,value:c}):a[d]=c,c};let j=(()=>{let a={uniforms:{turbidity:{value:2},rayleigh:{value:1},mieCoefficient:{value:.005},mieDirectionalG:{value:.8},sunPosition:{value:new f.cE},up:{value:new f.cE(0,1,0)}},vertexShader:`
      uniform vec3 sunPosition;
      uniform float rayleigh;
      uniform float turbidity;
      uniform float mieCoefficient;
      uniform vec3 up;

      varying vec3 vWorldPosition;
      varying vec3 vSunDirection;
      varying float vSunfade;
      varying vec3 vBetaR;
      varying vec3 vBetaM;
      varying float vSunE;

      // constants for atmospheric scattering
      const float e = 2.71828182845904523536028747135266249775724709369995957;
      const float pi = 3.141592653589793238462643383279502884197169;

      // wavelength of used primaries, according to preetham
      const vec3 lambda = vec3( 680E-9, 550E-9, 450E-9 );
      // this pre-calcuation replaces older TotalRayleigh(vec3 lambda) function:
      // (8.0 * pow(pi, 3.0) * pow(pow(n, 2.0) - 1.0, 2.0) * (6.0 + 3.0 * pn)) / (3.0 * N * pow(lambda, vec3(4.0)) * (6.0 - 7.0 * pn))
      const vec3 totalRayleigh = vec3( 5.804542996261093E-6, 1.3562911419845635E-5, 3.0265902468824876E-5 );

      // mie stuff
      // K coefficient for the primaries
      const float v = 4.0;
      const vec3 K = vec3( 0.686, 0.678, 0.666 );
      // MieConst = pi * pow( ( 2.0 * pi ) / lambda, vec3( v - 2.0 ) ) * K
      const vec3 MieConst = vec3( 1.8399918514433978E14, 2.7798023919660528E14, 4.0790479543861094E14 );

      // earth shadow hack
      // cutoffAngle = pi / 1.95;
      const float cutoffAngle = 1.6110731556870734;
      const float steepness = 1.5;
      const float EE = 1000.0;

      float sunIntensity( float zenithAngleCos ) {
        zenithAngleCos = clamp( zenithAngleCos, -1.0, 1.0 );
        return EE * max( 0.0, 1.0 - pow( e, -( ( cutoffAngle - acos( zenithAngleCos ) ) / steepness ) ) );
      }

      vec3 totalMie( float T ) {
        float c = ( 0.2 * T ) * 10E-18;
        return 0.434 * c * MieConst;
      }

      void main() {

        vec4 worldPosition = modelMatrix * vec4( position, 1.0 );
        vWorldPosition = worldPosition.xyz;

        gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
        gl_Position.z = gl_Position.w; // set z to camera.far

        vSunDirection = normalize( sunPosition );

        vSunE = sunIntensity( dot( vSunDirection, up ) );

        vSunfade = 1.0 - clamp( 1.0 - exp( ( sunPosition.y / 450000.0 ) ), 0.0, 1.0 );

        float rayleighCoefficient = rayleigh - ( 1.0 * ( 1.0 - vSunfade ) );

      // extinction (absorbtion + out scattering)
      // rayleigh coefficients
        vBetaR = totalRayleigh * rayleighCoefficient;

      // mie coefficients
        vBetaM = totalMie( turbidity ) * mieCoefficient;

      }
    `,fragmentShader:`
      varying vec3 vWorldPosition;
      varying vec3 vSunDirection;
      varying float vSunfade;
      varying vec3 vBetaR;
      varying vec3 vBetaM;
      varying float vSunE;

      uniform float mieDirectionalG;
      uniform vec3 up;

      const vec3 cameraPos = vec3( 0.0, 0.0, 0.0 );

      // constants for atmospheric scattering
      const float pi = 3.141592653589793238462643383279502884197169;

      const float n = 1.0003; // refractive index of air
      const float N = 2.545E25; // number of molecules per unit volume for air at 288.15K and 1013mb (sea level -45 celsius)

      // optical length at zenith for molecules
      const float rayleighZenithLength = 8.4E3;
      const float mieZenithLength = 1.25E3;
      // 66 arc seconds -> degrees, and the cosine of that
      const float sunAngularDiameterCos = 0.999956676946448443553574619906976478926848692873900859324;

      // 3.0 / ( 16.0 * pi )
      const float THREE_OVER_SIXTEENPI = 0.05968310365946075;
      // 1.0 / ( 4.0 * pi )
      const float ONE_OVER_FOURPI = 0.07957747154594767;

      float rayleighPhase( float cosTheta ) {
        return THREE_OVER_SIXTEENPI * ( 1.0 + pow( cosTheta, 2.0 ) );
      }

      float hgPhase( float cosTheta, float g ) {
        float g2 = pow( g, 2.0 );
        float inverse = 1.0 / pow( 1.0 - 2.0 * g * cosTheta + g2, 1.5 );
        return ONE_OVER_FOURPI * ( ( 1.0 - g2 ) * inverse );
      }

      void main() {

        vec3 direction = normalize( vWorldPosition - cameraPos );

      // optical length
      // cutoff angle at 90 to avoid singularity in next formula.
        float zenithAngle = acos( max( 0.0, dot( up, direction ) ) );
        float inverse = 1.0 / ( cos( zenithAngle ) + 0.15 * pow( 93.885 - ( ( zenithAngle * 180.0 ) / pi ), -1.253 ) );
        float sR = rayleighZenithLength * inverse;
        float sM = mieZenithLength * inverse;

      // combined extinction factor
        vec3 Fex = exp( -( vBetaR * sR + vBetaM * sM ) );

      // in scattering
        float cosTheta = dot( direction, vSunDirection );

        float rPhase = rayleighPhase( cosTheta * 0.5 + 0.5 );
        vec3 betaRTheta = vBetaR * rPhase;

        float mPhase = hgPhase( cosTheta, mieDirectionalG );
        vec3 betaMTheta = vBetaM * mPhase;

        vec3 Lin = pow( vSunE * ( ( betaRTheta + betaMTheta ) / ( vBetaR + vBetaM ) ) * ( 1.0 - Fex ), vec3( 1.5 ) );
        Lin *= mix( vec3( 1.0 ), pow( vSunE * ( ( betaRTheta + betaMTheta ) / ( vBetaR + vBetaM ) ) * Fex, vec3( 1.0 / 2.0 ) ), clamp( pow( 1.0 - dot( up, vSunDirection ), 5.0 ), 0.0, 1.0 ) );

      // nightsky
        float theta = acos( direction.y ); // elevation --> y-axis, [-pi/2, pi/2]
        float phi = atan( direction.z, direction.x ); // azimuth --> x-axis [-pi/2, pi/2]
        vec2 uv = vec2( phi, theta ) / vec2( 2.0 * pi, pi ) + vec2( 0.5, 0.0 );
        vec3 L0 = vec3( 0.1 ) * Fex;

      // composition + solar disc
        float sundisk = smoothstep( sunAngularDiameterCos, sunAngularDiameterCos + 0.00002, cosTheta );
        L0 += ( vSunE * 19000.0 * Fex ) * sundisk;

        vec3 texColor = ( Lin + L0 ) * 0.04 + vec3( 0.0, 0.0003, 0.00075 );

        vec3 retColor = pow( texColor, vec3( 1.0 / ( 1.2 + ( 1.2 * vSunfade ) ) ) );

        gl_FragColor = vec4( retColor, 1.0 );

      #include <tonemapping_fragment>
      #include <${g.f>=154?"colorspace_fragment":"encodings_fragment"}>

      }
    `},b=new f.Zg({name:"SkyShader",fragmentShader:a.fragmentShader,vertexShader:a.vertexShader,uniforms:f.SP.clone(a.uniforms),side:f.tw,depthWrite:!1});class c extends f.kE{constructor(){super(new f.kG(1,1,1),b)}}return i(c,"SkyShader",a),i(c,"material",b),c})();function k(a,b,c=new f.cE){let d=Math.PI*(a-.5),e=2*Math.PI*(b-.5);return c.x=Math.cos(e),c.y=Math.sin(d),c.z=Math.sin(e),c}let l=e.forwardRef(({inclination:a=.6,azimuth:b=.1,distance:c=1e3,mieCoefficient:g=.005,mieDirectionalG:h=.8,rayleigh:i=.5,turbidity:l=10,sunPosition:m=k(a,b),...n},o)=>{let p=e.useMemo(()=>new f.cE().setScalar(c),[c]),[q]=e.useState(()=>new j);return e.createElement("primitive",(0,d.f)({object:q,ref:o,"material-uniforms-mieCoefficient-value":g,"material-uniforms-mieDirectionalG-value":h,"material-uniforms-rayleigh-value":i,"material-uniforms-sunPosition-value":m,"material-uniforms-turbidity-value":l,scale:p},n))});var m=a.i(80323),n=a.i(20153),o=a.i(68123),p=a.i(77164);function q({...a}){let d=(0,c.n)(),{scene:g,nodes:h,animations:i}=(0,m.f)(`${p.f}/3d-model/LittlestTokyo-transformed.glb`),{actions:j}=function(a,b){let c=e.useRef(null),[d]=e.useState(()=>b?b instanceof f.t?{current:b}:b:c),[g]=e.useState(()=>new f.EV(void 0));e.useLayoutEffect(()=>{b&&(d.current=b instanceof f.t?b:b.current),g._root=d.current});let h=e.useRef({}),i=e.useMemo(()=>{let b={};return a.forEach(a=>Object.defineProperty(b,a.name,{enumerable:!0,get(){if(d.current)return h.current[a.name]||(h.current[a.name]=g.clipAction(a,d.current))},configurable:!0})),{ref:d,clips:a,actions:b,names:a.map(a=>a.name),mixer:g}},[a]);return(0,n.f)((a,b)=>g.update(b)),e.useEffect(()=>{let a=d.current;return()=>{h.current={},g.stopAllAction(),Object.values(i.actions).forEach(b=>{a&&g.uncacheAction(b,a)})}},[a]),i}(i,g);return(0,e.useLayoutEffect)(()=>Object.values(h).forEach(a=>a.receiveShadow=a.castShadow=!0)),(0,e.useEffect)(()=>{j&&"Take 001"in j&&j["Take 001"]?.play()},[j]),(0,n.f)((a,b)=>{let c=j["Take 001"],e=1-d.offset;c&&(c.time=f.rB.damp(c.time,c.getClip().duration/2*e,100,b)),a.camera.position.set(-10*Math.sin(e),5*Math.atan(e*Math.PI*2),-10*Math.cos(e*Math.PI/3)),a.camera.lookAt(0,0,0)}),(0,b.jsx)("primitive",{object:g,...a})}m.f.preload(`${p.f}/3d-model/LittlestTokyo-transformed.glb`),a.s(["LittlestTokyo",0,()=>(0,b.jsxs)(o.f,{dpr:[1,2],shadows:!0,camera:{position:[0,0,10],near:.1,far:1e3},children:[(0,b.jsx)("ambientLight",{intensity:.03}),(0,b.jsx)("fog",{attach:"fog",args:["#ff5020",5,18]}),(0,b.jsx)("spotLight",{angle:.14,color:"#ffd0d0",penumbra:1,position:[25,50,-20],"shadow-mapSize":[2048,2048],"shadow-bias":-1e-4,castShadow:!0}),(0,b.jsx)(l,{sunPosition:[2,.4,10]}),(0,b.jsx)(e.Suspense,{fallback:null,children:(0,b.jsx)(c.g,{pages:3,children:(0,b.jsx)(q,{scale:.02,position:[0,2.5,0]})})})]})],67187)},77164,a=>{a.s(["f",0,"/showroom/nextjs-playground"])},6399,a=>{function b(){return(b=Object.assign.bind()).apply(null,arguments)}a.s(["f",()=>b])},26414,a=>{var b,c,d,e,f,g,h,i,j,k,l,m,n,o,p,q,r,s,t,u,v,w,x,y,z,A=a.i(6399),B=a.i(98245),C=a.i(11471),D=a.i(43257),E=a.i(20153),F=a.i(76217),F=F;function G(a,b,c){return b in a?Object.defineProperty(a,b,{value:c,enumerable:!0,configurable:!0,writable:!0}):a[b]=c,a}var H=a.i(88177);function I(a,b){(null==b||b>a.length)&&(b=a.length);for(var c=0,d=Array(b);c<b;c++)d[c]=a[c];return d}function J(a,b){if(a){if("string"==typeof a)return I(a,b);var c=Object.prototype.toString.call(a).slice(8,-1);if("Object"===c&&a.constructor&&(c=a.constructor.name),"Map"===c||"Set"===c)return Array.from(a);if("Arguments"===c||/^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(c))return I(a,b)}}function K(a){return function(a){if(Array.isArray(a))return I(a)}(a)||function(a){if("u">typeof Symbol&&null!=a[Symbol.iterator]||null!=a["@@iterator"])return Array.from(a)}(a)||J(a)||function(){throw TypeError("Invalid attempt to spread non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.")}()}new H.wq,new H.wq;function L(a,b){if(!(a instanceof b))throw TypeError("Cannot call a class as a function")}var M=function a(b,c,d){var e=this;L(this,a),G(this,"dot2",function(a,b){return e.x*a+e.y*b}),G(this,"dot3",function(a,b,c){return e.x*a+e.y*b+e.z*c}),this.x=b,this.y=c,this.z=d},N=[new M(1,1,0),new M(-1,1,0),new M(1,-1,0),new M(-1,-1,0),new M(1,0,1),new M(-1,0,1),new M(1,0,-1),new M(-1,0,-1),new M(0,1,1),new M(0,-1,1),new M(0,1,-1),new M(0,-1,-1)],O=[151,160,137,91,90,15,131,13,201,95,96,53,194,233,7,225,140,36,103,30,69,142,8,99,37,240,21,10,23,190,6,148,247,120,234,75,0,26,197,62,94,252,219,203,117,35,11,32,57,177,33,88,237,149,56,87,174,20,125,136,171,168,68,175,74,165,71,134,139,48,27,166,77,146,158,231,83,111,229,122,60,211,133,230,220,105,92,41,55,46,245,40,244,102,143,54,65,25,63,161,1,216,80,73,209,76,132,187,208,89,18,169,200,196,135,130,116,188,159,86,164,100,109,198,173,186,3,64,52,217,226,250,124,123,5,202,38,147,118,126,255,82,85,212,207,206,59,227,47,16,58,17,182,189,28,42,223,183,170,213,119,248,152,2,44,154,163,70,221,153,101,155,167,43,172,9,129,22,39,253,19,98,108,110,79,113,224,232,178,185,112,104,218,246,97,228,251,34,242,193,238,210,144,12,191,179,162,241,81,51,145,235,249,14,239,107,49,192,214,31,181,199,106,157,184,84,204,176,115,121,50,45,127,4,150,254,138,236,205,93,222,114,67,29,24,72,243,141,128,195,78,66,215,61,156,180],P=Array(512),Q=Array(512),R=0;(R=Math.floor(R))<256&&(R|=R<<8);for(var S,T=0;T<256;T++)S=1&T?O[T]^255&R:O[T]^R>>8&255,P[T]=P[T+256]=S,Q[T]=Q[T+256]=N[S%12];function U(a){var b=function(a){if("number"==typeof a)a=Math.abs(a);else if("string"==typeof a){var b=a;a=0;for(var c=0;c<b.length;c++)a=(a+(c+1)*(b.charCodeAt(c)%96))%0x7fffffff}return 0===a&&(a=311),a}(a);return function(){var a=48271*b%0x7fffffff;return b=a,a/0x7fffffff}}new function a(b){var c=this;L(this,a),G(this,"seed",0),G(this,"init",function(a){c.seed=a,c.value=U(a)}),G(this,"value",U(this.seed)),this.init(b)}(Math.random());var V=function(a){return 1/(1+a+.48*a*a+.235*a*a*a)};function W(a,b,c){var d=arguments.length>3&&void 0!==arguments[3]?arguments[3]:.25,e=arguments.length>4&&void 0!==arguments[4]?arguments[4]:.01,f=arguments.length>5&&void 0!==arguments[5]?arguments[5]:1/0,g=arguments.length>6&&void 0!==arguments[6]?arguments[6]:V,h=arguments.length>7&&void 0!==arguments[7]?arguments[7]:.001,i="velocity_"+b;if(void 0===a.__damp&&(a.__damp={}),void 0===a.__damp[i]&&(a.__damp[i]=0),Math.abs(a[b]-c)<=h)return a[b]=c,!1;var j=2/(d=Math.max(1e-4,d)),k=g(j*e),l=a[b]-c,m=c,n=f*d;l=Math.min(Math.max(l,-n),n),c=a[b]-l;var o=(a.__damp[i]+j*l)*e;a.__damp[i]=(a.__damp[i]-j*o)*k;var p=c+(l+o)*k;return m-a[b]>0==p>m&&(p=m,a.__damp[i]=(p-m)/e),a[b]=p,!0}var X=new H.cE,Y=new H.as,Z=new H.as,$=new H.nd,_=new H.cE;function aa(a,b,c,d,e,f,g,h){var i,j,k,l;return W(a,b,a[b]+(k=(i=c-a[b])-Math.floor(i/(j=2*Math.PI))*j,(l=Math.max(0,Math.min(j,k)))>Math.PI&&(l-=2*Math.PI),l),d,e,f,g,h)}var ab=new H.wq,ac=new H.cE;function ad(a,b,c,g,h,i,j){return"number"==typeof b?ac.setScalar(b):Array.isArray(b)?ac.set(b[0],b[1],b[2]):ac.copy(b),d=W(a,"x",ac.x,c,g,h,i,j),e=W(a,"y",ac.y,c,g,h,i,j),f=W(a,"z",ac.z,c,g,h,i,j),d||e||f}var ae=new H.$i,af=new H.FS,ag=new H.Es,ah=new H.as,ai=new H.$i,aj=new H.$i,ak=new H.$i;function al(a,b,c,d,e,f,g){Array.isArray(b)?ah.set(b[0],b[1],b[2],b[3]):ah.copy(b);var h=a.dot(ah)>0?1:-1;return ah.x*=h,ah.y*=h,ah.z*=h,ah.w*=h,q=W(a,"x",ah.x,c,d,e,f,g),r=W(a,"y",ah.y,c,d,e,f,g),s=W(a,"z",ah.z,c,d,e,f,g),t=W(a,"w",ah.w,c,d,e,f,g),ai.set(a.x,a.y,a.z,a.w).normalize(),aj.set(a.__damp.velocity_x,a.__damp.velocity_y,a.__damp.velocity_z,a.__damp.velocity_w),ak.copy(ai).multiplyScalar(aj.dot(ai)/ai.dot(ai)),a.__damp.velocity_x-=ak.x,a.__damp.velocity_y-=ak.y,a.__damp.velocity_z-=ak.z,a.__damp.velocity_w-=ak.w,a.set(ai.x,ai.y,ai.z,ai.w),q||r||s||t}var am=new H.tQ,an=new H.nd,ao=new H.cE,ap=new H.as,aq=new H.cE,ar=Object.freeze({__proto__:null,rsqw:function(a){var b=arguments.length>1&&void 0!==arguments[1]?arguments[1]:.01,c=arguments.length>2&&void 0!==arguments[2]?arguments[2]:1,d=arguments.length>3&&void 0!==arguments[3]?arguments[3]:1/(2*Math.PI);return c/Math.atan(1/b)*Math.atan(Math.sin(2*Math.PI*a*d)/b)},exp:V,linear:function(a){return a},sine:{in:function(a){return 1-Math.cos(a*Math.PI/2)},out:function(a){return Math.sin(a*Math.PI/2)},inOut:function(a){return-(Math.cos(Math.PI*a)-1)/2}},cubic:{in:function(a){return a*a*a},out:function(a){return 1-Math.pow(1-a,3)},inOut:function(a){return a<.5?4*a*a*a:1-Math.pow(-2*a+2,3)/2}},quint:{in:function(a){return a*a*a*a*a},out:function(a){return 1-Math.pow(1-a,5)},inOut:function(a){return a<.5?16*a*a*a*a*a:1-Math.pow(-2*a+2,5)/2}},circ:{in:function(a){return 1-Math.sqrt(1-Math.pow(a,2))},out:function(a){return Math.sqrt(1-Math.pow(a-1,2))},inOut:function(a){return a<.5?(1-Math.sqrt(1-Math.pow(2*a,2)))/2:(Math.sqrt(1-Math.pow(-2*a+2,2))+1)/2}},quart:{in:function(a){return a*a*a*a},out:function(a){return 1- --a*a*a*a},inOut:function(a){return a<.5?8*a*a*a*a:1-8*--a*a*a*a}},expo:{in:function(a){return 0===a?0:Math.pow(2,10*a-10)},out:function(a){return 1===a?1:1-Math.pow(2,-10*a)},inOut:function(a){return 0===a?0:1===a?1:a<.5?Math.pow(2,20*a-10)/2:(2-Math.pow(2,-20*a+10))/2}},damp:W,dampLookAt:function(a,b,c,d,e,f,g){"number"==typeof b?X.setScalar(b):Array.isArray(b)?X.set(b[0],b[1],b[2]):X.copy(b);var h=a.parent;(a.updateWorldMatrix(!0,!1),_.setFromMatrixPosition(a.matrixWorld),a&&a.isCamera||a&&a.isLight)?$.lookAt(_,X,a.up):$.lookAt(X,_,a.up),al(a.quaternion,Z.setFromRotationMatrix($),c,d,e,f,g),h&&($.extractRotation(h.matrixWorld),Y.setFromRotationMatrix($),al(a.quaternion,Z.copy(a.quaternion).premultiply(Y.invert()),c,d,e,f,g))},dampAngle:aa,damp2:function(a,d,e,f,g,h,i){return"number"==typeof d?ab.setScalar(d):Array.isArray(d)?ab.set(d[0],d[1]):ab.copy(d),b=W(a,"x",ab.x,e,f,g,h,i),c=W(a,"y",ab.y,e,f,g,h,i),b||c},damp3:ad,damp4:function(a,b,c,d,e,f,k){return"number"==typeof b?ae.setScalar(b):Array.isArray(b)?ae.set(b[0],b[1],b[2],b[3]):ae.copy(b),g=W(a,"x",ae.x,c,d,e,f,k),h=W(a,"y",ae.y,c,d,e,f,k),i=W(a,"z",ae.z,c,d,e,f,k),j=W(a,"w",ae.w,c,d,e,f,k),g||h||i||j},dampE:function(a,b,c,d,e,f,g){return Array.isArray(b)?af.set(b[0],b[1],b[2],b[3]):af.copy(b),k=aa(a,"x",af.x,c,d,e,f,g),l=aa(a,"y",af.y,c,d,e,f,g),m=aa(a,"z",af.z,c,d,e,f,g),k||l||m},dampC:function(a,b,c,d,e,f,g){return b instanceof H.Es?ag.copy(b):Array.isArray(b)?ag.setRGB(b[0],b[1],b[2]):ag.set(b),n=W(a,"r",ag.r,c,d,e,f,g),o=W(a,"g",ag.g,c,d,e,f,g),p=W(a,"b",ag.b,c,d,e,f,g),n||o||p},dampQ:al,dampS:function(a,b,c,d,e,f,g){return Array.isArray(b)?am.set(b[0],b[1],b[2]):am.copy(b),u=W(a,"radius",am.radius,c,d,e,f,g),v=aa(a,"phi",am.phi,c,d,e,f,g),w=aa(a,"theta",am.theta,c,d,e,f,g),u||v||w},dampM:function(a,b,c,d,e,f,g){return void 0===a.__damp&&(a.__damp={position:new H.cE,rotation:new H.as,scale:new H.cE},a.decompose(a.__damp.position,a.__damp.rotation,a.__damp.scale)),Array.isArray(b)?an.set.apply(an,K(b)):an.copy(b),an.decompose(ao,ap,aq),x=ad(a.__damp.position,ao,c,d,e,f,g),y=al(a.__damp.rotation,ap,c,d,e,f,g),z=ad(a.__damp.scale,aq,c,d,e,f,g),a.compose(a.__damp.position,a.__damp.rotation,a.__damp.scale),x||y||z}});let as=B.createContext(null);function at(){return B.useContext(as)}let au=B.forwardRef(({children:a},b)=>{let c=B.useRef(null);B.useImperativeHandle(b,()=>c.current,[]);let d=at(),{width:e,height:f}=(0,D.f)(a=>a.viewport);return(0,E.f)(()=>{c.current.position.x=d.horizontal?-e*(d.pages-1)*d.offset:0,c.current.position.y=d.horizontal?0:f*(d.pages-1)*d.offset}),B.createElement("group",{ref:c},a)}),av=B.forwardRef(({children:a,style:b,...c},d)=>{let e=at(),f=B.useRef(null);B.useImperativeHandle(d,()=>f.current,[]);let{width:g,height:h}=(0,D.f)(a=>a.size),i=B.useContext(F.s),j=B.useMemo(()=>C.createRoot(e.fixed),[e.fixed]);return(0,E.f)(()=>{e.delta>e.eps&&(f.current.style.transform=`translate3d(${e.horizontal?-g*(e.pages-1)*e.offset:0}px,${e.horizontal?0:-(h*(e.pages-1)*e.offset)}px,0)`)}),j.render(B.createElement("div",(0,A.f)({ref:f,style:{...b,position:"absolute",top:0,left:0,willChange:"transform"}},c),B.createElement(as.Provider,{value:e},B.createElement(F.s.Provider,{value:i},a)))),null}),aw=B.forwardRef(({html:a,...b},c)=>B.createElement(a?av:au,(0,A.f)({ref:c},b)));a.s(["A",0,aw,"g",0,function({eps:a=1e-5,enabled:b=!0,infinite:c,horizontal:d,pages:e=1,distance:f=1,damping:g=.25,maxSpeed:h=1/0,prepend:i=!1,style:j={},children:k}){let{get:l,setEvents:m,gl:n,size:o,invalidate:p,events:q}=(0,D.f)(),[r]=B.useState(()=>document.createElement("div")),[s]=B.useState(()=>document.createElement("div")),[t]=B.useState(()=>document.createElement("div")),u=n.domElement.parentNode,v=B.useRef(0),w=B.useMemo(()=>({el:r,eps:a,fill:s,fixed:t,horizontal:d,damping:g,offset:0,delta:0,scroll:v,pages:e,range(a,b,c=0){let d=a-c,e=d+b+2*c;return this.offset<d?0:this.offset>e?1:(this.offset-d)/(e-d)},curve(a,b,c=0){return Math.sin(this.range(a,b,c)*Math.PI)},visible(a,b,c=0){let d=a-c;return this.offset>=d&&this.offset<=d+b+2*c}}),[a,g,d,e]);B.useEffect(()=>{for(let a in r.style.position="absolute",r.style.width="100%",r.style.height="100%",r.style[d?"overflowX":"overflowY"]="auto",r.style[d?"overflowY":"overflowX"]="hidden",r.style.top="0px",r.style.left="0px",j)r.style[a]=j[a];t.style.position="sticky",t.style.top="0px",t.style.left="0px",t.style.width="100%",t.style.height="100%",t.style.overflow="hidden",r.appendChild(t),s.style.height=d?"100%":`${e*f*100}%`,s.style.width=d?`${e*f*100}%`:"100%",s.style.pointerEvents="none",r.appendChild(s),i?u.prepend(r):u.appendChild(r),r[d?"scrollLeft":"scrollTop"]=1;let a=q.connected||n.domElement;requestAnimationFrame(()=>null==q.connect?void 0:q.connect(r));let b=l().events.compute;return m({compute(a,b){let{left:c,top:d}=u.getBoundingClientRect(),e=a.clientX-c,f=a.clientY-d;b.pointer.set(e/b.size.width*2-1,-(2*(f/b.size.height))+1),b.raycaster.setFromCamera(b.pointer,b.camera)}}),()=>{u.removeChild(r),m({compute:b}),null==q.connect||q.connect(a)}},[e,f,d,r,s,t,u]),B.useEffect(()=>{if(q.connected===r){let a=o[d?"width":"height"],e=r[d?"scrollWidth":"scrollHeight"],f=e-a,g=0,h=!0,i=!0,j=()=>{if(b&&!i&&(p(),v.current=(g=r[d?"scrollLeft":"scrollTop"])/f,c)){if(!h){if(g>=f){let a=1-w.offset;r[d?"scrollLeft":"scrollTop"]=1,v.current=w.offset=-a,h=!0}else if(g<=0){let a=1+w.offset;r[d?"scrollLeft":"scrollTop"]=e,v.current=w.offset=a,h=!0}}h&&setTimeout(()=>h=!1,40)}};r.addEventListener("scroll",j,{passive:!0}),requestAnimationFrame(()=>i=!1);let k=a=>r.scrollLeft+=a.deltaY/2;return d&&r.addEventListener("wheel",k,{passive:!0}),()=>{r.removeEventListener("scroll",j),d&&r.removeEventListener("wheel",k)}}},[r,q,o,c,w,p,d,b]);let x=0;return(0,E.f)((b,c)=>{x=w.offset,ar.damp(w,"offset",v.current,g,c,h,void 0,a),ar.damp(w,"delta",Math.abs(x-w.offset),g,c,h,void 0,a),w.delta>a&&p()}),B.createElement(as.Provider,{value:w},k)},"n",0,at],26414)},43257,a=>{var b=a.i(76217);a.s(["f",()=>b.D])},21329,a=>{var b=a.i(76217);a.s(["f",()=>b.H])},30604,a=>{let b=parseInt(a.i(88177).Tu.replace(/\D+/g,""));a.s(["f",0,b])},67767,a=>{var b=a.i(88177);a.s(["Z",0,function(a,c=Math.PI/3){let d=Math.cos(c),e=(1+1e-10)*100,f=[new b.cE,new b.cE,new b.cE],g=new b.cE,h=new b.cE,i=new b.cE,j=new b.cE;function k(a){let b=~~(a.x*e),c=~~(a.y*e),d=~~(a.z*e);return`${b},${c},${d}`}let l=a.index?a.toNonIndexed():a,m=l.attributes.position,n={};for(let a=0,c=m.count/3;a<c;a++){let c=3*a,d=f[0].fromBufferAttribute(m,c+0),e=f[1].fromBufferAttribute(m,c+1),i=f[2].fromBufferAttribute(m,c+2);g.subVectors(i,e),h.subVectors(d,e);let j=new b.cE().crossVectors(g,h).normalize();for(let a=0;a<3;a++){let b=k(f[a]);b in n||(n[b]=[]),n[b].push(j)}}let o=new Float32Array(3*m.count),p=new b.f5(o,3,!1);for(let a=0,b=m.count/3;a<b;a++){let b=3*a,c=f[0].fromBufferAttribute(m,b+0),e=f[1].fromBufferAttribute(m,b+1),l=f[2].fromBufferAttribute(m,b+2);g.subVectors(l,e),h.subVectors(c,e),i.crossVectors(g,h).normalize();for(let a=0;a<3;a++){let c=n[k(f[a])];j.set(0,0,0);for(let a=0,b=c.length;a<b;a++){let b=c[a];i.dot(b)>d&&j.add(b)}j.normalize(),p.setXYZ(b+a,j.x,j.y,j.z)}}return l.setAttribute("normal",p),l},"v",0,function(a,c){if(c===b.pV)return console.warn("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Geometry already defined as triangles."),a;if(c!==b.wD&&c!==b.ol)return console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unknown draw mode:",c),a;{let d=a.getIndex();if(null===d){let b=[],c=a.getAttribute("position");if(void 0===c)return console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Undefined position attribute. Processing not possible."),a;for(let a=0;a<c.count;a++)b.push(a);a.setIndex(b),d=a.getIndex()}let e=d.count-2,f=[];if(d)if(c===b.wD)for(let a=1;a<=e;a++)f.push(d.getX(0)),f.push(d.getX(a)),f.push(d.getX(a+1));else for(let a=0;a<e;a++)a%2==0?(f.push(d.getX(a)),f.push(d.getX(a+1)),f.push(d.getX(a+2))):(f.push(d.getX(a+2)),f.push(d.getX(a+1)),f.push(d.getX(a)));f.length/3!==e&&console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unable to generate correct amount of triangles.");let g=a.clone();return g.setIndex(f),g.clearGroups(),g}}],67767)}]);})()