import { ArrowDown, ArrowUp } from 'lucide-react'

const stock = [
  { name: 'Kopi Arabika 250 g', detail: '24 tersisa', width: 'w-[55%]', low: false },
  { name: 'Gula Pasir 1 kg', detail: '8 tersisa', width: 'w-[24%]', low: true },
  { name: 'Susu UHT 1 L', detail: '3 tersisa', width: 'w-[12%]', low: true },
]

export function StorePreview() {
  return (
    <div className="relative mx-auto w-full max-w-md lg:mx-0">
      <div className="rounded-2xl border border-ink/10 bg-white p-2.5 shadow-[0_28px_70px_-38px_rgba(22,24,15,0.55)]">
        <div className="rounded-xl border border-line bg-paper p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted">
                Ringkasan hari ini
              </p>
              <p className="mt-1 font-display text-lg font-semibold tracking-tight text-ink">
                Selasa, 1 Desember
              </p>
            </div>
            <span className="mt-1 h-2.5 w-2.5 rounded-full bg-accent" aria-hidden="true" />
          </div>

          <div className="mt-6 grid grid-cols-2 gap-5">
            <div>
              <p className="text-xs text-muted">Penjualan</p>
              <p className="mt-1 font-display text-lg font-semibold tracking-tight text-ink sm:text-xl">
                Rp 4.280.000
              </p>
              <p className="mt-1 flex items-center gap-1 text-xs font-medium text-accent">
                <ArrowUp className="h-3 w-3" /> 12 transaksi
              </p>
            </div>
            <div>
              <p className="text-xs text-muted">Pembelian</p>
              <p className="mt-1 font-display text-lg font-semibold tracking-tight text-ink sm:text-xl">
                Rp 1.150.000
              </p>
              <p className="mt-1 flex items-center gap-1 text-xs font-medium text-muted">
                <ArrowDown className="h-3 w-3" /> 2 nota
              </p>
            </div>
          </div>

          <div className="mt-6">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-ink">Ketersediaan stok</p>
              <p className="text-[11px] text-muted">3 barang menipis</p>
            </div>

            <ul className="mt-3 space-y-3">
              {stock.map((item) => (
                <li key={item.name}>
                  <div className="flex items-center justify-between gap-4">
                    <span className="truncate text-xs text-ink">{item.name}</span>
                    <span
                      className={
                        item.low
                          ? 'shrink-0 text-[11px] font-medium text-accent'
                          : 'shrink-0 text-[11px] text-muted'
                      }
                    >
                      {item.detail}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-line/70">
                    <div
                      className={`h-full rounded-full ${
                        item.low ? 'bg-accent' : 'bg-ink/35'
                      } ${item.width}`}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-6 flex items-center justify-between rounded-lg bg-accent px-4 py-3 text-white">
            <div>
              <p className="text-[11px] text-white/70">Transaksi terakhir</p>
              <p className="text-xs font-medium">INV-20261201-0012</p>
            </div>
            <p className="font-display text-sm font-semibold">Rp 186.000</p>
          </div>
        </div>
      </div>

      <div className="absolute -bottom-5 -right-3 hidden w-44 rounded-lg border border-line bg-white px-4 py-3 shadow-[0_18px_40px_-26px_rgba(22,24,15,0.5)] sm:block sm:-right-6">
        <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted">Struk siap</p>
        <p className="mt-1 text-xs font-medium text-ink">Dicetak dalam 1 klik</p>
        <div className="mt-2 h-px w-full bg-line" />
        <p className="mt-2 text-[11px] leading-relaxed text-muted">
          Total, bayar, dan kembalian langsung tercatat.
        </p>
      </div>
    </div>
  )
}
