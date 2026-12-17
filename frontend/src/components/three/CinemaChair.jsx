import React, { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { SEAT_CATEGORIES } from '../../data/theatreLayout';

const STATUS_COLORS = {
  available: {
    cushion: '#2E8B63',
    accent: '#236C4D',
    indicator: '#47B584',
  },
  selected: {
    cushion: '#3E74B8',
    accent: '#2D5992',
    indicator: '#6CA2EA',
  },
  booked: {
    cushion: '#8F3A42',
    accent: '#6E2B31',
    indicator: '#B4535B',
  },
};

export default function CinemaChair({
  seat,
  status,
  isInspected,
  isCompared,
  onSelectSeat,
  interactive = true,
  showTooltip = true,
}) {
  const groupRef = useRef();
  const ringRef = useRef();
  const [hovered, setHovered] = useState(false);

  const meta = SEAT_CATEGORIES[seat.category];
  const palette = STATUS_COLORS[status] || STATUS_COLORS.available;
  const isRecliner = seat.category === 'Recliner';

  const frameColor = isRecliner ? '#241B1F' : '#1E1F24';
  const armrestColor = isRecliner ? '#4F222C' : '#26272D';

  const targetLift = useMemo(() => {
    if (status === 'selected') return 0.09;
    if (isInspected) return 0.05;
    if (hovered && status !== 'booked') return 0.04;
    return 0;
  }, [status, isInspected, hovered]);

  useFrame((_, delta) => {
    if (groupRef.current) {
      const targetY = seat.position[1] + targetLift;
      groupRef.current.position.y = THREE.MathUtils.lerp(
        groupRef.current.position.y,
        targetY,
        Math.min(1, delta * 10)
      );
    }
    if (ringRef.current) {
      const targetScale = isInspected || status === 'selected' ? 1 : 0.01;
      const cur = ringRef.current.scale.x;
      const next = THREE.MathUtils.lerp(cur, targetScale, Math.min(1, delta * 12));
      ringRef.current.scale.set(next, next, next);
    }
  });

  const handlePointerOver = (e) => {
    if (!interactive) return;
    e.stopPropagation();
    setHovered(true);
    document.body.style.cursor = 'pointer';
  };

  const handlePointerOut = (e) => {
    if (!interactive) return;
    e.stopPropagation();
    setHovered(false);
    document.body.style.cursor = 'auto';
  };

  const handleClick = (e) => {
    if (!interactive) return;
    e.stopPropagation();
    onSelectSeat?.(seat);
  };

  const w = meta.seatWidth;
  const d = meta.seatDepth;
  const backH = meta.backHeight;

  return (
    <group
      ref={groupRef}
      position={[seat.position[0], seat.position[1], seat.position[2]]}
      rotation={[0, seat.yaw, 0]}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
      onClick={handleClick}
    >
      <mesh position={[0, 0.08, 0.04]} castShadow receiveShadow>
        <cylinderGeometry args={[0.12, 0.18, 0.16, 12]} />
        <meshStandardMaterial color="#141518" roughness={0.6} metalness={0.5} />
      </mesh>

      <mesh position={[0, 0.36, -0.04]} castShadow receiveShadow>
        <boxGeometry args={[w * 0.84, 0.14, d * 0.82]} />
        <meshStandardMaterial color={palette.cushion} roughness={0.78} metalness={0.05} />
      </mesh>

      <mesh position={[0, 0.36, -d * 0.42]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.07, 0.07, w * 0.84, 12]} />
        <meshStandardMaterial color={palette.cushion} roughness={0.78} />
      </mesh>

      {isRecliner && (
        <mesh position={[0, 0.25, -d * 0.62]} rotation={[0.42, 0, 0]} castShadow>
          <boxGeometry args={[w * 0.72, 0.09, 0.38]} />
          <meshStandardMaterial color={palette.accent} roughness={0.75} />
        </mesh>
      )}

      <mesh
        position={[0, 0.36 + backH * 0.44, 0.24]}
        rotation={[isRecliner ? -0.24 : -0.14, 0, 0]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[w * 0.84, backH * 0.78, 0.14]} />
        <meshStandardMaterial color={palette.cushion} roughness={0.8} metalness={0.04} />
      </mesh>

      <mesh
        position={[0, 0.34 + backH * 0.42, 0.28]}
        rotation={[isRecliner ? -0.24 : -0.14, 0, 0]}
      >
        <boxGeometry args={[w * 0.9, backH * 0.8, 0.07]} />
        <meshStandardMaterial color={frameColor} roughness={0.7} />
      </mesh>

      <mesh
        position={[0, 0.36 + backH * 0.86, 0.29]}
        rotation={[isRecliner ? -0.16 : -0.08, 0, 0]}
        castShadow
      >
        <boxGeometry args={[w * 0.64, 0.2, 0.14]} />
        <meshStandardMaterial color={palette.accent} roughness={0.75} />
      </mesh>

      {[-1, 1].map((side) => (
        <group key={side} position={[side * (w * 0.46), 0.54, -0.02]}>
          <mesh castShadow>
            <boxGeometry args={[0.09, 0.1, d * 0.72]} />
            <meshStandardMaterial color={armrestColor} roughness={0.68} />
          </mesh>
          <mesh position={[0, 0.055, -d * 0.24]}>
            <cylinderGeometry args={[0.032, 0.032, 0.02, 12]} />
            <meshStandardMaterial color="#9E8254" roughness={0.35} metalness={0.75} />
          </mesh>
        </group>
      ))}

      {(seat.category === 'Premium' || isRecliner) && (
        <mesh position={[0, 0.38 + backH * 0.73, 0.21]} rotation={[-0.14, 0, 0]}>
          <boxGeometry args={[w * 0.6, 0.025, 0.02]} />
          <meshStandardMaterial color="#C5A46D" roughness={0.35} metalness={0.7} />
        </mesh>
      )}

      {status === 'booked' && (
        <group position={[0, 0, 0.04]}>
          <mesh position={[0, 0.78, 0.08]}>
            <capsuleGeometry args={[0.16, 0.24, 6, 12]} />
            <meshStandardMaterial color="#1F2026" roughness={0.9} />
          </mesh>
          <mesh position={[0, 1.13, 0.08]}>
            <sphereGeometry args={[0.105, 14, 14]} />
            <meshStandardMaterial color="#2A282B" roughness={0.85} />
          </mesh>
        </group>
      )}

      <mesh
        ref={ringRef}
        position={[0, 0.018, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[0.01, 0.01, 0.01]}
      >
        <ringGeometry args={[w * 0.56, w * 0.66, 28]} />
        <meshStandardMaterial
          color={status === 'selected' ? '#6CA2EA' : '#C5A46D'}
          emissive={status === 'selected' ? '#3E74B8' : '#C5A46D'}
          emissiveIntensity={0.85}
          side={THREE.DoubleSide}
        />
      </mesh>

      {isCompared && (
        <mesh position={[0, backH + 0.52, 0.16]}>
          <octahedronGeometry args={[0.075, 0]} />
          <meshStandardMaterial color="#C5A46D" emissive="#C5A46D" emissiveIntensity={0.9} />
        </mesh>
      )}

      {interactive && showTooltip && hovered && (
        <Html
          position={[0, backH + 0.65, 0]}
          center
          distanceFactor={12}
          style={{ pointerEvents: 'none' }}
        >
          <div className="seat-3d-tooltip">
            <span className="seat-3d-tooltip-id">{seat.id}</span>
            <span className="seat-3d-tooltip-meta">
              {seat.category} • ₹{seat.price}
            </span>
            <span className={`seat-3d-tooltip-status ${status}`}>
              {status === 'booked' ? 'Booked' : status === 'selected' ? 'Selected' : 'Available'}
            </span>
          </div>
        </Html>
      )}
    </group>
  );
}
