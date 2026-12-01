import { ImageResponse } from "next/og";

// The HamidKost app icon as a PNG: the HK letters and orange block in a white circle on black, like
// the header's logo button. iPhone home screens ignore SVG icons, so these PNGs back icon.svg. The art
// fills the square; iOS rounds the corners itself.
export function hkIcon(size: number) {
  return new ImageResponse(
    (
      <div style={{ width: size, height: size, display: "flex", background: "#000000" }}>
        <svg width={size} height={size} viewBox="0 0 132 132" aria-hidden>
          <circle cx="66" cy="66" r="52" fill="#FFFFFF" />
          <g transform="translate(66 66) scale(0.8) translate(-73 -56)">
            <rect x="83" y="20" width="19" height="19" fill="#D9390F" stroke="#191C1F" strokeWidth="3" />
            <path d="M30 44h10v19h18V44h10v48H58V71H40v21H30zM76 44h10v20l17-20h12L96 66l20 26h-12L89 72l-3 3v17H76z" fill="#191C1F" />
          </g>
        </svg>
      </div>
    ),
    { width: size, height: size },
  );
}
