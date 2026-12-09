// Motion blur for the spinning globe, run only while it moves, so a still globe costs nothing.
// Each pixel is smeared along its true screen motion: its ray is intersected with the globe and the
// point re-projected with last frame's camera; off-globe pixels use the nearest point on the limb,
// so the edge smears too.
import * as THREE from 'three';

const frag = /* glsl */ `
uniform sampler2D tFrame;
uniform mat4 uInvVP, uPrevVP;
uniform vec3 uCam;
uniform float uR, uAmt, uMax;
varying vec2 vUv;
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

  vec4 acc = vec4(0.0);
  const int N = 18;
  for (int i = 0; i < N; i++) {
    float t = float(i) / float(N - 1) - 0.5;
    acc += texture2D(tFrame, vUv - vel * t);
  }
  vec4 col = acc / float(N);
  gl_FragColor = col;
}`;

export class MotionBlur {
  constructor(renderer) {
    this.r = renderer;
    this.size = new THREE.Vector2();
    this.tex = null;
    this.mat = new THREE.ShaderMaterial({
      uniforms: {
        tFrame: { value: null }, uInvVP: { value: new THREE.Matrix4() }, uPrevVP: { value: new THREE.Matrix4() },
        uCam: { value: new THREE.Vector3() }, uR: { value: 1 }, uAmt: { value: 0.7 }, uMax: { value: 0.04 },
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

  /** Call after rendering the frame. motion: how far the view swung this frame. */
  apply(camera, motion, dt, R = 1) {
    camera.updateMatrixWorld();
    this.vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    const want = THREE.MathUtils.clamp((motion - 0.0015) / 0.01, 0, 1);
    this.amount += (want - this.amount) * (1 - Math.exp(-dt * (want > this.amount ? 30 : 12)));
    if (this.has && this.amount > 0.02) {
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
      this.r.render(this.scene, this.cam);
    }
    this.prevVP.copy(this.vp); this.has = true;
  }
}
