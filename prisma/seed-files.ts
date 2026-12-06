import type { PrismaClient } from "@prisma/client";
import sharp from "sharp";
import {
  buildStorageKey,
  getStoredMimeType,
  getThumbnailKey,
  THUMBNAIL_MIME_TYPE,
  type UploadKind,
} from "../src/lib/file-upload";
import { createThumbnail } from "../src/lib/thumbnail";
import { deleteFiles, uploadFile } from "../src/lib/storage";

// Demo file / image items with real uploads: images are random generated artwork
// (rendered from SVG with sharp, in different sizes and formats so the gallery's
// 16:9 crop shows), files are small generated text documents. Each item has a
// fixed id and is only created (and uploaded) when it doesn't exist yet.

type ArtStyle = "blobs" | "waves" | "mockup";
type ImageFormat = "png" | "jpg" | "webp";

interface SeedImage {
  id: string;
  title: string;
  description: string;
  fileName: string;
  width: number;
  height: number;
  style: ArtStyle;
  tags: string[];
  isFavorite?: boolean;
}

interface SeedFile {
  id: string;
  title: string;
  description: string;
  fileName: string;
  tags: string[];
  build: () => string;
}

const SEED_IMAGES: SeedImage[] = [
  { id: "seed-image-1", title: "Aurora Gradient Wallpaper", description: "Soft blurred gradient for hero backgrounds.", fileName: "aurora-gradient.png", width: 1600, height: 900, style: "blobs", tags: ["design", "background"], isFavorite: true },
  { id: "seed-image-2", title: "Settings Page Mockup", description: "Low-fi layout draft for the settings screen.", fileName: "settings-mockup.png", width: 1440, height: 900, style: "mockup", tags: ["design", "mockup"] },
  { id: "seed-image-3", title: "Ocean Waves Pattern", description: "Layered wave shapes, square crop for avatars and tiles.", fileName: "ocean-waves.webp", width: 1200, height: 1200, style: "waves", tags: ["pattern"] },
  { id: "seed-image-4", title: "Mobile Onboarding Draft", description: "Portrait mockup of the onboarding flow.", fileName: "mobile-onboarding.jpg", width: 900, height: 1600, style: "mockup", tags: ["mobile", "mockup"] },
  { id: "seed-image-5", title: "Neon Blob Cover", description: "Cover art for the blog post series.", fileName: "neon-blob-cover.jpg", width: 1920, height: 1080, style: "blobs", tags: ["cover", "background"] },
  { id: "seed-image-6", title: "Sunset Waves Banner", description: "Wide banner for the docs header.", fileName: "sunset-waves-banner.png", width: 2000, height: 700, style: "waves", tags: ["banner"] },
];

const SEED_FILES: SeedFile[] = [
  {
    id: "seed-file-1",
    title: "API Style Guide",
    description: "Conventions for naming, errors and pagination in our REST APIs.",
    fileName: "api-style-guide.md",
    tags: ["docs", "api"],
    build: () =>
      [
        "# API Style Guide",
        "",
        "## Naming",
        "- Plural nouns for collections: `/items`, `/collections`",
        "- kebab-case paths, camelCase JSON fields",
        "",
        "## Errors",
        "Return `{ \"error\": \"message\" }` with a fitting status code.",
        "",
        "## Pagination",
        "Cursor based: `?cursor=<id>&limit=50`.",
        "",
      ].join("\n"),
  },
  {
    id: "seed-file-2",
    title: "Feature Flags",
    description: "Current feature flag defaults per environment.",
    fileName: "feature-flags.json",
    tags: ["config"],
    build: () =>
      JSON.stringify(
        {
          development: { aiTagging: true, gallery: true, exportZip: true },
          staging: { aiTagging: true, gallery: true, exportZip: false },
          production: { aiTagging: false, gallery: randomInt(0, 1) === 1, exportZip: false },
        },
        null,
        2,
      ) + "\n",
  },
  {
    id: "seed-file-3",
    title: "Weekly Signups",
    description: "Signup numbers exported from analytics.",
    fileName: "weekly-signups.csv",
    tags: ["data", "analytics"],
    build: () => {
      const rows = ["week,signups,activated"];
      for (let week = 1; week <= 12; week++) {
        const signups = randomInt(80, 400);
        rows.push(`2026-W${String(week + 36).padStart(2, "0")},${signups},${Math.round(signups * (0.4 + Math.random() * 0.3))}`);
      }
      return rows.join("\n") + "\n";
    },
  },
  {
    id: "seed-file-4",
    title: "Docker Compose (local)",
    description: "Local Postgres and Redis for development.",
    fileName: "docker-compose.local.yml",
    tags: ["docker", "devops"],
    build: () =>
      [
        "services:",
        "  postgres:",
        "    image: postgres:17",
        "    ports: [\"5432:5432\"]",
        "    environment:",
        "      POSTGRES_PASSWORD: postgres",
        "  redis:",
        "    image: redis:7",
        "    ports: [\"6379:6379\"]",
        "",
      ].join("\n"),
  },
  {
    id: "seed-file-5",
    title: "Release Checklist",
    description: "Steps to run before every production release.",
    fileName: "release-checklist.txt",
    tags: ["process"],
    build: () =>
      [
        "Release checklist",
        "=================",
        "[ ] pnpm test and pnpm build pass",
        "[ ] prisma migrate status is clean",
        "[ ] Changelog updated",
        "[ ] Smoke test on staging",
        "",
      ].join("\n"),
  },
];

const IMAGE_COLLECTION_ID = "col-7"; // UI & Design Assets
const FILE_COLLECTION_ID = "col-2"; // Context Files

const PALETTES = [
  ["#0f172a", "#6366f1", "#ec4899", "#f59e0b"],
  ["#022c22", "#10b981", "#22d3ee", "#a3e635"],
  ["#1e1b4b", "#8b5cf6", "#3b82f6", "#f472b6"],
  ["#431407", "#f97316", "#facc15", "#ef4444"],
  ["#082f49", "#0ea5e9", "#38bdf8", "#e0f2fe"],
];

function randomInt(min: number, max: number): number {
  return Math.floor(min + Math.random() * (max - min + 1));
}

function pick<T>(values: readonly T[]): T {
  return values[randomInt(0, values.length - 1)];
}

function blobsArt(w: number, h: number, colors: string[]): string {
  const blobs = Array.from({ length: 6 }, () => {
    const r = randomInt(Math.min(w, h) / 6, Math.min(w, h) / 2.2);
    return `<circle cx="${randomInt(0, w)}" cy="${randomInt(0, h)}" r="${r}" fill="${pick(colors.slice(1))}" opacity="0.75"/>`;
  }).join("");
  return `<defs><filter id="b"><feGaussianBlur stdDeviation="${Math.round(Math.min(w, h) / 12)}"/></filter></defs>
    <rect width="${w}" height="${h}" fill="${colors[0]}"/><g filter="url(#b)">${blobs}</g>`;
}

function wavesArt(w: number, h: number, colors: string[]): string {
  const layers = Array.from({ length: 5 }, (_, i) => {
    const baseY = (h / 6) * (i + 1);
    const amp = randomInt(h / 20, h / 8);
    const points = Array.from({ length: 9 }, (_, j) => {
      const x = (w / 8) * j;
      return `${x},${Math.round(baseY + Math.sin(j + Math.random() * 2) * amp)}`;
    }).join(" L");
    return `<path d="M0,${h} L${points} L${w},${h} Z" fill="${colors[(i % 3) + 1]}" opacity="${0.35 + i * 0.12}"/>`;
  }).join("");
  return `<rect width="${w}" height="${h}" fill="${colors[0]}"/>${layers}`;
}

function mockupArt(w: number, h: number, colors: string[]): string {
  const pad = Math.round(Math.min(w, h) * 0.06);
  const bar = Math.round(h * 0.06);
  const panelW = w - pad * 2;
  const rows = Array.from({ length: 6 }, (_, i) => {
    const y = pad + bar + pad + i * Math.round((h - pad * 3 - bar) / 6);
    const lineW = randomInt(panelW * 0.3, panelW * 0.85);
    return `<rect x="${pad * 2}" y="${y}" width="${lineW}" height="${Math.round(bar * 0.45)}" rx="6" fill="${colors[(i % 3) + 1]}" opacity="0.8"/>`;
  }).join("");
  return `<rect width="${w}" height="${h}" fill="${colors[0]}"/>
    <rect x="${pad}" y="${pad}" width="${panelW}" height="${h - pad * 2}" rx="18" fill="#18181b" stroke="${colors[1]}" stroke-opacity="0.4"/>
    <rect x="${pad}" y="${pad}" width="${panelW}" height="${bar}" rx="18" fill="#27272a"/>
    <circle cx="${pad + bar * 0.6}" cy="${pad + bar / 2}" r="${bar * 0.18}" fill="#ef4444"/>
    <circle cx="${pad + bar * 1.1}" cy="${pad + bar / 2}" r="${bar * 0.18}" fill="#eab308"/>
    <circle cx="${pad + bar * 1.6}" cy="${pad + bar / 2}" r="${bar * 0.18}" fill="#22c55e"/>${rows}`;
}

const ART: Record<ArtStyle, (w: number, h: number, colors: string[]) => string> = {
  blobs: blobsArt,
  waves: wavesArt,
  mockup: mockupArt,
};

async function renderImage(image: SeedImage): Promise<Uint8Array> {
  const body = ART[image.style](image.width, image.height, pick(PALETTES));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${image.width}" height="${image.height}">${body}</svg>`;
  const pipeline = sharp(Buffer.from(svg));
  const format = image.fileName.split(".").pop() as ImageFormat;
  const output =
    format === "jpg" ? pipeline.jpeg({ quality: 85 }) : format === "webp" ? pipeline.webp({ quality: 85 }) : pipeline.png();
  return new Uint8Array(await output.toBuffer());
}

interface UploadedItem {
  key: string;
  size: number;
}

// Uploads the file (and an image's thumbnail); removes what was stored if a step fails
async function upload(userId: string, kind: UploadKind, id: string, fileName: string, bytes: Uint8Array): Promise<UploadedItem> {
  const key = buildStorageKey(userId, kind, id, fileName);
  const stored: string[] = [];
  try {
    await uploadFile(key, bytes, getStoredMimeType(fileName));
    stored.push(key);
    if (kind === "image") {
      const thumbnailKey = getThumbnailKey(key);
      await uploadFile(thumbnailKey, await createThumbnail(bytes), THUMBNAIL_MIME_TYPE);
      stored.push(thumbnailKey);
    }
    return { key, size: bytes.byteLength };
  } catch (error) {
    await deleteFiles(stored).catch(() => undefined);
    throw error;
  }
}

interface SeedItemInput {
  id: string;
  title: string;
  description: string;
  fileName: string;
  tags: string[];
  isFavorite?: boolean;
}

export async function seedFileItems(
  prisma: PrismaClient,
  userId: string,
  getDbTypeId: (typeName: string) => string,
): Promise<void> {
  if (!process.env.FILEBASE_BUCKET?.trim()) {
    console.log("-> Skipping file & image items (FILEBASE_* is not configured).");
    return;
  }

  console.log("-> Seeding file & image items (generated uploads)...");
  const entries: { kind: UploadKind; item: SeedItemInput; bytes: () => Promise<Uint8Array> }[] = [
    ...SEED_IMAGES.map((item) => ({ kind: "image" as const, item, bytes: () => renderImage(item) })),
    ...SEED_FILES.map((item) => ({ kind: "file" as const, item, bytes: async () => new TextEncoder().encode(item.build()) })),
  ];

  let created = 0;
  for (const { kind, item, bytes } of entries) {
    const existing = await prisma.item.findUnique({ where: { id: item.id }, select: { id: true } });
    if (existing) continue;

    let uploaded: UploadedItem;
    try {
      uploaded = await upload(userId, kind, item.id, item.fileName, await bytes());
    } catch (error) {
      console.warn(`   ! Could not upload ${item.fileName}:`, error instanceof Error ? error.message : error);
      continue;
    }

    try {
      await prisma.item.create({
        data: {
          id: item.id,
          title: item.title,
          description: item.description,
          contentType: "FILE",
          fileUrl: uploaded.key,
          fileName: item.fileName,
          fileSize: uploaded.size,
          isFavorite: item.isFavorite ?? false,
          userId,
          itemTypeId: getDbTypeId(kind),
          tags: {
            create: item.tags.map((name) => ({
              tag: { connectOrCreate: { where: { name }, create: { name } } },
            })),
          },
          collections: {
            create: [{ collection: { connect: { id: kind === "image" ? IMAGE_COLLECTION_ID : FILE_COLLECTION_ID } } }],
          },
        },
      });
      created++;
    } catch (error) {
      const keys = kind === "image" ? [uploaded.key, getThumbnailKey(uploaded.key)] : [uploaded.key];
      await deleteFiles(keys).catch(() => undefined);
      throw error;
    }
  }

  console.log(`   ${created} created, ${entries.length - created} already present or skipped.`);
}
