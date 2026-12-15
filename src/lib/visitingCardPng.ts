import type { PortfolioConfig } from "@/src/config/site";

function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  verticalAnchor = 0.16
) {
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const boxRatio = dw / Math.max(1, dh);

  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;

  if (imgRatio > boxRatio) {
    sw = img.naturalHeight * boxRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / boxRatio;
    sy = (img.naturalHeight - sh) * verticalAnchor;
  }

  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

function drawDotBullet(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string
) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCornerCross(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - size, y);
  ctx.lineTo(x + size, y);
  ctx.moveTo(x, y - size);
  ctx.lineTo(x, y + size);
  ctx.stroke();
  ctx.restore();
}

/**
 * Generates a print-sharp 1800x1050 (3.5:2 visiting card ratio) studio PNG
 * visiting card featuring Shubham's portrait photo and verified contact details.
 */
export async function generateVisitingCardBlob(
  site: PortfolioConfig,
  theme: "light" | "dark" = "dark"
): Promise<Blob | null> {
  if (typeof document === "undefined") return null;

  try {
    await document.fonts?.ready;
  } catch {
    // Proceed cleanly if FontFaceSet isn't ready
  }

  const W = 1800;
  const H = 1050;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const isDark = theme === "dark";

  // Palette tokens matched to the portfolio design system
  const palette = isDark
    ? {
        bgStart: "#080a10",
        bgEnd: "#101522",
        cardBg: "#111520",
        fg: "#f4f6fb",
        muted: "#9aa4b5",
        soft: "#687387",
        accent: "#3b82f6",
        accentSoft: "rgba(59, 130, 246, 0.20)",
        accentGlow: "rgba(37, 99, 235, 0.28)",
        line: "rgba(255, 255, 255, 0.11)",
        lineStrong: "rgba(255, 255, 255, 0.22)",
        dot: "rgba(148, 163, 184, 0.12)",
        badgeBg: "rgba(255, 255, 255, 0.06)",
        captionBg: "rgba(10, 13, 20, 0.88)",
      }
    : {
        bgStart: "#f7f6f2",
        bgEnd: "#ffffff",
        cardBg: "#ffffff",
        fg: "#101114",
        muted: "#4b4e57",
        soft: "#727684",
        accent: "#2563eb",
        accentSoft: "rgba(37, 99, 235, 0.11)",
        accentGlow: "rgba(37, 99, 235, 0.16)",
        line: "rgba(16, 17, 20, 0.10)",
        lineStrong: "rgba(16, 17, 20, 0.22)",
        dot: "rgba(16, 17, 20, 0.075)",
        badgeBg: "rgba(16, 17, 20, 0.045)",
        captionBg: "rgba(255, 255, 255, 0.92)",
      };

  const displayFont = '"Bricolage Grotesque", "Plus Jakarta Sans", system-ui, sans-serif';
  const sansFont = '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
  const monoFont = '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace';

  // 1. Base studio gradient background
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, palette.bgStart);
  bgGrad.addColorStop(1, palette.bgEnd);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // 2. Soft ambient cobalt studio auras
  const glowRight = ctx.createRadialGradient(1450, 440, 20, 1450, 440, 560);
  glowRight.addColorStop(0, palette.accentGlow);
  glowRight.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glowRight;
  ctx.fillRect(0, 0, W, H);

  const glowLeft = ctx.createRadialGradient(240, 160, 10, 240, 160, 460);
  glowLeft.addColorStop(0, palette.accentSoft);
  glowLeft.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glowLeft;
  ctx.fillRect(0, 0, W, H);

  // 3. Subtle architectural dot matrix on right half
  ctx.fillStyle = palette.dot;
  for (let gx = 1080; gx < W - 48; gx += 28) {
    for (let gy = 56; gy < H - 56; gy += 28) {
      ctx.beginPath();
      ctx.arc(gx, gy, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 4. Precision orbital ring behind portrait frame
  ctx.save();
  ctx.strokeStyle = isDark
    ? "rgba(59, 130, 246, 0.22)"
    : "rgba(37, 99, 235, 0.16)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(1435, 470, 345, 0, Math.PI * 2);
  ctx.stroke();

  ctx.setLineDash([7, 9]);
  ctx.strokeStyle = palette.lineStrong;
  ctx.beginPath();
  ctx.arc(1435, 470, 295, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Orbiting cobalt specular node
  ctx.fillStyle = palette.accent;
  ctx.beginPath();
  ctx.arc(1435 - 345 * Math.cos(Math.PI / 5), 470 - 345 * Math.sin(Math.PI / 5), 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 5. Outer visiting card inner frame + corner crosshairs
  roundedRectPath(ctx, 36, 36, W - 72, H - 72, 28);
  ctx.strokeStyle = palette.line;
  ctx.lineWidth = 2;
  ctx.stroke();

  drawCornerCross(ctx, 64, 64, 8, palette.lineStrong);
  drawCornerCross(ctx, W - 64, 64, 8, palette.lineStrong);
  drawCornerCross(ctx, 64, H - 64, 8, palette.lineStrong);
  drawCornerCross(ctx, W - 64, H - 64, 8, palette.lineStrong);

  // 6. Left Column Header: Monogram Badge + Eyebrow
  const leftX = 104;

  roundedRectPath(ctx, leftX, 96, 56, 56, 12);
  ctx.fillStyle = palette.badgeBg;
  ctx.fill();
  ctx.strokeStyle = palette.lineStrong;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = palette.fg;
  ctx.font = `600 22px ${monoFont}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(site.initials || "SY", leftX + 28, 125);

  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = palette.soft;
  ctx.font = `500 18px ${monoFont}`;
  ctx.fillText("DIGITAL VISITING CARD  ·  MUMBAI, INDIA", leftX + 76, 131);

  // Cobalt accent bar
  roundedRectPath(ctx, leftX, 198, 76, 6, 3);
  ctx.fillStyle = palette.accent;
  ctx.fill();

  // Name & Role
  ctx.fillStyle = palette.fg;
  ctx.font = `700 84px ${displayFont}`;
  ctx.fillText(site.name, leftX, 294);

  ctx.fillStyle = palette.accent;
  ctx.font = `600 31px ${sansFont}`;
  ctx.fillText("Full Stack & Mobile Systems Developer", leftX, 348);

  ctx.fillStyle = palette.muted;
  ctx.font = `400 21px ${monoFont}`;
  ctx.fillText("React · Next.js · TypeScript · Node.js · Android · AI", leftX, 396);

  // Hairline divider
  ctx.strokeStyle = palette.line;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(leftX, 444);
  ctx.lineTo(1110, 444);
  ctx.stroke();

  // 7. Structured Contact Grid (2 columns x 4 rows)
  const col1X = leftX;
  const col2X = 626;
  const startY = 506;
  const rowGap = 92;

  const leftContacts = [
    { label: "EMAIL", value: site.email },
    { label: "PHONE", value: site.phone },
    { label: "PORTFOLIO", value: "shubhamio.vercel.app" },
    { label: "LOCATION", value: "Mumbai, Maharashtra, India" },
  ];

  const rightContacts = [
    { label: "GITHUB", value: "github.com/134shubhamyadav" },
    { label: "LINKEDIN", value: "linkedin.com/in/shubham-yadav-dev" },
    { label: "X / TWITTER", value: "x.com/shubhamyadavdev" },
    { label: "EDUCATION", value: "B.E. Computer Engg · SIGCE" },
  ];

  const drawContactField = (
    x: number,
    y: number,
    label: string,
    value: string
  ) => {
    drawDotBullet(ctx, x + 6, y - 6, palette.accent);
    ctx.fillStyle = palette.soft;
    ctx.font = `600 15px ${monoFont}`;
    ctx.fillText(label, x + 22, y);

    ctx.fillStyle = palette.fg;
    ctx.font = `500 22px ${sansFont}`;
    ctx.fillText(value, x + 22, y + 34);
  };

  leftContacts.forEach((item, idx) => {
    drawContactField(col1X, startY + idx * rowGap, item.label, item.value);
  });

  rightContacts.forEach((item, idx) => {
    drawContactField(col2X, startY + idx * rowGap, item.label, item.value);
  });

  // 8. Right Column: Elevated Portrait Frame with Actual Photo
  const frameX = 1190;
  const frameY = 128;
  const frameW = 490;
  const frameH = 696;
  const frameR = 28;

  ctx.save();
  ctx.shadowColor = isDark
    ? "rgba(0, 0, 0, 0.65)"
    : "rgba(16, 17, 20, 0.20)";
  ctx.shadowBlur = 46;
  ctx.shadowOffsetY = 20;
  roundedRectPath(ctx, frameX, frameY, frameW, frameH, frameR);
  ctx.fillStyle = palette.cardBg;
  ctx.fill();
  ctx.restore();

  // Clip portrait frame & render photo
  const photoSrc = site.profileImages[0] || "/assets/media/image_2e0fc25d.png";
  const photo = await loadImage(photoSrc);

  ctx.save();
  roundedRectPath(ctx, frameX, frameY, frameW, frameH, frameR);
  ctx.clip();

  const photoAreaH = frameH - 84;
  if (photo) {
    drawCoverImage(ctx, photo, frameX, frameY, frameW, photoAreaH, 0.16);
  } else {
    ctx.fillStyle = palette.badgeBg;
    ctx.fillRect(frameX, frameY, frameW, photoAreaH);
    ctx.fillStyle = palette.fg;
    ctx.font = `700 96px ${displayFont}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(site.initials || "SY", frameX + frameW / 2, frameY + photoAreaH / 2);
  }

  // Subtle bottom fade into caption strip
  const fadeGrad = ctx.createLinearGradient(
    0,
    frameY + photoAreaH - 90,
    0,
    frameY + photoAreaH
  );
  fadeGrad.addColorStop(0, "rgba(0,0,0,0)");
  fadeGrad.addColorStop(
    1,
    isDark ? "rgba(10, 13, 20, 0.65)" : "rgba(16, 17, 20, 0.14)"
  );
  ctx.fillStyle = fadeGrad;
  ctx.fillRect(frameX, frameY + photoAreaH - 90, frameW, 90);

  // Caption bar at bottom of portrait card
  ctx.fillStyle = palette.captionBg;
  ctx.fillRect(frameX, frameY + photoAreaH, frameW, 84);

  ctx.strokeStyle = palette.line;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(frameX, frameY + photoAreaH);
  ctx.lineTo(frameX + frameW, frameY + photoAreaH);
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = palette.fg;
  ctx.font = `600 20px ${monoFont}`;
  ctx.fillText(
    site.socials.githubHandle || "@134shubhamyadav",
    frameX + 26,
    frameY + photoAreaH + 43
  );

  // Pill tag on right of caption bar
  const pillW = 132;
  const pillH = 34;
  const pillX = frameX + frameW - pillW - 24;
  const pillY = frameY + photoAreaH + 25;
  roundedRectPath(ctx, pillX, pillY, pillW, pillH, 17);
  ctx.fillStyle = palette.accent;
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.font = `600 14px ${monoFont}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("FULL STACK", pillX + pillW / 2, pillY + pillH / 2 + 1);
  ctx.restore();

  // Crisp outer rim stroke for portrait frame
  roundedRectPath(ctx, frameX, frameY, frameW, frameH, frameR);
  ctx.strokeStyle = palette.lineStrong;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // 9. Bottom Footer Metadata Strip
  ctx.strokeStyle = palette.line;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(leftX, 908);
  ctx.lineTo(W - 104, 908);
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = palette.accent;
  ctx.font = `600 17px ${monoFont}`;
  ctx.fillText("OPEN TO INTERNSHIPS & CLIENT BUILDS", leftX, 954);

  ctx.textAlign = "right";
  ctx.fillStyle = palette.soft;
  ctx.font = `500 17px ${monoFont}`;
  ctx.fillText(
    "RAILGRID INDIA  ·  VOICEKHATA  ·  BRUTALAUDIT  ·  NETALENS",
    W - 104,
    954
  );

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/png", 1.0);
  });
}

export async function downloadVisitingCardPng(
  site: PortfolioConfig,
  theme: "light" | "dark" = "dark"
): Promise<boolean> {
  try {
    const blob = await generateVisitingCardBlob(site, theme);
    if (!blob) return false;

    const url = URL.createObjectURL(blob);
    const safeName = `${site.name.trim().replace(/\s+/g, "_")}_Visiting_Card.png`;

    const link = document.createElement("a");
    link.href = url;
    link.download = safeName;
    link.rel = "noopener";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    return true;
  } catch {
    return false;
  }
}
