import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import gsap from 'gsap';

export interface TransitionOrigin {
  x: number; // normalized 0..1 viewport X
  y: number; // normalized 0..1 viewport Y
}

interface GlassTransitionOptions {
  /** Total transition duration in ms (default: 1200ms, ideal range 1000–1400ms) */
  durationMs?: number;
  /** Optional click event or normalized viewport coordinates to seed the liquid glass ripple */
  origin?: React.MouseEvent | MouseEvent | TransitionOrigin | null;
  /** Subtle label shown briefly inside the crest of the glass lens */
  label?: string;
}

interface GlassTransitionContextValue {
  triggerTransition: (onSwap: () => void, options?: GlassTransitionOptions) => void;
  isTransitioning: boolean;
  registerSurface: (node: HTMLDivElement | null) => void;
}

const GlassTransitionContext = createContext<GlassTransitionContextValue>({
  triggerTransition: (onSwap) => onSwap(),
  isTransitioning: false,
  registerSurface: () => undefined,
});

export function useGlassTransition(): GlassTransitionContextValue {
  return useContext(GlassTransitionContext);
}

/**
 * Wrap ONLY scrollable page content inside GlassTransitionSurface so fixed headers,
 * drawers, and modals stay locked in place while the page bends through liquid glass.
 */
export const GlassTransitionSurface: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => {
  const { registerSurface } = useGlassTransition();
  return (
    <div ref={registerSurface} className={`flex min-h-screen w-full flex-col ${className}`}>
      {children}
    </div>
  );
};

interface GlassPageTransitionProps {
  children: React.ReactNode;
  /** Default duration in ms for all page transitions (1000–1400 recommended) */
  durationMs?: number;
}

// === GLSL Vertex Shader (fullscreen clip-space quad) ===
const VERTEX_SHADER = `
attribute vec2 aPosition;
varying vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

// === GLSL Fragment Shader: Organic Liquid Glass Optical Refraction, Chromatic Rim & Specular Sheen ===
const FRAGMENT_SHADER = `
precision mediump float;

varying vec2 vUv;

uniform vec2 uResolution;
uniform vec2 uOrigin;
uniform float uTime;
uniform float uProgress;   // 0.0 -> 1.0 across full transition
uniform float uIntensity;  // bell-curve optical distortion strength
uniform float uQuality;    // 1.0 desktop, 0.0 simplified mobile

// Compact procedural hash & smooth value noise for liquid ripples
float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  v += a * noise(p);
  p = rot * p * 2.04 + vec2(1.7, 9.2);
  a *= 0.5;
  v += a * noise(p);
  if (uQuality > 0.5) {
    p = rot * p * 2.02 + vec2(8.3, 2.8);
    a *= 0.5;
    v += a * noise(p);
  }
  return v;
}

// Heightfield of the moving curved liquid-glass lens wave
float glassHeight(vec2 uv, vec2 origin, float aspect) {
  vec2 d = uv - origin;
  d.x *= aspect;
  float dist = length(d);

  // Expanding organic portal wave traveling past all viewport corners
  float maxR = length(vec2(aspect, 1.0)) * 1.18;
  float waveRadius = uProgress * maxR;

  float n1 = fbm(uv * 3.8 + vec2(uTime * 0.55, -uTime * 0.35));
  float n2 = fbm(uv * 6.5 - vec2(uTime * 0.4, uTime * 0.48));
  float organicOffset = (n1 - 0.5) * 0.19 + (n2 - 0.5) * 0.08;

  float ringDist = dist + organicOffset - waveRadius;
  // Thick curved glass meniscus around the sweeping wavefront
  float meniscus = exp(-ringDist * ringDist * 18.0);
  // Secondary trailing liquid ripple
  float trail = exp(-(ringDist + 0.18) * (ringDist + 0.18) * 32.0) * 0.48;
  // Soft inner liquid dome wobble
  float ripples = sin(ringDist * 26.0 - uTime * 3.5) * exp(-abs(ringDist) * 5.2) * 0.16;

  return (meniscus + trail + ripples) * uIntensity;
}

void main() {
  float aspect = uResolution.x / max(1.0, uResolution.y);
  vec2 uv = vUv;
  vec2 origin = vec2(uOrigin.x, 1.0 - uOrigin.y);

  float h = glassHeight(uv, origin, aspect);
  float eps = 0.008;
  float hx = glassHeight(uv + vec2(eps, 0.0), origin, aspect);
  float hy = glassHeight(uv + vec2(0.0, eps), origin, aspect);

  // Analytical curved glass surface normal
  vec3 normal = normalize(vec3((h - hx) * 26.0, (h - hy) * 26.0, 1.0));
  vec3 viewDir = vec3(0.0, 0.0, 1.0);
  float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 2.8);

  // Two soft studio light specular streaks simulating visionOS liquid glass
  vec3 lightA = normalize(vec3(-0.45, 0.65, 0.72));
  vec3 lightB = normalize(vec3(0.62, -0.35, 0.75));
  float specA = pow(max(dot(reflect(-lightA, normal), viewDir), 0.0), 22.0);
  float specB = pow(max(dot(reflect(-lightB, normal), viewDir), 0.0), 14.0);

  // JOG & EAT liquid glass chromatic identity palette
  vec3 forest = vec3(0.027, 0.231, 0.145);  // #073B25
  vec3 lime   = vec3(0.659, 0.847, 0.196);  // #A8D832
  vec3 cream  = vec3(0.973, 0.965, 0.929);  // #F8F6ED
  vec3 orange = vec3(0.957, 0.604, 0.196);  // #F49A32

  // Controlled chromatic refraction fringe splitting lime, cream & warm orange along lens edges
  float rim = clamp(fresnel * 1.45 + h * 0.42, 0.0, 1.0);
  float shiftR = glassHeight(uv + vec2(0.014 * uIntensity, 0.0), origin, aspect);
  float shiftB = glassHeight(uv - vec2(0.014 * uIntensity, 0.0), origin, aspect);
  float chromaEdge = clamp(abs(shiftR - shiftB) * 2.4, 0.0, 1.0);

  vec3 tint = mix(forest, lime, smoothstep(0.18, 0.82, h));
  tint = mix(tint, cream, clamp(specA * 0.88 + rim * 0.28, 0.0, 1.0));
  tint += orange * chromaEdge * 0.55;
  tint += lime * clamp(shiftR - h, 0.0, 1.0) * 0.65;
  tint += cream * specB * 0.42;

  // Keep glass mostly transparent — veil thickens subtly only at peak wavefront crest
  float waveVeil = smoothstep(0.32, 0.88, h) * 0.34;
  float alpha = clamp(waveVeil + rim * 0.38 + specA * 0.52 + chromaEdge * 0.32, 0.0, 0.72);
  alpha *= smoothstep(0.0, 0.06, uProgress) * (1.0 - smoothstep(0.86, 1.0, uProgress));

  gl_FragColor = vec4(tint, alpha);
}
`;

function compileShader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function resolveOrigin(
  input?: React.MouseEvent | MouseEvent | TransitionOrigin | null
): TransitionOrigin {
  if (!input) return { x: 0.5, y: 0.5 };
  if ('x' in input && 'y' in input && typeof input.x === 'number') {
    return {
      x: Math.max(0.04, Math.min(0.96, input.x)),
      y: Math.max(0.04, Math.min(0.96, input.y)),
    };
  }
  const ev = input as MouseEvent;
  if (typeof ev.clientX === 'number' && typeof ev.clientY === 'number' && window.innerWidth > 0) {
    if (ev.clientX === 0 && ev.clientY === 0) return { x: 0.5, y: 0.5 };
    return {
      x: Math.max(0.04, Math.min(0.96, ev.clientX / window.innerWidth)),
      y: Math.max(0.04, Math.min(0.96, ev.clientY / window.innerHeight)),
    };
  }
  return { x: 0.5, y: 0.5 };
}

export const GlassPageTransition: React.FC<GlassPageTransitionProps> = ({
  children,
  durationMs = 1200,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const surfaceRef = useRef<HTMLDivElement | null>(null);
  const fallbackRef = useRef<HTMLDivElement | null>(null);
  const labelRef = useRef<HTMLDivElement | null>(null);

  const isTransitioningRef = useRef(false);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const glStateRef = useRef<{
    gl: WebGLRenderingContext;
    program: WebGLProgram;
    buffer: WebGLBuffer;
    uResolution: WebGLUniformLocation | null;
    uOrigin: WebGLUniformLocation | null;
    uTime: WebGLUniformLocation | null;
    uProgress: WebGLUniformLocation | null;
    uIntensity: WebGLUniformLocation | null;
    uQuality: WebGLUniformLocation | null;
  } | null>(null);
  const webglReadyRef = useRef(false);

  const [isTransitioning, setIsTransitioning] = useState(false);
  const [transitionLabel, setTransitionLabel] = useState<string | null>(null);

  // Initialize lightweight WebGL shader program once & clean up cleanly on unmount
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl =
      (canvas.getContext('webgl', {
        alpha: true,
        antialias: false,
        premultipliedAlpha: false,
        powerPreference: 'high-performance',
      }) as WebGLRenderingContext | null) || null;

    if (!gl) {
      webglReadyRef.current = false;
      return;
    }

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) {
      webglReadyRef.current = false;
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      webglReadyRef.current = false;
      return;
    }
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      webglReadyRef.current = false;
      return;
    }

    const buffer = gl.createBuffer();
    if (!buffer) {
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      webglReadyRef.current = false;
      return;
    }

    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(program, 'aPosition');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    glStateRef.current = {
      gl,
      program,
      buffer,
      uResolution: gl.getUniformLocation(program, 'uResolution'),
      uOrigin: gl.getUniformLocation(program, 'uOrigin'),
      uTime: gl.getUniformLocation(program, 'uTime'),
      uProgress: gl.getUniformLocation(program, 'uProgress'),
      uIntensity: gl.getUniformLocation(program, 'uIntensity'),
      uQuality: gl.getUniformLocation(program, 'uQuality'),
    };
    webglReadyRef.current = true;

    const handleResize = () => {
      const state = glStateRef.current;
      if (!state || !canvas) return;
      const isMobile = window.innerWidth < 768 || window.matchMedia('(pointer: coarse)').matches;
      const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.0 : 1.75);
      const w = Math.max(1, Math.floor(window.innerWidth * dpr));
      const h = Math.max(1, Math.floor(window.innerHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      state.gl.viewport(0, 0, w, h);
    };

    handleResize();
    window.addEventListener('resize', handleResize, { passive: true });

    return () => {
      window.removeEventListener('resize', handleResize);
      timelineRef.current?.kill();
      const state = glStateRef.current;
      if (state) {
        state.gl.deleteBuffer(state.buffer);
        state.gl.deleteProgram(state.program);
        state.gl.deleteShader(vs);
        state.gl.deleteShader(fs);
        glStateRef.current = null;
      }
      webglReadyRef.current = false;
    };
  }, []);

  const renderWebGLFrame = useCallback(
    (progress: number, intensity: number, elapsedSec: number, origin: TransitionOrigin) => {
      const state = glStateRef.current;
      const canvas = canvasRef.current;
      if (!state || !canvas || !webglReadyRef.current) return;

      const isMobile = window.innerWidth < 768 || window.matchMedia('(pointer: coarse)').matches;
      const { gl, program } = state;

      gl.useProgram(program);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.uniform2f(state.uResolution, canvas.width, canvas.height);
      gl.uniform2f(state.uOrigin, origin.x, origin.y);
      gl.uniform1f(state.uTime, elapsedSec);
      gl.uniform1f(state.uProgress, progress);
      gl.uniform1f(state.uIntensity, intensity);
      gl.uniform1f(state.uQuality, isMobile ? 0.0 : 1.0);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
    },
    []
  );

  const clearFrame = useCallback(() => {
    const state = glStateRef.current;
    if (state) {
      state.gl.clearColor(0, 0, 0, 0);
      state.gl.clear(state.gl.COLOR_BUFFER_BIT);
    }
    if (surfaceRef.current) {
      surfaceRef.current.style.filter = '';
      surfaceRef.current.style.transform = '';
      surfaceRef.current.style.opacity = '';
      surfaceRef.current.style.willChange = '';
    }
    if (fallbackRef.current) {
      fallbackRef.current.style.opacity = '0';
      fallbackRef.current.style.transform = 'scale(0.85)';
    }
    if (labelRef.current) {
      labelRef.current.style.opacity = '0';
      labelRef.current.style.transform = 'translate3d(-50%, -44%, 0) scale(0.95)';
    }
  }, []);

  const triggerTransition = useCallback(
    (onSwap: () => void, options?: GlassTransitionOptions) => {
      // Prevent overlapping double-clicks
      if (isTransitioningRef.current) return;

      const reducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (reducedMotion) {
        onSwap();
        return;
      }

      const totalSec = Math.max(0.85, Math.min(1.6, (options?.durationMs ?? durationMs) / 1000));
      const origin = resolveOrigin(options?.origin);

      isTransitioningRef.current = true;
      setIsTransitioning(true);
      setTransitionLabel(options?.label ?? null);

      const stateObj = {
        progress: 0,
        intensity: 0,
        dispScale: 0,
        freqX: 0.008,
        freqY: 0.014,
        pageOpacity: 1,
        pageScale: 1,
        blurPx: 0,
        elapsed: 0,
      };

      const startPerf = performance.now();
      let swapped = false;

      if (surfaceRef.current) {
        surfaceRef.current.style.willChange = 'transform, filter, opacity';
        surfaceRef.current.style.transformOrigin = `${origin.x * 100}% ${origin.y * 100}%`;
      }

      // Dynamic frame updater synced strictly with GSAP timeline ticks (0 idle draws!)
      const applyFrame = () => {
        stateObj.elapsed = (performance.now() - startPerf) / 1000;

        // 1) Update live WebGL curved glass shader
        if (webglReadyRef.current) {
          renderWebGLFrame(stateObj.progress, stateObj.intensity, stateObj.elapsed, origin);
        } else if (fallbackRef.current) {
          // Pure CSS liquid glass fallback when WebGL is unavailable
          fallbackRef.current.style.opacity = `${Math.min(0.82, stateObj.intensity * 0.72).toFixed(3)}`;
          fallbackRef.current.style.background = `radial-gradient(circle at ${origin.x * 100}% ${origin.y * 100}%, rgba(248,246,237,0.42) 0%, rgba(168,216,50,0.22) 32%, rgba(7,59,37,0.28) 64%, rgba(244,154,50,0.16) 82%, transparent 100%)`;
          fallbackRef.current.style.transform = `scale(${(0.7 + stateObj.progress * 0.95).toFixed(3)})`;
        }

        // 2) GPU-only subtle optical depth shift (avoids heavy CPU SVG rasterization across tall video sections)
        if (surfaceRef.current) {
          surfaceRef.current.style.filter = '';
          surfaceRef.current.style.opacity = stateObj.pageOpacity.toFixed(3);
          surfaceRef.current.style.transform = `translate3d(0, 0, 0) scale(${stateObj.pageScale.toFixed(4)})`;
        }

        if (labelRef.current && options?.label) {
          const labelAlpha =
            stateObj.progress > 0.2 && stateObj.progress < 0.8
              ? Math.sin(((stateObj.progress - 0.2) / 0.6) * Math.PI)
              : 0;
          labelRef.current.style.opacity = labelAlpha.toFixed(3);
          labelRef.current.style.transform = `translate3d(-50%, ${(-50 + (0.5 - stateObj.progress) * 24).toFixed(1)}%, 0) scale(${(0.95 + labelAlpha * 0.05).toFixed(3)})`;
        }
      };

      timelineRef.current?.kill();
      const tl = gsap.timeline({
        onUpdate: applyFrame,
        onComplete: () => {
          clearFrame();
          isTransitioningRef.current = false;
          setIsTransitioning(false);
          setTransitionLabel(null);
        },
      });
      timelineRef.current = tl;

      // Full-sweep progress 0 -> 1 over configurable duration
      tl.to(
        stateObj,
        {
          progress: 1,
          duration: totalSec,
          ease: 'power2.inOut',
        },
        0
      );

      // Phase 1 (0–200ms): Glass activation & initial chromatic refraction
      tl.to(
        stateObj,
        {
          intensity: 0.55,
          dispScale: 24,
          freqX: 0.011,
          freqY: 0.02,
          blurPx: 1.5,
          pageScale: 1.012,
          duration: totalSec * 0.17,
          ease: 'power2.out',
        },
        0
      );

      // Phase 2 (200–600ms): Expanding liquid distortion & glass wave bends page
      tl.to(
        stateObj,
        {
          intensity: 1.08,
          dispScale: 74,
          freqX: 0.016,
          freqY: 0.028,
          blurPx: 5.5,
          pageOpacity: 0.72,
          pageScale: 1.018,
          duration: totalSec * 0.31,
          ease: 'sine.inOut',
        },
        totalSec * 0.17
      );

      // Peak glass crest: instantaneously swap underlying route/scroll target
      tl.call(
        () => {
          if (!swapped) {
            swapped = true;
            onSwap();
          }
        },
        [],
        totalSec * 0.44
      );

      // Phase 3 (600–900ms): New page emerges behind the sweeping curved glass wave
      tl.to(
        stateObj,
        {
          intensity: 0.62,
          dispScale: 28,
          freqX: 0.009,
          freqY: 0.016,
          blurPx: 2.2,
          pageOpacity: 1,
          pageScale: 1.008,
          duration: totalSec * 0.27,
          ease: 'power2.out',
        },
        totalSec * 0.48
      );

      // Phase 4 (900–1200ms): Distortion settles smoothly to razor clarity
      tl.to(
        stateObj,
        {
          intensity: 0,
          dispScale: 0,
          freqX: 0.006,
          freqY: 0.008,
          blurPx: 0,
          pageScale: 1,
          duration: totalSec * 0.25,
          ease: 'power3.out',
        },
        totalSec * 0.75
      );
    },
    [clearFrame, durationMs, renderWebGLFrame]
  );

  const registerSurface = useCallback((node: HTMLDivElement | null) => {
    surfaceRef.current = node;
  }, []);

  const contextValue = useMemo(
    () => ({ triggerTransition, isTransitioning, registerSurface }),
    [triggerTransition, isTransitioning, registerSurface]
  );

  return (
    <GlassTransitionContext.Provider value={contextValue}>
      {children}

      {/* Global GPU-Accelerated WebGL Liquid Glass Shader Canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[140] h-full w-full"
      />

      {/* Lightweight CSS fallback liquid glass lens (activated only when WebGL is absent) */}
      <div
        ref={fallbackRef}
        aria-hidden="true"
        style={{ opacity: 0, backdropFilter: 'blur(12px) saturate(145%)' }}
        className="pointer-events-none fixed inset-0 z-[139] transition-opacity duration-150"
      />

      {/* Minimal frosted destination whisper inside the glass wave crest */}
      {transitionLabel && (
        <div
          ref={labelRef}
          aria-hidden="true"
          style={{ opacity: 0 }}
          className="pointer-events-none fixed top-1/2 left-1/2 z-[145] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/45 bg-[#073B25]/28 px-6 py-2.5 text-center text-sm font-semibold tracking-[0.04em] text-[#F8F6ED] shadow-[0_18px_46px_-16px_rgba(7,59,37,0.45),inset_0_1px_0_rgba(255,255,255,0.5)] backdrop-blur-xl"
        >
          {transitionLabel}
        </div>
      )}
    </GlassTransitionContext.Provider>
  );
};
