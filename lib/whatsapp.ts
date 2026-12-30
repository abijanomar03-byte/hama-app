import { Listing } from './types'

/** The number people reach when they tap "Talk to Nesta" on a listing.
 *  Set in Vercel as NEXT_PUBLIC_HAMA_WHATSAPP_NUMBER, international format,
 *  digits only (e.g. 2547XXXXXXXX for Kenya) — no leading +, spaces, or 0.
 *  This is meant to be Nesta's own WhatsApp Business number, not a personal one. */
export function getHamaWhatsAppNumber(): string | null {
  const n = process.env.NEXT_PUBLIC_HAMA_WHATSAPP_NUMBER
  return n && n.trim() ? n.trim() : null
}

/** Builds a wa.me link that opens WhatsApp with a message already filled in,
 *  naming the specific listing so you know what someone's asking about
 *  without them having to explain it. Pass `origin` when calling this from a
 *  server component (e.g. via next/headers) so the link in the message is a
 *  full URL rather than a bare path. */
export function buildHamaWhatsAppLink(l: Listing, origin: string = ''): string | null {
  const number = getHamaWhatsAppNumber()
  if (!number) return null
  const listingUrl = origin ? `${origin}/listing/${l.id}` : `/listing/${l.id}`
  const text = l.isDemo
    ? `Hi Nesta, I have a question about your app (looking at a demo listing).`
    : `Hi Nesta, I'd like to arrange a viewing with the outgoing tenant for the ${l.houseType} in ${l.hood} (KSh ${l.rent.toLocaleString()}/month). ${listingUrl}`
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`
}
