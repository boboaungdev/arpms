import { randomBytes, scrypt, scryptSync, timingSafeEqual } from "node:crypto"

const KEY_LEN = 64

export function hashPasswordSync(password: string): string {
  const salt = randomBytes(16).toString("hex")
  const derived = scryptSync(password, salt, KEY_LEN).toString("hex")
  return `${salt}:${derived}`
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex")
  const derived = await new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, KEY_LEN, (err, key) => {
      if (err) reject(err)
      else resolve(key)
    })
  })
  return `${salt}:${derived.toString("hex")}`
}

export async function verifyPassword(
  password: string,
  storedHash: string
): Promise<boolean> {
  const parts = storedHash.split(":")
  if (parts.length !== 2) return false
  const [salt, expectedHex] = parts
  if (!salt || !expectedHex) return false

  const expectedBuf = Buffer.from(expectedHex, "hex")
  const derivedBuf = await new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, expectedBuf.length, (err, key) => {
      if (err) reject(err)
      else resolve(key)
    })
  })

  if (derivedBuf.length !== expectedBuf.length) return false
  return timingSafeEqual(derivedBuf, expectedBuf)
}

const DUMMY_HASH =
  "00000000000000000000000000000000:" + "0".repeat(KEY_LEN * 2)

export async function verifyDummyPassword(password: string): Promise<void> {
  await verifyPassword(password, DUMMY_HASH)
}
