"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef } from "react";
import * as THREE from "three";

import { modules } from "../landing-data";
import { useLanding } from "./landing-provider";

const PAGE_WIDTH = 2;
const PAGE_HEIGHT = 2.7;
const SEGMENTS = 28;
const PARTICLES = 130;
const FLIP_SECONDS = 2.4;
const FLIP_EVERY = 6.5;
const NODE_COLORS = ["--primary-solid", "--accent-2", "--info", "--warning"];

const VERTEX_SHADER = `
  attribute float aAlpha;
  attribute float aSize;
  uniform float uPixel;
  varying float vAlpha;
  void main() {
    vAlpha = aAlpha;
    vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uPixel / -viewPosition.z;
    gl_Position = projectionMatrix * viewPosition;
  }
`;

const FRAGMENT_SHADER = `
  uniform vec3 uColor;
  varying float vAlpha;
  void main() {
    float edge = 1.0 - smoothstep(0.32, 0.5, length(gl_PointCoord - 0.5));
    gl_FragColor = vec4(uColor, edge * vAlpha);
    #include <colorspace_fragment>
  }
`;

/** The arch of an open page, from the spine (0) to the outer edge (1). */
function arch(distance: number) {
  const clamped = THREE.MathUtils.clamp(distance, 0, 1); // Plane vertices can land just outside 0 to 1.
  return 0.3 * Math.sin(Math.PI * Math.pow(clamped, 0.62)) - 0.05 * clamped;
}

function createPage(side: 1 | -1, drop = 0, grow = 0) {
  const width = PAGE_WIDTH + grow;
  const geometry = new THREE.PlaneGeometry(width, PAGE_HEIGHT + grow / 2, SEGMENTS, 1);
  const position = geometry.attributes.position;

  for (let index = 0; index < position.count; index += 1) {
    const along = (position.getX(index) + width / 2) / width;
    const distance = side === 1 ? along : 1 - along;
    position.setX(index, side * distance * width);
    position.setZ(index, arch(distance) - drop);
  }

  geometry.computeVertexNormals();
  return geometry;
}

/** Bends the turning page around the spine. `progress` runs from right to left. */
function bendFlippingPage(geometry: THREE.BufferGeometry, progress: number) {
  const position = geometry.attributes.position;
  const eased = progress * progress * (3 - 2 * progress);
  const angle = Math.PI * eased;
  const bend = Math.sin(Math.PI * progress) * 0.85;
  const rest = Math.abs(Math.cos(angle));
  const step = PAGE_WIDTH / SEGMENTS;
  let x = 0;
  let z = 0;

  for (let column = 0; column <= SEGMENTS; column += 1) {
    const along = column / SEGMENTS;
    const pageAngle = THREE.MathUtils.clamp(angle - bend * along, 0, Math.PI);
    if (column > 0) {
      x += step * Math.cos(pageAngle);
      z += step * Math.sin(pageAngle);
    }
    const height = z + arch(along) * rest + 0.012;
    position.setXYZ(column, x, PAGE_HEIGHT / 2, height);
    position.setXYZ(column + SEGMENTS + 1, x, -PAGE_HEIGHT / 2, height);
  }

  position.needsUpdate = true;
  geometry.computeVertexNormals();
}

/** Canvas 2D resolves any CSS colour, including oklch, to sRGB for Three.js. */
function createColorReader() {
  const probe = document.createElement("span");
  probe.style.display = "none";
  document.body.appendChild(probe);

  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  const context = canvas.getContext("2d", { willReadFrequently: true })!;

  return {
    css(name: string) {
      probe.style.color = `var(${name})`;
      return getComputedStyle(probe).color;
    },
    three(name: string) {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = this.css(name);
      context.fillRect(0, 0, 1, 1);
      const [red, green, blue] = context.getImageData(0, 0, 1, 1).data;
      return new THREE.Color().setRGB(red / 255, green / 255, blue / 255, THREE.SRGBColorSpace);
    },
    dispose() {
      probe.remove();
    },
  };
}

type ColorReader = ReturnType<typeof createColorReader>;

function drawLines(context: CanvasRenderingContext2D, x: number, y: number, widths: number[], color: string, gap = 34) {
  context.fillStyle = color;
  widths.forEach((width, index) => {
    context.beginPath();
    context.roundRect(x, y + index * gap, width, 11, 6);
    context.fill();
  });
}

function drawLeftPage(context: CanvasRenderingContext2D, colors: ColorReader) {
  const { width, height } = context.canvas;
  context.fillStyle = colors.css("--surface");
  context.fillRect(0, 0, width, height);

  context.fillStyle = colors.css("--primary-solid");
  context.beginPath();
  context.roundRect(64, 70, 190, 24, 12);
  context.fill();
  drawLines(context, 64, 130, [370, 330, 390, 250], colors.css("--line-strong"));

  context.fillStyle = colors.css("--surface-3");
  context.beginPath();
  context.roundRect(64, 300, 384, 190, 18);
  context.fill();
  drawLines(context, 92, 330, [130, 220, 170], colors.css("--primary-solid"), 34);
  drawLines(context, 124, 432, [190], colors.css("--accent-2"));

  drawLines(context, 64, 530, [380, 310], colors.css("--line-strong"));
}

function drawRightPage(context: CanvasRenderingContext2D, colors: ColorReader) {
  const { width, height } = context.canvas;
  context.fillStyle = colors.css("--surface");
  context.fillRect(0, 0, width, height);

  drawLines(context, 64, 78, [300, 370, 340], colors.css("--line-strong"));

  // A small learning curve
  const baseline = 430;
  const bars = [62, 104, 88, 148, 176, 214];
  bars.forEach((bar, index) => {
    context.fillStyle = colors.css(index === bars.length - 1 ? "--primary-solid" : "--primary-soft-line");
    context.beginPath();
    context.roundRect(70 + index * 62, baseline - bar, 42, bar, 8);
    context.fill();
  });

  drawLines(context, 64, 480, [390, 350, 240], colors.css("--line-strong"));
}

export function HeroScene() {
  const { goToModule, ready } = useLanding();
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const hoveredNode = useRef<number | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, canvas, powerPreference: "low-power" });
    } catch {
      return; // No WebGL: the hero copy still stands on its own.
    }

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const colors = createColorReader();
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
    const world = new THREE.Group();
    const book = new THREE.Group();
    scene.add(world);
    world.add(book);
    book.rotation.x = -1;
    book.rotation.z = 0.08;
    book.position.y = -0.55;

    const hemisphere = new THREE.HemisphereLight(0xffffff, 0xffffff, 1.6);
    const sun = new THREE.DirectionalLight(0xffffff, 1.5);
    sun.position.set(-3, 5, 6);
    scene.add(hemisphere, sun);

    // Page artwork is drawn from the design tokens, so it follows the theme.
    const makeTexture = () => {
      const surface = document.createElement("canvas");
      surface.width = 512;
      surface.height = 692;
      const texture = new THREE.CanvasTexture(surface);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 4;
      return { context: surface.getContext("2d")!, texture };
    };
    const leftArt = makeTexture();
    const rightArt = makeTexture();
    const mirroredLeft = leftArt.texture.clone();
    mirroredLeft.repeat.x = -1;
    mirroredLeft.offset.x = 1;
    mirroredLeft.wrapS = THREE.RepeatWrapping;

    const leftMaterial = new THREE.MeshStandardMaterial({ map: leftArt.texture, roughness: 0.9 });
    const rightMaterial = new THREE.MeshStandardMaterial({ map: rightArt.texture, roughness: 0.9 });
    const turnFront = new THREE.MeshStandardMaterial({ map: rightArt.texture, roughness: 0.9, side: THREE.FrontSide });
    const turnBack = new THREE.MeshStandardMaterial({ map: mirroredLeft, roughness: 0.9, side: THREE.BackSide });
    const edgeMaterial = new THREE.MeshStandardMaterial({ roughness: 1 });
    const coverMaterial = new THREE.MeshStandardMaterial({ roughness: 0.65 });

    book.add(new THREE.Mesh(createPage(-1), leftMaterial), new THREE.Mesh(createPage(1), rightMaterial));
    for (let layer = 1; layer <= 4; layer += 1) {
      const grow = layer * 0.012;
      book.add(
        new THREE.Mesh(createPage(-1, layer * 0.032, grow), edgeMaterial),
        new THREE.Mesh(createPage(1, layer * 0.032, grow), edgeMaterial),
      );
    }

    const cover = new THREE.Mesh(new THREE.BoxGeometry(PAGE_WIDTH * 2 + 0.3, PAGE_HEIGHT + 0.22, 0.05), coverMaterial);
    cover.position.z = -0.2;
    book.add(cover);

    const turningGeometry = new THREE.PlaneGeometry(PAGE_WIDTH, PAGE_HEIGHT, SEGMENTS, 1);
    const turningFront = new THREE.Mesh(turningGeometry, turnFront);
    const turningBack = new THREE.Mesh(turningGeometry, turnBack);
    turningFront.frustumCulled = false;
    turningBack.frustumCulled = false;
    book.add(turningFront, turningBack);

    // Ideas rising out of the book
    const particlePositions = new Float32Array(PARTICLES * 3);
    const particleAlpha = new Float32Array(PARTICLES);
    const particleSize = new Float32Array(PARTICLES);
    const seeds = Array.from({ length: PARTICLES }, () => ({
      phase: Math.random(),
      angle: Math.random() * Math.PI * 2,
      spin: 0.12 + Math.random() * 0.22,
      speed: 0.035 + Math.random() * 0.05,
      spread: 0.6 + Math.random() * 0.7,
    }));
    seeds.forEach((_, index) => {
      particleSize[index] = 7 + Math.random() * 13;
    });

    const particleGeometry = new THREE.BufferGeometry();
    particleGeometry.setAttribute("position", new THREE.BufferAttribute(particlePositions, 3));
    particleGeometry.setAttribute("aAlpha", new THREE.BufferAttribute(particleAlpha, 1));
    particleGeometry.setAttribute("aSize", new THREE.BufferAttribute(particleSize, 1));
    const particleMaterial = new THREE.ShaderMaterial({
      depthWrite: false,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      uniforms: { uColor: { value: new THREE.Color() }, uPixel: { value: 1 } },
      vertexShader: VERTEX_SHADER,
    });
    const particles = new THREE.Points(particleGeometry, particleMaterial);
    particles.frustumCulled = false;
    world.add(particles);

    // One node for each module, tied back to the book
    const nodeGeometry = new THREE.IcosahedronGeometry(0.11, 2);
    const nodes = modules.map((_, index) => {
      const mesh = new THREE.Mesh(nodeGeometry, new THREE.MeshBasicMaterial());
      const halo = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.2, 2),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.2, depthWrite: false }),
      );
      mesh.add(halo);
      world.add(mesh);
      return { mesh, halo, base: (index / modules.length) * Math.PI * 2 + 0.5 };
    });

    const linkPositions = new Float32Array(nodes.length * 6);
    const linkGeometry = new THREE.BufferGeometry();
    linkGeometry.setAttribute("position", new THREE.BufferAttribute(linkPositions, 3));
    const linkMaterial = new THREE.LineBasicMaterial({ transparent: true, opacity: 0.32 });
    const links = new THREE.LineSegments(linkGeometry, linkMaterial);
    links.frustumCulled = false;
    world.add(links);

    const applyColors = () => {
      drawLeftPage(leftArt.context, colors);
      drawRightPage(rightArt.context, colors);
      leftArt.texture.needsUpdate = true;
      rightArt.texture.needsUpdate = true;
      mirroredLeft.needsUpdate = true;
      edgeMaterial.color = colors.three("--line");
      coverMaterial.color = colors.three("--deep");
      particleMaterial.uniforms.uColor.value = colors.three("--primary-solid");
      linkMaterial.color = colors.three("--primary-solid");
      nodes.forEach(({ mesh, halo }, index) => {
        const color = colors.three(NODE_COLORS[index]);
        (mesh.material as THREE.MeshBasicMaterial).color = color;
        (halo.material as THREE.MeshBasicMaterial).color = color;
      });
    };
    applyColors();

    let width = 1;
    let height = 1;
    const projected = new THREE.Vector3();
    const pointer = { x: 0, y: 0, currentX: 0, currentY: 0 };
    let scrollProgress = 0;
    let smoothScroll = 0;
    let orbit = 0;
    let orbitSpeed = 0.14;
    let elapsed = 0;
    let previous = performance.now();

    const updateScene = (delta: number) => {
      elapsed += delta;

      pointer.currentX += (pointer.x - pointer.currentX) * 0.05;
      pointer.currentY += (pointer.y - pointer.currentY) * 0.05;
      smoothScroll += (scrollProgress - smoothScroll) * 0.08;
      world.rotation.y = pointer.currentX * 0.24 + smoothScroll * 0.7;
      world.rotation.x = pointer.currentY * 0.1 + smoothScroll * 0.12;
      world.position.y = smoothScroll * 0.9;
      book.position.y = -0.55 + Math.sin(elapsed * 0.7) * 0.04;

      // Page turn
      const cycle = elapsed % FLIP_EVERY;
      const turning = cycle < FLIP_SECONDS;
      turningFront.visible = turning;
      turningBack.visible = turning;
      if (turning) bendFlippingPage(turningGeometry, cycle / FLIP_SECONDS);

      // Particles
      seeds.forEach((seed, index) => {
        seed.phase = (seed.phase + seed.speed * delta) % 1;
        const radius = (0.15 + seed.phase * seed.phase * 2.3) * seed.spread;
        const angle = seed.angle + elapsed * seed.spin;
        particlePositions[index * 3] = Math.cos(angle) * radius;
        particlePositions[index * 3 + 1] = -0.45 + seed.phase * 3.3;
        particlePositions[index * 3 + 2] = Math.sin(angle) * radius * 0.7;
        particleAlpha[index] = Math.sin(Math.PI * seed.phase) * 0.8;
      });
      particleGeometry.attributes.position.needsUpdate = true;
      particleGeometry.attributes.aAlpha.needsUpdate = true;

      // Module nodes slow down while a label is being pointed at
      orbitSpeed += ((hoveredNode.current === null ? 0.14 : 0.02) - orbitSpeed) * 0.06;
      orbit += orbitSpeed * delta;
      world.updateMatrixWorld();

      nodes.forEach(({ mesh, halo, base }, index) => {
        const angle = base + orbit;
        const depth = Math.sin(angle);
        // The tilted orbit keeps nodes on opposite sides of the book from overlapping.
        mesh.position.set(Math.cos(angle) * 2.6, 1.05 - depth * 0.62 + Math.sin(elapsed * 0.5 + index) * 0.07, depth * 1.55);
        const active = hoveredNode.current === index;
        halo.scale.setScalar(active ? 1.7 : 1 + Math.sin(elapsed * 1.6 + index) * 0.12);

        linkPositions.set([0, -0.2, 0, mesh.position.x, mesh.position.y, mesh.position.z], index * 6);

        const label = labelRefs.current[index];
        if (!label) return;
        projected.copy(mesh.position).applyMatrix4(world.matrixWorld).project(camera);
        const x = ((projected.x + 1) / 2) * width;
        const y = ((1 - projected.y) / 2) * height;
        const scale = 0.88 + (depth + 1) * 0.08;
        label.style.transform = `translate(${x}px, ${y - 30}px) translate(-50%, -50%) scale(${scale})`;
        label.style.opacity = String(active ? 1 : 0.62 + (depth + 1) * 0.19);
        label.style.zIndex = String(depth > 0 ? 2 : 1);
      });
      linkGeometry.attributes.position.needsUpdate = true;
    };

    const render = () => renderer.render(scene, camera);

    const resize = () => {
      width = container.clientWidth;
      height = container.clientHeight;
      const pixelRatio = Math.min(window.devicePixelRatio, 1.75);
      const aspect = width / height;
      renderer.setPixelRatio(pixelRatio);
      renderer.setSize(width, height, false);
      particleMaterial.uniforms.uPixel.value = pixelRatio * (height / 115);
      camera.aspect = aspect;
      camera.position.set(0, 1.1, 9.4 * Math.max(1, 1.05 / aspect));
      camera.lookAt(0, 0.3, 0);
      camera.updateProjectionMatrix();
      updateScene(0);
      render();
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);
    resize();

    let frame = 0;
    let visible = true;

    const loop = (now: number) => {
      frame = 0;
      const delta = Math.min((now - previous) / 1000, 0.05);
      previous = now;
      updateScene(delta);
      render();
      if (visible && !document.hidden) frame = requestAnimationFrame(loop);
    };

    const resume = () => {
      if (reduced || frame || !visible || document.hidden) return;
      previous = performance.now();
      frame = requestAnimationFrame(loop);
    };

    // Stop drawing while the hero is off screen, so later sections stay light.
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      resume();
    });
    intersection.observe(container);
    document.addEventListener("visibilitychange", resume);

    const handlePointer = (event: PointerEvent) => {
      pointer.x = event.clientX / window.innerWidth - 0.5;
      pointer.y = event.clientY / window.innerHeight - 0.5;
    };
    window.addEventListener("pointermove", handlePointer, { passive: true });

    const scrollTrigger = ScrollTrigger.create({
      trigger: container,
      start: "top top",
      end: "bottom top",
      onUpdate: (self) => {
        scrollProgress = self.progress;
      },
    });

    // Theme changes arrive as a class or inline style change on <html>.
    const themeObserver = new MutationObserver(() => {
      applyColors();
      render();
    });
    themeObserver.observe(document.documentElement, { attributeFilter: ["class", "style"], attributes: true });

    const context = gsap.context(() => {
      gsap.fromTo(canvas, { opacity: 0 }, { opacity: 1, duration: 0.9, ease: "power2.out" });
    });

    resume();

    return () => {
      cancelAnimationFrame(frame);
      context.revert();
      themeObserver.disconnect();
      scrollTrigger.kill();
      resizeObserver.disconnect();
      intersection.disconnect();
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("pointermove", handlePointer);
      colors.dispose();
      scene.traverse((object) => {
        const mesh = object as THREE.Mesh;
        mesh.geometry?.dispose();
        const materials = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
        materials.forEach((material) => material.dispose());
      });
      leftArt.texture.dispose();
      rightArt.texture.dispose();
      mirroredLeft.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div className="absolute inset-0" ref={containerRef}>
      <canvas aria-hidden="true" className="block size-full opacity-0" ref={canvasRef} />
      <div className={ready ? "opacity-100 transition-opacity delay-500 duration-700" : "opacity-0"}>
        {modules.map(({ id, label, icon: Icon }, index) => (
          <button
            className="absolute top-0 left-0 flex items-center gap-1.5 rounded-full border border-(--line) bg-(--surface-glass) py-1.5 pr-3 pl-2 text-xs font-bold whitespace-nowrap text-(--text) opacity-0 shadow-(--shadow-md) backdrop-blur-md will-change-transform hover:border-(--primary-solid) focus-visible:outline-2 focus-visible:outline-(--primary-solid) sm:text-[13px]"
            key={id}
            onBlur={() => (hoveredNode.current = null)}
            onClick={() => goToModule(id)}
            onFocus={() => (hoveredNode.current = index)}
            onPointerEnter={() => (hoveredNode.current = index)}
            onPointerLeave={() => (hoveredNode.current = null)}
            ref={(element) => {
              labelRefs.current[index] = element;
            }}
            type="button"
          >
            <span className="grid size-5.5 place-items-center rounded-full bg-(--primary-soft) text-(--on-primary-soft)">
              <Icon size={13} />
            </span>
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
