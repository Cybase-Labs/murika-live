"use client";

type Position = "top-left" | "top-right" | "bottom-left" | "bottom-right";

interface DecorConfig {
  position: Position;
  image: "left" | "right";
  size?: string;
  offset?: { x?: string; y?: string };
  rotate?: number;
  flipX?: boolean;
  flipY?: boolean;
  opacity?: number;
}

interface DecorProps {
  variant?: "marketplace" | "details" | "custom";
  configs?: DecorConfig[];
  className?: string;
}

const defaultConfigs: Record<string, DecorConfig[]> = {
  marketplace: [
    {
      position: "top-left",
      image: "left",
      size: "clamp(280px, 35vw, 550px)",
      offset: { x: "-80px", y: "-60px" },
      opacity: 1,
    },
    {
      position: "top-right",
      image: "right",
      size: "clamp(180px, 22vw, 350px)",
      offset: { x: "-50px", y: "-40px" },
      opacity: 1,
    },
  ],
  details: [
    {
      position: "top-left",
      image: "left",
      size: "clamp(220px, 28vw, 420px)",
      offset: { x: "-60px", y: "-50px" },
      opacity: 1,
    },
    {
      position: "top-right",
      image: "right",
      size: "clamp(140px, 18vw, 280px)",
      offset: { x: "-40px", y: "-30px" },
      opacity: 1,
    },
  ],
};

const positionStyles: Record<Position, React.CSSProperties> = {
  "top-left": { top: 0, left: 0 },
  "top-right": { top: 0, right: 0 },
  "bottom-left": { bottom: 0, left: 0 },
  "bottom-right": { bottom: 0, right: 0 },
};

const imageMap = {
  left: "/images/decor-left.svg",
  right: "/images/decor-right.svg",
};

export default function BackgroundDecor({
  variant = "marketplace",
  configs,
  className = "",
}: DecorProps) {
  const decorConfigs = configs || defaultConfigs[variant] || defaultConfigs.marketplace;

  return (
    <div
      className={`pointer-events-none absolute inset-0 overflow-hidden z-[-1] ${className}`}
    >
      {decorConfigs.map((config, index) => {
        const {
          position,
          image,
          size = "300px",
          offset = {},
          rotate = 0,
          flipX = false,
          flipY = false,
          opacity = 1,
        } = config;

        const transformParts: string[] = [];
        if (offset.x || offset.y) {
          transformParts.push(`translate(${offset.x || "0"}, ${offset.y || "0"})`);
        }
        if (rotate) {
          transformParts.push(`rotate(${rotate}deg)`);
        }
        if (flipX || flipY) {
          transformParts.push(`scale(${flipX ? -1 : 1}, ${flipY ? -1 : 1})`);
        }

        return (
          <img
            key={`${position}-${image}-${index}`}
            src={imageMap[image]}
            alt=""
            aria-hidden="true"
            className="absolute"
            style={{
              ...positionStyles[position],
              width: size,
              height: "auto",
              transform: transformParts.length > 0 ? transformParts.join(" ") : undefined,
              opacity,
            }}
          />
        );
      })}
    </div>
  );
}

// Export utility for creating custom configurations
export type { DecorConfig, DecorProps, Position };
