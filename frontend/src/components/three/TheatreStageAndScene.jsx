import React from 'react';
import AuditoriumArchitecture from './AuditoriumArchitecture';
import CinemaScreen from './CinemaScreen';
import CinemaChair from './CinemaChair';
import { AUDITORIUM_SEATS } from '../../data/theatreLayout';

export default function TheatreStageAndScene({
  movie,
  bookedSet,
  selectedSet,
  inspectedSeatId,
  comparedSet,
  onSelectSeat,
  interactive = true,
  showLabels = true,
  showTooltip = true,
}) {
  return (
    <group>
      <ambientLight intensity={0.42} color="#e5dcd0" />
      <hemisphereLight args={['#f5e6ca', '#1a1417', 0.48]} />
      <directionalLight
        position={[3.5, 8.8, 6.5]}
        intensity={0.85}
        color="#f7ebd8"
        castShadow={interactive}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={1}
        shadow-camera-far={28}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={9}
        shadow-camera-bottom={-9}
      />
      <pointLight position={[0, 7.2, 10.2]} intensity={2.2} distance={22} color="#d6b481" />

      <AuditoriumArchitecture showLabels={showLabels} />
      <CinemaScreen movie={movie} showScreenLight={true} />

      <group>
        {AUDITORIUM_SEATS.map((seat) => {
          const isBooked = bookedSet.has(seat.id);
          const isSelected = selectedSet.has(seat.id);
          const status = isBooked ? 'booked' : isSelected ? 'selected' : 'available';

          return (
            <CinemaChair
              key={seat.id}
              seat={seat}
              status={status}
              isInspected={inspectedSeatId === seat.id}
              isCompared={comparedSet?.has(seat.id)}
              onSelectSeat={onSelectSeat}
              interactive={interactive}
              showTooltip={showTooltip}
            />
          );
        })}
      </group>
    </group>
  );
}
