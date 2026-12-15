import { useEffect, useRef } from "react";
import * as THREE from "three";
import { usePortfolio } from "@/src/context/PortfolioContext";

/**
 * Spline-inspired interactive 3D studio sculpture built with Three.js.
 * Renders a satin-metallic cobalt-tinted torus knot + dual precision orbital rings
 * that respond smoothly to cursor tilt and adapt cleanly to Light & Dark modes.
 */
export function SplineHeroStage({ className = "" }: { className?: string }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const { theme } = usePortfolio();

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const isDark = theme === "dark";
    const isMobile = window.matchMedia("(max-width: 639px)").matches;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = isDark ? 1.15 : 1.06;
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.set(0, 0, isMobile ? 6.6 : 7.2);

    // Studio three-point lighting
    const ambient = new THREE.AmbientLight(isDark ? 0xdbeafe : 0xffffff, isDark ? 0.9 : 1.35);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, isDark ? 2.4 : 2.15);
    keyLight.position.set(4.5, 5.5, 5.5);
    scene.add(keyLight);

    const cobaltRim = new THREE.PointLight(0x2563eb, isDark ? 9.5 : 7.0, 18);
    cobaltRim.position.set(-4.2, -2.6, 3.2);
    scene.add(cobaltRim);

    const coolFill = new THREE.PointLight(0x93c5fd, isDark ? 4.5 : 3.5, 16);
    coolFill.position.set(4.2, -3.5, -2.5);
    scene.add(coolFill);

    const rig = new THREE.Group();
    scene.add(rig);

    // Sculptural TorusKnot (Spline satin glass/chrome form)
    const knotGeo = new THREE.TorusKnotGeometry(
      1.58,
      0.37,
      isMobile ? 104 : 160,
      isMobile ? 20 : 28,
      2,
      3
    );
    const knotMat = new THREE.MeshPhysicalMaterial({
      color: isDark ? 0x1e293b : 0xdce4f4,
      emissive: isDark ? 0x1d4ed8 : 0x2563eb,
      emissiveIntensity: isDark ? 0.24 : 0.1,
      metalness: isDark ? 0.72 : 0.46,
      roughness: isDark ? 0.18 : 0.22,
      clearcoat: 1.0,
      clearcoatRoughness: 0.12,
      transparent: true,
      opacity: isDark ? 0.88 : 0.84,
    });
    const knotMesh = new THREE.Mesh(knotGeo, knotMat);
    rig.add(knotMesh);

    // Subtle wireframe cage around knot for technical precision
    const wireGeo = new THREE.TorusGeometry(2.55, 0.016, 14, isMobile ? 72 : 120);
    const wireMat = new THREE.MeshStandardMaterial({
      color: isDark ? 0x60a5fa : 0x2563eb,
      transparent: true,
      opacity: isDark ? 0.44 : 0.38,
      metalness: 0.6,
      roughness: 0.2,
    });
    const ringOuter = new THREE.Mesh(wireGeo, wireMat);
    ringOuter.rotation.x = Math.PI * 0.36;
    ringOuter.rotation.y = Math.PI * 0.18;
    rig.add(ringOuter);

    const ringInnerGeo = new THREE.TorusGeometry(2.15, 0.01, 14, 100);
    const ringInnerMat = new THREE.MeshStandardMaterial({
      color: isDark ? 0xe5e7eb : 0x18181b,
      transparent: true,
      opacity: isDark ? 0.24 : 0.18,
      metalness: 0.5,
      roughness: 0.3,
    });
    const ringInner = new THREE.Mesh(ringInnerGeo, ringInnerMat);
    ringInner.rotation.x = -Math.PI * 0.28;
    ringInner.rotation.z = Math.PI * 0.22;
    rig.add(ringInner);

    // Orbiting specular satellites
    const nodeGeo = new THREE.SphereGeometry(0.065, 16, 16);
    const nodeMat = new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      emissive: 0x2563eb,
      emissiveIntensity: 0.5,
      metalness: 0.4,
      roughness: 0.2,
    });
    const satelliteA = new THREE.Mesh(nodeGeo, nodeMat);
    const satelliteB = new THREE.Mesh(nodeGeo, nodeMat);
    rig.add(satelliteA, satelliteB);

    const resize = () => {
      const rect = host.getBoundingClientRect();
      const w = Math.max(1, rect.width);
      const h = Math.max(1, rect.height);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
    };

    const ro = new ResizeObserver(resize);
    ro.observe(host);
    resize();

    let visible = true;
    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.02 }
    );
    io.observe(host);

    const target = { x: 0, y: 0 };
    const current = { x: 0, y: 0 };

    const onPointerMove = (e: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      target.x = Math.max(-1, Math.min(1, nx));
      target.y = Math.max(-1, Math.min(1, ny));
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });

    let rafId = 0;
    const startTime = performance.now();

    const renderScene = (elapsed: number) => {
      current.x += (target.x - current.x) * 0.05;
      current.y += (target.y - current.y) * 0.05;

      knotMesh.rotation.x = elapsed * 0.18 + current.y * 0.42;
      knotMesh.rotation.y = elapsed * 0.26 + current.x * 0.48;
      knotMesh.position.y = Math.sin(elapsed * 1.1) * 0.14;

      ringOuter.rotation.z = elapsed * 0.16;
      ringOuter.rotation.x = Math.PI * 0.36 + current.y * 0.18;
      ringInner.rotation.z = -elapsed * 0.22;
      ringInner.rotation.y = current.x * 0.22;

      const angleA = elapsed * 0.65;
      satelliteA.position.set(
        Math.cos(angleA) * 2.55,
        Math.sin(angleA) * 1.1,
        Math.sin(angleA) * 1.45
      );
      const angleB = -elapsed * 0.52 + 2.2;
      satelliteB.position.set(
        Math.cos(angleB) * 2.15,
        Math.sin(angleB) * 1.55,
        Math.cos(angleB) * 0.9
      );

      renderer.render(scene, camera);
    };

    if (reducedMotion) {
      renderScene(1.2);
    } else {
      const animate = () => {
        if (visible) {
          renderScene((performance.now() - startTime) / 1000);
        }
        rafId = window.requestAnimationFrame(animate);
      };
      rafId = window.requestAnimationFrame(animate);
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      knotGeo.dispose();
      knotMat.dispose();
      wireGeo.dispose();
      wireMat.dispose();
      ringInnerGeo.dispose();
      ringInnerMat.dispose();
      nodeGeo.dispose();
      nodeMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [theme]);

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className={`pointer-events-none h-full w-full ${className}`}
    />
  );
}
