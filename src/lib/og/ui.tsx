import type { CSSProperties, ReactNode } from "react";
import { C } from "./tokens";
import { RINGS_SRC, WORDMARK_RATIO, WORDMARK_SRC } from "./brand";

/* ------------------------------------------------------------------ */
/* Icons (Feather, MIT) — stroked, satori-safe                         */
/* ------------------------------------------------------------------ */

export type IconName =
  | "menu"
  | "wifi"
  | "star"
  | "message"
  | "shield"
  | "file"
  | "pin"
  | "check"
  | "chevron"
  | "phone"
  | "compass"
  | "monitor";

const ICONS: Record<IconName, ReactNode> = {
  menu: <path d="M4 6h16M4 12h16M4 18h10" />,
  wifi: (
    <>
      <path d="M5 12.55a11 11 0 0 1 14.08 0" />
      <path d="M1.42 9a16 16 0 0 1 21.16 0" />
      <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
      <path d="M12 20h.01" />
    </>
  ),
  star: (
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
  ),
  message: <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />,
  shield: (
    <>
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <path d="M9 12l2 2 4-4" />
    </>
  ),
  file: (
    <>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <path d="M14 2v6h6" />
      <path d="M16 13H8" />
      <path d="M16 17H8" />
      <path d="M10 9H8" />
    </>
  ),
  pin: (
    <>
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
      <circle cx="12" cy="10" r="3" />
    </>
  ),
  check: <path d="M20 6L9 17l-5-5" />,
  chevron: <path d="M9 18l6-6-6-6" />,
  phone: (
    <>
      <rect x="6" y="2" width="12" height="20" rx="3" />
      <path d="M11 18h2" />
    </>
  ),
  monitor: (
    <>
      <rect x="2" y="3" width="20" height="14" rx="2" />
      <path d="M8 21h8" />
      <path d="M12 17v4" />
    </>
  ),
  compass: (
    <>
      <circle cx="12" cy="12" r="10" />
      <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
    </>
  ),
};

export function Icon({
  name,
  size = 24,
  color = C.lime,
  stroke = 2,
}: {
  name: IconName;
  size?: number;
  color?: string;
  stroke?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {ICONS[name]}
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Brand + small primitives                                            */
/* ------------------------------------------------------------------ */

export function Wordmark({ height = 44 }: { height?: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={WORDMARK_SRC}
      width={Math.round(height * WORDMARK_RATIO)}
      height={height}
      alt=""
    />
  );
}

export function RingsMark({ size }: { size: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={RINGS_SRC} width={size} height={size} alt="" />;
}

export function Chip({
  icon,
  label,
  size = 21,
}: {
  icon?: IconName;
  label: string;
  size?: number;
}) {
  return (
    <div
      style={{ boxSizing: "border-box",
        display: "flex",
        alignItems: "center",
        gap: Math.round(size * 0.5),
        height: Math.round(size * 2.2),
        padding: `0 ${Math.round(size * 0.9)}px 0 ${Math.round(size * 0.75)}px`,
        borderRadius: 999,
        background: C.chip,
        border: `1px solid ${C.line}`,
        color: C.white,
        fontSize: size,
        fontWeight: 600,
      }}
    >
      {icon ? <Icon name={icon} size={size + 1} /> : null}
      <div style={{ boxSizing: "border-box", display: "flex" }}>{label}</div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Phone mockup                                                        */
/* ------------------------------------------------------------------ */

export const PHONE = { width: 316, height: 660, bezel: 9 } as const;
const SCREEN_W = PHONE.width - PHONE.bezel * 2; // 298
const SCREEN_H = PHONE.height - PHONE.bezel * 2;

export function Phone({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return (
    <div
      style={{ boxSizing: "border-box",
        position: "relative",
        display: "flex",
        width: PHONE.width,
        height: PHONE.height,
        borderRadius: 54,
        background: "#1D1D1F",
        border: "1.5px solid #3C3C40",
        boxShadow: "0 0 0 1px rgba(255,255,255,0.05)",
        padding: PHONE.bezel - 1.5,
        ...style,
      }}
    >
      {/* side buttons */}
      <div style={{ boxSizing: "border-box", position: "absolute", left: -4, top: 118, width: 3, height: 30, borderRadius: 2, background: "#2E2E32" }} />
      <div style={{ boxSizing: "border-box", position: "absolute", left: -4, top: 170, width: 3, height: 54, borderRadius: 2, background: "#2E2E32" }} />
      <div style={{ boxSizing: "border-box", position: "absolute", right: -4, top: 190, width: 3, height: 80, borderRadius: 2, background: "#2E2E32" }} />
      <div
        style={{ boxSizing: "border-box",
          position: "relative",
          display: "flex",
          width: SCREEN_W,
          height: SCREEN_H,
          borderRadius: 45,
          overflow: "hidden",
          background: C.paper,
        }}
      >
        {children}
      </div>
    </div>
  );
}

function StatusBar() {
  return (
    <>
      <div
        style={{ boxSizing: "border-box",
          position: "absolute",
          top: 9,
          left: (SCREEN_W - 88) / 2,
          width: 88,
          height: 26,
          borderRadius: 13,
          background: "#000",
        }}
      />
      <div style={{ boxSizing: "border-box", position: "absolute", top: 13, left: 26, display: "flex", color: C.white, fontSize: 12.5, fontWeight: 700 }}>
        9:41
      </div>
      <div style={{ boxSizing: "border-box", position: "absolute", top: 15, right: 24, display: "flex", alignItems: "flex-end", gap: 2 }}>
        {[4, 6, 8, 10].map((h) => (
          <div key={h} style={{ boxSizing: "border-box", width: 3, height: h, borderRadius: 1, background: C.white }} />
        ))}
        <div
          style={{ boxSizing: "border-box",
            display: "flex",
            marginLeft: 6,
            width: 20,
            height: 10,
            borderRadius: 3,
            border: "1px solid rgba(255,255,255,0.7)",
            padding: 1,
          }}
        >
          <div style={{ boxSizing: "border-box", display: "flex", width: "78%", height: "100%", borderRadius: 1.5, background: C.white }} />
        </div>
      </div>
    </>
  );
}

function Cover({ height = 108 }: { height?: number }) {
  return (
    <div
      style={{ boxSizing: "border-box",
        position: "absolute",
        top: 0,
        left: 0,
        width: SCREEN_W,
        height,
        display: "flex",
        backgroundImage:
          "radial-gradient(ellipse at 50% 120%, rgba(199,243,107,0.55) 0%, rgba(199,243,107,0) 62%), linear-gradient(180deg, #0B0B0B 0%, #161A0E 100%)",
      }}
    />
  );
}

function Identity({
  name,
  initial,
  top = 76,
}: {
  name: string;
  initial: string;
  top?: number;
}) {
  return (
    <>
      <div
        style={{ boxSizing: "border-box",
          position: "absolute",
          top,
          left: (SCREEN_W - 62) / 2,
          width: 62,
          height: 62,
          borderRadius: 19,
          background: C.ink,
          border: `3.5px solid ${C.paper}`,
          alignItems: "center",
          justifyContent: "center",
          display: "flex",
          color: C.lime,
          fontSize: 25,
          fontWeight: 800,
        }}
      >
        {initial}
      </div>
      <div
        style={{ boxSizing: "border-box",
          position: "absolute",
          top: top + 70,
          left: 14,
          width: SCREEN_W - 28,
          display: "flex",
          justifyContent: "center",
          color: C.ink,
          fontSize: name.length > 16 ? 16 : 19,
          fontWeight: 800,
          letterSpacing: -0.4,
          whiteSpace: "nowrap",
        }}
      >
        {name}
      </div>
      <div
        style={{ boxSizing: "border-box",
          position: "absolute",
          top: top + 96,
          left: 0,
          width: SCREEN_W,
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          gap: 5,
          color: C.paperMuted,
          fontSize: 10.5,
          fontWeight: 600,
        }}
      >
        <div style={{ boxSizing: "border-box", display: "flex" }}>Menu · Wi-Fi · Reviews</div>
      </div>
    </>
  );
}

type MenuItem = { name: string; desc: string; price: string; plate: string };

const MENU_ITEMS: MenuItem[] = [
  { name: "Smoked Chicken Burger", desc: "Brioche bun, smoked mayo, pickles", price: "Rs 1,290", plate: "#E3A04A" },
  { name: "Margherita Flatbread", desc: "Tomato, mozzarella, fresh basil", price: "Rs 990", plate: "#D8694F" },
  { name: "Cold Brew", desc: "Steeped 12 hours, over ice", price: "Rs 590", plate: "#7A5543" },
  { name: "Chocolate Fondant", desc: "Warm centre, vanilla cream", price: "Rs 890", plate: "#5E3B2E" },
];

function MenuRow({ item }: { item: MenuItem }) {
  return (
    <div
      style={{ boxSizing: "border-box",
        display: "flex",
        alignItems: "center",
        gap: 10,
        height: 68,
        padding: 8,
        borderRadius: 15,
        background: C.white,
        border: `1px solid ${C.paperLine}`,
      }}
    >
      <div
        style={{ boxSizing: "border-box",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: 52,
          height: 52,
          borderRadius: 11,
          background: "#F0EEE6",
        }}
      >
        <div
          style={{ boxSizing: "border-box",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 40,
            height: 40,
            borderRadius: 20,
            background: C.white,
            boxShadow: "0 2px 5px rgba(0,0,0,0.12)",
          }}
        >
          <div style={{ boxSizing: "border-box", display: "flex", width: 26, height: 26, borderRadius: 13, background: item.plate }} />
        </div>
      </div>
      <div style={{ boxSizing: "border-box", display: "flex", flexDirection: "column", flex: 1, gap: 3 }}>
        <div style={{ boxSizing: "border-box", display: "flex", color: C.ink, fontSize: 12.5, fontWeight: 700, letterSpacing: -0.2, whiteSpace: "nowrap" }}>
          {item.name}
        </div>
        <div style={{ boxSizing: "border-box", display: "flex", color: C.paperMuted, fontSize: 9.5, fontWeight: 500, whiteSpace: "nowrap" }}>
          {item.desc}
        </div>
        <div style={{ boxSizing: "border-box", display: "flex", color: C.ink, fontSize: 12, fontWeight: 800 }}>{item.price}</div>
      </div>
    </div>
  );
}

function ActionTile({ icon, label, primary }: { icon: IconName; label: string; primary?: boolean }) {
  return (
    <div
      style={{ boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "flex-start",
        gap: 6,
        flex: 1,
        height: 56,
        padding: "0 11px",
        borderRadius: 14,
        background: primary ? C.lime : C.white,
        border: primary ? `1px solid ${C.lime}` : `1px solid ${C.paperLine}`,
      }}
    >
      <Icon name={icon} size={15} color={C.ink} stroke={2.2} />
      <div style={{ boxSizing: "border-box", display: "flex", color: C.ink, fontSize: 10.5, fontWeight: 700 }}>{label}</div>
    </div>
  );
}

/** Guest page: header, quick actions, digital menu. */
export function MenuScreen({ name, initial }: { name: string; initial: string }) {
  return (
    <>
      <Cover />
      <StatusBar />
      <Identity name={name} initial={initial} />
      <div style={{ boxSizing: "border-box", position: "absolute", top: 200, left: 14, width: SCREEN_W - 28, display: "flex", gap: 8 }}>
        <ActionTile icon="wifi" label="Wi-Fi" primary />
        <ActionTile icon="pin" label="Directions" />
        <ActionTile icon="star" label="Review" />
      </div>
      <div
        style={{ boxSizing: "border-box",
          position: "absolute",
          top: 272,
          left: 16,
          width: SCREEN_W - 32,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div style={{ boxSizing: "border-box", display: "flex", color: C.ink, fontSize: 15, fontWeight: 800, letterSpacing: -0.3 }}>Menu</div>
        <div style={{ boxSizing: "border-box", display: "flex", color: C.paperMuted, fontSize: 10.5, fontWeight: 600 }}>24 items</div>
      </div>
      <div style={{ boxSizing: "border-box", position: "absolute", top: 300, left: 14, display: "flex", gap: 6 }}>
        {["All", "Starters", "Mains", "Drinks"].map((c, i) => (
          <div
            key={c}
            style={{ boxSizing: "border-box",
              display: "flex",
              alignItems: "center",
              height: 26,
              padding: "0 12px",
              borderRadius: 13,
              background: i === 0 ? C.ink : C.white,
              border: `1px solid ${i === 0 ? C.ink : C.paperLine}`,
              color: i === 0 ? C.white : C.ink,
              fontSize: 10.5,
              fontWeight: 700,
            }}
          >
            {c}
          </div>
        ))}
      </div>
      <div
        style={{ boxSizing: "border-box",
          position: "absolute",
          top: 338,
          left: 14,
          width: SCREEN_W - 28,
          display: "flex",
          flexDirection: "column",
          gap: 8,
        }}
      >
        {MENU_ITEMS.map((m) => (
          <MenuRow key={m.name} item={m} />
        ))}
      </div>
    </>
  );
}

function HubRow({ icon, title, sub, primary }: { icon: IconName; title: string; sub: string; primary?: boolean }) {
  return (
    <div
      style={{ boxSizing: "border-box",
        display: "flex",
        alignItems: "center",
        gap: 11,
        height: 58,
        padding: "0 12px",
        borderRadius: 15,
        background: primary ? C.lime : C.white,
        border: `1px solid ${primary ? C.lime : C.paperLine}`,
      }}
    >
      <div
        style={{ boxSizing: "border-box",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: 32,
          height: 32,
          borderRadius: 10,
          background: primary ? "rgba(17,17,17,0.10)" : "#F1F1EC",
        }}
      >
        <Icon name={icon} size={16} color={C.ink} stroke={2.2} />
      </div>
      <div style={{ boxSizing: "border-box", display: "flex", flexDirection: "column", flex: 1, gap: 2 }}>
        <div style={{ boxSizing: "border-box", display: "flex", color: C.ink, fontSize: 12.5, fontWeight: 800, letterSpacing: -0.2 }}>{title}</div>
        <div style={{ boxSizing: "border-box", display: "flex", color: primary ? "rgba(17,17,17,0.7)" : C.paperMuted, fontSize: 9.5, fontWeight: 600 }}>
          {sub}
        </div>
      </div>
      <Icon name="chevron" size={15} color={primary ? C.ink : "#9A9A93"} stroke={2.4} />
    </div>
  );
}

/** Guest page: every tool a guest reaches for. */
export function HubScreen({ name, initial }: { name: string; initial: string }) {
  return (
    <>
      <Cover />
      <StatusBar />
      <Identity name={name} initial={initial} />
      <div
        style={{ boxSizing: "border-box",
          position: "absolute",
          top: 200,
          left: 14,
          width: SCREEN_W - 28,
          display: "flex",
          flexDirection: "column",
          gap: 8,
        }}
      >
        <HubRow icon="wifi" title="Wi-Fi" sub="Tap to copy the password" primary />
        <HubRow icon="menu" title="Digital menu" sub="Search, categories, photos" />
        <HubRow icon="star" title="Google review" sub="Tell others about your visit" />
        <HubRow icon="message" title="Private feedback" sub="Goes only to the owner" />
        <HubRow icon="pin" title="Directions" sub="Open in Maps" />
      </div>
    </>
  );
}

/** Phone home screen with the Mooko icon added (install page). */
export function HomeScreen() {
  const tints = [
    0.13, 0.09, 0.15, 0.10,
    0.10, 0.14, "MOOKO", 0.11,
    0.15, 0.09, 0.12, 0.14,
    0.11, 0.13, 0.09, 0.15,
    0.12, 0.10, 0.14, 0.09,
  ].map((t) => (t === "MOOKO" ? t : `rgba(255,255,255,${t})`));
  const tile = 56;
  return (
    <>
      <div
        style={{ boxSizing: "border-box",
          position: "absolute",
          top: 0,
          left: 0,
          width: SCREEN_W,
          height: SCREEN_H,
          display: "flex",
          backgroundImage:
            "radial-gradient(circle at 50% 38%, rgba(199,243,107,0.34) 0%, rgba(199,243,107,0) 58%), linear-gradient(180deg, #151912 0%, #0B0B0B 100%)",
        }}
      />
      <StatusBar />
      <div
        style={{ boxSizing: "border-box",
          position: "absolute",
          top: 84,
          left: 17,
          width: SCREEN_W - 34,
          display: "flex",
          flexWrap: "wrap",
          rowGap: 26,
          columnGap: 10,
        }}
      >
        {tints.map((t, i) =>
          t === "MOOKO" ? (
            <div key={i} style={{ boxSizing: "border-box", display: "flex", flexDirection: "column", alignItems: "center", gap: 6, width: tile }}>
              <div
                style={{ boxSizing: "border-box",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: tile,
                  height: tile,
                  borderRadius: 15,
                  background: C.ink,
                  border: `2.5px solid ${C.lime}`,
                  boxShadow: "0 0 26px rgba(199,243,107,0.55)",
                }}
              >
                <RingsMark size={46} />
              </div>
              <div style={{ boxSizing: "border-box", display: "flex", color: C.white, fontSize: 10.5, fontWeight: 700 }}>Mooko</div>
            </div>
          ) : (
            <div key={i} style={{ boxSizing: "border-box", display: "flex", flexDirection: "column", alignItems: "center", width: tile }}>
              <div style={{ boxSizing: "border-box", display: "flex", width: tile, height: tile, borderRadius: 15, background: t }} />
            </div>
          ),
        )}
      </div>
      <div
        style={{ boxSizing: "border-box",
          position: "absolute",
          bottom: 16,
          left: 14,
          width: SCREEN_W - 28,
          height: 74,
          borderRadius: 26,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 12px",
          background: "rgba(255,255,255,0.12)",
        }}
      >
        {[0, 1, 2, 3].map((i) => (
          <div key={i} style={{ boxSizing: "border-box", display: "flex", width: tile, height: tile, borderRadius: 15, background: "rgba(255,255,255,0.14)" }} />
        ))}
      </div>
    </>
  );
}
