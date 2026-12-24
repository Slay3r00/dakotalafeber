// Paints the desktop onto the office monitor. It reads the real page, so the picture matches
// whatever theme, wallpaper and windows are open, and the move from monitor to page is seamless.
function parseGradient(value) {
  const start = value.lastIndexOf('linear-gradient(');
  if (start < 0) return null;
  const parts = [''];
  let depth = 0;
  for (const letter of value.slice(start + 16)) {
    if (letter === ')' && depth-- === 0) break;
    if (letter === '(') depth++;
    if (letter === ',' && depth === 0) parts.push('');
    else parts[parts.length - 1] += letter;
  }
  const sides = { 'to right': 90, 'to left': 270, 'to top': 0 };
  const first = parts[0].trim();
  const turned = first.endsWith('deg') || first in sides;
  const stops = (turned ? parts.slice(1) : parts).map(part => {
    const [, color, place] = part.trim().match(/^(rgba?\([^)]*\)|[^\s]+)\s*([\d.]+%)?/) || [];
    return { color, place: place ? parseFloat(place) / 100 : null };
  }).filter(stop => stop.color);
  return stops.length > 1 && { angle: turned ? sides[first] ?? parseFloat(first) : 180, stops };
}

function fillFor(draw, style, { left, top, width, height }) {
  const gradient = parseGradient(style.backgroundImage);
  if (!gradient) return /rgba\(.*, 0\)|transparent/.test(style.backgroundColor) ? null : style.backgroundColor;
  const angle = (gradient.angle * Math.PI) / 180;
  const reach = (Math.abs(width * Math.sin(angle)) + Math.abs(height * Math.cos(angle))) / 2;
  const [x, y] = [left + width / 2, top + height / 2];
  const fill = draw.createLinearGradient(x - Math.sin(angle) * reach, y + Math.cos(angle) * reach, x + Math.sin(angle) * reach, y - Math.cos(angle) * reach);
  gradient.stops.forEach(({ color, place }, index) => fill.addColorStop(Math.max(0, Math.min(1, place ?? index / (gradient.stops.length - 1))), color));
  return fill;
}

function paintText(draw, node, style) {
  draw.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  draw.letterSpacing = style.letterSpacing === 'normal' ? '0px' : style.letterSpacing;
  draw.fillStyle = style.color;
  const ascent = draw.measureText('M').fontBoundingBoxAscent;
  const range = document.createRange();
  for (const { 0: word, index } of node.data.matchAll(/\S+/g)) {
    range.setStart(node, index);
    range.setEnd(node, index + word.length);
    const rect = range.getBoundingClientRect();
    if (rect.width) draw.fillText(style.textTransform === 'uppercase' ? word.toUpperCase() : word, rect.left, rect.top + ascent);
  }
}

function paintElement(draw, element, view) {
  const style = getComputedStyle(element);
  const rect = element.getBoundingClientRect();
  if (style.display === 'none' || style.opacity === '0' || element.inert) return;
  // An element with `display: contents` has no box of its own, only its children do.
  if (style.display === 'contents') { for (const child of element.children) paintElement(draw, child, view); return; }
  if (!rect.width || !rect.height) return;
  if (rect.right < 0 || rect.bottom < 0 || rect.left > view.width || rect.top > view.height) return;
  draw.save();
  draw.globalAlpha *= Number(style.opacity);
  const radius = parseFloat(style.borderTopLeftRadius) || 0;
  const corner = Math.min(style.borderTopLeftRadius.endsWith('%') ? (radius / 100) * rect.width : radius, rect.width / 2, rect.height / 2);
  const outline = () => { draw.beginPath(); draw.roundRect(rect.left, rect.top, rect.width, rect.height, corner); };
  const fill = fillFor(draw, style, rect);
  if (fill) { outline(); draw.fillStyle = fill; draw.fill(); }
  const border = parseFloat(style.borderTopWidth);
  if (border && style.borderTopStyle !== 'none') { outline(); draw.lineWidth = border; draw.strokeStyle = style.borderTopColor; draw.stroke(); }
  if (style.overflowX !== 'visible' || corner) { outline(); if (style.overflowX !== 'visible') draw.clip(); }
  if (element.localName === 'img') {
    const readable = element.crossOrigin !== null || new URL(element.currentSrc || element.src, location.href).origin === location.origin;
    if (readable && element.complete && element.naturalWidth) draw.drawImage(element, rect.left, rect.top, rect.width, rect.height);
  } else for (const child of element.childNodes) {
    if (child.nodeType === Node.TEXT_NODE) { if (child.data.trim()) paintText(draw, child, style); } else if (child.nodeType === Node.ELEMENT_NODE) paintElement(draw, child, view);
  }
  draw.restore();
}

export function paintDesktop(canvas) {
  const draw = canvas.getContext('2d');
  const view = { width: document.documentElement.clientWidth, height: window.innerHeight };
  // The part of the monitor that ends up filling the visitor's window keeps the window's exact layout.
  const scale = Math.min(canvas.width / view.width, canvas.height / view.height);
  const [shiftX, shiftY] = [(canvas.width - view.width * scale) / 2, (canvas.height - view.height * scale) / 2];
  const [left, top] = [-shiftX / scale, -shiftY / scale];
  draw.setTransform(scale, 0, 0, scale, shiftX, shiftY);
  // The wallpaper and taskbar continue past the window's edges to fill the rest of the monitor.
  const bar = document.querySelector('.desktop-taskbar');
  for (const element of [document.querySelector('.desktop-wallpaper'), bar]) {
    const rect = element.getBoundingClientRect();
    const start = element === bar ? rect.top : top;
    draw.fillStyle = fillFor(draw, getComputedStyle(element), rect) || '#087a8b';
    draw.fillRect(left, start, canvas.width / scale, canvas.height / scale);
  }
  const windows = [...document.querySelectorAll('.portfolio-app:not(.is-closed):not(.is-minimized)')].sort((a, b) => getComputedStyle(a).zIndex - getComputedStyle(b).zIndex);
  for (const element of [document.querySelector('.desktop-environment'), ...windows, bar]) paintElement(draw, element, view);
  draw.setTransform(1, 0, 0, 1, 0, 0);
}
