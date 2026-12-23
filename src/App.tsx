import { BookingDrawer } from './components/BookingDrawer.tsx'
import { MyBookingsDrawer } from './components/MyBookingsDrawer.tsx'
import { TableActionPanel } from './components/TableActionPanel.tsx'
import { ToastBanner } from './components/ToastBanner.tsx'
import { TopBar } from './components/TopBar.tsx'
import { ZoneNav } from './components/ZoneNav.tsx'
import { RestaurantScene } from './scene/RestaurantScene.tsx'

export default function App() {
  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[#0E0C0B] text-[#F4EFEA]">
      <TopBar />
      <ToastBanner />
      <main className="h-full w-full">
        <RestaurantScene />
      </main>
      <TableActionPanel />
      <ZoneNav />
      <BookingDrawer />
      <MyBookingsDrawer />
    </div>
  )
}
