import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { AUDITORIUM_DIMENSIONS } from '../../data/theatreLayout';

function createCurvedScreenGeometry(width, height, sagitta, segX = 40, segY = 8) {
  const geom = new THREE.PlaneGeometry(width, height, segX, segY);
  const pos = geom.attributes.position;
  const halfW = width / 2;

  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const norm = x / halfW;
    const zOffset = sagitta * (norm * norm);
    pos.setZ(i, zOffset);
  }

  geom.computeVertexNormals();
  return geom;
}

export function useMovieScreenTexture(movie) {
  const textureRef = useRef(null);
  const canvasRef = useRef(null);

  const theme = movie?.screenVisualTheme || {
    primary: '#C5A46D',
    secondary: '#3E74B8',
    accent: '#702D3B',
    sceneLabel: 'FEATURE PRESENTATION • 4K LASER 3D',
  };

  if (!canvasRef.current && typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 440;
    canvasRef.current = canvas;
  }

  const texture = useMemo(() => {
    if (!canvasRef.current) return null;
    const tex = new THREE.CanvasTexture(canvasRef.current);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    textureRef.current = tex;
    return tex;
  }, []);

  useEffect(() => {
    return () => {
      if (textureRef.current) {
        textureRef.current.dispose();
      }
    };
  }, []);

  useFrame(({ clock }) => {
    const canvas = canvasRef.current;
    const tex = textureRef.current;
    if (!canvas || !tex) return;

    const ctx = canvas.getContext('2d');
    const t = clock.getElapsedTime();
    const w = canvas.width;
    const h = canvas.height;

    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#0d1018');
    bg.addColorStop(0.5, '#191a22');
    bg.addColorStop(1, '#120f14');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const cx = w * (0.5 + 0.14 * Math.sin(t * 0.28));
    const cy = h * (0.48 + 0.06 * Math.cos(t * 0.35));
    const glow = ctx.createRadialGradient(cx, cy, 24, cx, cy, w * 0.56);
    glow.addColorStop(0, `${theme.primary}55`);
    glow.addColorStop(0.45, `${theme.secondary}33`);
    glow.addColorStop(1, 'rgba(12, 13, 18, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    for (let i = 0; i < 5; i += 1) {
      const yLine = h * (0.24 + i * 0.14) + Math.sin(t * 0.6 + i) * 6;
      const lineGrad = ctx.createLinearGradient(80, yLine, w - 80, yLine);
      lineGrad.addColorStop(0, 'rgba(245, 240, 232, 0)');
      lineGrad.addColorStop(0.5, i % 2 === 0 ? `${theme.primary}40` : `${theme.accent}35`);
      lineGrad.addColorStop(1, 'rgba(245, 240, 232, 0)');
      ctx.strokeStyle = lineGrad;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(80, yLine);
      ctx.lineTo(w - 80, yLine);
      ctx.stroke();
    }
    ctx.restore();

    ctx.strokeStyle = 'rgba(197, 164, 109, 0.25)';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, w - 48, h - 48);

    const tick = 22;
    ctx.strokeStyle = 'rgba(245, 240, 232, 0.45)';
    ctx.lineWidth = 2.5;
    [
      [34, 34, 1, 1],
      [w - 34, 34, -1, 1],
      [34, h - 34, 1, -1],
      [w - 34, h - 34, -1, -1],
    ].forEach(([px, py, dx, dy]) => {
      ctx.beginPath();
      ctx.moveTo(px + dx * tick, py);
      ctx.lineTo(px, py);
      ctx.lineTo(px, py + dy * tick);
      ctx.stroke();
    });

    for (let p = 0; p < 18; p += 1) {
      const px = ((p * 97 + t * (12 + (p % 5) * 3)) % (w - 120)) + 60;
      const py = ((p * 53 + Math.sin(t * 0.7 + p) * 28) % (h - 100)) + 50;
      ctx.fillStyle = p % 3 === 0 ? 'rgba(197, 164, 109, 0.45)' : 'rgba(245, 240, 232, 0.25)';
      ctx.beginPath();
      ctx.arc(px, py, 1.8 + (p % 2), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(197, 164, 109, 0.9)';
    ctx.font = '600 16px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(theme.sceneLabel.toUpperCase(), w / 2, h * 0.36);

    ctx.fillStyle = '#F5F0E8';
    ctx.font = '600 54px "Cormorant Garamond", Georgia, serif';
    ctx.fillText((movie?.title || 'MOVIE MAGIC 3D').toUpperCase(), w / 2, h * 0.52);

    ctx.fillStyle = 'rgba(245, 240, 232, 0.72)';
    ctx.font = '400 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(
      movie?.tagline || 'Immersive CinemaScope Laser Projection Preview',
      w / 2,
      h * 0.63
    );

    ctx.fillStyle = 'rgba(245, 240, 232, 0.85)';
    ctx.font = '500 17px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(
      '“Every frame calibrated for true architectural perspective.”',
      w / 2,
      h - 46
    );

    ctx.fillStyle = '#09090B';
    ctx.fillRect(0, 0, w, 14);
    ctx.fillRect(0, h - 14, w, 14);

    tex.needsUpdate = true;
  });

  return texture;
}

export default function CinemaScreen({ movie, showScreenLight = true }) {
  const { screen } = AUDITORIUM_DIMENSIONS;
  const screenTexture = useMovieScreenTexture(movie);

  const screenGeometry = useMemo(
    () => createCurvedScreenGeometry(screen.width, screen.height, screen.curveSagitta),
    [screen.width, screen.height, screen.curveSagitta]
  );

  useEffect(() => {
    return () => screenGeometry.dispose();
  }, [screenGeometry]);

  const curtainPleats = useMemo(() => [-1.1, -0.65, -0.2, 0.25, 0.7, 1.15], []);

  return (
    <group position={[0, 0, 0]}>
      <mesh position={[screen.centerX, screen.centerY, screen.centerZ - 0.12]}>
        <boxGeometry args={[screen.width + 0.7, screen.height + 0.5, 0.16]} />
        <meshStandardMaterial color="#0b0b0d" roughness={0.95} metalness={0.05} />
      </mesh>

      <mesh
        geometry={screenGeometry}
        position={[screen.centerX, screen.centerY, screen.centerZ]}
      >
        <meshStandardMaterial
          map={screenTexture}
          emissiveMap={screenTexture}
          emissive="#ffffff"
          emissiveIntensity={0.88}
          roughness={0.42}
          metalness={0.05}
        />
      </mesh>

      <mesh position={[0, screen.topY + 0.22, screen.centerZ + 0.05]}>
        <boxGeometry args={[screen.width + 0.8, 0.06, 0.12]} />
        <meshStandardMaterial color="#8A7148" roughness={0.4} metalness={0.65} />
      </mesh>

      {[-1, 1].map((side) => (
        <group key={side} position={[side * 7.25, 4.15, screen.centerZ + 0.85]}>
          {curtainPleats.map((offset, idx) => (
            <mesh
              key={idx}
              position={[offset * 0.48, 0, Math.sin(idx * 1.4) * 0.08]}
              castShadow
              receiveShadow
            >
              <cylinderGeometry args={[0.16, 0.19, 7.6, 12]} />
              <meshStandardMaterial color="#5B222E" roughness={0.88} metalness={0.04} />
            </mesh>
          ))}
        </group>
      ))}

      <mesh position={[0, 7.65, screen.centerZ + 0.8]}>
        <boxGeometry args={[16.2, 1.1, 0.35]} />
        <meshStandardMaterial color="#4B1B25" roughness={0.9} />
      </mesh>

      <mesh position={[0, 0.28, screen.centerZ + 1.05]} receiveShadow>
        <boxGeometry args={[16.2, 0.56, 2.3]} />
        <meshStandardMaterial color="#18181C" roughness={0.8} metalness={0.1} />
      </mesh>

      <mesh position={[0, 0.57, screen.centerZ + 2.18]}>
        <boxGeometry args={[13.6, 0.03, 0.04]} />
        <meshStandardMaterial color="#C5A46D" emissive="#C5A46D" emissiveIntensity={0.65} />
      </mesh>

      {showScreenLight && (
        <pointLight
          position={[0, screen.centerY, screen.centerZ + 2.6]}
          intensity={9.5}
          distance={16}
          decay={1.8}
          color="#e8dcc8"
        />
      )}
    </group>
  );
}
