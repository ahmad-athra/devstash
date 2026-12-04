import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { send, S3ClientMock } = vi.hoisted(() => {
  const send = vi.fn();
  return { send, S3ClientMock: vi.fn(function () { return { send }; }) };
});

vi.mock('@aws-sdk/client-s3', () => {
  const command = (name: string) =>
    vi.fn(function (this: Record<string, unknown>, input: unknown) {
      this.name = name;
      this.input = input;
    });
  return {
    S3Client: S3ClientMock,
    PutObjectCommand: command('Put'),
    GetObjectCommand: command('Get'),
    HeadObjectCommand: command('Head'),
    DeleteObjectCommand: command('Delete'),
  };
});

async function loadStorage() {
  vi.resetModules();
  return import('./storage');
}

function stubConfig() {
  vi.stubEnv('FILEBASE_ENDPOINT', 'https://s3.example.com');
  vi.stubEnv('FILEBASE_BUCKET', 'bucket');
  vi.stubEnv('FILEBASE_ACCESS_KEY_ID', 'id');
  vi.stubEnv('FILEBASE_SECRET_ACCESS_KEY', 'secret');
  vi.stubEnv('FILEBASE_REGION', '');
}

beforeEach(() => {
  send.mockReset();
  S3ClientMock.mockClear();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('storage configuration', () => {
  it('throws when an environment variable is missing', async () => {
    stubConfig();
    vi.stubEnv('FILEBASE_BUCKET', '  ');
    const { deleteFile } = await loadStorage();

    await expect(deleteFile('k')).rejects.toThrow('File storage is not configured');
    expect(send).not.toHaveBeenCalled();
  });

  it('creates one path-style client with the default region and reuses it', async () => {
    stubConfig();
    send.mockResolvedValue({});
    const { deleteFile } = await loadStorage();

    await deleteFile('a');
    await deleteFile('b');

    expect(S3ClientMock).toHaveBeenCalledTimes(1);
    expect(S3ClientMock).toHaveBeenCalledWith(
      expect.objectContaining({ endpoint: 'https://s3.example.com', region: 'us-east-1', forcePathStyle: true }),
    );
  });
});

describe('uploadFile / deleteFile', () => {
  it('sends the bucket, key, body and content type', async () => {
    stubConfig();
    send.mockResolvedValue({});
    const { uploadFile } = await loadStorage();

    await uploadFile('users/u/file/a.txt', new Uint8Array([1, 2, 3]), 'text/plain');

    expect(send.mock.calls[0][0].input).toMatchObject({
      Bucket: 'bucket',
      Key: 'users/u/file/a.txt',
      ContentType: 'text/plain',
      ContentLength: 3,
    });
  });

  it('propagates delete errors', async () => {
    stubConfig();
    send.mockRejectedValue(new Error('boom'));
    const { deleteFile } = await loadStorage();

    await expect(deleteFile('k')).rejects.toThrow('boom');
  });
});

describe('deleteFiles', () => {
  it('deletes every key', async () => {
    stubConfig();
    send.mockResolvedValue({});
    const { deleteFiles } = await loadStorage();

    await deleteFiles(['a', 'b']);

    expect(send.mock.calls.map(([command]) => (command as { input: { Key: string } }).input.Key)).toEqual(['a', 'b']);
  });

  it('does nothing for no keys', async () => {
    stubConfig();
    const { deleteFiles } = await loadStorage();

    await expect(deleteFiles([])).resolves.toBeUndefined();
    expect(send).not.toHaveBeenCalled();
  });

  it('attempts all deletes and throws the first failure', async () => {
    stubConfig();
    send.mockRejectedValueOnce(new Error('first')).mockResolvedValueOnce({}).mockRejectedValueOnce(new Error('third'));
    const { deleteFiles } = await loadStorage();

    await expect(deleteFiles(['a', 'b', 'c'])).rejects.toThrow('first');
    expect(send).toHaveBeenCalledTimes(3);
  });
});

describe('getFile', () => {
  it('returns the stream and size', async () => {
    stubConfig();
    const stream = new ReadableStream();
    send.mockResolvedValue({ Body: { transformToWebStream: () => stream }, ContentLength: 5 });
    const { getFile } = await loadStorage();

    await expect(getFile('k')).resolves.toEqual({ body: stream, size: 5 });
  });

  it('returns null when there is no body or the object is missing', async () => {
    stubConfig();
    const { getFile } = await loadStorage();

    send.mockResolvedValueOnce({});
    await expect(getFile('k')).resolves.toBeNull();

    send.mockRejectedValueOnce({ name: 'NoSuchKey' });
    await expect(getFile('k')).resolves.toBeNull();
  });

  it('rethrows other errors', async () => {
    stubConfig();
    send.mockRejectedValue(new Error('network'));
    const { getFile } = await loadStorage();

    await expect(getFile('k')).rejects.toThrow('network');
  });
});
