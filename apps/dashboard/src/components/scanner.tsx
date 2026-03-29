'use client'

import { useEffect, useRef, useState } from 'react'
import { getCardByQrToken, creditPoints, redeemReward } from '@/app/scan/[token]/actions'
import type { ScanResult } from '@/app/scan/[token]/actions'

interface Props {
  cashierToken: string
  cashierName: string
}

type Status = 'scanning' | 'found' | 'loading' | 'success' | 'error'

export function Scanner({ cashierToken, cashierName }: Props) {
  const scannerRef = useRef<HTMLDivElement>(null)
  const [status, setStatus] = useState<Status>('scanning')
  const [cardData, setCardData] = useState<ScanResult & { ok: true } | null>(null)
  const [message, setMessage] = useState('')
  const stopRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    let html5QrCode: InstanceType<typeof import('html5-qrcode').Html5Qrcode> | null = null

    import('html5-qrcode').then(({ Html5Qrcode }) => {
      if (!scannerRef.current) return

      html5QrCode = new Html5Qrcode('qr-reader')
      stopRef.current = () => {
        html5QrCode?.stop().catch(() => {})
      }

      html5QrCode.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        async (decodedText) => {
          await html5QrCode?.stop()
          setStatus('loading')
          const result = await getCardByQrToken(decodedText, cashierToken)
          if (result.ok) {
            setCardData(result)
            setStatus('found')
          } else {
            setMessage(result.error)
            setStatus('error')
          }
        },
        () => {}
      ).catch((err) => {
        setMessage('Impossible d\'accéder à la caméra : ' + err)
        setStatus('error')
      })
    })

    return () => {
      html5QrCode?.stop().catch(() => {})
    }
  }, [cashierToken])

  const handleCredit = async () => {
    if (!cardData) return
    setStatus('loading')
    const result = await creditPoints(cardData.cardId, cashierToken)
    setMessage(result.ok ? result.message : result.error)
    setStatus(result.ok ? 'success' : 'error')
  }

  const handleRedeem = async () => {
    if (!cardData) return
    setStatus('loading')
    const result = await redeemReward(cardData.cardId, cashierToken)
    setMessage(result.ok ? result.message : result.error)
    setStatus(result.ok ? 'success' : 'error')
  }

  const handleReset = () => {
    setCardData(null)
    setMessage('')
    setStatus('scanning')

    // Restart scanner
    import('html5-qrcode').then(({ Html5Qrcode }) => {
      if (!scannerRef.current) return
      const html5QrCode = new Html5Qrcode('qr-reader')
      stopRef.current = () => { html5QrCode.stop().catch(() => {}) }
      html5QrCode.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        async (decodedText) => {
          await html5QrCode.stop()
          setStatus('loading')
          const result = await getCardByQrToken(decodedText, cashierToken)
          if (result.ok) {
            setCardData(result)
            setStatus('found')
          } else {
            setMessage(result.error)
            setStatus('error')
          }
        },
        () => {}
      ).catch((err) => {
        setMessage('Impossible d\'accéder à la caméra : ' + err)
        setStatus('error')
      })
    })
  }

  return (
    <div className="flex min-h-screen flex-col items-center bg-zinc-950 p-6">
      <div className="w-full max-w-sm">
        <p className="mb-6 text-center text-sm text-zinc-400">Caissier : {cashierName}</p>

        {(status === 'scanning' || status === 'loading') && (
          <div className="overflow-hidden rounded-2xl border border-zinc-800">
            <div id="qr-reader" ref={scannerRef} className="w-full" />
          </div>
        )}

        {status === 'loading' && (
          <p className="mt-4 text-center text-zinc-400">Chargement…</p>
        )}

        {status === 'found' && cardData && (
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
            <p className="mb-1 text-lg font-semibold text-white">{cardData.merchantName}</p>

            {cardData.programType === 'stamps' ? (
              <p className="mb-6 text-3xl font-bold text-white">
                {cardData.stampsCount}
                <span className="ml-2 text-base font-normal text-zinc-400">
                  / {cardData.stampsRequired ?? 10} tampons
                </span>
              </p>
            ) : (
              <p className="mb-6 text-3xl font-bold text-white">
                {cardData.pointsBalance}
                <span className="ml-2 text-base font-normal text-zinc-400">points</span>
              </p>
            )}

            <div className="flex flex-col gap-3">
              <button
                onClick={handleCredit}
                className="rounded-xl bg-violet-600 py-3 text-base font-semibold text-white active:bg-violet-700"
              >
                {cardData.programType === 'stamps' ? '+ Tampon' : '+ Points visite'}
              </button>
              <button
                onClick={handleRedeem}
                className="rounded-xl bg-zinc-700 py-3 text-base font-semibold text-white active:bg-zinc-600"
              >
                Encaisser récompense
              </button>
              <button
                onClick={handleReset}
                className="py-2 text-sm text-zinc-500 underline"
              >
                Annuler
              </button>
            </div>
          </div>
        )}

        {status === 'success' && (
          <div className="rounded-2xl border border-green-800 bg-green-950 p-6 text-center">
            <p className="text-2xl">✓</p>
            <p className="mt-2 font-semibold text-green-300">{message}</p>
            <button
              onClick={handleReset}
              className="mt-6 w-full rounded-xl bg-zinc-800 py-3 text-sm font-semibold text-white"
            >
              Scanner un autre client
            </button>
          </div>
        )}

        {status === 'error' && (
          <div className="rounded-2xl border border-red-800 bg-red-950 p-6 text-center">
            <p className="font-semibold text-red-300">{message}</p>
            <button
              onClick={handleReset}
              className="mt-6 w-full rounded-xl bg-zinc-800 py-3 text-sm font-semibold text-white"
            >
              Réessayer
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
