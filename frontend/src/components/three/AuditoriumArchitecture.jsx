import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { AUDITORIUM_DIMENSIONS, ROW_DEFINITIONS } from '../../data/theatreLayout';

function RowFloorBadge({ rowLetter, position }) {
  const texture = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#1d1417';
    ctx.fillRect(0, 0, 64, 64);
    ctx.strokeStyle = '#C5A46D';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, 56, 56);
    ctx.fillStyle = '#C5A46D';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(rowLetter, 32, 34);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [rowLetter]);

  useEffect(() => {
    return () => {
      if (texture) texture.dispose();
    };
  }, [texture]);

  if (!texture) return null;

  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[0.26, 0.26]} />
      <meshStandardMaterial
        map={texture}
        emissiveMap={texture}
        emissive="#C5A46D"
        emissiveIntensity={0.35}
        roughness={0.7}
      />
    </mesh>
  );
}

function useCinemaCarpetTexture() {
  const texture = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#29171D';
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = 'rgba(197, 164, 109, 0.08)';
    ctx.lineWidth = 1.5;
    for (let y = -32; y < 288; y += 32) {
      for (let x = -32; x < 288; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x + 16, y);
        ctx.lineTo(x + 32, y + 16);
        ctx.lineTo(x + 16, y + 32);
        ctx.lineTo(x, y + 16);
        ctx.closePath();
        ctx.stroke();
      }
    }

    for (let i = 0; i < 1600; i += 1) {
      const gx = (i * 73) % 256;
      const gy = (i * 139) % 256;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.14)' : 'rgba(112, 45, 59, 0.14)';
      ctx.fillRect(gx, gy, 2, 2);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(6, 10);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  useEffect(() => {
    return () => {
      if (texture) texture.dispose();
    };
  }, [texture]);

  return texture;
}

export default function AuditoriumArchitecture({ showLabels = true }) {
  const carpetTexture = useCinemaCarpetTexture();
  const { width, height } = AUDITORIUM_DIMENSIONS;
  const halfW = width / 2;

  const wallRibZ = useMemo(() => {
    const arr = [];
    for (let z = -7.5; z <= 10.5; z += 1.5) arr.push(z);
    return arr;
  }, []);

  const sconceZ = useMemo(() => [-5.2, -1.2, 2.8, 6.8], []);

  return (
    <group>
      <mesh position={[0, -0.02, -7.2]} receiveShadow>
        <boxGeometry args={[width, 0.08, 6.0]} />
        <meshStandardMaterial map={carpetTexture} color="#3A2229" roughness={0.95} />
      </mesh>

      {ROW_DEFINITIONS.map((rowDef, idx) => {
        const nextZ = idx < ROW_DEFINITIONS.length - 1 ? ROW_DEFINITIONS[idx + 1].z : 11.4;
        const prevEdge = rowDef.z - 0.85;
        const backEdge = idx < ROW_DEFINITIONS.length - 1 ? nextZ - 0.85 : 11.8;
        const tierDepth = backEdge - prevEdge;
        const centerZ = (prevEdge + backEdge) / 2;
        const tierHeight = rowDef.tierY + 0.4;

        return (
          <group key={rowDef.row}>
            <mesh position={[0, rowDef.tierY - tierHeight / 2, centerZ]} receiveShadow>
              <boxGeometry args={[width, tierHeight, tierDepth]} />
              <meshStandardMaterial map={carpetTexture} color="#3B2129" roughness={0.94} />
            </mesh>

            <mesh position={[0, rowDef.tierY + 0.008, centerZ]} receiveShadow>
              <boxGeometry args={[1.28, 0.016, tierDepth]} />
              <meshStandardMaterial color="#231419" roughness={0.95} />
            </mesh>

            {[-6.95, 6.95].map((aisleX) => (
              <mesh key={aisleX} position={[aisleX, rowDef.tierY + 0.008, centerZ]} receiveShadow>
                <boxGeometry args={[1.3, 0.016, tierDepth]} />
                <meshStandardMaterial color="#231419" roughness={0.95} />
              </mesh>
            ))}

            <mesh position={[0, rowDef.tierY + 0.018, prevEdge + 0.03]}>
              <boxGeometry args={[1.22, 0.018, 0.035]} />
              <meshStandardMaterial color="#C5A46D" emissive="#C5A46D" emissiveIntensity={0.65} />
            </mesh>
            {[-6.95, 6.95].map((aisleX) => (
              <mesh key={aisleX} position={[aisleX, rowDef.tierY + 0.018, prevEdge + 0.03]}>
                <boxGeometry args={[1.18, 0.018, 0.035]} />
                <meshStandardMaterial color="#C5A46D" emissive="#C5A46D" emissiveIntensity={0.5} />
              </mesh>
            ))}

            {showLabels && (
              <>
                <RowFloorBadge
                  rowLetter={rowDef.row}
                  position={[-0.66, rowDef.tierY + 0.02, rowDef.z]}
                />
                <RowFloorBadge
                  rowLetter={rowDef.row}
                  position={[0.66, rowDef.tierY + 0.02, rowDef.z]}
                />
              </>
            )}
          </group>
        );
      })}

      {[-1, 1].map((side) => (
        <group key={side} position={[side * halfW, height / 2, 0.8]}>
          <mesh receiveShadow>
            <boxGeometry args={[0.25, height, 23.2]} />
            <meshStandardMaterial color="#18191D" roughness={0.9} />
          </mesh>

          <mesh position={[-side * 0.14, -2.1, 0]}>
            <boxGeometry args={[0.06, 4.4, 22.4]} />
            <meshStandardMaterial color="#451C25" roughness={0.92} />
          </mesh>

          {wallRibZ.map((rz) => (
            <mesh key={rz} position={[-side * 0.2, 0.1, rz - 0.8]}>
              <boxGeometry args={[0.16, height - 0.6, 0.24]} />
              <meshStandardMaterial color="#23242A" roughness={0.78} />
            </mesh>
          ))}

          {sconceZ.map((sz, i) => (
            <group key={i} position={[-side * 0.24, 0.7 + i * 0.5, sz - 0.8]}>
              <mesh>
                <boxGeometry args={[0.12, 0.56, 0.2]} />
                <meshStandardMaterial color="#B89660" roughness={0.35} metalness={0.75} />
              </mesh>
              <mesh position={[0, 0.29, 0]}>
                <boxGeometry args={[0.1, 0.04, 0.16]} />
                <meshStandardMaterial color="#F5DFB8" emissive="#E5BA73" emissiveIntensity={1.1} />
              </mesh>
              <mesh position={[0, -0.29, 0]}>
                <boxGeometry args={[0.1, 0.04, 0.16]} />
                <meshStandardMaterial color="#F5DFB8" emissive="#E5BA73" emissiveIntensity={0.8} />
              </mesh>
              <pointLight
                position={[-side * 0.45, 0, 0]}
                intensity={1.6}
                distance={6.5}
                decay={2}
                color="#f4cfa0"
              />
            </group>
          ))}
        </group>
      ))}

      <mesh position={[0, height / 2, -10.2]}>
        <boxGeometry args={[width + 0.5, height, 0.3]} />
        <meshStandardMaterial color="#111215" roughness={0.95} />
      </mesh>

      <group position={[0, 0, 11.9]}>
        <mesh position={[0, height / 2, 0]}>
          <boxGeometry args={[width + 0.5, height, 0.35]} />
          <meshStandardMaterial color="#16171B" roughness={0.9} />
        </mesh>
        <mesh position={[0, 6.2, -0.18]}>
          <boxGeometry args={[3.4, 1.15, 0.08]} />
          <meshStandardMaterial
            color="#202530"
            emissive="#4a5875"
            emissiveIntensity={0.35}
            roughness={0.18}
            metalness={0.8}
          />
        </mesh>
        <mesh position={[0, 6.2, -0.26]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.14, 0.18, 0.16, 16]} />
          <meshStandardMaterial color="#F5F0E8" emissive="#F5E6CA" emissiveIntensity={1.4} />
        </mesh>
      </group>

      <mesh position={[0, 5.18, 1.1]} rotation={[Math.PI / 2 - 0.095, 0, 0]}>
        <coneGeometry args={[3.8, 21.4, 24, 1, true]} />
        <meshBasicMaterial
          color="#f5e6ca"
          transparent
          opacity={0.022}
          side={THREE.DoubleSide}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      <mesh position={[0, height, 0.8]}>
        <boxGeometry args={[width + 0.5, 0.25, 23.2]} />
        <meshStandardMaterial color="#121316" roughness={0.95} />
      </mesh>

      {[-6, -2, 2, 6].map((cz) => (
        <group key={cz} position={[0, height - 0.18, cz]}>
          <mesh>
            <boxGeometry args={[width - 0.8, 0.16, 0.42]} />
            <meshStandardMaterial color="#1B1C21" roughness={0.88} />
          </mesh>
          {[-4.2, 0, 4.2].map((lx) => (
            <mesh key={lx} position={[lx, -0.09, 0]}>
              <cylinderGeometry args={[0.14, 0.14, 0.03, 12]} />
              <meshStandardMaterial color="#E5C896" emissive="#C5A46D" emissiveIntensity={0.55} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}
