"use client";

import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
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

async function drawBadge(c: HTMLCanvasElement, url: string, name: string, place?: string) {
  const W = 900;
  const H = 1150;
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  g.fillStyle = "#f6f1e9";
  g.fillRect(0, 0, W, H);

  // carte blanche
  g.fillStyle = "#fffdf9";
  roundRect(g, 60, 60, W - 120, H - 120, 56);
  g.fill();

  // logo
  g.save();
  g.translate(W / 2 - 92, 170);
  g.fillStyle = "#d63f29";
  for (let i = 0; i < 8; i++) {
    g.save();
    g.rotate((i * Math.PI) / 4);
    roundRect(g, -7, -28, 14, 24, 7);
    g.fill();
    g.restore();
  }
  g.beginPath();
  g.arc(0, 0, 9, 0, Math.PI * 2);
  g.fill();
  g.restore();
  g.fillStyle = "#1c1814";
  g.font = "italic 600 64px Georgia, serif";
  g.textBaseline = "middle";
  g.fillText("bravo", W / 2 - 50, 172);

  // QR
  const qr = document.createElement("canvas");
  await QRCode.toCanvas(qr, url, { width: 560, margin: 0, color: { dark: "#1c1814", light: "#fffdf9" }, errorCorrectionLevel: "M" });
  g.drawImage(qr, (W - 560) / 2, 260);

  g.textAlign = "center";
  g.fillStyle = "#1c1814";
  g.font = "600 60px Georgia, serif";
  g.fillText(`Dites bravo à ${name}`, W / 2, 900);
  g.fillStyle = "#6f665d";
  g.font = "500 32px system-ui, sans-serif";
  g.fillText(place ? `Scannez-moi · ${place}` : "Scannez-moi pour remercier", W / 2, 965);
  g.fillStyle = "#d63f29";
  g.font = "600 26px system-ui, sans-serif";
  g.fillText("Sans inscription · 30 secondes", W / 2, 1020);
}

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
