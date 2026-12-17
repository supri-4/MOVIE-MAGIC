export const AUDITORIUM_DIMENSIONS = {
  width: 16.4,
  depth: 22.8,
  height: 9.2,
  screen: {
    centerX: 0,
    centerY: 4.15,
    centerZ: -9.4,
    width: 13.0,
    height: 5.5,
    bottomY: 1.4,
    topY: 6.9,
    curveSagitta: 0.72,
  },
};

export const SEAT_CATEGORIES = {
  Regular: {
    label: 'Regular',
    price: 220,
    colorAccent: '#85817C',
    seatWidth: 0.62,
    seatDepth: 0.64,
    backHeight: 0.98,
    description: 'Classic contoured cinema seating in front tiers',
  },
  Gold: {
    label: 'Gold',
    price: 320,
    colorAccent: '#C5A46D',
    seatWidth: 0.66,
    seatDepth: 0.68,
    backHeight: 1.04,
    description: 'Balanced mid-auditorium cushioned rocker seats',
  },
  Premium: {
    label: 'Premium',
    price: 440,
    colorAccent: '#9E7B47',
    seatWidth: 0.7,
    seatDepth: 0.72,
    backHeight: 1.1,
    description: 'Elevated acoustic sweet-spot high-back seating',
  },
  Recliner: {
    label: 'Recliner',
    price: 650,
    colorAccent: '#702D3B',
    seatWidth: 0.94,
    seatDepth: 0.92,
    backHeight: 1.16,
    description: 'VIP rear-terrace dual-motor lounge recliners with footrests',
  },
};

export const ROW_DEFINITIONS = [
  { row: 'A', category: 'Regular', z: -4.2, tierY: 0.05, count: 12, eyeOffsetY: 1.02 },
  { row: 'B', category: 'Regular', z: -2.6, tierY: 0.34, count: 12, eyeOffsetY: 1.02 },
  { row: 'C', category: 'Gold', z: -0.95, tierY: 0.68, count: 12, eyeOffsetY: 1.04 },
  { row: 'D', category: 'Gold', z: 0.75, tierY: 1.06, count: 12, eyeOffsetY: 1.04 },
  { row: 'E', category: 'Gold', z: 2.45, tierY: 1.46, count: 12, eyeOffsetY: 1.04 },
  { row: 'F', category: 'Premium', z: 4.25, tierY: 1.9, count: 12, eyeOffsetY: 1.06 },
  { row: 'G', category: 'Premium', z: 6.05, tierY: 2.36, count: 12, eyeOffsetY: 1.06 },
  { row: 'H', category: 'Recliner', z: 8.2, tierY: 2.9, count: 8, eyeOffsetY: 1.04 },
];

const STANDARD_X_POSITIONS = [
  -5.6, -4.7, -3.8, -2.9, -2.0, -1.1,
  1.1, 2.0, 2.9, 3.8, 4.7, 5.6,
];

const RECLINER_X_POSITIONS = [
  -5.15, -3.9, -2.65, -1.4,
  1.4, 2.65, 3.9, 5.15,
];

export function buildAuditoriumSeats() {
  const seats = [];

  ROW_DEFINITIONS.forEach((rowDef, rowIndex) => {
    const xCoords = rowDef.count === 8 ? RECLINER_X_POSITIONS : STANDARD_X_POSITIONS;
    const categoryMeta = SEAT_CATEGORIES[rowDef.category];

    xCoords.forEach((x, idx) => {
      const seatNumber = idx + 1;
      const id = `${rowDef.row}${seatNumber}`;
      const yawToScreen = Math.atan2(-x, rowDef.z - AUDITORIUM_DIMENSIONS.screen.centerZ) * 0.28;

      seats.push({
        id,
        row: rowDef.row,
        rowIndex,
        number: seatNumber,
        category: rowDef.category,
        price: categoryMeta.price,
        position: [x, rowDef.tierY, rowDef.z],
        eyePosition: [x, rowDef.tierY + rowDef.eyeOffsetY, rowDef.z - 0.08],
        tierY: rowDef.tierY,
        seatTopY: rowDef.tierY + categoryMeta.backHeight,
        patronHeadY: rowDef.tierY + 1.24,
        yaw: yawToScreen,
        isAisle: rowDef.count === 8 ? (seatNumber === 4 || seatNumber === 5) : (seatNumber === 6 || seatNumber === 7),
        bank: seatNumber <= rowDef.count / 2 ? 'Left' : 'Right',
      });
    });
  });

  return seats;
}

export const AUDITORIUM_SEATS = buildAuditoriumSeats();
export const SEAT_MAP = Object.fromEntries(AUDITORIUM_SEATS.map((s) => [s.id, s]));
