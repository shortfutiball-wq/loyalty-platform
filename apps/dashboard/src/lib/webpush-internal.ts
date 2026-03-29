import webpush from 'web-push'

let initialized = false

function getWebpush() {
  if (!initialized) {
    const mailto = process.env.VAPID_MAILTO
    const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
    const privateKey = process.env.VAPID_PRIVATE_KEY

    if (!mailto || !publicKey || !privateKey) {
      throw new Error('VAPID environment variables are not set')
    }

    webpush.setVapidDetails(mailto, publicKey, privateKey)
    initialized = true
  }
  return webpush
}

export interface PushPayload {
  title: string
  body: string
}

type CardRow = { pushSubscription: string | null }

export async function sendToCards(
  cards: CardRow[],
  payload: PushPayload
): Promise<{ sent: number; failed: number }> {
  const wp = getWebpush()
  let sent = 0
  let failed = 0

  for (const card of cards) {
    if (!card.pushSubscription) continue
    try {
      await wp.sendNotification(
        JSON.parse(card.pushSubscription),
        JSON.stringify(payload)
      )
      sent++
    } catch {
      failed++
    }
  }

  return { sent, failed }
}
