// Signs for the state of a machine as SVG content for a viewBox of 16 by 16. Used by the server and in the 3D room.
/** @type {Record<string, string>} */
export const SIGNS = {
  frei: '<path d="m4.6 8.3 2.3 2.3 4.6-5"/><circle cx="8" cy="8" r="7"/>',
  belegt: '<circle cx="8" cy="8" r="7"/><circle cx="8" cy="8" r="2.4" fill="currentColor"/>',
  pause: '<circle cx="8" cy="8" r="7"/><path d="M6 5v6M10 5v6"/>',
  eing: '<path d="M8 1.4 15 14.4H1z"/><path d="M8 6v4M8 11.4v1.4"/>',
  aus: '<circle cx="8" cy="8" r="7"/><path d="m5.2 5.2 5.6 5.6M10.8 5.2l-5.6 5.6"/>',
  wartung:
    '<path d="M14.6 4.2 12 6.8 9.2 4l2.6-2.6a4.3 4.3 0 0 0-5.4 5.4L1.2 12a2 2 0 0 0 2.8 2.8l5.2-5.2a4.3 4.3 0 0 0 5.4-5.4z"/>',
};

/** A clock that fills up with the print. @param {number} percent */
export const progressSign = (percent) =>
  `<circle cx="8" cy="8" r="7"/><circle cx="8" cy="8" r="2.6" stroke-width="5.2" pathLength="100" stroke-dasharray="${Math.max(4, Math.min(100, Number(percent) || 0))} 100" transform="rotate(-90 8 8)"/>`;
