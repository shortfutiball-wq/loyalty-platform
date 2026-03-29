export const dynamic = 'force-dynamic'

export default function SuspendedPage() {
  return (
    <div className="flex min-h-screen items-center justify-center p-8">
      <div className="max-w-md text-center">
        <h1 className="text-2xl font-bold text-red-600">Compte suspendu</h1>
        <p className="mt-4 text-muted-foreground">
          Votre programme de fidélité a été suspendu. Contactez-nous pour
          régulariser votre situation.
        </p>
        <p className="mt-2 font-medium">contact@fidelitepro.com</p>
      </div>
    </div>
  )
}
