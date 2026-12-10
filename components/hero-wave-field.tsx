import './hero-wave-field.css';

export function HeroWaveField(){
 return <div className="fin-hero-wash" aria-hidden="true">
  <div className="fin-wave-veils">
   <svg className="fin-wave-sheet fin-wave-sheet-a" viewBox="0 0 1440 850" preserveAspectRatio="none" focusable="false">
    <defs>
     <linearGradient id="fin-wave-sapphire" x1="3%" y1="10%" x2="91%" y2="72%">
      <stop stopColor="#10223a" stopOpacity=".04"/><stop offset=".41" stopColor="#4e7fac" stopOpacity=".62"/><stop offset=".76" stopColor="#5f89af" stopOpacity=".38"/><stop offset="1" stopColor="#23496b" stopOpacity="0"/>
     </linearGradient>
     <linearGradient id="fin-wave-shadow" x1="0%" y1="9%" x2="100%" y2="48%">
      <stop stopColor="#172f48" stopOpacity="0"/><stop offset=".36" stopColor="#07162c" stopOpacity=".76"/><stop offset=".72" stopColor="#132c48" stopOpacity=".5"/><stop offset="1" stopColor="#325476" stopOpacity=".06"/>
     </linearGradient>
    </defs>
    <path fill="url(#fin-wave-sapphire)" d="M-170 205C115 74 329 154 563 271S1085 535 1600 198L1600 381C1210 596 939 539 626 416S150 202-170 363Z"/>
    <path fill="url(#fin-wave-shadow)" d="M-170 257C132 131 330 219 572 335S1120 574 1600 249L1600 342C1080 682 842 497 546 388S169 279-170 420Z"/>
    <path fill="url(#fin-wave-sapphire)" opacity=".68" d="M-180 375C207 228 369 312 629 435S1092 628 1599 374L1599 515C1222 746 928 584 642 503S120 417-180 560Z"/>
    <path fill="url(#fin-wave-shadow)" opacity=".73" d="M-180 423C188 319 378 365 650 492S1140 696 1600 437L1600 527C1194 747 965 662 626 529S91 484-180 607Z"/>
   </svg>
   <svg className="fin-wave-sheet fin-wave-sheet-b" viewBox="0 0 1440 850" preserveAspectRatio="none" focusable="false">
    <defs>
     <linearGradient id="fin-wave-mist" x1="0%" y1="0%" x2="96%" y2="48%">
      <stop stopColor="#638aad" stopOpacity=".02"/><stop offset=".41" stopColor="#658fb6" stopOpacity=".56"/><stop offset=".82" stopColor="#8eaccb" stopOpacity=".27"/><stop offset="1" stopColor="#274e73" stopOpacity="0"/>
     </linearGradient>
     <linearGradient id="fin-wave-deep" x1="6%" y1="8%" x2="88%" y2="60%">
      <stop stopColor="#1a3858" stopOpacity="0"/><stop offset=".58" stopColor="#163452" stopOpacity=".69"/><stop offset="1" stopColor="#10223c" stopOpacity=".04"/>
     </linearGradient>
    </defs>
    <path fill="url(#fin-wave-mist)" d="M-160 480C138 609 340 634 612 470S1114 266 1600 467L1600 601C1225 359 921 390 639 519S164 694-160 569Z"/>
    <path fill="url(#fin-wave-deep)" d="M-170 558C173 725 362 683 652 527S1197 407 1600 608L1600 666C1172 478 976 480 674 595S125 753-170 639Z"/>
    <path fill="url(#fin-wave-mist)" opacity=".55" d="M-160 621C233 756 398 741 698 594S1230 548 1590 688L1590 767C1211 636 1036 599 742 686S263 814-160 733Z"/>
   </svg>
  </div>
 </div>;
}
