import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';

// File storage on Filebase (S3-compatible). Keys come from buildStorageKey in file-upload.ts.

interface StorageConfig {
  endpoint: string;
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
}

let client: S3Client | null = null;
let config: StorageConfig | null = null;

function getConfig(): StorageConfig {
  if (config) return config;

  const endpoint = process.env.FILEBASE_ENDPOINT?.trim();
  const bucket = process.env.FILEBASE_BUCKET?.trim();
  const accessKeyId = process.env.FILEBASE_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.FILEBASE_SECRET_ACCESS_KEY?.trim();
  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) {
    throw new Error('File storage is not configured (FILEBASE_* environment variables)');
  }

  config = {
    endpoint,
    bucket,
    accessKeyId,
    secretAccessKey,
    region: process.env.FILEBASE_REGION?.trim() || 'us-east-1',
  };
  return config;
}

function getClient(): S3Client {
  if (client) return client;

  const { endpoint, region, accessKeyId, secretAccessKey } = getConfig();
  client = new S3Client({
    endpoint,
    region,
    forcePathStyle: true,
    credentials: { accessKeyId, secretAccessKey },
    // Only send / check checksums when an operation requires them; S3-compatible
    // services don't all support the SDK's default CRC32 checksums
    requestChecksumCalculation: 'WHEN_REQUIRED',
    responseChecksumValidation: 'WHEN_REQUIRED',
  });
  return client;
}

export async function uploadFile(key: string, body: Uint8Array, contentType: string): Promise<void> {
  await getClient().send(
    new PutObjectCommand({
      Bucket: getConfig().bucket,
      Key: key,
      Body: body,
      ContentType: contentType,
      ContentLength: body.byteLength,
    }),
  );
}

export interface StoredFile {
  body: ReadableStream;
  size?: number;
}

// Stream a stored file, or null when it doesn't exist
export async function getFile(key: string): Promise<StoredFile | null> {
  try {
    const object = await getClient().send(new GetObjectCommand({ Bucket: getConfig().bucket, Key: key }));
    if (!object.Body) return null;
    return { body: object.Body.transformToWebStream(), size: object.ContentLength };
  } catch (error) {
    if (isNotFound(error)) return null;
    throw error;
  }
}

export async function deleteFile(key: string): Promise<void> {
  await getClient().send(new DeleteObjectCommand({ Bucket: getConfig().bucket, Key: key }));
}

// Delete several files (e.g. an image and its thumbnail). Every delete is attempted;
// the first failure is thrown afterwards. Deleting a missing key is not an error.
export async function deleteFiles(keys: string[]): Promise<void> {
  const results = await Promise.allSettled(keys.map((key) => deleteFile(key)));
  const failed = results.find((result): result is PromiseRejectedResult => result.status === 'rejected');
  if (failed) throw failed.reason;
}

function isNotFound(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const { name, $metadata } = error as { name?: string; $metadata?: { httpStatusCode?: number } };
  return name === 'NoSuchKey' || name === 'NotFound' || $metadata?.httpStatusCode === 404;
}
