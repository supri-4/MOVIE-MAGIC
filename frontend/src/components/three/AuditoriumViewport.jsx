import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import TheatreStageAndScene from './TheatreStageAndScene';
import { AUDITORIUM_DIMENSIONS } from '../../data/theatreLayout';

export const CAMERA_PRESETS = {
  overview: {
    label: 'Auditorium Overview',
    position: [0, 7.4, 12.2],
    target: [0, 3.0, -3.2],
  },
  stage: {
    label: 'From Stage',
    position: [-5.4, 3.1, -4.4],
    target: [0, 2.7, 2.5],
  },
  side: {
    label: 'Side Tier Profile',
    position: [-7.0, 4.2, 2.8],
    target: [1.0, 2.6, -2.5],
  },
  recliner: {
    label: 'VIP Balcony',
    position: [3.4, 4.4, 10.6],
    target: [0, 3.4, -5.5],
  },
};

function CameraRig({
  viewMode,
  presetKey,
  presetTrigger,
  inspectedSeat,
  headOffset,
}) {
  const { camera } = useThree();
  const controlsRef = useRef();
  const isAnimatingRef = useRef(true);
  const desiredPosRef = useRef(new THREE.Vector3(...CAMERA_PRESETS.overview.position));
  const desiredTargetRef = useRef(new THREE.Vector3(...CAMERA_PRESETS.overview.target));

  useEffect(() => {
    if (viewMode === 'overview') {
      const preset = CAMERA_PRESETS[presetKey] || CAMERA_PRESETS.overview;
      desiredPosRef.current.set(...preset.position);
      desiredTargetRef.current.set(...preset.target);
      isAnimatingRef.current = true;
    }
  }, [viewMode, presetKey, presetTrigger]);

  useEffect(() => {
    if (viewMode === 'seat' && inspectedSeat) {
      const [ex, ey, ez] = inspectedSeat.eyePosition;
      desiredPosRef.current.set(ex, ey, ez);

      const { screen } = AUDITORIUM_DIMENSIONS;
      const baseDir = new THREE.Vector3(
        screen.centerX - ex,
        screen.centerY - ey,
        screen.centerZ - ez
      ).normalize();

      const euler = new THREE.Euler(headOffset.pitch, headOffset.yaw, 0, 'YXZ');
      baseDir.applyEuler(euler);

      desiredTargetRef.current.copy(desiredPosRef.current).addScaledVector(baseDir, 10);
      isAnimatingRef.current = true;
    }
  }, [viewMode, inspectedSeat, headOffset]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;

    if (viewMode === 'seat' && inspectedSeat) {
      camera.position.lerp(desiredPosRef.current, Math.min(1, delta * 5.2));
      camera.lookAt(desiredTargetRef.current);
      if (controls) {
        controls.target.copy(desiredTargetRef.current);
      }
      return;
    }

    if (isAnimatingRef.current) {
      const step = Math.min(1, delta * 4.5);
      camera.position.lerp(desiredPosRef.current, step);
      if (controls) {
        controls.target.lerp(desiredTargetRef.current, step);
        controls.update();
      }
      if (
        camera.position.distanceTo(desiredPosRef.current) < 0.06 &&
        (!controls || controls.target.distanceTo(desiredTargetRef.current) < 0.06)
      ) {
        isAnimatingRef.current = false;
      }
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enabled={viewMode === 'overview'}
      enableDamping
      dampingFactor={0.07}
      enablePan
      enableZoom
      minDistance={2.2}
      maxDistance={21}
      minPolarAngle={0.22}
      maxPolarAngle={Math.PI * 0.49}
      onStart={() => {
        isAnimatingRef.current = false;
      }}
    />
  );
}

export default function AuditoriumViewport({
  movie,
  bookedSet,
  selectedSet,
  inspectedSeat,
  comparedSet,
  onSelectSeat,
  viewMode,
  presetKey,
  presetTrigger,
}) {
  const [headOffset, setHeadOffset] = useState({ yaw: 0, pitch: 0 });
  const dragRef = useRef({ active: false, lastX: 0, lastY: 0 });

  useEffect(() => {
    setHeadOffset({ yaw: 0, pitch: 0 });
  }, [inspectedSeat?.id, viewMode]);

  const handlePointerDown = (e) => {
    if (viewMode !== 'seat') return;
    dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
  };

  const handlePointerMove = (e) => {
    if (viewMode !== 'seat' || !dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;

    setHeadOffset((prev) => ({
      yaw: THREE.MathUtils.clamp(prev.yaw - dx * 0.0032, -0.58, 0.58),
      pitch: THREE.MathUtils.clamp(prev.pitch - dy * 0.0026, -0.34, 0.34),
    }));
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  return (
    <div
      className={`auditorium-canvas-wrap ${viewMode === 'seat' ? 'is-seat-pov' : ''}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
    >
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{
          position: CAMERA_PRESETS.overview.position,
          fov: 50,
          near: 0.1,
          far: 60,
        }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
      >
        <color attach="background" args={['#121317']} />
        <fog attach="fog" args={['#121317', 20, 40]} />

        <CameraRig
          viewMode={viewMode}
          presetKey={presetKey}
          presetTrigger={presetTrigger}
          inspectedSeat={inspectedSeat}
          headOffset={headOffset}
        />

        <TheatreStageAndScene
          movie={movie}
          bookedSet={bookedSet}
          selectedSet={selectedSet}
          inspectedSeatId={inspectedSeat?.id}
          comparedSet={comparedSet}
          onSelectSeat={onSelectSeat}
          interactive={viewMode === 'overview'}
          showLabels={true}
          showTooltip={viewMode === 'overview'}
        />
      </Canvas>
    </div>
  );
}
