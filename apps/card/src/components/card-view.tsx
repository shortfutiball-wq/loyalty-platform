'use client'

import { useEffect, useState } from 'react'
import QRCode from 'react-qr-code'
import type { Card, Merchant, Program } from '@loyalty/db'

interface CardData {
  pointsBalance: number
  stampsCount: number
  qrToken: string
  stampsRequired: number | null
  pointsPerVisit: number | null
  programType: string
}

interface Props {
  card: Card
  merchant: Merchant
  program: Program
  slug: string
}

export function CardView({ card, merchant, program }: Props) {
  const [data, setData] = useState<CardData>({
    pointsBalance: card.pointsBalance,
    stampsCount: card.stampsCount,
    qrToken: card.qrToken,
    stampsRequired: program.stampsRequired,
    pointsPerVisit: program.pointsPerVisit,
    programType: program.type,
  })

  // Polling toutes les 3 secondes
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/card/${card.id}`)
        if (res.ok) setData(await res.json())
      } catch {
        // Ignorer les erreurs réseau
      }
    }, 3000)
    return () => clearInterval(interval)
  }, [card.id])

  // Demande l'abonnement push après 3s
  useEffect(() => {
    const timer = setTimeout(async () => {
      if ('serviceWorker' in navigator && 'Notification' in window) {
        const { subscribeToPush } = await import('@/lib/push')
        const sub = await subscribeToPush()
        if (sub) {
          await fetch('/api/push/subscribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ subscription: JSON.parse(sub) }),
          })
        }
      }
    }, 3000)
    return () => clearTimeout(timer)
  }, [])

  const stampsRequired = data.stampsRequired ?? 10
  const currentStamps = data.stampsCount % stampsRequired
  const progress = data.programType === 'stamps' ? currentStamps / stampsRequired : 0

  return (
    <div
      className="flex min-h-screen flex-col"
      style={{ backgroundColor: merchant.primaryColor }}
    >
      {/* Header */}
      <div className="flex items-center gap-4 p-6">
        {merchant.logoUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={merchant.logoUrl}
            alt={merchant.name}
            className="h-12 w-12 rounded-full object-cover"
          />
        )}
        <div>
          <h1 className="text-xl font-bold text-white">{merchant.name}</h1>
          <p className="text-sm text-white/70">Carte de fidélité</p>
        </div>
      </div>

      {/* Solde */}
      <div className="px-6">
        {data.programType === 'stamps' ? (
          <div className="space-y-2">
            <p className="text-4xl font-bold text-white">
              {currentStamps}
              <span className="ml-2 text-xl font-normal text-white/70">
                / {stampsRequired} tampons
              </span>
            </p>
            <div className="h-3 rounded-full bg-white/20">
              <div
                className="h-3 rounded-full bg-white transition-all duration-500"
                style={{ width: `${progress * 100}%` }}
              />
            </div>
          </div>
        ) : (
          <p className="text-5xl font-bold text-white">
            {data.pointsBalance}
            <span className="ml-2 text-xl font-normal text-white/70">points</span>
          </p>
        )}
      </div>

      {/* QR Code */}
      <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8">
        <div className="rounded-2xl bg-white p-4 shadow-xl">
          <QRCode value={data.qrToken} size={200} bgColor="white" fgColor="#000000" />
        </div>
        <p className="text-center text-sm text-white/60">
          Montrez ce QR code au caissier
        </p>
      </div>

      {program.welcomeMessage && (
        <div className="p-6 pt-0">
          <p className="text-center text-sm text-white/50">{program.welcomeMessage}</p>
        </div>
      )}
    </div>
  )
}
