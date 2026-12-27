const COMMON = /* glsl */ `
  uniform float uTime, uBuild, uDist, uTextOn;
  uniform vec2 uText;
  uniform vec3 uFrom, uBase, uAccent;
  attribute float aDelay, aRand, aTint, aGlow, aKind;
  varying vec3 vColor;
  varying float vLight;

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

    // The same liquid drift as the opening network, strongest while loose.
    vec3 sway = vec3(
      sin(position.y * 1.3 - uTime * 0.6 + aRand * 2.0),
      sin(position.x * 0.9 + uTime * 0.5 + aRand * 3.0),
      cos(position.y * 1.1 + uTime * 0.4 + aRand * 2.0));
    p += loose * (uFrom * (0.4 + 0.9 * aRand) + sway * 1.3);

    vec4 view = modelViewMatrix * vec4(p, 1.0);
    float depth = -view.z;
    vColor = mix(uBase, uAccent, aTint) * (0.75 + 0.5 * aRand);
    vLight = life * smoothstep(0.0, 0.35, b);
    vLight *= mix(0.16, 1.0, smoothstep(uDist + 3.0, uDist - 2.0, depth));
    vLight *= smoothstep(0.15, 1.0, depth);

    vec4 clip = projectionMatrix * view;
    vec2 screen = clip.xy / max(clip.w, 0.001);
    float behindText = smoothstep(uText.x + 0.25, uText.x - 0.1, screen.x)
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
