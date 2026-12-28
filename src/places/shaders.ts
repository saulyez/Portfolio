const COMMON = /* glsl */ `
  uniform float uTime, uBuild, uDist, uTextOn;
  uniform vec2 uText;
  uniform vec3 uFrom, uBase, uAccent;
  attribute float aDelay, aRand, aTint, aGlow, aKind;
  varying vec3 vColor;
  varying float vLight;

  #ifdef STARS
  uniform float uPick[STARS], uLight[STARS];
  uniform vec3 uStars[STARS], uMove[STARS], uColor[STARS];
  attribute vec3 aShape, aOwner;
  attribute vec2 aPart;

  float ease(float x) {
    x = clamp(x, 0.0, 1.0);
    return x * x * x * (x * (x * 6.0 - 15.0) + 10.0);
  }

  // Moves a node of the project constellation and returns its brightness.
  // aOwner: its star, the star at the other end of a line, and how far along.
  // aPart: 0 ball, 1 shape, 2 constellation line, 3 shared tech line, then its strength.
  float constellation(inout vec3 p) {
    int a = int(aOwner.x + 0.5);
    int b = int(aOwner.y + 0.5);
    float along = aOwner.z;
    float pickA = clamp(uPick[a], 0.0, 1.0);
    float pickB = clamp(uPick[b], 0.0, 1.0);

    if (aPart.x > 1.5) {
      p += mix(uMove[a], uMove[b], along);
      // Leave room for the shape at the picked end.
      float clear = 1.0 - pickA * smoothstep(0.34, 0.14, along) - pickB * smoothstep(0.66, 0.86, along);
      float light = mix(uLight[a], uLight[b], along);
      if (aPart.x < 2.5) return light * clear;
      // Pulses run outward from the picked project.
      float away = pickA >= pickB ? along : 1.0 - along;
      float pulse = pow(1.0 - fract(away * 1.2 - uTime * 0.32), 7.0);
      return max(pickA, pickB) * aPart.y * clear * (0.75 + 3.2 * pulse);
    }

    // Nodes leave one after another, drifting like liquid on the way.
    float m = ease(pickA * 1.5 - aRand * 0.5);
    float turn = 0.42 * sin(uTime * 0.55);
    vec3 s = aShape;
    vec3 star = uStars[a];
    s.xz = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * s.xz;
    vec3 ball = p - star;
    vec3 drift = vec3(sin(aRand * 40.0 + uTime), cos(aRand * 31.0 + uTime * 0.8), sin(aRand * 23.0 - uTime));
    p = star + mix(ball, s, m) + uMove[a] + drift * 0.5 * m * (1.0 - m);
    float shown = aPart.x > 0.5 ? smoothstep(0.0, 0.5, m) : 1.0;
    #ifdef LINES
      // The ball's own lines would tangle across the shape.
      shown = aPart.x > 0.5 ? smoothstep(0.75, 1.0, m) * 2.4 : 1.0 - smoothstep(0.0, 0.3, m);
    #endif
    return shown * uLight[a];
  }
  #endif

  vec4 place() {
    // Nodes pour in from the neighbouring place and settle from the ground up.
    float b = clamp(uBuild * 1.7 - aDelay * 0.7, 0.0, 1.0);
    b = b * b * b * (b * (b * 6.0 - 15.0) + 10.0);
    float loose = 1.0 - b;
    vec3 p = position;

    float life = 1.0;
    if (aKind > 1.5) {
      p.y += 0.10 * sin(p.x * 0.9 + uTime * 0.8) + 0.07 * sin(p.z * 1.7 - uTime * 1.1 + p.x * 0.5);
    } else if (aKind > 0.5) {
      life = fract(uTime * (0.05 + 0.07 * aRand) + aRand * 13.0);
      p.y += life * 2.8;
      p.x += sin(life * 5.0 + aRand * 30.0) * 0.35 * life + life * 0.5;
      p.z += cos(life * 4.0 + aRand * 20.0) * 0.3 * life;
      life = smoothstep(0.0, 0.1, life) * (1.0 - life) * 1.6;
    } else {
      p += 0.012 * sin(uTime * 0.7 + position.yzx * 2.0);
    }

    #ifdef STARS
      life = constellation(p);
    #endif

    // The same liquid drift as the opening network, strongest while loose.
    vec3 sway = vec3(
      sin(position.y * 1.3 - uTime * 0.6 + aRand * 2.0),
      sin(position.x * 0.9 + uTime * 0.5 + aRand * 3.0),
      cos(position.y * 1.1 + uTime * 0.4 + aRand * 2.0));
    p += loose * (uFrom * (0.4 + 0.9 * aRand) + sway * 1.3);

    vec4 view = modelViewMatrix * vec4(p, 1.0);
    float depth = -view.z;
    vColor = mix(uBase, uAccent, aTint) * (0.75 + 0.5 * aRand);
    #ifdef STARS
      // Lines blend between the colours of their two stars. The brightest parts stay near white.
      vec3 hue = mix(uColor[int(aOwner.x + 0.5)], uColor[int(aOwner.y + 0.5)], aOwner.z);
      float white = aPart.x < 1.5 ? 0.7 * smoothstep(0.7, 1.0, aTint) : 0.0;
      vColor = mix(hue, vec3(1.0), white) * (0.75 + 0.5 * aRand);
    #endif
    vLight = life * smoothstep(0.0, 0.35, b);
    vLight *= mix(0.16, 1.0, smoothstep(uDist + 3.0, uDist - 2.0, depth));
    vLight *= smoothstep(0.15, 1.0, depth);

    vec4 clip = projectionMatrix * view;
    vec2 screen = clip.xy / max(clip.w, 0.001);
    #ifdef STARS
      // The open shape can stand close to the text, so the dimming stops sooner.
      float reach = 0.02;
    #else
      float reach = 0.25;
    #endif
    float behindText = smoothstep(uText.x + reach, uText.x - 0.1, screen.x)
      * smoothstep(uText.y + 0.25, uText.y - 0.1, screen.y);
    vLight *= 1.0 - 0.88 * behindText * uTextOn;
    return view;
  }
`

export const PLACE_NODE_VERT = /* glsl */ `
  uniform float uPixel;
  ${COMMON}
  void main() {
    vec4 view = place();
    float size = 0.034 + 0.13 * aGlow;
    #ifdef STARS
      if (aPart.x < 0.5) size -= 0.07 * aGlow * uPick[int(aOwner.x + 0.5)];
    #endif
    gl_PointSize = clamp(size * uPixel / max(-view.z, 0.05), 1.0, uPixel * 0.03);
    vLight *= 0.6 + 2.2 * aGlow + 0.25 * sin(uTime * 1.5 + aRand * 60.0);
    gl_Position = projectionMatrix * view;
  }
`

export const PLACE_LINE_VERT = /* glsl */ `
  attribute float aAlong, aPhase;
  varying float vAlong, vPhase;
  ${COMMON}
  void main() {
    vAlong = aAlong;
    vPhase = aPhase;
    gl_Position = projectionMatrix * place();
  }
`
