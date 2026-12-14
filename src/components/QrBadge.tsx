"use client";

import { useEffect, useRef, useState } from "react";
import { smileyQrSvg } from "@/lib/smileyqr";
import { Copy, Download } from "lucide-react";
import { Button } from "./ui";
import { siteUrl } from "@/lib/supabase";
import type { Employee } from "@/lib/types";

/** Carte QR code d'un employé, téléchargeable en image PNG (pour t-shirt, badge, etc.). */
export function QrBadge({ employee, establishmentName }: { employee: Employee; establishmentName?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [copied, setCopied] = useState(false);
  const url = `${siteUrl()}/merci/${employee.id}`;

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    drawBadge(c, url, employee.first_name, establishmentName).catch(() => {});
  }, [url, employee.first_name, establishmentName]);

  function download() {
    const c = canvas.current;
    if (!c) return;
    const a = document.createElement("a");
    a.href = c.toDataURL("image/png");
    a.download = `bravo-qr-${employee.first_name.toLowerCase()}.png`;
    a.click();
  }

  return (
    <div className="grid gap-4">
      <canvas ref={canvas} className="mx-auto w-full max-w-[300px] rounded-3xl shadow-card" aria-label={`QR code de ${employee.first_name}`} />
      <div className="grid grid-cols-2 gap-2">
        <Button onClick={download}>
          <Download className="size-4" /> Télécharger
        </Button>
        <Button
          variant="ghost"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url);
              setCopied(true);
            } catch {}
          }}
        >
          <Copy className="size-4" /> {copied ? "Copié" : "Copier le lien"}
        </Button>
      </div>
      <p className="break-all text-center text-[12px] text-muted">{url}</p>
    </div>
  );
}

async function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

async function drawBadge(c: HTMLCanvasElement, url: string, name: string, place?: string) {
  const W = 1000;
  const H = 1320;
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  g.fillStyle = "#111111";
  g.fillRect(0, 0, W, H);

  // logo + nom
  const icon = await loadImage("/icon.svg").catch(() => null);
  g.textBaseline = "middle";
  g.font = "800 72px system-ui, sans-serif";
  const word = "hapicy";
  const ww = g.measureText(word).width;
  const x0 = (W - (84 + 18 + ww)) / 2;
  if (icon) g.drawImage(icon, x0, 78, 84, 84);
  g.fillStyle = "#ffffff";
  g.textAlign = "left";
  g.fillText(word, x0 + 102, 122);

  // le smiley-QR
  const svg = smileyQrSvg(url, 1000);
  const blobUrl = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  const face = await loadImage(blobUrl);
  URL.revokeObjectURL(blobUrl);
  g.drawImage(face, 70, 200, 860, 860);

  g.textAlign = "center";
  g.fillStyle = "#ffffff";
  g.font = "800 64px system-ui, sans-serif";
  g.fillText(`Dites merci à ${name}`, W / 2, 1140);
  g.fillStyle = "#ffd23f";
  g.font = "600 34px system-ui, sans-serif";
  g.fillText(place ? `Scannez-moi · ${place}` : "Scannez-moi pour remercier", W / 2, 1210);
  g.fillStyle = "rgba(255,255,255,0.6)";
  g.font = "500 26px system-ui, sans-serif";
  g.fillText("Sans inscription · 30 secondes", W / 2, 1260);
}
