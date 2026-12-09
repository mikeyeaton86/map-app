// Post effects for the globe, run only while something is happening, so a still globe costs nothing:
//  - Motion blur: each pixel is smeared along its true screen motion. Its ray is intersected with the
//    globe and the point re-projected with last frame's camera; off-globe pixels use the nearest point
//    on the limb, so the edge smears too.
//  - Touch trail: where a finger (or mouse) drags across the globe it leaves a glassy, liquid lens that
//    refracts the map beneath it, catches a highlight, and bleeds away over a second or so.
import * as THREE from 'three';

const frag = /* glsl */ `
uniform sampler2D tFrame, tTrail;
uniform mat4 uInvVP, uPrevVP;
uniform vec3 uCam, uTint;
uniform float uR, uAmt, uMax, uTrail;
uniform vec2 uTexel;
varying vec2 vUv;
float tr(vec2 p) { return texture2D(tTrail, p).a; }
void main() {
  vec2 ndc = vUv * 2.0 - 1.0;
  vec4 far = uInvVP * vec4(ndc, 1.0, 1.0); far /= far.w;
  vec3 dir = normalize(far.xyz - uCam);
  float b = dot(uCam, dir), c = dot(uCam, uCam) - uR * uR, h = b * b - c;
  vec3 pt = h >= 0.0 ? uCam + dir * (-b - sqrt(h)) : normalize(uCam + dir * (-b)) * uR;
  vec4 pp = uPrevVP * vec4(pt, 1.0);
  vec2 prevUv = pp.xy / pp.w * 0.5 + 0.5;
  vec2 vel = (vUv - prevUv) * uAmt;
  float L = length(vel);
  if (L > uMax) vel *= uMax / L;
  if (h < 0.0) vel *= clamp(1.0 + h * 6.0, 0.0, 1.0);

  // Touch trail as a height field: its slope bends the image (a lens) and lights a highlight.
  float onGlobe = h >= 0.0 ? smoothstep(0.0, 0.02, h) : 0.0;
  vec2 off = vec2(0.0); float hgt = 0.0; vec3 n = vec3(0.0, 0.0, 1.0);
  if (uTrail > 0.0) {
    hgt = tr(vUv) * onGlobe;
    vec2 g = vec2(tr(vUv + vec2(uTexel.x, 0.0)) - tr(vUv - vec2(uTexel.x, 0.0)), tr(vUv + vec2(0.0, uTexel.y)) - tr(vUv - vec2(0.0, uTexel.y))) * onGlobe;
    off = -g * 0.12;
    n = normalize(vec3(-g * 16.0, 1.0));
  }

  vec4 acc = vec4(0.0);
  const int N = 18;
  for (int i = 0; i < N; i++) {
    float t = float(i) / float(N - 1) - 0.5;
    acc += texture2D(tFrame, vUv + off - vel * t);
  }
  vec4 col = acc / float(N);
  if (uTrail > 0.0 && hgt > 0.001) {
    // Liquid glass: a slight chromatic split through the lens, a bright edge where it curves
    // and a specular glint from the studio key light.
    float cr = texture2D(tFrame, vUv + off * 1.35).r, cb = texture2D(tFrame, vUv + off * 0.65).b;
    vec3 base = vec3(mix(col.r, cr, 0.55), col.g, mix(col.b, cb, 0.55));
    vec3 l = normalize(vec3(-0.45, 0.55, 0.7));
    float spec = pow(max(dot(reflect(-l, n), vec3(0.0, 0.0, 1.0)), 0.0), 28.0);
    float edge = smoothstep(0.25, 0.75, length(n.xy));
    vec3 glass = base * (1.0 + 0.07 * hgt) + (spec * 1.1 + edge * 0.22) * col.a + uTint * edge * 0.18 * col.a;
    col.rgb = mix(col.rgb, glass, uTrail);
  }
  gl_FragColor = col;
}`;

export class MotionBlur {
  constructor(renderer) {
    this.r = renderer;
    this.size = new THREE.Vector2();
    this.tex = null;
    // Trail canvas at a quarter of the screen size; strokes fade out every frame.
    this.tc = document.createElement('canvas'); this.tc.width = this.tc.height = 4;
    this.tx = this.tc.getContext('2d');
    this.trailTex = new THREE.CanvasTexture(this.tc);
    this.trailTex.minFilter = this.trailTex.magFilter = THREE.LinearFilter; this.trailTex.generateMipmaps = false;
    this.trailLife = 0; this.lastPt = null;
    this.mat = new THREE.ShaderMaterial({
      uniforms: {
        tFrame: { value: null }, tTrail: { value: this.trailTex }, uInvVP: { value: new THREE.Matrix4() }, uPrevVP: { value: new THREE.Matrix4() },
        uCam: { value: new THREE.Vector3() }, uTint: { value: new THREE.Color('#ffffff') }, uR: { value: 1 }, uAmt: { value: 0.7 }, uMax: { value: 0.04 },
        uTrail: { value: 0 }, uTexel: { value: new THREE.Vector2(0.01, 0.01) },
      },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: frag, depthTest: false, depthWrite: false, blending: THREE.NoBlending, toneMapped: false,
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat);
    this.quad.frustumCulled = false;
    this.scene = new THREE.Scene(); this.scene.add(this.quad);
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.prevVP = new THREE.Matrix4(); this.vp = new THREE.Matrix4(); this.has = false;
    this.amount = 0; // eased 0..1 strength, so the blur fades in and out instead of popping
  }

  setTint(hex) { this.mat.uniforms.uTint.value.set(hex); }

  /** Add a touch point (CSS px inside the canvas). Strokes join up into a smooth trail. */
  touch(x, y, w, h, pressure = 1, start = false) {
    const W = Math.max(64, Math.round(w / 4)), H = Math.max(64, Math.round(h / 4));
    if (this.tc.width !== W || this.tc.height !== H) {
      // Textures are allocated at a fixed size, so a resized canvas needs a fresh texture.
      this.tc.width = W; this.tc.height = H; this.mat.uniforms.uTexel.value.set(1.5 / W, 1.5 / H);
      this.trailTex.dispose();
      this.trailTex = new THREE.CanvasTexture(this.tc);
      this.trailTex.minFilter = this.trailTex.magFilter = THREE.LinearFilter; this.trailTex.generateMipmaps = false;
      this.mat.uniforms.tTrail.value = this.trailTex;
    }
    // Canvas y runs down, texture v runs up: the texture is flipped on upload (flipY), so draw in screen space.
    const px = x / 4, py = y / 4, rad = 7 + 3 * pressure, g = this.tx;
    const from = start || !this.lastPt ? { x: px, y: py } : this.lastPt;
    const d = Math.hypot(px - from.x, py - from.y), steps = Math.max(1, Math.ceil(d / 2));
    for (let i = 1; i <= steps; i++) {
      const cx = from.x + ((px - from.x) * i) / steps, cy = from.y + ((py - from.y) * i) / steps;
      const gr = g.createRadialGradient(cx, cy, 0, cx, cy, rad);
      gr.addColorStop(0, 'rgba(255,255,255,0.24)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.08)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, rad, 0, Math.PI * 2); g.fill();
    }
    this.lastPt = { x: px, y: py };
    this.trailLife = 1;
  }
  lift() { this.lastPt = null; }

  fadeTrail(dt) {
    if (this.trailLife <= 0) return;
    const g = this.tx;
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = `rgba(0,0,0,${(1 - Math.exp(-dt * 2.4)).toFixed(4)})`;
    g.fillRect(0, 0, this.tc.width, this.tc.height);
    g.globalCompositeOperation = 'source-over';
    this.trailTex.needsUpdate = true;
    if (!this.lastPt) this.trailLife -= dt / 1.6;
    if (this.trailLife <= 0) g.clearRect(0, 0, this.tc.width, this.tc.height);
  }

  /** Call after rendering the frame. motion: how far the view swung this frame. */
  apply(camera, motion, dt, R = 1) {
    camera.updateMatrixWorld();
    this.vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    const want = THREE.MathUtils.clamp((motion - 0.0015) / 0.01, 0, 1);
    this.amount += (want - this.amount) * (1 - Math.exp(-dt * (want > this.amount ? 30 : 12)));
    this.fadeTrail(dt);
    const trail = Math.max(0, Math.min(1, this.trailLife * 1.5));
    if (this.has && (this.amount > 0.02 || trail > 0)) {
      this.r.getDrawingBufferSize(this.size);
      if (!this.tex || this.tex.image.width !== this.size.x || this.tex.image.height !== this.size.y) {
        this.tex?.dispose();
        this.tex = new THREE.FramebufferTexture(this.size.x, this.size.y);
      }
      this.r.copyFramebufferToTexture(this.tex);
      const u = this.mat.uniforms;
      u.tFrame.value = this.tex;
      u.uInvVP.value.copy(this.vp).invert();
      u.uPrevVP.value.copy(this.prevVP);
      u.uCam.value.copy(camera.position);
      u.uR.value = R;
      u.uAmt.value = 0.75 * this.amount;
      u.uTrail.value = trail;
      this.r.render(this.scene, this.cam);
    }
    this.prevVP.copy(this.vp); this.has = true;
  }
}
