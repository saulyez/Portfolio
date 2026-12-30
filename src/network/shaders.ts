import { RIPPLE, TO_BRAIN, TO_SPHERE, TO_ULTRON } from './timeline'

const f = (n: number) => n.toFixed(3)
const ramp = ([a, b]: readonly [number, number]) => `ramp(${f(a)}, ${f(b)}, t)`

/** How many pokes can slosh at once. Each one is a slot with its own age. */
export const POKE_SLOTS = 6
/** How fast the dent at a poke point fades. */
const POKE_DENT_DECAY = 0.55

const COMMON = /* glsl */ `
  uniform float uTime, uLoop, uWake, uCalm, uDist, uAspect, uHover, uTextOn, uFloor;
  uniform vec2 uPointer, uText;
  // Each poke slot holds the live poke — a direction in the network's own
  // space and the time it was poked, negative when the slot is empty — plus
  // the poke a reused slot is easing out, with the start and duration of
  // that easing. The CPU picks the duration per steal, so it is stored per
  // slot: changing it mid-fade would move the fade.
  uniform vec4 uPokeDir[${POKE_SLOTS}];
  uniform vec4 uPokePrev[${POKE_SLOTS}];
  uniform vec2 uPokeFade[${POKE_SLOTS}];
  uniform float uPokeAmp;
  attribute vec3 aBrain, aUltron;
  attribute float aDelay, aRand;
  varying vec3 vColor;
  varying float vLight;

  float ramp(float a, float b, float x) {
    x = clamp((x - a) / (b - a), 0.0, 1.0);
    return x * x * x * (x * (x * 6.0 - 15.0) + 10.0);
  }

  // Slow swells that drift upward, like wax in a lava lamp. Neighbouring points
  // get nearly the same push, so the surface stays smooth.
  vec3 flow(vec3 q, float amount) {
    float t = uTime;
    float bend = sin(q.y * 1.6 - t * 0.55) * 0.9;
    float rise = sin(q.y * 2.6 - t * 0.85 + bend + q.x * 1.1);
    float roll = sin(q.x * 2.3 + q.z * 1.9 + t * 0.45 + bend);
    float swell = 0.65 * rise + 0.35 * roll;
    vec3 sway = vec3(sin(q.y * 2.0 - t * 0.6), 0.35 * roll, cos(q.y * 1.8 - t * 0.5));
    return q * (1.0 + swell * amount) + sway * amount * 0.35 * length(q);
  }

  // One poke, however long ago it landed: the skin pressed in at the spot,
  // springing back slow and heavy, and the displaced water leaving as one
  // heavy wave that crosses to the far side, reflects there and comes home
  // to settle.
  float pokeOne(vec3 n, vec3 dir, float age) {
    // Rise over a few frames, so a fresh poke never pops in on one frame.
    float amp = uPokeAmp * min(age * 12.0, 1.0);
    float theta = acos(clamp(dot(n, dir), -1.0, 1.0));
    // The skin is pushed in where the finger landed. It springs back slow
    // and heavy, and lingers long enough to read as a dent.
    float push = -amp * exp(-${f(POKE_DENT_DECAY)} * age) * cos(age * 2.0) * exp(-theta * theta * 5.0);
    // The displaced water leaves the poke point as one heavy wave. It only
    // starts once it has cleared the dent, so the two never cancel at the
    // poke, and nothing far away moves before the wave reaches it. Past the
    // far side it reflects and travels home.
    float travel = age * 1.05;
    float centre = travel <= 3.14159 ? travel : 6.28318 - travel;
    float x = theta - centre;
    push += amp * 0.5 * exp(-0.32 * age) * cos(x * 6.0) * exp(-x * x * 7.0) * smoothstep(0.18, 0.55, age);
    return push;
  }

  // Keep the body sensible under constant hammering: past half a radius the
  // push eases towards a cap instead of turning the sphere inside out. A
  // single poke never reaches the cap, so its feel is untouched.
  float bound(float x) {
    float a = abs(x);
    if (a <= 0.5) return x;
    return sign(x) * (0.5 + 0.25 * tanh((a - 0.5) * 4.0));
  }

  // Every poke, plus every poke a reused slot is easing out. Depth scales
  // with distance from the core, so skin and inner nodes move together and
  // the body never breaks apart.
  vec3 poke(vec3 p) {
    float r = length(p);
    vec3 n = p / max(r, 0.001);
    float push = 0.0;
    for (int i = 0; i < ${POKE_SLOTS}; i++) {
      float born = uPokeDir[i].w;
      if (born >= 0.0) push += pokeOne(n, uPokeDir[i].xyz, uTime - born);
      float eased = uPokePrev[i].w;
      if (eased >= 0.0) {
        // A stolen slot eases its previous occupant out over a short window,
        // so rapid clicks never cut motion already in progress in one frame.
        float fade = 1.0 - smoothstep(uPokeFade[i].x, uPokeFade[i].x + uPokeFade[i].y, uTime);
        push += pokeOne(n, uPokePrev[i].xyz, uTime - eased) * fade;
      }
    }
    return n * bound(push) * r;
  }

  // Returns the view position and fills in colour and brightness.
  vec4 place() {
    float t = uLoop - aDelay * ${f(RIPPLE)};
    float brain = (${ramp(TO_BRAIN)} - ${ramp(TO_ULTRON)}) * (1.0 - uCalm);
    float ultron = (${ramp(TO_ULTRON)} - ${ramp(TO_SPHERE)}) * (1.0 - uCalm);
    float sphere = 1.0 - brain - ultron;

    vec3 p = position * sphere + aBrain * brain + aUltron * ultron;
    p = flow(p, (0.075 * sphere + 0.10 * brain + 0.15 * ultron) * (1.0 - 0.6 * uCalm));
    p += poke(p);

    // Wake up: nodes leave the centre one after another.
    float wake = clamp(uWake * 1.7 - aRand * 0.7, 0.0, 1.0);
    p *= 1.0 - pow(1.0 - wake, 4.0);

    vec4 view = modelViewMatrix * vec4(p, 1.0);
    float depth = -view.z;

    vec3 amber = mix(vec3(1.0, 0.36, 0.06), vec3(1.0, 0.70, 0.30), aRand);
    vec3 pale = mix(vec3(1.0, 0.62, 0.28), vec3(1.0, 0.93, 0.80), aRand);
    vec3 ice = mix(vec3(0.05, 0.30, 1.0), vec3(0.42, 0.80, 1.0), aRand);
    vColor = amber * sphere + pale * brain + ice * ultron;

    float near = smoothstep(uDist + 1.3, uDist - 1.1, depth);
    vLight = mix(0.22, 1.0, near) * wake;
    vLight *= smoothstep(0.04, 0.3, depth);

    vec4 clip = projectionMatrix * view;
    vec2 screen = clip.xy / max(clip.w, 0.001);
    // Dim whatever passes behind the text.
    float behindText = smoothstep(uText.x + 0.2, uText.x - 0.1, screen.x)
      * smoothstep(uText.y + 0.2, uText.y - 0.1, screen.y);
    vLight *= 1.0 - 0.82 * behindText * uTextOn;
    // At the last stop the network is the sun, cut off by the sea.
    vLight *= smoothstep(uFloor - 0.05, uFloor + 0.2, (modelMatrix * vec4(p, 1.0)).y);

    vec2 toPointer = (screen - uPointer) * vec2(uAspect, 1.0);
    vLight *= 1.0 + uHover * 1.6 * smoothstep(0.42, 0.0, length(toPointer));
    return view;
  }
`

export const NODE_VERT = /* glsl */ `
  uniform float uPixel, uBoost;
  ${COMMON}
  void main() {
    vec4 view = place();
    float hub = pow(aRand, 14.0);
    float size = (0.010 + 0.026 * hub) * (0.75 + 0.25 * uBoost);
    gl_PointSize = clamp(size * uPixel / max(-view.z, 0.05), 1.0, uPixel * 0.022);
    vLight *= (0.55 + 1.5 * hub + 0.25 * sin(uTime * 1.7 + aRand * 60.0)) * uBoost;
    gl_Position = projectionMatrix * view;
  }
`

export const NODE_FRAG = /* glsl */ `
  uniform float uOpacity;
  varying vec3 vColor;
  varying float vLight;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float disc = smoothstep(1.0, 0.25, d);
    gl_FragColor = vec4(vColor * vLight * disc * uOpacity, 1.0);
  }
`

export const LINE_VERT = /* glsl */ `
  attribute float aAlong, aPhase;
  varying float vAlong, vPhase;
  ${COMMON}
  void main() {
    vAlong = aAlong;
    vPhase = aPhase;
    gl_Position = projectionMatrix * place();
  }
`

export const LINE_FRAG = /* glsl */ `
  uniform float uOpacity, uPulse, uBoost;
  varying vec3 vColor;
  varying float vLight, vAlong, vPhase;
  void main() {
    // A signal crosses each line now and then, with a short tail behind it.
    float head = fract(uPulse * (0.6 + 0.8 * vPhase) + vPhase * 17.0) * 7.0;
    float behind = head - vAlong;
    float signal = step(0.0, behind) * exp(-behind * 4.5);
    vec3 c = vColor * (0.17 * uBoost + signal * 1.5) + vec3(0.25) * signal;
    gl_FragColor = vec4(c * vLight * uOpacity, 1.0);
  }
`

export const RING_VERT = /* glsl */ `
  uniform float uDist;
  varying float vFade;
  void main() {
    vec4 view = modelViewMatrix * vec4(position, 1.0);
    vFade = mix(0.2, 1.0, smoothstep(uDist + 1.4, uDist - 1.2, -view.z));
    vFade *= smoothstep(0.1, 0.5, -view.z);
    gl_Position = projectionMatrix * view;
  }
`

export const RING_FRAG = /* glsl */ `
  uniform float uOpacity;
  varying float vFade;
  void main() {
    gl_FragColor = vec4(vec3(1.0, 0.58, 0.20) * vFade * uOpacity, 1.0);
  }
`

export const CORE_VERT = /* glsl */ `
  uniform float uSize;
  varying vec2 vUv;
  void main() {
    vUv = uv * 2.0 - 1.0;
    vec4 view = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    view.xy += position.xy * uSize;
    gl_Position = projectionMatrix * view;
  }
`

export const CORE_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying vec2 vUv;
  void main() {
    float d = length(vUv);
    float glow = exp(-d * 5.5) * smoothstep(1.0, 0.6, d);
    float heart = smoothstep(0.10, 0.0, d);
    gl_FragColor = vec4((uColor * glow * 0.9 + vec3(1.0, 0.95, 0.9) * heart) * uOpacity, 1.0);
  }
`
