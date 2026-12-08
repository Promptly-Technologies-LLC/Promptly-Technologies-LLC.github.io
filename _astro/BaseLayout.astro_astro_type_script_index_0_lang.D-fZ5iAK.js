const w=`
attribute vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`,x=`
uniform vec2 uResolution;
uniform float uVariant;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float vnoise(vec2 p, vec2 cells) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash12(mod(i, cells));
  float b = hash12(mod(i + vec2(1.0, 0.0), cells));
  float c = hash12(mod(i + vec2(0.0, 1.0), cells));
  float d = hash12(mod(i + vec2(1.0, 1.0), cells));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float noise(vec2 uv, float cells) {
  return vnoise(uv * cells, vec2(cells));
}

float fbm(vec2 uv) {
  float v = 0.0;
  float a = 0.5;
  float sum = 0.0;
  float cells = 3.0;
  for (int i = 0; i < 5; i++) {
    v += a * noise(uv, cells);
    sum += a;
    cells *= 2.0;
    a *= 0.5;
  }
  return v / sum;
}

float ridged(vec2 uv, vec2 freq) {
  float warp = (noise(uv + vec2(0.17, 0.41), 4.0) - 0.5) * 2.4;
  vec2 p = vec2(uv.x * freq.x, uv.y * freq.y + warp);
  float n = vnoise(p, freq);
  return 1.0 - abs(n * 2.0 - 1.0);
}

float fiberLayer(vec2 uv, float cells, float len0, float len1, float wid0, float wid1, float wildAt) {
  vec2 p = uv * cells;
  vec2 cell = floor(p);
  float acc = 0.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 c = cell + vec2(float(i), float(j));
      vec2 w = mod(c, vec2(cells));
      for (int k = 0; k < 2; k++) {
        float fk = float(k);
        vec2 seed = w + vec2(fk * 17.0, fk * 29.0 + 3.0);
        vec2 origin = c + vec2(hash12(seed + 1.2), hash12(seed + 2.4));
        float along = (hash12(seed + 3.3) - 0.5) * 1.15;
        float around = hash12(seed + 4.4) * 6.2831853;
        float wild = step(wildAt, hash12(seed + 8.8));
        float ang = mix(along, around, wild);
        vec2 dir = vec2(cos(ang), sin(ang));
        float len = mix(len0, len1, hash12(seed + 5.5));
        vec2 ba = dir * len;
        vec2 diff = p - origin - ba * clamp(dot(p - origin, ba) / dot(ba, ba), 0.0, 1.0);
        float d = length(diff);
        float h = clamp(dot(p - origin, ba) / dot(ba, ba), 0.0, 1.0);
        float width = mix(wid0, wid1, hash12(seed + 6.6));
        float taper = smoothstep(0.0, 0.18, h) * smoothstep(1.0, 0.72, h);
        float core = smoothstep(width, width * 0.05, d) * taper;
        float ink = mix(0.45, 1.0, hash12(seed + 7.7));
        acc = max(acc, core * ink);
      }
    }
  }
  return acc;
}

float flecks(vec2 uv) {
  float cells = 34.0;
  vec2 p = uv * cells;
  vec2 cell = floor(p);
  float acc = 0.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 c = cell + vec2(float(i), float(j));
      vec2 w = mod(c, vec2(cells));
      float spawn = hash12(w + 19.0);
      if (spawn > 0.84) {
        vec2 center = c + vec2(hash12(w + 1.7), hash12(w + 4.1));
        vec2 delta = p - center;
        float ang = hash12(w + 6.0) * 6.2831853;
        float ca = cos(ang);
        float sa = sin(ang);
        vec2 rot = vec2(ca * delta.x - sa * delta.y, sa * delta.x + ca * delta.y);
        float big = step(0.97, spawn);
        float radius = mix(0.05, 0.16, hash12(w + 8.2)) * mix(1.0, 2.4, big);
        float squash = mix(0.45, 1.0, hash12(w + 9.3));
        float dd = length(rot / vec2(radius, radius * squash));
        float blob = smoothstep(1.0, 0.25, dd);
        acc = max(acc, blob * mix(0.55, 1.0, hash12(w + 2.2)));
      }
    }
  }
  return acc;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;

  float cloud = fbm(uv);
  float pulp = noise(uv + vec2(0.37, 0.11), 70.0);
  float fine = noise(uv + vec2(0.08, 0.62), 180.0);
  float along = smoothstep(0.42, 0.82, ridged(uv, vec2(5.0, 28.0)));
  float across = smoothstep(0.55, 0.9, ridged(uv + vec2(0.2, 0.13), vec2(22.0, 7.0)));
  float grit = hash12(gl_FragCoord.xy + vec2(0.5));

  if (uVariant > 0.5) {
    // Printed stock overlay: matches the newsprint page's weft and tooth
    // weights on a pure white ground for multiply blending over cover and
    // panel art (without clouding, stray hairs, or wood flecks).
    vec3 cover = vec3(1.0);
    cover -= vec3(0.022, 0.02, 0.026) * pulp;
    cover -= vec3(0.02, 0.018, 0.022) * fine;
    cover -= vec3(0.03, 0.026, 0.018) * along;
    cover -= vec3(0.018, 0.016, 0.012) * across;
    cover -= vec3(0.012) * grit;
    gl_FragColor = vec4(clamp(cover, 0.0, 1.0), 1.0);
    return;
  }

  float hairs = fiberLayer(uv, 14.0, 0.28, 0.62, 0.03, 0.07, 0.28);
  float fuzz = fiberLayer(uv + vec2(0.31, 0.17), 24.0, 0.16, 0.42, 0.04, 0.09, 0.0);
  float speck = flecks(uv);

  // Open stock is warm cream; everything else subtracts pulp, fiber, and flecks.
  vec3 grain = vec3(0.988, 0.958, 0.895);
  grain -= vec3(0.05, 0.046, 0.062) * cloud;
  grain -= vec3(0.022, 0.02, 0.026) * pulp;
  grain -= vec3(0.02, 0.018, 0.022) * fine;
  grain -= vec3(0.03, 0.026, 0.018) * along;
  grain -= vec3(0.018, 0.016, 0.012) * across;
  grain -= vec3(0.12, 0.1, 0.06) * hairs;
  grain -= vec3(0.07, 0.058, 0.036) * fuzz;
  grain -= vec3(0.3, 0.24, 0.14) * speck;
  grain -= vec3(0.012) * grit;

  gl_FragColor = vec4(clamp(grain, 0.0, 1.0), 1.0);
}
`;function p(t){return`precision ${t} float;
${x}`}function u(t,r,e){const o=t.createShader(r);return o?(t.shaderSource(o,e),t.compileShader(o),t.getShaderParameter(o,t.COMPILE_STATUS)?o:(console.warn(t.getShaderInfoLog(o)),t.deleteShader(o),null)):null}function b(t){const r=document.createElement("canvas");r.width=t,r.height=t;const e=r.getContext("webgl",{alpha:!1,antialias:!1,depth:!1,stencil:!1,preserveDrawingBuffer:!0,premultipliedAlpha:!1});if(!e)return null;const o=u(e,e.VERTEX_SHADER,w),l=u(e,e.FRAGMENT_SHADER,p("highp"))??u(e,e.FRAGMENT_SHADER,p("mediump"));if(!o||!l)return e.getExtension("WEBGL_lose_context")?.loseContext(),null;const a=e.createProgram();if(!a)return null;if(e.attachShader(a,o),e.attachShader(a,l),e.linkProgram(a),!e.getProgramParameter(a,e.LINK_STATUS))return console.warn(e.getProgramInfoLog(a)),e.getExtension("WEBGL_lose_context")?.loseContext(),null;e.useProgram(a);const c=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,c),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW);const i=e.getAttribLocation(a,"aPos");e.enableVertexAttribArray(i),e.vertexAttribPointer(i,2,e.FLOAT,!1,0,0);const n=e.getUniformLocation(a,"uResolution");return e.uniform2f(n,t,t),e.viewport(0,0,t,t),{canvas:r,gl:e,variantLocation:e.getUniformLocation(a,"uVariant")}}function g(t,r){const{gl:e,canvas:o,variantLocation:l}=t;e.uniform1f(l,r),e.drawArrays(e.TRIANGLES,0,3),e.finish();const{width:a,height:c}=o,i=new Uint8Array(a*c*4);e.readPixels(0,0,a,c,e.RGBA,e.UNSIGNED_BYTE,i);const n=document.createElement("canvas");n.width=a,n.height=c;const f=n.getContext("2d");if(!f)return null;const d=f.createImageData(a,c),v=a*4;for(let s=0;s<c;s++){const h=s*v;d.data.set(i.subarray(h,h+v),(c-1-s)*v)}return f.putImageData(d,0,0),n}function m(t,r,e){t.toBlob(o=>{if(!o)return;const l=document.documentElement,a=l.dataset[e];a&&URL.revokeObjectURL(a);const c=URL.createObjectURL(o);l.dataset[e]=c,l.style.setProperty(r,`url("${c}")`)},"image/png")}function E(){window.matchMedia("(forced-colors: active)").matches||window.requestIdleCallback(()=>{const t=b(512);if(!t)return;const r=g(t,0),e=g(t,1);t.gl.getExtension("WEBGL_lose_context")?.loseContext(),r&&m(r,"--paper-texture","paperTextureUrl"),e&&m(e,"--cover-texture","coverTextureUrl")},{timeout:500})}E();
