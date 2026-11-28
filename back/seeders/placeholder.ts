import { deflateSync } from "node:zlib";

const PNG_SIGNATURE = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a
]);

const CRC_TABLE = Array.from({ length: 256 }, (_, index) => {
    let value = index;
    for (let bit = 0; bit < 8; bit += 1) {
        value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    }
    return value >>> 0;
});

function crc32(buffer: Buffer): number {
    let crc = 0xffffffff;
    for (const byte of buffer) {
        crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
    const typeBuffer = Buffer.from(type, "ascii");
    const length = Buffer.alloc(4);
    length.writeUInt32BE(data.length);
    const checksum = Buffer.alloc(4);
    checksum.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])));
    return Buffer.concat([length, typeBuffer, data, checksum]);
}

const WIDTH = 600;
const HEIGHT = 800;
const ROW_SIZE = WIDTH * 3 + 1;

function paint(
    raw: Buffer,
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    color: [number, number, number]
) {
    for (let y = y0; y < y1; y += 1) {
        for (let x = x0; x < x1; x += 1) {
            const offset = y * ROW_SIZE + 1 + x * 3;
            raw[offset] = color[0];
            raw[offset + 1] = color[1];
            raw[offset + 2] = color[2];
        }
    }
}

/**
 * PNG ficticio para adjuntar a las cargas de ejemplo. No replica el
 * documento real: sirve para que el detalle de la carga tenga archivos
 * descargables sin guardar imágenes de personas.
 */
export function placeholderPng(): Buffer {
    const raw = Buffer.alloc(ROW_SIZE * HEIGHT);
    for (let y = 0; y < HEIGHT; y += 1) {
        raw[y * ROW_SIZE] = 0;
    }

    paint(raw, 0, 0, WIDTH, HEIGHT, [245, 245, 242]);
    paint(raw, 0, 0, WIDTH, 80, [18, 38, 58]);
    paint(raw, 0, 80, WIDTH, 86, [200, 160, 50]);
    paint(raw, 40, 24, 310, 44, [236, 236, 232]);
    paint(raw, 40, 54, 210, 64, [214, 214, 210]);
    paint(raw, 430, 110, 560, 260, [214, 214, 208]);

    let y = 130;
    for (let index = 0; index < 10; index += 1) {
        const width = index % 3 === 0 ? 360 : 500;
        paint(raw, 45, y, 45 + width, y + 10, [185, 185, 180]);
        y += 42;
    }

    paint(raw, 45, 590, 555, 594, [190, 190, 185]);
    paint(raw, 45, 620, 260, 630, [185, 185, 180]);
    paint(raw, 45, 660, 200, 670, [185, 185, 180]);
    paint(raw, 45, 740, 555, 762, [230, 230, 226]);

    const header = Buffer.alloc(13);
    header.writeUInt32BE(WIDTH, 0);
    header.writeUInt32BE(HEIGHT, 4);
    header[8] = 8;
    header[9] = 2;
    header[10] = 0;
    header[11] = 0;
    header[12] = 0;

    return Buffer.concat([
        PNG_SIGNATURE,
        pngChunk("IHDR", header),
        pngChunk("IDAT", deflateSync(raw, { level: 9 })),
        pngChunk("IEND", Buffer.alloc(0))
    ]);
}
