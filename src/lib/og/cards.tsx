import type { ReactNode } from "react";
import { C, FONT_FAMILY, OG_SIZE } from "./tokens";
import {
  Chip,
  HomeScreen,
  HubScreen,
  Icon,
  MenuScreen,
  Phone,
  RingsMark,
  Wordmark,
  type IconName,
} from "./ui";

/* ------------------------------------------------------------------ */
/* Shared frame                                                        */
/* ------------------------------------------------------------------ */

function Frame({ children }: { children: ReactNode }) {
  return (
    <div
      style={{ boxSizing: "border-box",
        position: "relative",
        display: "flex",
        width: OG_SIZE.width,
        height: OG_SIZE.height,
        background: C.bg,
        fontFamily: FONT_FAMILY,
        color: C.white,
        overflow: "hidden",
      }}
    >
      {children}
    </div>
  );
}

function Glow({ cx, cy, size = 640, alpha = 0.2 }: { cx: number; cy: number; size?: number; alpha?: number }) {
  return (
    <div
      style={{ boxSizing: "border-box",
        position: "absolute",
        left: cx - size / 2,
        top: cy - size / 2,
        width: size,
        height: size,
        display: "flex",
        backgroundImage: `radial-gradient(circle at 50% 50%, rgba(199,243,107,${alpha}) 0%, rgba(199,243,107,0) 62%)`,
      }}
    />
  );
}

type ChipDef = { icon?: IconName; label: string };

type SupportText = string | string[];

function Support({ text, size = 28, marginTop = 24 }: { text: SupportText; size?: number; marginTop?: number }) {
  const lines = Array.isArray(text) ? text : [text];
  return (
    <div
      style={{
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        marginTop,
        maxWidth: 600,
        fontSize: size,
        fontWeight: 500,
        lineHeight: 1.38,
        color: C.muted,
      }}
    >
      {lines.map((l) => (
        <div key={l} style={{ boxSizing: "border-box", display: "flex" }}>
          {l}
        </div>
      ))}
    </div>
  );
}


function TextColumn({
  lines,
  size,
  support,
  chips,
  width = 700,
}: {
  lines: string[];
  size: number;
  support: string | string[];
  chips: ChipDef[];
  width?: number;
}) {
  return (
    <div
      style={{ boxSizing: "border-box",
        position: "absolute",
        left: 64,
        top: 56,
        bottom: 62,
        width,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
      }}
    >
      <div style={{ boxSizing: "border-box", display: "flex" }}>
        <Wordmark height={44} />
      </div>
      <div style={{ boxSizing: "border-box", display: "flex", flexDirection: "column" }}>
        <div style={{ boxSizing: "border-box", display: "flex", flexDirection: "column" }}>
          {lines.map((line, i) => (
            <div
              key={line}
              style={{ boxSizing: "border-box",
                display: "flex",
                fontSize: size,
                fontWeight: 800,
                lineHeight: 1.06,
                letterSpacing: -size * 0.034,
                color: i === lines.length - 1 ? C.lime : C.white,
              }}
            >
              {line}
            </div>
          ))}
        </div>
        <Support text={support} />
        <div style={{ boxSizing: "border-box", display: "flex", flexWrap: "wrap", gap: 12, marginTop: 32, maxWidth: 620 }}>
          {chips.map((c) => (
            <Chip key={c.label} icon={c.icon} label={c.label} size={22} />
          ))}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Marketing pages with a phone                                        */
/* ------------------------------------------------------------------ */

export type PhoneScreen = "menu" | "hub" | "home";

export function PhoneCard({
  lines,
  size = 64,
  support,
  chips,
  screen,
  restaurant = { name: "Olive & Ember", initial: "O" },
}: {
  lines: string[];
  size?: number;
  support: SupportText;
  chips: ChipDef[];
  screen: PhoneScreen;
  restaurant?: { name: string; initial: string };
}) {
  return (
    <Frame>
      <Glow cx={958} cy={330} />
      <TextColumn lines={lines} size={size} support={support} chips={chips} />
      <div style={{ boxSizing: "border-box", position: "absolute", left: 800, top: 56, display: "flex" }}>
        <Phone>
          {screen === "menu" ? (
            <MenuScreen name={restaurant.name} initial={restaurant.initial} />
          ) : screen === "hub" ? (
            <HubScreen name={restaurant.name} initial={restaurant.initial} />
          ) : (
            <HomeScreen />
          )}
        </Phone>
      </div>
    </Frame>
  );
}

/* ------------------------------------------------------------------ */
/* Pricing (no phone): trial card                                      */
/* ------------------------------------------------------------------ */

export function TrialCard({
  lines,
  support,
  chips,
}: {
  lines: string[];
  support: SupportText;
  chips: ChipDef[];
}) {
  const perks = ["No setup fee", "No card needed", "Cancel anytime"];
  return (
    <Frame>
      <Glow cx={940} cy={315} size={720} alpha={0.16} />
      <TextColumn lines={lines} size={66} support={support} chips={chips} width={640} />
      <div
        style={{ boxSizing: "border-box",
          position: "absolute",
          left: 690,
          top: 86,
          width: 450,
          height: 458,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 38,
          borderRadius: 36,
          background: "linear-gradient(180deg, #1D1D1D 0%, #151515 100%)",
          border: `1px solid ${C.line}`,
        }}
      >
        <div style={{ boxSizing: "border-box", display: "flex", flexDirection: "column" }}>
          <div
            style={{ boxSizing: "border-box",
              display: "flex",
              alignSelf: "flex-start",
              alignItems: "center",
              height: 34,
              padding: "0 16px",
              borderRadius: 17,
              background: C.lime,
              color: C.ink,
              fontSize: 16,
              fontWeight: 800,
            }}
          >
            Free trial
          </div>
          <div style={{ boxSizing: "border-box", display: "flex", alignItems: "baseline", marginTop: 14 }}>
            <div style={{ boxSizing: "border-box", display: "flex", fontSize: 164, fontWeight: 800, lineHeight: 1, letterSpacing: -8, color: C.lime }}>
              30
            </div>
            <div style={{ boxSizing: "border-box", display: "flex", marginLeft: 14, fontSize: 32, fontWeight: 700, color: C.white, whiteSpace: "nowrap" }}>days free</div>
          </div>
        </div>
        <div style={{ boxSizing: "border-box", display: "flex", flexDirection: "column", gap: 16 }}>
          {perks.map((p) => (
            <div key={p} style={{ boxSizing: "border-box", display: "flex", alignItems: "center", gap: 14 }}>
              <div
                style={{ boxSizing: "border-box",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 30,
                  height: 30,
                  borderRadius: 15,
                  background: "rgba(199,243,107,0.16)",
                }}
              >
                <Icon name="check" size={17} stroke={3} />
              </div>
              <div style={{ boxSizing: "border-box", display: "flex", fontSize: 24, fontWeight: 600 }}>{p}</div>
            </div>
          ))}
        </div>
      </div>
    </Frame>
  );
}

/* ------------------------------------------------------------------ */
/* Legal pages                                                         */
/* ------------------------------------------------------------------ */

export function LegalCard({
  title,
  support,
  icon,
}: {
  title: string[];
  support: SupportText;
  icon: IconName;
}) {
  return (
    <Frame>
      <Glow cx={940} cy={315} size={700} alpha={0.14} />
      <div
        style={{ boxSizing: "border-box",
          position: "absolute",
          left: 64,
          top: 56,
          bottom: 62,
          width: 680,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        <div style={{ boxSizing: "border-box", display: "flex" }}>
          <Wordmark height={44} />
        </div>
        <div style={{ boxSizing: "border-box", display: "flex", flexDirection: "column" }}>
          {title.map((l, i) => (
            <div
              key={l}
              style={{ boxSizing: "border-box",
                display: "flex",
                fontSize: 78,
                fontWeight: 800,
                lineHeight: 1.04,
                letterSpacing: -2.6,
                color: i === title.length - 1 ? C.lime : C.white,
              }}
            >
              {l}
            </div>
          ))}
          <Support text={support} size={30} marginTop={26} />
        </div>
      </div>
      <div
        style={{ boxSizing: "border-box",
          position: "absolute",
          left: 800,
          top: 150,
          width: 330,
          height: 330,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 84,
          background: "linear-gradient(180deg, #1F1F1F 0%, #151515 100%)",
          border: `1px solid ${C.line}`,
        }}
      >
        <div
          style={{ boxSizing: "border-box",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 190,
            height: 190,
            borderRadius: 56,
            background: "rgba(199,243,107,0.12)",
            border: "1.5px solid rgba(199,243,107,0.35)",
          }}
        >
          <Icon name={icon} size={104} stroke={1.7} />
        </div>
      </div>
    </Frame>
  );
}

/* ------------------------------------------------------------------ */
/* Per-restaurant public page (/b/[slug])                              */
/* ------------------------------------------------------------------ */

/** Keeps only glyphs Plus Jakarta Sans (latin) can draw; returns null when nothing usable is left. */
export function toRenderableName(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const cleaned = raw
    .normalize("NFC")
    // Basic Latin + Latin-1 + common typographic punctuation
    .replace(/[^ -~¡-ÿ‘’“”–—…]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!/[A-Za-z0-9]/.test(cleaned)) return null;
  return cleaned.length > 56 ? `${cleaned.slice(0, 55).trimEnd()}…` : cleaned;
}

function nameSize(name: string) {
  const n = name.length;
  if (n <= 12) return 92;
  if (n <= 18) return 78;
  if (n <= 28) return 64;
  if (n <= 40) return 52;
  return 44;
}

export function RestaurantCard({ name }: { name: string | null }) {
  const display = name ?? "Scan for the menu";
  const initial = (name ?? "M").trim().charAt(0).toUpperCase() || "M";
  const size = nameSize(display);
  const phoneName = display.length > 22 ? `${display.slice(0, 21).trimEnd()}…` : display;
  return (
    <Frame>
      <Glow cx={958} cy={330} />
      <div
        style={{ boxSizing: "border-box",
          position: "absolute",
          left: 64,
          top: 56,
          bottom: 62,
          width: 690,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        <div style={{ boxSizing: "border-box", display: "flex" }}>
          <Wordmark height={44} />
        </div>
        <div style={{ boxSizing: "border-box", display: "flex", flexDirection: "column" }}>
          <div
            style={{ boxSizing: "border-box",
              display: "flex",
              alignSelf: "flex-start",
              alignItems: "center",
              height: 38,
              padding: "0 18px",
              borderRadius: 19,
              background: "rgba(199,243,107,0.14)",
              border: "1px solid rgba(199,243,107,0.35)",
              color: C.lime,
              fontSize: 19,
              fontWeight: 700,
            }}
          >
            Scan. Tap. Explore.
          </div>
          <div
            style={{ boxSizing: "border-box",
              display: "flex",
              marginTop: 22,
              maxWidth: 690,
              fontSize: size,
              fontWeight: 800,
              lineHeight: 1.05,
              letterSpacing: -size * 0.032,
              color: C.white,
            }}
          >
            {display}
          </div>
          <Support text={["Menu, Wi-Fi, directions", "and reviews in one place."]} marginTop={22} />
          <div style={{ boxSizing: "border-box", display: "flex", flexWrap: "wrap", gap: 12, marginTop: 30 }}>
            <Chip icon="menu" label="Menu" />
            <Chip icon="wifi" label="Wi-Fi" />
            <Chip icon="pin" label="Directions" />
            <Chip icon="star" label="Reviews" />
          </div>
        </div>
      </div>
      <div style={{ boxSizing: "border-box", position: "absolute", left: 800, top: 56, display: "flex" }}>
        <Phone>
          <HubScreen name={phoneName} initial={initial} />
        </Phone>
      </div>
    </Frame>
  );
}

/* ------------------------------------------------------------------ */
/* Per-restaurant share card with a scannable QR (/b/[slug])           */
/* ------------------------------------------------------------------ */

const QR_CARD = 330;
const QR_IMG = 274; // white padding (28px) + qrcode's own 2-module margin = a quiet zone of 4+ modules

/**
 * Name + QR card for a restaurant's public page. `name` null: generic headline.
 * `qrSrc` null (missing, unpublished or suspended restaurant): no QR, the Mooko mark instead.
 */
export function RestaurantQrCard({ name, qrSrc }: { name: string | null; qrSrc: string | null }) {
  const display = name ?? "Scan for the menu";
  const size = nameSize(display);
  const groupTop = (OG_SIZE.height - (QR_CARD + 18 + 30)) / 2;
  return (
    <Frame>
      <Glow cx={970} cy={300} size={700} alpha={0.16} />
      <div
        style={{
          boxSizing: "border-box",
          position: "absolute",
          left: 64,
          top: 56,
          bottom: 62,
          width: 680,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        <div style={{ boxSizing: "border-box", display: "flex" }}>
          <Wordmark height={44} />
        </div>
        <div style={{ boxSizing: "border-box", display: "flex", flexDirection: "column" }}>
          <div
            style={{
              boxSizing: "border-box",
              display: "flex",
              alignSelf: "flex-start",
              alignItems: "center",
              height: 38,
              padding: "0 18px",
              borderRadius: 19,
              background: C.lime,
              color: C.ink,
              fontSize: 19,
              fontWeight: 800,
            }}
          >
            Scan. Tap. Explore.
          </div>
          <div
            style={{
              boxSizing: "border-box",
              display: "block",
              marginTop: 22,
              maxWidth: 680,
              maxHeight: Math.ceil(size * 1.06 * 2),
              overflow: "hidden",
              lineClamp: 2,
              fontSize: size,
              fontWeight: 800,
              lineHeight: 1.06,
              letterSpacing: -size * 0.032,
              color: C.white,
            }}
          >
            {display}
          </div>
          <Support text="Menu, Wi-Fi, directions and reviews in one place." size={26} marginTop={22} />
        </div>
      </div>
      <div
        style={{
          boxSizing: "border-box",
          position: "absolute",
          left: 806,
          top: groupTop,
          width: QR_CARD,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
        }}
      >
        {qrSrc ? (
          <div
            style={{
              boxSizing: "border-box",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: QR_CARD,
              height: QR_CARD,
              borderRadius: 28,
              background: C.white,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qrSrc} width={QR_IMG} height={QR_IMG} alt="" />
          </div>
        ) : (
          <div
            style={{
              boxSizing: "border-box",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: QR_CARD,
              height: QR_CARD,
              borderRadius: 28,
              background: "linear-gradient(180deg, #1F1F1F 0%, #151515 100%)",
              border: `1px solid ${C.line}`,
            }}
          >
            <RingsMark size={170} />
          </div>
        )}
        <div
          style={{
            boxSizing: "border-box",
            display: "flex",
            marginTop: 18,
            height: 30,
            alignItems: "center",
            color: C.lime,
            fontSize: 24,
            fontWeight: 700,
          }}
        >
          {qrSrc ? "Scan to open" : "Powered by Mooko"}
        </div>
      </div>
    </Frame>
  );
}