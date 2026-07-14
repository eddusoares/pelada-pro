// Gera os ícones PNG do PWA sem dependências de imagem:
// fundo verde-campo com uma "bola" branca central.
// Uso: node scripts/generate-icons.mjs
import { deflateSync } from 'node:zlib'
import { writeFileSync, mkdirSync } from 'node:fs'

const GREEN = [22, 163, 74] // #16a34a
const WHITE = [255, 255, 255]
const DARK = [21, 128, 61] // #15803d (gomos da bola)

function crc32(buf) {
  let table = crc32.table
  if (!table) {
    table = crc32.table = new Int32Array(256).map((_, n) => {
      let c = n
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
      return c
    })
  }
  let crc = -1
  for (const b of buf) crc = (crc >>> 8) ^ table[(crc ^ b) & 0xff]
  return (crc ^ -1) >>> 0
}

function chunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const typeAndData = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(typeAndData))
  return Buffer.concat([len, typeAndData, crc])
}

function png(size, pixelFn) {
  const raw = Buffer.alloc(size * (size * 3 + 1))
  for (let y = 0; y < size; y++) {
    const row = y * (size * 3 + 1)
    raw[row] = 0 // filtro none
    for (let x = 0; x < size; x++) {
      const [r, g, b] = pixelFn(x, y, size)
      const o = row + 1 + x * 3
      raw[o] = r
      raw[o + 1] = g
      raw[o + 2] = b
    }
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 2 // color type RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

function ballIcon(x, y, size) {
  const c = size / 2
  const dx = x - c
  const dy = y - c
  const dist = Math.sqrt(dx * dx + dy * dy)
  const ballR = size * 0.3
  if (dist < ballR) {
    // pentágono central + "gomos" simples: faixas radiais escuras
    const angle = Math.atan2(dy, dx)
    const pent = Math.cos(angle * 5) * (dist / ballR)
    if (dist < ballR * 0.35 || (pent > 0.75 && dist > ballR * 0.55))
      return DARK
    return WHITE
  }
  if (dist < ballR + size * 0.015) return DARK // contorno da bola
  return GREEN
}

mkdirSync('public', { recursive: true })
for (const [file, size] of [
  ['public/pwa-192.png', 192],
  ['public/pwa-512.png', 512],
  ['public/apple-touch-icon.png', 180],
]) {
  writeFileSync(file, png(size, ballIcon))
  console.log(`gerado ${file} (${size}x${size})`)
}

const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="#16a34a"/>
  <circle cx="32" cy="32" r="18" fill="#fff" stroke="#15803d" stroke-width="2"/>
  <circle cx="32" cy="32" r="6" fill="#15803d"/>
</svg>
`
writeFileSync('public/favicon.svg', favicon)
console.log('gerado public/favicon.svg')
