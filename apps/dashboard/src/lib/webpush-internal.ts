import webpush from 'web-push'

webpush.setVapidDetails(
  process.env.VAPID_MAILTO!,
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
  process.env.VAPID_PRIVATE_KEY!
)

export interface PushPayload {
  title: string
  body: string
}

type CardRow = { pushSubscription: string | null }

export async function sendToCards(
  cards: CardRow[],
  payload: PushPayload
): Promise<{ sent: number; failed: number }> {
  let sent = 0
  let failed = 0

  for (const card of cards) {
    if (!card.pushSubscription) continue
    try {
      await webpush.sendNotification(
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
