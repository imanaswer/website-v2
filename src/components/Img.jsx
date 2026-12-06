import { useState } from "react";
import { posOrDefault } from "../../shared/photo-pos.js";

export function Img({ src, alt = "", style, className, overlay, position }) {
  const [err, setErr] = useState(false);

  if (err || !src) {
    return (
      <div
        className={className}
        style={{
          ...style,
          background: "linear-gradient(135deg,var(--maroon-600),var(--maroon-900))",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <img src="/assets/crest-cream.png" alt="" style={{ height: "44%", opacity: 0.32 }} />
      </div>
    );
  }

  return (
    <div className={className} style={{ position: "relative", overflow: "hidden", ...style }}>
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        onError={() => setErr(true)}
        style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: posOrDefault(position), display: "block" }}
      />
      {overlay && <div style={{ position: "absolute", inset: 0, background: overlay }} />}
    </div>
  );
}
