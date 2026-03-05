import {
  useState,
  useEffect,
  useCallback,
  useRef,
  type ReactNode,
} from "react";

const ANIME_URLS = [
  "https://api.dicebear.com/7.x/adventurer-neutral/svg?seed=sakura&backgroundColor=transparent",
  "https://api.dicebear.com/7.x/adventurer-neutral/svg?seed=naruto&backgroundColor=transparent",
  "https://api.dicebear.com/7.x/adventurer-neutral/svg?seed=goku&backgroundColor=transparent",
  "https://api.dicebear.com/7.x/adventurer-neutral/svg?seed=sailor&backgroundColor=transparent",
  "https://api.dicebear.com/7.x/adventurer-neutral/svg?seed=pikachu&backgroundColor=transparent",
  "https://api.dicebear.com/7.x/adventurer-neutral/svg?seed=totoro&backgroundColor=transparent",
  "https://api.dicebear.com/7.x/adventurer-neutral/svg?seed=evangelion&backgroundColor=transparent",
  "https://api.dicebear.com/7.x/adventurer-neutral/svg?seed=jojo&backgroundColor=transparent",
];

const FISH_COLORS = [
  "#FF6B35",
  "#2EC4B6",
  "#E71D36",
  "#FF9F1C",
  "#5C946E",
  "#A01A7D",
  "#3BCEAC",
  "#0EAD69",
  "#DB5461",
  "#F7C59F",
  "#6A0572",
  "#48BFE3",
];

interface AnimeChar {
  id: number;
  url: string;
  top: number;
  left: number;
  size: number;
  rotation: number;
}

interface FishData {
  id: number;
  color: string;
  top: number;
  size: number;
  duration: number;
  direction: "left" | "right";
  delay: number;
  bobAmount: number;
}

function FishSvg({
  color,
  size,
  flip,
}: {
  color: string;
  size: number;
  flip: boolean;
}) {
  return (
    <svg
      width={size}
      height={size * 0.6}
      viewBox="0 0 100 60"
      style={{ transform: flip ? "scaleX(-1)" : undefined }}
    >
      <ellipse cx="45" cy="30" rx="35" ry="20" fill={color} />
      <polygon points="75,30 95,10 95,50" fill={color} />
      <circle cx="25" cy="25" r="5" fill="white" />
      <circle cx="23" cy="24" r="2.5" fill="black" />
      <polygon points="45,15 55,0 60,15" fill={color} opacity="0.7" />
      <ellipse cx="45" cy="42" rx="12" ry="6" fill={color} opacity="0.5" />
      <path
        d="M 12 30 Q 15 33 12 36"
        stroke="black"
        strokeWidth="1.5"
        fill="none"
      />
    </svg>
  );
}

function generateFish(count: number): FishData[] {
  return Array.from({ length: count }, (_, i) => ({
    id: i,
    color: FISH_COLORS[i % FISH_COLORS.length],
    top: 5 + Math.random() * 85,
    size: 40 + Math.random() * 110,
    duration: 5 + Math.random() * 10,
    direction: Math.random() > 0.5 ? ("left" as const) : ("right" as const),
    delay: Math.random() * -15,
    bobAmount: 5 + Math.random() * 20,
  }));
}

function EpilepsyWarning({ onDismiss }: { onDismiss: () => void }) {
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 99999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "rgba(0,0,0,0.95)",
      }}
    >
      <div
        style={{
          maxWidth: 500,
          padding: 40,
          borderRadius: 16,
          border: "3px solid #FF0000",
          backgroundColor: "#1a1a1a",
          textAlign: "center",
          color: "white",
        }}
      >
        <div style={{ fontSize: 64, marginBottom: 16 }}>⚠️</div>
        <h2
          style={{
            fontSize: 28,
            fontWeight: 900,
            color: "#FF0000",
            marginBottom: 12,
          }}
        >
          EPILEPSY WARNING
        </h2>
        <p
          style={{
            fontSize: 16,
            lineHeight: 1.6,
            color: "#ccc",
            marginBottom: 24,
          }}
        >
          This page contains <strong style={{ color: "#FF4444" }}>rapidly flashing lights</strong>,{" "}
          <strong style={{ color: "#FF4444" }}>strobing colors</strong>, and{" "}
          <strong style={{ color: "#FF4444" }}>intense visual effects</strong>{" "}
          that may cause discomfort or trigger seizures in people with
          photosensitive epilepsy.
        </p>
        <p
          style={{
            fontSize: 14,
            color: "#888",
            marginBottom: 32,
          }}
        >
          Proceed at your own risk. You have been warned.
        </p>
        <button
          onClick={onDismiss}
          style={{
            padding: "14px 48px",
            fontSize: 18,
            fontWeight: 800,
            backgroundColor: "#FF0000",
            color: "white",
            border: "none",
            borderRadius: 8,
            cursor: "pointer",
            textTransform: "uppercase",
            letterSpacing: 2,
          }}
        >
          I Understand — Enter the Chaos
        </button>
      </div>
    </div>
  );
}

export function ChaosOverlay({ children }: { children: ReactNode }) {
  const [warned, setWarned] = useState(false);
  const [strobeColor, setStrobeColor] = useState("#000000");
  const [animeChars, setAnimeChars] = useState<AnimeChar[]>([]);
  const [fish] = useState<FishData[]>(() => generateFish(12));
  const animeIdRef = useRef(0);
  const mousePos = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      mousePos.current = { x: e.clientX, y: e.clientY };
    };
    window.addEventListener("mousemove", handler);
    return () => window.removeEventListener("mousemove", handler);
  }, []);

  useEffect(() => {
    if (!warned) return;
    const id = setInterval(() => {
      setStrobeColor((prev) =>
        prev === "#FF0000" ? "#000000" : "#FF0000"
      );
    }, 10);
    return () => clearInterval(id);
  }, [warned]);

  useEffect(() => {
    if (!warned) return;
    const spawn = () => {
      const id = animeIdRef.current++;
      const char: AnimeChar = {
        id,
        url: ANIME_URLS[Math.floor(Math.random() * ANIME_URLS.length)],
        top: Math.random() * 80,
        left: Math.random() * 80,
        size: 80 + Math.random() * 170,
        rotation: -45 + Math.random() * 90,
      };
      setAnimeChars((prev) => [...prev, char]);
      setTimeout(() => {
        setAnimeChars((prev) => prev.filter((c) => c.id !== id));
      }, 1000 + Math.random() * 1000);
    };

    const scheduleNext = () => {
      const delay = 500 + Math.random() * 300;
      return setTimeout(() => {
        spawn();
        timerRef = scheduleNext();
      }, delay);
    };

    let timerRef = scheduleNext();
    return () => clearTimeout(timerRef);
  }, [warned]);

  const dodgeButton = useCallback((e: Event) => {
    const target = e.target as HTMLElement;
    if (target.tagName !== "BUTTON") return;
    if (target.closest("[data-chaos-warning]")) return;

    const mx = mousePos.current.x;
    const my = mousePos.current.y;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let newX: number, newY: number;
    let attempts = 0;
    do {
      newX = Math.random() * (vw - 200);
      newY = Math.random() * (vh - 100);
      attempts++;
    } while (
      Math.hypot(newX - mx, newY - my) < 200 &&
      attempts < 20
    );

    target.style.position = "fixed";
    target.style.left = `${newX}px`;
    target.style.top = `${newY}px`;
    target.style.zIndex = "9000";
    target.style.transition = "left 0.1s, top 0.1s";
  }, []);

  useEffect(() => {
    if (!warned) return;
    document.addEventListener("mouseenter", dodgeButton, true);
    return () =>
      document.removeEventListener("mouseenter", dodgeButton, true);
  }, [warned, dodgeButton]);

  useEffect(() => {
    if (warned) {
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [warned]);

  if (!warned) {
    return (
      <div data-chaos-warning>
        <EpilepsyWarning onDismiss={() => setWarned(true)} />
      </div>
    );
  }

  return (
    <div style={{ position: "relative", minHeight: "100vh" }}>
      <div
        className="chaos-strobe"
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 0,
          backgroundColor: strobeColor,
          pointerEvents: "none",
        }}
      />

      <div
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 5,
          pointerEvents: "none",
          overflow: "hidden",
        }}
      >
        {fish.map((f) => (
          <div
            key={f.id}
            className={
              f.direction === "right"
                ? "chaos-swim-right"
                : "chaos-swim-left"
            }
            style={{
              position: "absolute",
              top: `${f.top}%`,
              animationDuration: `${f.duration}s`,
              animationDelay: `${f.delay}s`,
              animationTimingFunction: "linear",
              animationIterationCount: "infinite",
              // @ts-expect-error CSS custom property for bob amount
              "--bob": `${f.bobAmount}px`,
            }}
          >
            <FishSvg
              color={f.color}
              size={f.size}
              flip={f.direction === "left"}
            />
          </div>
        ))}
      </div>

      <div
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 50,
          pointerEvents: "none",
          overflow: "hidden",
        }}
      >
        {animeChars.map((char) => (
          <img
            key={char.id}
            src={char.url}
            alt=""
            className="chaos-anime-pop"
            style={{
              position: "absolute",
              top: `${char.top}%`,
              left: `${char.left}%`,
              width: char.size,
              height: char.size,
              transform: `rotate(${char.rotation}deg)`,
              borderRadius: "50%",
              border: "3px solid hotpink",
              boxShadow: "0 0 20px hotpink, 0 0 40px magenta",
            }}
          />
        ))}
      </div>

      <div style={{ position: "relative", zIndex: 10 }}>{children}</div>
    </div>
  );
}
