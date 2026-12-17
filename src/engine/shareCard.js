export function buildSessionSummaryText({
  score,
  rankName,
  streakCount,
  flawsCaught,
  gatesCompleted,
  calibrationVerdict,
}) {
  const dateStr = new Date().toLocaleDateString();
  return [
    `MindForge — Forged by friction (${dateStr})`,
    `Independence Score: ${score}/100 (${rankName})`,
    `Daily Streak: ${streakCount} ${streakCount === 1 ? 'day' : 'days'}`,
    `Gates Unlocked: ${gatesCompleted} | Flaws Caught: ${flawsCaught}`,
    `Calibration: ${calibrationVerdict}`,
  ].join('\n');
}

export function generateSessionSharePng({
  score,
  rankName,
  streakCount,
  flawsCaught,
  calibrationVerdict,
  topPattern,
}) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1080;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Warm paper background #FAF7F2
  ctx.fillStyle = '#FAF7F2';
  ctx.fillRect(0, 0, 1080, 1080);

  // Outer white card
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#E7E2D8';
  ctx.lineWidth = 4;
  roundRect(ctx, 72, 72, 936, 936, 36);
  ctx.fill();
  ctx.stroke();

  // Deep teal top accent bar
  ctx.fillStyle = '#0F766E';
  roundRect(ctx, 120, 124, 56, 56, 16);
  ctx.fill();

  // Anvil mark inside logo
  ctx.fillStyle = '#FAF7F2';
  ctx.fillRect(134, 142, 28, 10);
  ctx.fillRect(130, 156, 36, 10);

  // Wordmark
  ctx.fillStyle = '#1A1A18';
  ctx.font = 'bold 40px Inter, -apple-system, sans-serif';
  ctx.fillText('MindForge', 194, 162);

  ctx.fillStyle = '#57534E';
  ctx.font = '500 22px Inter, -apple-system, sans-serif';
  ctx.fillText('Forged by friction', 194, 192);

  // Date top right
  const dateStr = new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  ctx.textAlign = 'right';
  ctx.fillStyle = '#57534E';
  ctx.font = '500 24px Inter, -apple-system, sans-serif';
  ctx.fillText(dateStr, 956, 162);
  ctx.textAlign = 'left';

  // Score Ring
  const cx = 300;
  const cy = 430;
  const r = 135;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = '#F3EFE6';
  ctx.lineWidth = 24;
  ctx.stroke();

  const pct = Math.max(0, Math.min(100, score)) / 100;
  ctx.beginPath();
  ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
  ctx.strokeStyle = '#0F766E';
  ctx.lineWidth = 24;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#1A1A18';
  ctx.font = 'bold 84px Inter, -apple-system, sans-serif';
  ctx.fillText(String(score), cx, cy + 20);
  ctx.fillStyle = '#57534E';
  ctx.font = '500 24px Inter, -apple-system, sans-serif';
  ctx.fillText('/ 100 INDEPENDENCE', cx, cy + 60);
  ctx.textAlign = 'left';

  // Right stats column next to ring
  const sx = 510;
  ctx.fillStyle = '#D97706';
  ctx.font = 'bold 22px Inter, -apple-system, sans-serif';
  ctx.fillText('FORGE RANK', sx, 340);
  ctx.fillStyle = '#1A1A18';
  ctx.font = 'bold 54px Inter, -apple-system, sans-serif';
  ctx.fillText(rankName, sx, 400);

  ctx.fillStyle = '#57534E';
  ctx.font = '600 26px Inter, -apple-system, sans-serif';
  ctx.fillText(`Daily Streak: ${streakCount} ${streakCount === 1 ? 'day' : 'days'}`, sx, 465);
  ctx.fillText(`Flaws Caught: ${flawsCaught}`, sx, 510);

  // Bottom insight cards
  ctx.fillStyle = '#FAF7F2';
  ctx.strokeStyle = '#E7E2D8';
  ctx.lineWidth = 2;
  roundRect(ctx, 120, 640, 840, 130, 24);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#0F766E';
  ctx.font = 'bold 20px Inter, -apple-system, sans-serif';
  ctx.fillText('CALIBRATION VERDICT', 152, 685);
  ctx.fillStyle = '#1A1A18';
  ctx.font = '500 26px Inter, -apple-system, sans-serif';
  ctx.fillText(calibrationVerdict.slice(0, 58), 152, 730);

  if (topPattern) {
    ctx.fillStyle = '#FAF7F2';
    roundRect(ctx, 120, 795, 840, 120, 24);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#D97706';
    ctx.font = 'bold 20px Inter, -apple-system, sans-serif';
    ctx.fillText('TOP PATTERN INSIGHT', 152, 840);
    ctx.fillStyle = '#1A1A18';
    ctx.font = '500 24px Inter, -apple-system, sans-serif';
    ctx.fillText(
      `Most common slip: ${topPattern.errorType} (${topPattern.count}x)`.slice(0, 60),
      152,
      882
    );
  }

  return canvas.toDataURL('image/png');
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
