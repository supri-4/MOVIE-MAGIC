import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import TheatreStageAndScene from './TheatreStageAndScene';
import { AUDITORIUM_DIMENSIONS } from '../../data/theatreLayout';

function SeatVirtualCamera({ seat }) {
  const { camera } = useThree();
  const targetPos = useRef(new THREE.Vector3(0, 2.4, 2.4));
  const lookAtPoint = useRef(
    new THREE.Vector3(
      AUDITORIUM_DIMENSIONS.screen.centerX,
      AUDITORIUM_DIMENSIONS.screen.centerY,
      AUDITORIUM_DIMENSIONS.screen.centerZ
    )
  );

  useEffect(() => {
    if (!seat) return;
    targetPos.current.set(...seat.eyePosition);
    camera.position.copy(targetPos.current);
    camera.lookAt(lookAtPoint.current);
    camera.updateProjectionMatrix();
  }, [seat, camera]);

  useFrame(() => {
    if (!seat) return;
    camera.position.lerp(targetPos.current, 0.35);
    camera.lookAt(lookAtPoint.current);
  });

  return null;
}

export default function SeatPreviewViewport({
  movie,
  seat,
  bookedSet,
  selectedSet,
}) {
  if (!seat) return null;

  return (
    <div className="seat-preview-canvas-wrap">
      <Canvas
        dpr={[1, 1.5]}
        camera={{
          position: seat.eyePosition,
          fov: 52,
          near: 0.1,
          far: 45,
        }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.08 }}
      >
        <color attach="background" args={['#111216']} />
        <SeatVirtualCamera seat={seat} />
        <TheatreStageAndScene
          movie={movie}
          bookedSet={bookedSet}
          selectedSet={selectedSet}
          inspectedSeatId={seat.id}
          comparedSet={null}
          onSelectSeat={null}
          interactive={false}
          showLabels={false}
          showTooltip={false}
        />
      </Canvas>
    </div>
  );
}
