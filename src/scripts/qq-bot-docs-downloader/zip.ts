import { abortError } from '../../runtime/request';

export interface ZipFile {
  path: string;
  content: string;
}

interface CentralRecord {
  nameBytes: Uint8Array<ArrayBuffer>;
  crc: number;
  size: number;
  localOffset: number;
}

function makeCrcTable(): Uint32Array
{
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1)
  {
    let c = n;
    for (let k = 0; k < 8; k += 1)
    {
      c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[n] = c >>> 0;
  }
  return table;
}

const CRC_TABLE = makeCrcTable();

function crc32(bytes: Uint8Array): number
{
  let crc = 0xFFFFFFFF;
  for (const byte of bytes)
  {
    crc = (crc >>> 8) ^ CRC_TABLE[(crc ^ byte) & 0xFF];
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

function writeUint16(array: Uint8Array, offset: number, value: number): void
{
  array[offset] = value & 0xFF;
  array[offset + 1] = (value >>> 8) & 0xFF;
}

function writeUint32(array: Uint8Array, offset: number, value: number): void
{
  array[offset] = value & 0xFF;
  array[offset + 1] = (value >>> 8) & 0xFF;
  array[offset + 2] = (value >>> 16) & 0xFF;
  array[offset + 3] = (value >>> 24) & 0xFF;
}

export async function createZip(files: ZipFile[], signal: AbortSignal): Promise<Blob>
{
  const encoder = new TextEncoder();
  const chunks: BlobPart[] = [];
  const centralRecords: CentralRecord[] = [];
  let localOffset = 0;

  for (const file of files)
  {
    if (centralRecords.length % 20 === 0) await new Promise(resolve => setTimeout(resolve, 0));
    if (signal.aborted) throw abortError();
    const nameBytes = encoder.encode(file.path);
    const dataBytes = encoder.encode(file.content);
    if (nameBytes.length > 65535 || files.length > 65535 || localOffset + nameBytes.length + dataBytes.length + 30 > 0xffffffff)
      throw new Error('超出 ZIP 容量限制，请按章节导出');
    const crc = crc32(dataBytes);

    const local = new Uint8Array(30);
    writeUint32(local, 0, 0x04034B50);
    writeUint16(local, 4, 20);
    writeUint16(local, 6, 0x0800);
    writeUint16(local, 8, 0);
    writeUint16(local, 10, 0);
    writeUint16(local, 12, 0);
    writeUint32(local, 14, crc);
    writeUint32(local, 18, dataBytes.length);
    writeUint32(local, 22, dataBytes.length);
    writeUint16(local, 26, nameBytes.length);
    writeUint16(local, 28, 0);

    chunks.push(local, nameBytes, dataBytes);

    centralRecords.push({
      nameBytes,
      crc,
      size: dataBytes.length,
      localOffset
    });

    localOffset += local.length + nameBytes.length + dataBytes.length;
  }

  const centralStart = localOffset;
  let centralSize = 0;

  for (const record of centralRecords)
  {
    const central = new Uint8Array(46);
    writeUint32(central, 0, 0x02014B50);
    writeUint16(central, 4, 20);
    writeUint16(central, 6, 20);
    writeUint16(central, 8, 0x0800);
    writeUint16(central, 10, 0);
    writeUint16(central, 12, 0);
    writeUint16(central, 14, 0);
    writeUint32(central, 16, record.crc);
    writeUint32(central, 20, record.size);
    writeUint32(central, 24, record.size);
    writeUint16(central, 28, record.nameBytes.length);
    writeUint16(central, 30, 0);
    writeUint16(central, 32, 0);
    writeUint16(central, 34, 0);
    writeUint16(central, 36, 0);
    writeUint32(central, 38, 0);
    writeUint32(central, 42, record.localOffset);

    chunks.push(central, record.nameBytes);
    centralSize += central.length + record.nameBytes.length;
  }

  const end = new Uint8Array(22);
  writeUint32(end, 0, 0x06054B50);
  writeUint16(end, 4, 0);
  writeUint16(end, 6, 0);
  writeUint16(end, 8, centralRecords.length);
  writeUint16(end, 10, centralRecords.length);
  writeUint32(end, 12, centralSize);
  writeUint32(end, 16, centralStart);
  writeUint16(end, 20, 0);
  chunks.push(end);

  return new Blob(chunks, { type: 'application/zip' });
}
