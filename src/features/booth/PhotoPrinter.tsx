import { copy } from "@/lib/copy";

export function PhotoPrinter() {
  return (
    <svg aria-hidden="true" className="photo-printer" viewBox="0 0 480 148" fill="none">
      <defs>
        <linearGradient id="printer-metal" x2="0" y2="1">
          <stop stopColor="var(--ink)" />
          <stop offset=".24" stopColor="var(--brass)" />
          <stop offset=".62" stopColor="var(--printer-bronze)" />
          <stop offset="1" stopColor="var(--brass)" />
        </linearGradient>
        <linearGradient id="printer-enamel" x2="0" y2="1">
          <stop stopColor="var(--printer-highlight)" />
          <stop offset=".18" stopColor="var(--booth-red)" />
          <stop offset=".8" stopColor="var(--curtain)" />
          <stop offset="1" stopColor="var(--paper-2)" />
        </linearGradient>
        <g id="printer-wing">
          <path d="M42 57h106l6 5H48zm12 10h100l6 5H60zm12 10h94l6 5H72z" fill="url(#printer-metal)" />
          <path d="M83 89h84" stroke="var(--brass)" />
          <path d="m30 72 6-9 6 9-6 9z" fill="var(--brass)" />
          <circle cx="23" cy="118" r="6" fill="url(#printer-metal)" />
          <path d="m20 121 6-6" stroke="var(--paper)" strokeWidth="2" />
        </g>
      </defs>
      <path d="M18 40 41 8Q44 3 54 3h372q10 0 13 5l23 32" fill="url(#printer-enamel)" stroke="var(--brass)" strokeWidth="2"/>
      <path d="M45 27h390M51 18h378" stroke="var(--brass)" opacity=".65"/>
      {Array.from({length:19},(_,i)=><path key={i} d={`M${168+i*8} 11v12`} stroke="var(--paper)" strokeWidth="4"/>)}
      <rect x="3" y="32" width="474" height="113" rx="18" fill="url(#printer-metal)"/>
      <rect x="8" y="38" width="464" height="102" rx="14" fill="url(#printer-enamel)" stroke="var(--paper)" strokeWidth="2"/>
      <path d="M18 95V57q0-9 9-9h426q9 0 9 9v38" stroke="var(--brass)"/>
      <use href="#printer-wing"/>
      <use href="#printer-wing" transform="translate(480) scale(-1 1)" />
      <path d="M153 68 176 42h128l23 26-23 28H176z" fill="var(--paper-2)" stroke="url(#printer-metal)" strokeWidth="3"/>
      <text x="240" y="79" textAnchor="middle" fontFamily="var(--font-display)" fontSize="33" fill="var(--ink)">{copy.brand}</text>
      <rect x="39" y="103" width="402" height="38" rx="8" fill="var(--paper)" stroke="url(#printer-metal)" strokeWidth="3"/>
      <path d="M48 131v-17h384v17" stroke="var(--printer-bronze)" strokeWidth="4"/>
      <path d="M54 120h372" stroke="var(--paper-2)" strokeWidth="7"/>
      <path d="M54 128h372" stroke="var(--brass)" strokeWidth="2"/>
    </svg>
  );
}
