import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { IZEM_DRINKS } from '../data/izemDrinks';
import { RIG, VIEW, isMobileViewport } from '../rig/rig';
import { useIzemStore } from '../state/useIzemStore';
import { clamp01, computePourMetrics, damp, lerp } from '../utils/izemLogic';

const _vec3 = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _scale = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _color = new THREE.Color();
const _foamColor = new THREE.Color();
const _deepColor = new THREE.Color();

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function createFoamCanvasTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fbf5e8';
  ctx.fillRect(0, 0, 256, 256);

  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let i = 0; i < 420; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const r = 1.5 + rand() * 6.5;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = rand() > 0.4 ? 'rgba(255,255,255,0.65)' : 'rgba(218,200,165,0.45)';
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function WebGLStage() {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const isSoftwareGl = detectSoftwareGl();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
      premultipliedAlpha: true,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(VIEW.width, VIEW.height);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, VIEW.width / Math.max(1, VIEW.height), 0.1, 100);
    camera.position.set(0, 0.35, 10);

    // Environment reflections for glass & crystal shards
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const ambient = new THREE.AmbientLight(0xffffff, 0.55);
    scene.add(ambient);
    const keyLight = new THREE.DirectionalLight(0xfff4e2, 1.5);
    keyLight.position.set(4, 6, 6);
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(0xdbeafe, 0.9);
    fillLight.position.set(-6, 2, 3);
    scene.add(fillLight);

    // Compute visible world dimensions at z = 0
    const getWorldSizeAtZ0 = () => {
      const dist = camera.position.z;
      const vFov = THREE.MathUtils.degToRad(camera.fov);
      const h = 2 * Math.tan(vFov / 2) * dist;
      const w = h * camera.aspect;
      return { w, h };
    };

    // ---------------------------------------------------------
    // 1. DIVE IN FRONT LIQUID SHADER SHEET + DOF BUBBLES
    // ---------------------------------------------------------
    const diveGeo = new THREE.PlaneGeometry(1, 1, 1, 1);
    const diveUniforms = {
      uDive: { value: 0 },
      uDeep: { value: 0 },
      uTime: { value: 0 },
      uBeerColor: { value: new THREE.Color(IZEM_DRINKS[0].colors.liquid) },
      uFoamColor: { value: new THREE.Color(IZEM_DRINKS[0].colors.foam) },
      uDeepColor: { value: new THREE.Color(IZEM_DRINKS[0].colors.deep) },
    };

    const diveMat = new THREE.ShaderMaterial({
      uniforms: diveUniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uDive;
        uniform float uDeep;
        uniform float uTime;
        uniform vec3 uBeerColor;
        uniform vec3 uFoamColor;
        uniform vec3 uDeepColor;
        varying vec2 vUv;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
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

        void main() {
          if (uDive <= 0.005) discard;
          float y = vUv.y * 2.0 - 1.0;
          float x = vUv.x * 2.0 - 1.0;

          float level = -1.08 + 2.28 * uDive;
          float surface = level
            + 0.014 * sin(6.0 * x + uTime * 1.6)
            + 0.008 * sin(14.0 * x - uTime * 2.1)
            + 0.004 * sin(29.0 * x + uTime * 3.1);

          float foamNoise = noise(vec2(vUv.x * 22.0, vUv.y * 22.0 - uTime * 0.4));
          float foamThickness = 0.065 + 0.03 * foamNoise;

          if (y > surface + foamThickness * 0.65) {
            discard;
          }

          float distToSurface = surface - y;
          if (distToSurface < foamThickness && distToSurface > -foamThickness * 0.65) {
            float cell = noise(vec2(vUv.x * 55.0, (y - surface) * 45.0 + uTime * 0.5));
            float foamMask = smoothstep(-foamThickness * 0.65, 0.0, distToSurface);
            vec3 fCol = mix(uFoamColor * 0.92, vec3(1.0), cell * 0.45);
            gl_FragColor = vec4(fCol, 0.94 * foamMask);
            return;
          }

          float depth = clamp((surface - y) * 0.65, 0.0, 1.0);
          float shafts = pow(max(0.0, sin(vUv.x * 11.0 + vUv.y * 3.5 + uTime * 0.4)), 4.0) * (1.0 - depth) * 0.16;
          vec3 body = mix(uBeerColor * 1.15, uBeerColor * 0.52, depth);
          body += shafts * vec3(1.0, 0.97, 0.85);
          body = mix(body, uDeepColor * 0.45, uDeep * 0.72);
          float alpha = mix(0.28, 0.52, depth) + uDeep * 0.16;
          gl_FragColor = vec4(body, clamp(alpha, 0.0, 0.72));
        }
      `,
    });

    const diveMesh = new THREE.Mesh(diveGeo, diveMat);
    diveMesh.position.set(0, 0.35, 1.4);
    diveMesh.renderOrder = 2;
    scene.add(diveMesh);

    // Rising bubbles for Dive In & Chill
    const bubbleCount = isSoftwareGl || isMobileViewport() ? 120 : 240;
    const bubblePos = new Float32Array(bubbleCount * 3);
    const bubbleSeed = new Float32Array(bubbleCount * 3); // x: speed, y: size, z: phase
    for (let i = 0; i < bubbleCount; i++) {
      bubblePos[i * 3] = (Math.random() - 0.5) * 10;
      bubblePos[i * 3 + 1] = (Math.random() - 0.5) * 7;
      bubblePos[i * 3 + 2] = 0.5 + Math.random() * 1.8;
      bubbleSeed[i * 3] = 0.6 + Math.random() * 1.6;
      bubbleSeed[i * 3 + 1] = 0.5 + Math.random() * 1.5;
      bubbleSeed[i * 3 + 2] = Math.random() * Math.PI * 2;
    }
    const bubbleGeo = new THREE.BufferGeometry();
    bubbleGeo.setAttribute('position', new THREE.BufferAttribute(bubblePos, 3));
    bubbleGeo.setAttribute('aSeed', new THREE.BufferAttribute(bubbleSeed, 3));

    const bubbleUniforms = {
      uOpacity: { value: 0 },
      uSurfaceY: { value: -10 },
      uPixelRatio: { value: renderer.getPixelRatio() },
    };
    const bubbleMat = new THREE.ShaderMaterial({
      uniforms: bubbleUniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `
        attribute vec3 aSeed;
        uniform float uPixelRatio;
        varying float vWorldY;
        varying float vAlpha;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vWorldY = position.y;
          vAlpha = clamp(0.35 + aSeed.y * 0.35, 0.25, 0.85);
          gl_PointSize = (6.0 + aSeed.y * 8.0) * uPixelRatio * (8.0 / max(1.0, -mv.z));
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform float uOpacity;
        uniform float uSurfaceY;
        varying float vWorldY;
        varying float vAlpha;
        void main() {
          if (uOpacity <= 0.01 || vWorldY > uSurfaceY) discard;
          vec2 c = gl_PointCoord - vec2(0.5);
          float r = length(c);
          if (r > 0.5) discard;
          float rim = smoothstep(0.22, 0.48, r);
          float glint = smoothstep(0.18, 0.0, length(c - vec2(-0.15, 0.15)));
          float a = (rim * 0.55 + glint * 0.85 + 0.1) * vAlpha * uOpacity;
          gl_FragColor = vec4(1.0, 0.99, 0.95, a);
        }
      `,
    });
    const bubblesPoints = new THREE.Points(bubbleGeo, bubbleMat);
    bubblesPoints.renderOrder = 4;
    scene.add(bubblesPoints);

    // ---------------------------------------------------------
    // 2. FLAVOUR STORM (INSTANCED BOTANICAL & CRYSTAL SHARDS)
    // ---------------------------------------------------------
    const stormCount = isSoftwareGl || isMobileViewport() ? 28 : 48;
    const shardGeo = new THREE.IcosahedronGeometry(0.14, 0);
    const shardMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.28,
      metalness: 0.22,
    });
    const stormMesh = new THREE.InstancedMesh(shardGeo, shardMat, stormCount);
    stormMesh.frustumCulled = false;
    stormMesh.renderOrder = 3;
    const stormMeta = Array.from({ length: stormCount }, (_, i) => ({
      isOrbit: i < (isMobileViewport() ? 8 : 14),
      angle0: (i / stormCount) * Math.PI * 2 + Math.random() * 0.5,
      radius: i < 14 ? 1.15 + Math.random() * 0.8 : 1.8 + Math.random() * 3.8,
      y0: (Math.random() - 0.5) * 4.2,
      zOffset: (Math.random() - 0.5) * 2.4,
      speed: 0.4 + Math.random() * 0.9,
      rise: 0.35 + Math.random() * 0.75,
      scale: 0.55 + Math.random() * 0.95,
      delay: Math.random() * 0.35,
      paletteSlot: i % 3,
    }));
    scene.add(stormMesh);

    // ---------------------------------------------------------
    // 3. THE PERFECT POUR (LATHE GLASS, BALLISTIC STREAM, LIQUID & FOAM)
    // ---------------------------------------------------------
    const pourGroup = new THREE.Group();
    pourGroup.renderOrder = 5;
    scene.add(pourGroup);

    const glassHeight = 2.05;
    const glassProfile = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.46, 0.0),
      new THREE.Vector2(0.48, 0.14),
      new THREE.Vector2(0.44, 0.55),
      new THREE.Vector2(0.55, 1.45),
      new THREE.Vector2(0.58, 1.98),
      new THREE.Vector2(0.565, 2.04),
      new THREE.Vector2(0.535, 2.04),
      new THREE.Vector2(0.545, 1.96),
      new THREE.Vector2(0.515, 1.45),
      new THREE.Vector2(0.41, 0.55),
      new THREE.Vector2(0.43, 0.18),
      new THREE.Vector2(0.0, 0.14),
    ];
    const glassGeo = new THREE.LatheGeometry(glassProfile, 36);
    const glassMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uOpacity: { value: 0 },
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vViewDir = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform float uOpacity;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          float ndotv = clamp(abs(dot(normalize(vNormal), normalize(vViewDir))), 0.0, 1.0);
          float fresnel = pow(1.0 - ndotv, 2.6);
          float spec = pow(max(0.0, dot(reflect(-vViewDir, vNormal), normalize(vec3(0.5, 0.7, 0.5)))), 18.0);
          float alpha = (0.04 + fresnel * 0.55 + spec * 0.42) * uOpacity;
          vec3 col = vec3(0.94, 0.97, 1.0) * (fresnel * 0.8 + spec * 1.1 + 0.15);
          gl_FragColor = vec4(col * alpha, alpha);
        }
      `,
    });
    const glassMesh = new THREE.Mesh(glassGeo, glassMat);
    glassMesh.renderOrder = 8;
    pourGroup.add(glassMesh);

    // Liquid inside glass
    const liqProfile = [
      new THREE.Vector2(0.0, 0.145),
      new THREE.Vector2(0.425, 0.16),
      new THREE.Vector2(0.405, 0.55),
      new THREE.Vector2(0.51, 1.45),
      new THREE.Vector2(0.54, 1.96),
      new THREE.Vector2(0.0, 1.96),
    ];
    const liqGeo = new THREE.LatheGeometry(liqProfile, 32);
    const liqUniforms = {
      uLiquidY: { value: 0.15 },
      uColor: { value: new THREE.Color(IZEM_DRINKS[0].colors.liquid) },
      uOpacity: { value: 0 },
    };
    const liqMat = new THREE.ShaderMaterial({
      uniforms: liqUniforms,
      transparent: true,
      depthWrite: true,
      side: THREE.DoubleSide,
      vertexShader: `
        varying float vLocalY;
        varying vec3 vNormal;
        void main() {
          vLocalY = position.y;
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uLiquidY;
        uniform vec3 uColor;
        uniform float uOpacity;
        varying float vLocalY;
        varying vec3 vNormal;
        void main() {
          if (vLocalY > uLiquidY || uOpacity <= 0.01) discard;
          float rim = 1.0 - abs(vNormal.z);
          vec3 col = mix(uColor * 0.88, uColor * 1.25, rim * 0.55);
          gl_FragColor = vec4(col, 0.9 * uOpacity);
        }
      `,
    });
    const liqMesh = new THREE.Mesh(liqGeo, liqMat);
    liqMesh.renderOrder = 6;
    pourGroup.add(liqMesh);

    // Creamy foam head inside glass
    const foamTex = createFoamCanvasTexture();
    const foamGeo = new THREE.CylinderGeometry(0.52, 0.49, 1, 32);
    const foamMat = new THREE.MeshStandardMaterial({
      map: foamTex,
      color: 0xffffff,
      roughness: 0.72,
      metalness: 0.02,
      transparent: true,
      opacity: 0,
    });
    const foamMesh = new THREE.Mesh(foamGeo, foamMat);
    foamMesh.renderOrder = 7;
    pourGroup.add(foamMesh);

    // Ballistic pouring stream from tilted real IZEM bottle/can to glass liquid surface
    const streamGeo = new THREE.CylinderGeometry(0.042, 0.024, 1, 20, 48, false);
    const streamUniforms = {
      uLip: { value: new THREE.Vector3(-0.35, 1.35, 0) },
      uHit: { value: new THREE.Vector3(0.0, 0.35, 0) },
      uTime: { value: 0 },
      uFlow: { value: 0 },
      uColor: { value: new THREE.Color(IZEM_DRINKS[0].colors.liquid) },
    };
    const streamMat = new THREE.ShaderMaterial({
      uniforms: streamUniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `
        uniform vec3 uLip;
        uniform vec3 uHit;
        uniform float uTime;
        varying float vU;
        varying vec3 vNormal;
        void main() {
          // position.y is -0.5..0.5 -> convert to u in 0..1 (0 = lip, 1 = hit)
          float u = 0.5 - position.y;
          vU = u;
          vec3 radial = vec3(position.x, 0.0, position.z);
          float neck = pow(1.0 + u * 2.2, -0.35);
          float ripple = 1.0 + 0.14 * sin(u * 26.0 - uTime * 14.0) * u;
          radial *= neck * ripple;

          // Parabolic ballistic arc
          vec3 p0 = uLip;
          vec3 p2 = uHit;
          vec3 p1 = vec3(mix(p0.x, p2.x, 0.42), max(p0.y, p2.y) + 0.05, mix(p0.z, p2.z, 0.5));
          float oneMinusU = 1.0 - u;
          vec3 center = oneMinusU * oneMinusU * p0 + 2.0 * oneMinusU * u * p1 + u * u * p2;

          vec3 pos = center + radial;
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uFlow;
        uniform vec3 uColor;
        varying float vU;
        varying vec3 vNormal;
        void main() {
          if (uFlow <= 0.02) discard;
          float spec = pow(max(0.0, abs(vNormal.x)), 2.5) * 0.45;
          vec3 col = uColor * 1.1 + vec3(1.0, 0.97, 0.9) * spec;
          gl_FragColor = vec4(col, 0.88 * uFlow);
        }
      `,
    });
    const streamMesh = new THREE.Mesh(streamGeo, streamMat);
    streamMesh.frustumCulled = false;
    streamMesh.renderOrder = 7;
    scene.add(streamMesh);

    // ---------------------------------------------------------
    // RENDER & ANIMATION LOOP (WITH SOFTWARE GL PACING & SLEEP)
    // ---------------------------------------------------------
    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let wind = 1;
    let windPhase = 0;
    let lastActiveIdx = -1;

    const onResize = () => {
      if (disposed) return;
      camera.aspect = VIEW.width / Math.max(1, VIEW.height);
      camera.updateProjectionMatrix();
      renderer.setSize(VIEW.width, VIEW.height);
      bubbleUniforms.uPixelRatio.value = renderer.getPixelRatio();
    };
    window.addEventListener('resize', onResize);

    const stepScene = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const t = now / 1000;

      const store = useIzemStore.getState();
      const drink = IZEM_DRINKS[store.activeIndex] ?? IZEM_DRINKS[0];
      if (store.activeIndex !== lastActiveIdx) {
        lastActiveIdx = store.activeIndex;
        _color.set(drink.colors.liquid);
        _foamColor.set(drink.colors.foam);
        _deepColor.set(drink.colors.deep);
        diveUniforms.uBeerColor.value.copy(_color);
        diveUniforms.uFoamColor.value.copy(_foamColor);
        diveUniforms.uDeepColor.value.copy(_deepColor);
        liqUniforms.uColor.value.copy(_color);
        streamUniforms.uColor.value.copy(_color);
        foamMat.color.copy(_foamColor);
      }

      const { w: worldW, h: worldH } = getWorldSizeAtZ0();

      // Sleep WebGL when gate is closed or scrolled past the Range section
      const isSleeping = !store.entered || VIEW.y > RIG.rangeEnd + 0.25 * VIEW.height;
      if (isSleeping) {
        renderer.clear();
        return;
      }

      // 1. Update Dive In shader sheet
      diveMesh.visible = RIG.dive > 0.005;
      if (diveMesh.visible) {
        diveMesh.scale.set(worldW * 1.1, worldH * 1.1, 1);
        diveUniforms.uDive.value = RIG.dive;
        diveUniforms.uDeep.value = RIG.deep;
        diveUniforms.uTime.value = t;
      }

      // 2. Update rising bubbles (Dive In & Chill)
      const bubbleOpacity = Math.max(RIG.dive * 0.9, RIG.bubbles * 0.85, RIG.fizz * 0.8);
      bubblesPoints.visible = bubbleOpacity > 0.01;
      if (bubblesPoints.visible) {
        bubbleUniforms.uOpacity.value = clamp01(bubbleOpacity);
        const surfaceNormalized = -1.08 + 2.28 * RIG.dive;
        bubbleUniforms.uSurfaceY.value =
          RIG.dive > 0.01 ? surfaceNormalized * (worldH * 0.5) + 0.35 : 5;
        const speedBoost = 0.9 + Math.min(3.5, Math.abs(RIG.vel) / 450);
        const posAttr = bubbleGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < bubbleCount; i++) {
          let y = posAttr.getY(i);
          let x = posAttr.getX(i);
          const spd = bubbleSeed[i * 3];
          const phase = bubbleSeed[i * 3 + 2];
          y += spd * speedBoost * dt;
          x += Math.sin(t * 2.2 + phase) * 0.18 * dt;
          if (y > 3.5) {
            y = -3.4;
            x = (Math.random() - 0.5) * worldW;
          }
          posAttr.setXY(i, x, y);
        }
        posAttr.needsUpdate = true;
      }

      // 3. Update Flavour Storm InstancedMesh
      stormMesh.visible = RIG.burst > 0.01;
      if (stormMesh.visible) {
        const targetWind = 1 + Math.min(2.6, Math.abs(RIG.vel) / 650);
        wind = damp(wind, targetWind, targetWind > wind ? 5 : 1.4, dt);
        windPhase += wind * dt;

        const canCenterX = RIG.pose.x * worldW;
        const canCenterY = RIG.pose.y * worldH + 0.35;
        const palColors = [
          new THREE.Color(drink.tastingNotes[0].color),
          new THREE.Color(drink.tastingNotes[1].color),
          new THREE.Color(drink.tastingNotes[2].color),
        ];

        for (let i = 0; i < stormCount; i++) {
          const m = stormMeta[i];
          const appear = clamp01((RIG.burst * 1.4 - m.delay));
          if (m.isOrbit) {
            const ang = m.angle0 + RIG.orbit * m.speed * 1.6 * Math.PI + windPhase * 0.7;
            const r = m.radius * (0.35 + 0.65 * appear);
            _vec3.set(
              canCenterX + Math.cos(ang) * r,
              canCenterY + m.y0 * 0.35,
              Math.sin(ang) * r
            );
          } else {
            const ang = m.angle0 + windPhase * 0.45 * m.speed;
            const r = m.radius * (worldW / 9.0);
            const span = worldH * 1.15;
            const yWrap = ((((m.y0 + windPhase * m.rise) % span) + span) % span) - span * 0.5;
            _vec3.set(
              Math.cos(ang) * r,
              yWrap + 0.35,
              clamp01((Math.sin(ang) + 1) * 0.5) * 2.6 - 1.3 + m.zOffset * 0.4
            );
          }
          _euler.set(t * m.speed + i, t * m.speed * 0.8, i * 0.7);
          _quat.setFromEuler(_euler);
          const sc = m.scale * appear * (m.isOrbit ? 0.85 : 1.05);
          _scale.set(sc, sc, sc);
          _mat4.compose(_vec3, _quat, _scale);
          stormMesh.setMatrixAt(i, _mat4);
          stormMesh.setColorAt(i, palColors[m.paletteSlot]);
        }
        stormMesh.instanceMatrix.needsUpdate = true;
        if (stormMesh.instanceColor) stormMesh.instanceColor.needsUpdate = true;
      }

      // 4. Update The Perfect Pour (3D Glass + Liquid + Foam + Ballistic Stream)
      pourGroup.visible = RIG.glass > 0.01 && RIG.range < 0.75;
      streamMesh.visible = RIG.glass > 0.01 && RIG.pour > 0.05 && RIG.range < 0.75;
      if (pourGroup.visible) {
        const gWorldX = RIG.gx * worldW;
        const gWorldY = lerp(-worldH * 0.55, RIG.gy * worldH + 0.35, RIG.glass);
        const gScale = (RIG.gs * worldH) / glassHeight;
        pourGroup.position.set(gWorldX, gWorldY - (glassHeight * gScale) * 0.5, 0.2);
        pourGroup.scale.setScalar(gScale);

        glassMat.uniforms.uOpacity.value = RIG.glass;

        const { fill, head, flow } = computePourMetrics(RIG.pour);
        const liquidLocalY = 0.16 + (1.76 - 0.16) * fill;
        liqUniforms.uLiquidY.value = liquidLocalY;
        liqUniforms.uOpacity.value = RIG.glass * (fill > 0.01 ? 1 : 0);

        const headH = Math.max(0.001, head * glassHeight);
        foamMesh.visible = head > 0.004;
        foamMesh.scale.set(1, headH, 1);
        foamMesh.position.y = liquidLocalY + headH * 0.5;
        foamMat.opacity = clamp01(head * 14) * RIG.glass;
        foamTex.offset.y = -t * 0.05;

        // Compute world lip of the tilted real IZEM photo (clockwise CSS rotateZ > 0)
        const canX = RIG.pose.x * worldW;
        const canY = RIG.pose.y * worldH + 0.35;
        const canHalfH = (RIG.pose.s * worldH) * 0.43;
        const rz = RIG.pose.rz;
        const lipX = canX + Math.sin(rz) * canHalfH;
        const lipY = canY + Math.cos(rz) * canHalfH;
        const hitX = gWorldX - 0.02;
        const hitY = pourGroup.position.y + liquidLocalY * gScale;

        streamUniforms.uLip.value.set(lipX, lipY, 0.2);
        streamUniforms.uHit.value.set(hitX, hitY, 0.2);
        streamUniforms.uTime.value = t;
        streamUniforms.uFlow.value = flow * RIG.glass;
      }

      renderer.render(scene, camera);
    };

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const poll = () => {
        if (disposed) return;
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      stepScene(performance.now());
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      diveGeo.dispose();
      diveMat.dispose();
      bubbleGeo.dispose();
      bubbleMat.dispose();
      shardGeo.dispose();
      shardMat.dispose();
      glassGeo.dispose();
      glassMat.dispose();
      liqGeo.dispose();
      liqMat.dispose();
      foamGeo.dispose();
      foamMat.dispose();
      foamTex.dispose();
      streamGeo.dispose();
      streamMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      data-testid="webgl-stage"
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-[24]"
    />
  );
}
