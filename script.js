const title = document.querySelector("[data-title]");
const subtitle = document.querySelector(".subtitle");
const canvas = document.querySelector("#trail");
const ctx = canvas.getContext("2d", { alpha: true });
const sparkLayer = document.createElement("div");
const pointer = {
  x: window.innerWidth / 2,
  y: window.innerHeight / 2,
  active: false,
};
const follower = {
  x: pointer.x,
  y: pointer.y,
};
let lastPointer = {
  x: pointer.x,
  y: pointer.y,
};
const points = [];
let dpr = Math.min(window.devicePixelRatio || 1, 2);
let sparkCount = 0;
let trailMuted = false;

function splitTitle() {
  const words = title.dataset.title.trim().split(/\s+/);
  title.textContent = "";

  words.forEach((word, index) => {
    const span = document.createElement("span");
    span.className = "title__word";
    span.style.setProperty("--word-index", index);
    span.textContent = word;
    title.append(span);
  });
}

function resizeCanvas() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  canvas.style.width = `${window.innerWidth}px`;
  canvas.style.height = `${window.innerHeight}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function addPoint(x, y) {
  points.push({
    x,
    y,
    life: 1,
    radius: 22 + Math.random() * 12,
  });

  if (points.length > 72) {
    points.shift();
  }
}

function addSpark(x, y, index) {
  if (trailMuted) {
    return;
  }

  const spark = document.createElement("span");
  spark.className = "cursor-spark";
  spark.style.setProperty("--spark-x", `${x}px`);
  spark.style.setProperty("--spark-y", `${y}px`);
  spark.style.setProperty("--spark-size", `${6 + (index % 4)}px`);
  sparkLayer.append(spark);
  sparkCount += 1;

  if (sparkCount > 120 && sparkLayer.firstElementChild) {
    sparkLayer.firstElementChild.remove();
    sparkCount -= 1;
  }

  spark.addEventListener(
    "animationend",
    () => {
      spark.remove();
      sparkCount = Math.max(0, sparkCount - 1);
    },
    { once: true },
  );
}

function onPointerMove(event) {
  const next = {
    x: event.clientX,
    y: event.clientY,
  };
  const dx = next.x - lastPointer.x;
  const dy = next.y - lastPointer.y;
  const distance = Math.hypot(dx, dy);
  const steps = Math.max(1, Math.min(28, Math.ceil(distance / 28)));

  for (let index = 1; index <= steps; index += 1) {
    const x = lastPointer.x + (dx * index) / steps;
    const y = lastPointer.y + (dy * index) / steps;

    if (!trailMuted) {
      addPoint(x, y);
    }

    if (index % 2 === 0 || steps < 4) {
      addSpark(x, y, index);
    }
  }

  pointer.x = next.x;
  pointer.y = next.y;
  lastPointer = next;
  pointer.active = true;
}

function drawTrail() {
  if (pointer.active && !trailMuted) {
    const dx = pointer.x - follower.x;
    const dy = pointer.y - follower.y;
    const distance = Math.hypot(dx, dy);

    if (distance > 0.7) {
      follower.x += dx * 0.28;
      follower.y += dy * 0.28;
      addPoint(follower.x, follower.y);
    }
  }

  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

  if (!trailMuted && points.length > 1) {
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.shadowColor = "rgba(255, 255, 255, 0.28)";
    ctx.shadowBlur = 18;

    for (let index = 1; index < points.length; index += 1) {
      const previous = points[index - 1];
      const point = points[index];
      const alpha = Math.min(previous.life, point.life) * 0.34;

      ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
      ctx.lineWidth = 9 * point.life;
      ctx.beginPath();
      ctx.moveTo(previous.x, previous.y);
      ctx.lineTo(point.x, point.y);
      ctx.stroke();
    }

    ctx.restore();
  }

  for (let index = points.length - 1; index >= 0; index -= 1) {
    const point = points[index];
    point.life -= 0.018;

    if (point.life <= 0) {
      points.splice(index, 1);
      continue;
    }

    if (trailMuted) {
      continue;
    }

    const alpha = point.life * 0.62;
    const radius = point.radius * (1.04 - point.life * 0.22);
    const gradient = ctx.createRadialGradient(point.x, point.y, 0, point.x, point.y, radius);
    gradient.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
    gradient.addColorStop(0.34, `rgba(255, 255, 255, ${alpha * 0.42})`);
    gradient.addColorStop(1, "rgba(255, 255, 255, 0)");

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  if (pointer.active) {
    ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
    ctx.beginPath();
    ctx.arc(pointer.x, pointer.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  requestAnimationFrame(drawTrail);
}

function setTrailMuted(isMuted) {
  trailMuted = isMuted;
  document.body.classList.toggle("trail-muted", isMuted);
}

splitTitle();
sparkLayer.className = "cursor-trail";
document.body.append(sparkLayer);
resizeCanvas();
window.addEventListener("resize", resizeCanvas);
window.addEventListener("pointermove", onPointerMove, { passive: true });
subtitle.addEventListener("pointerenter", () => setTrailMuted(true));
subtitle.addEventListener("pointerleave", () => setTrailMuted(false));
subtitle.addEventListener("focus", () => setTrailMuted(true));
subtitle.addEventListener("blur", () => setTrailMuted(false));
drawTrail();
