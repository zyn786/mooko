// Exact geometry of the live logo (https://www.mooko.app/logo/logo-white-static.svg).
const LIME = "#C7F36B";

const WORDMARK = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 146" width="512" height="146" fill="none">
<defs>
<mask id="l" maskUnits="userSpaceOnUse" x="0" y="0" width="512" height="146"><rect width="512" height="146" fill="white"/><circle cx="238" cy="73" r="46" stroke="black" stroke-width="30" stroke-dasharray="64 226" stroke-dashoffset="-65.5"/></mask>
<mask id="r" maskUnits="userSpaceOnUse" x="0" y="0" width="512" height="146"><rect width="512" height="146" fill="white"/><circle cx="190" cy="73" r="46" stroke="black" stroke-width="30" stroke-dasharray="64 226" stroke-dashoffset="-210"/></mask>
</defs>
<path fill="#FFFFFF" d="M13 16H35.5L69.5 63.5L103.5 16H126V130H104V55.5L69.5 101.5L35 55.5V130H13V16Z"/>
<g mask="url(#l)"><circle cx="190" cy="73" r="46" stroke="${LIME}" stroke-width="22" stroke-linecap="round" transform="rotate(58.55 190 73)"/></g>
<g mask="url(#r)"><circle cx="238" cy="73" r="46" stroke="${LIME}" stroke-width="22" stroke-linecap="round" transform="rotate(238.55 238 73)"/></g>
<path fill="#FFFFFF" d="M302 16H325V61L361 16H390.5L352.5 61.5L391.5 130H364.5L337.5 80L325 94.5V130H302V16Z"/>
<circle cx="437.5" cy="73" r="46.5" stroke="#FFFFFF" stroke-width="22.5"/>
</svg>`;

// The two interlocked rings on their own (the app-icon mark), centred in a square viewBox.
const RINGS = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="89 -52 250 250" width="250" height="250" fill="none">
<defs>
<mask id="l" maskUnits="userSpaceOnUse" x="0" y="-60" width="512" height="260"><rect x="0" y="-60" width="512" height="260" fill="white"/><circle cx="238" cy="73" r="46" stroke="black" stroke-width="30" stroke-dasharray="64 226" stroke-dashoffset="-65.5"/></mask>
<mask id="r" maskUnits="userSpaceOnUse" x="0" y="-60" width="512" height="260"><rect x="0" y="-60" width="512" height="260" fill="white"/><circle cx="190" cy="73" r="46" stroke="black" stroke-width="30" stroke-dasharray="64 226" stroke-dashoffset="-210"/></mask>
</defs>
<g mask="url(#l)"><circle cx="190" cy="73" r="46" stroke="${LIME}" stroke-width="22" stroke-linecap="round" transform="rotate(58.55 190 73)"/></g>
<g mask="url(#r)"><circle cx="238" cy="73" r="46" stroke="${LIME}" stroke-width="22" stroke-linecap="round" transform="rotate(238.55 238 73)"/></g>
</svg>`;

const toDataUri = (svg: string) => `data:image/svg+xml;base64,${btoa(svg)}`;

export const WORDMARK_SRC = toDataUri(WORDMARK);
export const WORDMARK_RATIO = 512 / 146;
export const RINGS_SRC = toDataUri(RINGS);
