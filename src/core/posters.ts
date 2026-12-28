import type { GameId } from './games';

/** Bold, toy-like inline poster illustrations used on hub cards. Pure SVG + CSS animation. */
export function posterSvg(id: GameId): string {
  switch (id) {
    case 'kabob':
      return `
<svg class="poster-svg" viewBox="0 0 400 280" role="img" aria-hidden="true">
  <g class="p-smoke" fill="#FFF3DA" opacity=".75">
    <circle cx="292" cy="62" r="14"/><circle cx="310" cy="46" r="10"/><circle cx="280" cy="42" r="8"/>
    <circle cx="108" cy="46" r="11"/><circle cx="122" cy="30" r="7"/>
  </g>
  <ellipse cx="200" cy="252" rx="170" ry="18" fill="#1B0F0B" opacity=".35"/>
  <rect x="26" y="140" width="348" height="118" rx="30" fill="#2B140D" stroke="#1B0F0B" stroke-width="7"/>
  <rect x="42" y="158" width="316" height="18" rx="9" fill="#4A2417"/>
  <rect x="42" y="228" width="316" height="14" rx="7" fill="#1F0F0A"/>
  <g class="p-flame">
    <path d="M68 226 C58 196 84 184 80 160 C100 178 104 202 92 226Z" fill="#FF7A2F"/>
    <path d="M126 226 C118 200 140 190 136 170 C152 188 154 208 146 226Z" fill="#FFB23E"/>
    <path d="M194 226 C184 194 210 182 206 156 C226 176 230 204 216 226Z" fill="#FF7A2F"/>
    <path d="M262 226 C252 198 276 186 272 164 C290 182 292 206 282 226Z" fill="#FFB23E"/>
    <path d="M318 226 C310 202 328 192 326 176 C340 190 342 208 334 226Z" fill="#FF7A2F"/>
  </g>
  <g stroke="#E2B77D" stroke-width="7" stroke-linecap="round">
    <line x1="26" y1="94" x2="374" y2="94"/>
    <line x1="26" y1="178" x2="374" y2="178"/>
    <line x1="40" y1="220" x2="360" y2="220"/>
  </g>
  <g stroke="#1B0F0B" stroke-width="5">
    <g>
      <rect x="66" y="76" width="42" height="36" rx="12" fill="#B74328"/>
      <rect x="118" y="76" width="42" height="36" rx="12" fill="#8E2E1B"/>
      <rect x="170" y="74" width="42" height="40" rx="14" fill="#D9562E"/>
      <rect x="222" y="76" width="42" height="36" rx="12" fill="#8E2E1B"/>
      <rect x="274" y="76" width="42" height="36" rx="12" fill="#B74328"/>
    </g>
    <g>
      <rect x="58" y="160" width="42" height="36" rx="12" fill="#8E2E1B"/>
      <rect x="110" y="158" width="42" height="40" rx="14" fill="#E0522C"/>
      <rect x="162" y="160" width="42" height="36" rx="12" fill="#B74328"/>
      <rect x="214" y="160" width="42" height="36" rx="12" fill="#D9562E"/>
      <rect x="266" y="160" width="42" height="36" rx="12" fill="#8E2E1B"/>
      <rect x="318" y="160" width="30" height="36" rx="12" fill="#F2C15A"/>
    </g>
  </g>
  <g fill="#FFE7B5" opacity=".85">
    <path d="M84 82 l4 9 9 4 -9 4 -4 9 -4 -9 -9 -4 9 -4Z"/>
    <path d="M244 164 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3Z"/>
    <circle cx="326" cy="86" r="4"/>
  </g>
  <g fill="#7B2E1C" opacity=".7">
    <rect x="76" y="86" width="22" height="5" rx="2.5"/><rect x="128" y="86" width="22" height="5" rx="2.5"/>
    <rect x="180" y="86" width="22" height="5" rx="2.5"/><rect x="232" y="86" width="22" height="5" rx="2.5"/>
    <rect x="284" y="86" width="22" height="5" rx="2.5"/><rect x="172" y="170" width="22" height="5" rx="2.5"/>
    <rect x="224" y="170" width="22" height="5" rx="2.5"/><rect x="120" y="170" width="22" height="5" rx="2.5"/>
  </g>
  <g class="p-bob">
    <circle cx="330" cy="120" r="24" fill="#FFD25E" stroke="#1B0F0B" stroke-width="5"/>
    <path d="M330 100 v8 M350 110 l-6 5 M352 132 l-8 -2 M310 110 l6 5" stroke="#1B0F0B" stroke-width="4" stroke-linecap="round"/>
  </g>
</svg>`;

    case 'tornado':
      return `
<svg class="poster-svg" viewBox="0 0 400 280" role="img" aria-hidden="true">
  <circle cx="330" cy="52" r="34" fill="#FFD25E" stroke="#10354A" stroke-width="5"/>
  <g stroke="#10354A" stroke-width="5" stroke-linecap="round">
    <line x1="330" y1="4" x2="330" y2="12"/><line x1="372" y1="20" x2="364" y2="28"/><line x1="380" y1="54" x2="370" y2="54"/>
  </g>
  <g fill="#FFFFFF" opacity=".9">
    <ellipse cx="88" cy="52" rx="42" ry="20"/><ellipse cx="122" cy="44" rx="30" ry="20"/><ellipse cx="150" cy="56" rx="26" ry="14"/>
    <ellipse cx="270" cy="98" rx="30" ry="14"/><ellipse cx="294" cy="92" rx="22" ry="14"/>
  </g>
  <path d="M0 250 C80 226 130 258 204 240 C280 222 332 252 400 232 L400 280 L0 280Z" fill="#7CC98B" stroke="#10354A" stroke-width="5"/>
  <g stroke="#10354A" stroke-width="5">
    <rect x="46" y="224" width="42" height="34" rx="6" fill="#FFF4D9"/><path d="M38 226 L67 204 L96 226Z" fill="#E95736"/>
    <rect x="106" y="236" width="32" height="26" rx="5" fill="#F7C95C"/><path d="M100 238 L122 220 L144 238Z" fill="#2F5D8C"/>
    <rect x="296" y="226" width="48" height="34" rx="6" fill="#FFF4D9"/><path d="M288 228 L320 204 L352 228Z" fill="#2F7D62"/>
    <rect x="256" y="236" width="30" height="26" rx="5" fill="#F3B7C6"/><path d="M250 238 L271 220 L292 238Z" fill="#E95736"/>
  </g>
  <g class="p-spin-slow" style="transform-origin:200px 150px">
    <path d="M200 56 C276 58 320 102 304 152 C292 194 238 210 192 192 C152 176 144 136 168 108 C190 84 234 82 258 106 C276 124 272 152 250 164 C230 174 204 168 196 150" fill="none" stroke="#FFFFFF" stroke-width="22" stroke-linecap="round"/>
    <path d="M200 56 C276 58 320 102 304 152 C292 194 238 210 192 192 C152 176 144 136 168 108 C190 84 234 82 258 106 C276 124 272 152 250 164 C230 174 204 168 196 150" fill="none" stroke="#1C6FA8" stroke-width="4" stroke-linecap="round" stroke-dasharray="3 18"/>
    <path d="M140 90 C118 108 116 148 136 172" fill="none" stroke="#BFEAFF" stroke-width="12" stroke-linecap="round"/>
  </g>
  <g class="p-spin-rev" style="transform-origin:200px 150px">
    <g transform="translate(316 122)">
      <rect x="-16" y="-11" width="32" height="22" rx="5" fill="#F4C542" stroke="#10354A" stroke-width="4"/>
      <path d="M-8 -11 L4 0 L-8 11Z" fill="#10354A" opacity=".25"/>
    </g>
    <g transform="translate(78 170)">
      <path d="M0 -16 C14 -8 14 6 0 16 C-14 6 -14 -8 0 -16Z" fill="#3D8F6B" stroke="#10354A" stroke-width="4"/>
      <line x1="0" y1="16" x2="0" y2="26" stroke="#10354A" stroke-width="4" stroke-linecap="round"/>
    </g>
    <g transform="translate(292 214)">
      <circle cx="0" cy="-10" r="10" fill="#F7D34A" stroke="#10354A" stroke-width="4"/>
      <path d="M-8 -8 L0 -16 L8 -8Z" fill="#F2A33A" stroke="#10354A" stroke-width="4"/>
      <ellipse cx="0" cy="8" rx="17" ry="13" fill="#FFF4D9" stroke="#10354A" stroke-width="4"/>
      <circle cx="9" cy="3" r="2.2" fill="#10354A"/>
    </g>
    <g transform="translate(112 86)">
      <path d="M-16 12 C-6 10 -6 -4 -14 -10 C0 -6 8 2 4 12 C12 8 18 4 22 10 C14 18 0 20 -16 12Z" fill="#3D8F6B" stroke="#10354A" stroke-width="4"/>
    </g>
  </g>
</svg>`;

    case 'sumo':
      return `
<svg class="poster-svg" viewBox="0 0 400 280" role="img" aria-hidden="true">
  <circle cx="200" cy="112" r="92" fill="#E95736"/>
  <g fill="none" stroke="#1F3A5F" stroke-width="5" opacity=".85">
    <path d="M-10 258 C40 222 80 222 120 250 C160 274 200 274 240 250 C280 222 330 222 410 258" />
    <path d="M30 268 C74 244 110 250 140 266" />
    <path d="M260 266 C296 246 330 246 372 266" />
  </g>
  <ellipse cx="200" cy="232" rx="158" ry="38" fill="#F6E3BD" stroke="#1D2946" stroke-width="6"/>
  <ellipse cx="200" cy="232" rx="118" ry="25" fill="none" stroke="#D2B98B" stroke-width="4" stroke-dasharray="8 10"/>
  <g class="p-wiggle-l">
    <ellipse cx="122" cy="206" rx="34" ry="17" fill="#F7C9A3" stroke="#1D2946" stroke-width="6"/>
    <ellipse cx="82" cy="137" rx="47" ry="66" fill="#F7C9A3" stroke="#1D2946" stroke-width="6"/>
    <path d="M42 174 C64 190 106 190 122 172 L118 200 C96 212 64 210 44 198Z" fill="#2F7D62" stroke="#1D2946" stroke-width="5"/>
    <path d="M62 74 C56 54 86 48 88 68 C88 76 82 80 78 86" fill="#1D2946" stroke="#1D2946" stroke-width="6"/>
    <circle cx="70" cy="128" r="4.5" fill="#1D2946"/><circle cx="98" cy="128" r="4.5" fill="#1D2946"/>
    <path d="M72 146 Q84 155 96 145" fill="none" stroke="#1D2946" stroke-width="5" stroke-linecap="round"/>
    <ellipse cx="60" cy="142" rx="9" ry="5" fill="#F28C7A" opacity=".7"/>
    <path d="M118 118 C142 124 154 136 166 142" fill="none" stroke="#F7C9A3" stroke-width="21" stroke-linecap="round"/>
    <path d="M118 118 C142 124 154 136 166 142" fill="none" stroke="#1D2946" stroke-width="6" stroke-linecap="round" stroke-dasharray="0 999" opacity="0"/>
    <path d="M118 122 C136 128 148 136 162 144" fill="none" stroke="#1D2946" stroke-width="6" stroke-linecap="round" opacity=".0"/>
    <path d="M126 130 C144 134 154 142 166 146" fill="none" stroke="#1D2946" stroke-width="6" stroke-linecap="round" transform="translate(0 11)" opacity="0"/>
    <ellipse cx="60" cy="195" rx="22" ry="14" fill="#F7C9A3" stroke="#1D2946" stroke-width="6"/>
  </g>
  <g class="p-wiggle-r">
    <ellipse cx="278" cy="206" rx="34" ry="17" fill="#F1D8B8" stroke="#1D2946" stroke-width="6"/>
    <ellipse cx="318" cy="135" rx="49" ry="68" fill="#F1D8B8" stroke="#1D2946" stroke-width="6"/>
    <path d="M270 172 C292 190 338 190 360 172 L364 200 C342 212 294 212 270 198Z" fill="#1F3A5F" stroke="#1D2946" stroke-width="5"/>
    <path d="M312 72 C300 52 334 42 340 62 C344 74 334 82 330 88" fill="#1D2946" stroke="#1D2946" stroke-width="6"/>
    <path d="M294 122 L312 128 M332 122 L348 114" stroke="#1D2946" stroke-width="6" stroke-linecap="round"/>
    <path d="M302 148 Q318 141 334 150" fill="none" stroke="#1D2946" stroke-width="5" stroke-linecap="round"/>
    <ellipse cx="342" cy="142" rx="9" ry="5" fill="#F28C7A" opacity=".6"/>
    <path d="M282 118 C258 124 246 136 234 142" fill="none" stroke="#F1D8B8" stroke-width="21" stroke-linecap="round"/>
    <ellipse cx="342" cy="193" rx="22" ry="14" fill="#F1D8B8" stroke="#1D2946" stroke-width="6"/>
  </g>
  <g class="p-bob">
    <path d="M200 104 l10 20 22 3 -16 15 4 22 -20 -11 -20 11 4 -22 -16 -15 22 -3Z" fill="#F4C95D" stroke="#1D2946" stroke-width="5"/>
  </g>
  <g class="p-impact" stroke="#1D2946" stroke-width="5" stroke-linecap="round">
    <line x1="168" y1="130" x2="150" y2="118"/><line x1="232" y1="130" x2="250" y2="118"/>
    <line x1="166" y1="148" x2="146" y2="152"/><line x1="234" y1="148" x2="254" y2="152"/>
  </g>
  <g fill="#F4C95D" stroke="#1D2946" stroke-width="4">
    <path d="M26 44 l7 14 15 2 -11 10 3 15 -14 -7 -14 7 3 -15 -11 -10 15 -2Z"/>
    <path d="M358 60 l5 10 11 2 -8 7 2 11 -10 -5 -10 5 2 -11 -8 -7 11 -2Z"/>
  </g>
</svg>`;

    case 'echo':
      return `
<svg class="poster-svg" viewBox="0 0 400 280" role="img" aria-hidden="true">
  <g fill="#F8E7BF">
    <circle cx="34" cy="34" r="2.5" opacity=".8"/><circle cx="92" cy="22" r="2" opacity=".6"/><circle cx="144" cy="50" r="2.4" opacity=".8"/>
    <circle cx="232" cy="24" r="2" opacity=".7"/><circle cx="268" cy="58" r="2.8" opacity=".9"/><circle cx="372" cy="106" r="2.2" opacity=".6"/>
    <circle cx="46" cy="140" r="2" opacity=".5"/><circle cx="356" cy="190" r="2.4" opacity=".7"/><circle cx="112" cy="240" r="2" opacity=".6"/>
  </g>
  <path d="M314 22 A44 44 0 1 0 356 86 A34 34 0 1 1 314 22Z" fill="#F5CE7A"/>
  <path d="M0 0 H400 V46 C342 76 302 58 256 78 C206 100 164 72 118 88 C74 102 44 82 0 102Z" fill="#0A0C1C" stroke="#232746" stroke-width="5"/>
  <path d="M0 280 V234 C40 214 84 236 126 224 C170 212 198 234 242 222 C290 208 338 232 400 210 V280Z" fill="#0A0C1C" stroke="#232746" stroke-width="5"/>
  <g fill="none" stroke="#F5CE7A">
    <circle class="p-ping p-ping-1" cx="178" cy="148" r="34" stroke-width="5" opacity=".95"/>
    <circle class="p-ping p-ping-2" cx="178" cy="148" r="64" stroke-width="4" opacity=".7" stroke-dasharray="10 9"/>
    <circle class="p-ping p-ping-3" cx="178" cy="148" r="94" stroke-width="3" opacity=".45" stroke-dasharray="3 10"/>
    <circle cx="178" cy="148" r="122" stroke-width="2.5" opacity=".2" stroke-dasharray="2 12"/>
  </g>
  <g class="p-float">
    <path d="M178 126 C160 112 136 118 116 136 C134 134 148 138 162 148 C132 148 112 160 98 178 C124 170 146 170 166 172 C158 186 160 200 166 210 C174 194 182 184 194 176 C204 170 216 166 230 166 C212 154 196 146 186 134 C198 126 214 124 228 124 C214 112 192 112 178 126Z" fill="#F8E7BF" stroke="#0A0C1C" stroke-width="5" stroke-linejoin="round"/>
    <path d="M170 128 L160 106 L180 122Z M190 128 L200 106 L180 122Z" fill="#F8E7BF" stroke="#0A0C1C" stroke-width="5" stroke-linejoin="round"/>
    <circle cx="172" cy="138" r="3.5" fill="#0A0C1C"/><circle cx="188" cy="138" r="3.5" fill="#0A0C1C"/>
    <path d="M174 148 Q180 154 186 148" fill="none" stroke="#0A0C1C" stroke-width="4" stroke-linecap="round"/>
  </g>
  <g class="p-twinkle">
    <circle cx="268" cy="162" r="8" fill="#FFD25E" opacity=".28"/><circle cx="268" cy="162" r="4" fill="#FFE9A8"/>
    <circle cx="310" cy="126" r="7" fill="#FFD25E" opacity=".25"/><circle cx="310" cy="126" r="3.5" fill="#FFE9A8"/>
    <circle cx="96" cy="96" r="7" fill="#FFD25E" opacity=".25"/><circle cx="96" cy="96" r="3.5" fill="#FFE9A8"/>
    <circle cx="248" cy="216" r="6" fill="#FFD25E" opacity=".25"/><circle cx="248" cy="216" r="3" fill="#FFE9A8"/>
  </g>
</svg>`;

    default:
      return `
<svg class="poster-svg" viewBox="0 0 400 280" role="img" aria-hidden="true">
  <rect x="176" y="6" width="126" height="152" rx="63" fill="#FFF3E4" stroke="#2A332C" stroke-width="5"/>
  <rect x="188" y="18" width="102" height="128" rx="51" fill="#BFE3D0"/>
  <g fill="#FFF8EC">
    <circle cx="176" cy="94" r="38"/><circle cx="144" cy="122" r="38"/><circle cx="126" cy="162" r="40"/><circle cx="142" cy="202" r="38"/>
    <circle cx="186" cy="218" r="42"/><circle cx="234" cy="204" r="40"/><circle cx="256" cy="162" r="38"/><circle cx="232" cy="122" r="36"/>
    <circle cx="200" cy="162" r="64"/>
  </g>
  <g fill="#F8E3CC">
    <circle cx="116" cy="170" r="13"/><circle cx="142" cy="224" r="16"/><circle cx="252" cy="212" r="14"/><circle cx="278" cy="154" r="11"/>
    <circle cx="186" cy="100" r="11"/><circle cx="238" cy="244" r="10"/>
  </g>
  <g class="p-snip" style="transform-origin:318px 130px">
    <path d="M300 102 L344 172 L332 180 L292 112Z" fill="#DCE6E0" stroke="#2A332C" stroke-width="5" stroke-linejoin="round"/>
    <path d="M300 158 L344 88 L332 80 L292 148Z" fill="#F4FBF7" stroke="#2A332C" stroke-width="5" stroke-linejoin="round"/>
    <circle cx="348" cy="92" r="13" fill="none" stroke="#2A332C" stroke-width="7"/>
    <circle cx="348" cy="168" r="13" fill="none" stroke="#2A332C" stroke-width="7"/>
    <circle cx="322" cy="130" r="5" fill="#2A332C"/>
  </g>
  <g fill="#2A332C">
    <ellipse cx="176" cy="158" rx="6" ry="8"/><ellipse cx="228" cy="158" rx="6" ry="8"/>
  </g>
  <g fill="#FFF8EC">
    <circle cx="178" cy="155" r="2"/><circle cx="230" cy="155" r="2"/>
  </g>
  <ellipse cx="158" cy="177" rx="13" ry="7" fill="#F39D8C" opacity=".7"/>
  <ellipse cx="246" cy="177" rx="13" ry="7" fill="#F39D8C" opacity=".7"/>
  <path d="M192 180 Q202 192 212 180" fill="none" stroke="#2A332C" stroke-width="5" stroke-linecap="round"/>
  <g fill="none" stroke="#E27964" stroke-width="5" stroke-dasharray="3 11" stroke-linecap="round" class="p-dash">
    <path d="M200 238 C186 226 142 198 142 164 C142 134 166 122 184 136 C192 142 196 148 200 156 C204 148 208 142 216 136 C234 122 258 134 258 164 C258 198 214 226 200 238Z"/>
  </g>
  <g class="p-fluff" fill="#FFF8EC" stroke="#2A332C" stroke-width="3">
    <circle cx="296" cy="206" r="10"/><circle cx="322" cy="224" r="7"/><circle cx="274" cy="242" r="6"/>
    <circle cx="90" cy="92" r="7"/><circle cx="64" cy="118" r="5"/>
  </g>
  <g fill="#F7D46B" stroke="#2A332C" stroke-width="4">
    <path d="M56 52 l5 10 11 2 -8 7 2 11 -10 -5 -10 5 2 -11 -8 -7 11 -2Z"/>
    <circle cx="348" cy="228" r="9"/>
  </g>
  <ellipse cx="196" cy="264" rx="150" ry="12" fill="#FFF8EC" stroke="#2A332C" stroke-width="5"/>
</svg>`;
  }
}
