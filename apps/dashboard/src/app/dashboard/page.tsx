import { getAuthenticatedMerchant } from '@/lib/merchant'
import { getDashboardStats } from '@/lib/stats'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Users, TrendingUp, Gift, Calendar } from 'lucide-react'

export const dynamic = 'force-dynamic'

export default async function DashboardPage() {
  const merchant = await getAuthenticatedMerchant()
  const stats = await getDashboardStats(merchant.id)

  const statCards = [
    {
      title: "Visites aujourd'hui",
      value: stats.visitsToday,
      icon: Calendar,
    },
    {
      title: 'Visites ce mois',
      value: stats.visitsThisMonth,
      icon: TrendingUp,
    },
    {
      title: 'Clients inscrits',
      value: stats.totalCustomers,
      icon: Users,
    },
    {
      title: 'Récompenses ce mois',
      value: stats.rewardsRedeemedThisMonth,
      icon: Gift,
    },
  ]

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">{merchant.name}</h1>
        <p className="mt-1 text-zinc-400">Vue d&apos;ensemble de votre programme</p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {statCards.map((stat) => (
          <Card key={stat.title} className="border-zinc-800 bg-zinc-900">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-zinc-400">
                {stat.title}
              </CardTitle>
              <stat.icon className="h-4 w-4 text-zinc-500" />
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-white">{stat.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
