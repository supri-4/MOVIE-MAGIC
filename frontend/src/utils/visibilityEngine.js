import { AUDITORIUM_DIMENSIONS, AUDITORIUM_SEATS } from '../data/theatreLayout';

const RAD_TO_DEG = 180 / Math.PI;

export function analyzeSeatVisibility(seat, bookedSeatIds = new Set()) {
  if (!seat) return null;

  const { screen } = AUDITORIUM_DIMENSIONS;
  const [ex, ey, ez] = seat.eyePosition;

  const dx = screen.centerX - ex;
  const dy = screen.centerY - ey;
  const dz = screen.centerZ - ez;

  const forwardDist = Math.abs(dz);
  const directDistance = Math.sqrt(dx * dx + dy * dy + dz * dz);

  const horizontalOffAxisDeg = Math.abs(Math.atan2(dx, forwardDist) * RAD_TO_DEG);

  const leftEdgeZ = screen.centerZ + screen.curveSagitta;
  const rightEdgeZ = screen.centerZ + screen.curveSagitta;
  const angleToLeft = Math.atan2(-screen.width / 2 - ex, Math.abs(leftEdgeZ - ez));
  const angleToRight = Math.atan2(screen.width / 2 - ex, Math.abs(rightEdgeZ - ez));
  const horizontalFovDeg = Math.abs(angleToRight - angleToLeft) * RAD_TO_DEG;

  const verticalCenterAngleDeg = Math.atan2(screen.centerY - ey, forwardDist) * RAD_TO_DEG;
  const verticalTopAngleDeg = Math.atan2(screen.topY - ey, forwardDist) * RAD_TO_DEG;
  const verticalBottomAngleDeg = Math.atan2(screen.bottomY - ey, forwardDist) * RAD_TO_DEG;
  const verticalFovDeg = Math.abs(verticalTopAngleDeg - verticalBottomAngleDeg);

  const apparentCoveragePct = Math.min(
    100,
    Math.round(((horizontalFovDeg * verticalFovDeg) / (56 * 26)) * 78)
  );

  const obstructions = [];
  let obstructionPenalty = 0;

  for (const other of AUDITORIUM_SEATS) {
    if (other.rowIndex >= seat.rowIndex) continue;

    const t = (other.position[2] - ez) / (screen.centerZ - ez);
    if (t <= 0 || t >= 1) continue;

    const rayXAtOther = ex + (screen.centerX - ex) * t;
    const lateralGap = Math.abs(other.position[0] - rayXAtOther);

    if (lateralGap <= 0.72) {
      const isOccupied = bookedSeatIds.has(other.id);
      const blockerTopY = isOccupied ? other.patronHeadY : other.seatTopY;
      const rayBottomYAtOther = ey + (screen.bottomY - ey) * t;
      const rayLowerSafeYAtOther = ey + (screen.bottomY + 0.45 - ey) * t;

      const overlapBottom = blockerTopY - rayBottomYAtOther;
      const overlapLowerSafe = blockerTopY - rayLowerSafeYAtOther;

      if (overlapBottom > 0.02) {
        const severity = overlapLowerSafe > 0.04 ? 'Notable' : 'Minor';
        obstructions.push({
          seatId: other.id,
          occupied: isOccupied,
          overlapMeters: Number(overlapBottom.toFixed(2)),
          severity,
        });
        obstructionPenalty += isOccupied ? (severity === 'Notable' ? 14 : 7) : 3;
      }
    }
  }

  let distanceScore = 100;
  if (directDistance < 10.5) {
    distanceScore -= (10.5 - directDistance) * 8.5;
  } else if (directDistance > 16.8) {
    distanceScore -= (directDistance - 16.8) * 3.2;
  }

  let horizontalScore = 100;
  if (horizontalOffAxisDeg > 8) {
    horizontalScore -= Math.pow(horizontalOffAxisDeg - 8, 1.18) * 1.45;
  }

  let verticalScore = 100;
  if (verticalTopAngleDeg > 28) {
    verticalScore -= (verticalTopAngleDeg - 28) * 2.3;
  }
  if (verticalCenterAngleDeg < -4) {
    verticalScore -= Math.abs(verticalCenterAngleDeg + 4) * 2.0;
  }

  const rawScore =
    distanceScore * 0.34 +
    horizontalScore * 0.34 +
    verticalScore * 0.32 -
    Math.min(28, obstructionPenalty);

  const visibilityPct = Math.max(24, Math.min(98, Math.round(rawScore)));

  let rating = 'Restricted View';
  let tierClass = 'restricted';
  if (visibilityPct >= 85) {
    rating = 'Excellent View';
    tierClass = 'excellent';
  } else if (visibilityPct >= 70) {
    rating = 'Good View';
    tierClass = 'good';
  } else if (visibilityPct >= 54) {
    rating = 'Moderate View';
    tierClass = 'moderate';
  }

  let obstructionSummary = 'Clear unobstructed sightline';
  if (obstructions.length > 0) {
    const worst = obstructions.sort((a, b) => b.overlapMeters - a.overlapMeters)[0];
    obstructionSummary = worst.occupied
      ? `${worst.severity} lower-edge overlap from seated guest in ${worst.seatId}`
      : `${worst.severity} headrest proximity from row-in-front seat ${worst.seatId}`;
  }

  let perspectiveNote = 'Balanced straight-on cinema framing';
  if (directDistance < 8.5) {
    perspectiveNote = 'Close-up front immersion with noticeable upward screen tilt';
  } else if (directDistance > 16.5) {
    perspectiveNote = 'Wide panoramic rear view with smaller apparent screen footprint';
  } else if (horizontalOffAxisDeg > 22) {
    perspectiveNote = `Angled ${seat.bank.toLowerCase()}-wing perspective with horizontal foreshortening`;
  } else if (horizontalOffAxisDeg > 11) {
    perspectiveNote = `Gentle ${seat.bank.toLowerCase()}-of-center perspective`;
  }

  return {
    seatId: seat.id,
    row: seat.row,
    category: seat.category,
    price: seat.price,
    distanceMeters: Number(directDistance.toFixed(1)),
    horizontalAngleDeg: Number(horizontalOffAxisDeg.toFixed(1)),
    horizontalFovDeg: Number(horizontalFovDeg.toFixed(1)),
    verticalAngleDeg: Number(verticalCenterAngleDeg.toFixed(1)),
    verticalTopAngleDeg: Number(verticalTopAngleDeg.toFixed(1)),
    apparentCoveragePct,
    visibilityPct,
    rating,
    tierClass,
    obstructions,
    obstructionSummary,
    perspectiveNote,
    isSimulatedEstimate: true,
  };
}
