import { useEffect, useRef, useState } from "react";
import "./HollowScene.css";

function daytime() {
  const hour = new Date().getHours();
  return hour >= 10 && hour < 20;
}

export default function HollowScene({ page }: { page: string }) {
  const [day, setDay] = useState(daytime);
  const phone = page === "einstellungen";
  const canvas = useRef<HTMLCanvasElement>(null);
  const manRef = useRef<HTMLImageElement>(null);
  const phoneRef = useRef<HTMLImageElement>(null);
  const previous = useRef(phone);

  useEffect(() => {
    const update = () => setDay(daytime());
    const timer = window.setInterval(update, 15000);
    window.addEventListener("focus", update);
    document.addEventListener("visibilitychange", update);

    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  useEffect(() => {
    const c = canvas.current;
    const man = manRef.current;
    const mobile = phoneRef.current;

    if (!c || !man || !mobile) return;

    const old = previous.current ? mobile : man;
    const next = phone ? mobile : man;
    previous.current = phone;

    const finish = () => {
      if (!phone) {
        man.style.animation = "none";
        void man.offsetWidth;
        man.style.removeProperty("animation");
      }

      c.style.display = "none";
      man.style.visibility = phone ? "hidden" : "visible";
      mobile.style.visibility = phone ? "visible" : "hidden";
    };

    if (
      old === next ||
      !old.naturalWidth ||
      !next.naturalWidth ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      finish();
      return;
    }

    const ctx = c.getContext("2d");
    if (!ctx) {
      finish();
      return;
    }

    const w = 360;
    const h = 436;
    c.width = w;
    c.height = h;

    function snapshot(img: HTMLImageElement) {
      const buffer = document.createElement("canvas");
      buffer.width = w;
      buffer.height = h;
      const b = buffer.getContext("2d")!;
      const width = h * img.naturalWidth / img.naturalHeight;
      b.drawImage(img, (w-width)/2, 0, width, h);
      return buffer;
    }

    const before = snapshot(old);
    const after = snapshot(next);

    const alphaBefore = before.getContext("2d")!
      .getImageData(0,0,w,h).data;
    const alphaAfter = after.getContext("2d")!
      .getImageData(0,0,w,h).data;

    function visiblePixel(
      data: Uint8ClampedArray,
      x: number,
      y: number
    ) {
      for (let dy = -8; dy <= 8; dy += 4) {
        for (let dx = -8; dx <= 8; dx += 4) {
          const px = x + dx;
          const py = y + dy;
          if (px < 0 || py < 0 || px >= w || py >= h)
            continue;
          if (data[(py*w+px)*4+3] > 65)
            return true;
        }
      }
      return false;
    }


    const cells: { x: number; y: number; delay: number; light: boolean; size: number }[] = [];

    for (let y = 0; y < h; y += 8) {
      for (let x = 0; x < w; x += 8) {
        cells.push({
          x, y,
          delay: Math.random() * 0.48 + (1-y/h) * 0.24,
          light: Math.random() < 0.12,
          size: 3 + Math.random() * 5
        });
      }
    }

    c.style.display = "block";
    man.style.visibility = "hidden";
    mobile.style.visibility = "hidden";

    
    if (!phone) {
      man.style.animation = "none";
    }

    const start = performance.now();

    let frame = 0;

    function animate(now: number) {
      const progress = Math.min(1, (now-start)/700);

      ctx!.clearRect(0, 0, w, h);

      for (const cell of cells) {
        const {x,y,delay,light,size} = cell;
        const p = Math.max(0, Math.min(1,
          (progress-delay)/0.28
        ));

        const source = p < 0.5 ? before : after;
        ctx!.globalAlpha = Math.abs(p*2-1);

        ctx!.drawImage(
          source,x,y,8,8,
          x,y,8,8
        );

        
        if (
          light && p > 0 && p < 1 &&
          visiblePixel(
            p < 0.5 ? alphaBefore : alphaAfter,
            x + 4,
            y + 4
          )
        ) {

          ctx!.globalAlpha = Math.sin(p*Math.PI)*0.55;
          ctx!.fillStyle = "#75eaff";
          ctx!.fillRect(x,y-p*9,size,size);
        }
      }

      ctx!.globalAlpha = 1;

      if (progress < 1) {
        frame = requestAnimationFrame(animate);
      } else {
        finish();
      }
    }

    frame = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(frame);
      finish();
    };
  }, [phone]);

  return (
    <div className="ht-scene" aria-hidden="true">
      <div className="ht-landscape">
        <div
          className="ht-day"
          style={{ opacity: day ? 1 : 0 }}
        />
      </div>

      <div className="ht-foreground">
        <img
          ref={manRef}
          className="ht-man"
          src={import.meta.env.BASE_URL+'hollowtrack-man.gif'}
          alt=""
        />
        <img
          ref={phoneRef}
          className="ht-phone"
          src={import.meta.env.BASE_URL+'hollowtrack-phone.webp'}
          alt=""
        />
        <canvas ref={canvas} />
      </div>
    </div>
  );
}
