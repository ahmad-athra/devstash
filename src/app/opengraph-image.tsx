import { ImageResponse } from 'next/og';

export const alt = 'DevStash: your developer brain, organized';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

// Item type colors (mirror the --color-<type> tokens in globals.css; CSS variables aren't available in OG images)
const TYPE_COLORS = [
  { label: 'Snippet', color: '#3b82f6' },
  { label: 'Prompt', color: '#8b5cf6' },
  { label: 'Command', color: '#f97316' },
  { label: 'Note', color: '#fde047' },
  { label: 'Link', color: '#10b981' },
  { label: 'File', color: '#6b7280' },
  { label: 'Image', color: '#ec4899' },
];

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: 80,
          background: 'radial-gradient(circle at 20% 0%, #1e1b4b 0%, #09090b 55%)',
          color: '#fafafa',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: 18,
              background: 'linear-gradient(45deg, #2563eb, #9333ea)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 40,
              fontWeight: 800,
            }}
          >
            D
          </div>
          <div style={{ fontSize: 44, fontWeight: 700 }}>DevStash</div>
        </div>
        <div style={{ marginTop: 48, fontSize: 76, fontWeight: 800, lineHeight: 1.05, display: 'flex', flexWrap: 'wrap' }}>
          Your developer brain, organized.
        </div>
        <div style={{ marginTop: 24, fontSize: 30, color: '#a1a1aa' }}>
          Snippets, prompts, commands, notes, links and files in one searchable hub.
        </div>
        <div style={{ marginTop: 48, display: 'flex', gap: 14 }}>
          {TYPE_COLORS.map((t) => (
            <div
              key={t.label}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '10px 18px',
                borderRadius: 12,
                border: `2px solid ${t.color}66`,
                background: `${t.color}1f`,
                color: t.color,
                fontSize: 24,
                fontWeight: 600,
              }}
            >
              <div style={{ width: 12, height: 12, borderRadius: 999, background: t.color }} />
              {t.label}
            </div>
          ))}
        </div>
      </div>
    ),
    size
  );
}
