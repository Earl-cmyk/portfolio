import { useState } from 'react';
import type { ComponentCatalogItem, ServiceItem } from '../types.ts';
import { formatPhpUnitPrice } from '../utils/portfolioLogic.ts';

interface ServicesViewProps {
  services: ServiceItem[];
  components: ComponentCatalogItem[];
  onOpenInquiry: (type: 'commission' | 'component', category: string) => void;
}

export function ServicesView({ services, components, onOpenInquiry }: ServicesViewProps) {
  const categories = ['All', ...Array.from(new Set(services.map((s) => s.category)))];
  const [selectedCategory, setSelectedCategory] = useState('All');

  const visibleServices =
    selectedCategory === 'All'
      ? services
      : services.filter((s) => s.category === selectedCategory);

  return (
    <div className="space-y-14">
      <header className="pb-6 border-b border-zinc-200 dark:border-zinc-800/80">
        <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-zinc-900 dark:text-[#F0EFEA]">
          Services & Components
        </h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-2 max-w-2xl leading-relaxed">
          Commissionable technical, engineering, creative, and administrative support services.
          Pricing is optional and confirmed per scope before work begins.
        </p>

        <div className="flex flex-wrap gap-1.5 mt-6 p-1 rounded-lg bg-zinc-200/70 dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 w-fit">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-white dark:bg-[#262932] text-zinc-900 dark:text-white shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </header>

      {/* Services Grid */}
      <section>
        {visibleServices.length === 0 ? (
          <p className="text-sm text-zinc-500">No services listed in this category yet.</p>
        ) : (
          <div className="grid md:grid-cols-2 gap-5">
            {visibleServices.map((svc, idx) => (
              <article
                key={svc.id}
                className="p-6 rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-baseline justify-between gap-4 mb-2">
                    <span className="text-xs text-zinc-500 dark:text-zinc-400">
                      {String(idx + 1).padStart(2, '0')}. {svc.category}
                    </span>
                    <span className="text-xs text-blue-700 dark:text-blue-400 shrink-0">
                      {svc.availability}
                    </span>
                  </div>
                  <h2 className="font-display text-xl font-medium tracking-tight text-zinc-900 dark:text-[#F0EFEA]">
                    {svc.title}
                  </h2>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-2 leading-relaxed">
                    {svc.description}
                  </p>
                  {svc.requirements && (
                    <p className="text-xs text-zinc-500 dark:text-zinc-500 mt-3 leading-relaxed">
                      <strong className="font-medium text-zinc-700 dark:text-zinc-300">
                        Requirements:
                      </strong>{' '}
                      {svc.requirements}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between gap-4 pt-5 mt-5 border-t border-zinc-100 dark:border-zinc-800/80">
                  <div>
                    <p className="text-[11px] text-zinc-500">Starting rate</p>
                    <p className="font-mono-num text-sm font-medium text-zinc-900 dark:text-[#F0EFEA]">
                      {svc.startingPrice ? svc.startingPrice : 'By inquiry'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenInquiry('commission', svc.title)}
                    className="px-4 py-2 rounded-md text-xs font-medium bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-[#F0EFEA] dark:text-[#111215] dark:hover:bg-white transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Commission Inquiry
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Small Electronic Components Catalog */}
      <section className="pt-6 border-t border-zinc-200 dark:border-zinc-800/80 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-medium tracking-tight text-zinc-900 dark:text-[#F0EFEA]">
              Small Electronic Components Catalog
            </h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
              Resistors, LEDs, wires, connectors, and prototyping supplies. Unit prices and stock
              counts are maintained in JALFRIS CONTROL.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenInquiry('component', 'Small Electronic Components')}
            className="px-4 py-2 rounded-md text-xs font-medium border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-200/60 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap cursor-pointer"
          >
            Request components quote
          </button>
        </div>

        {components.length === 0 ? (
          <p className="text-sm text-zinc-500 py-6">
            No electronic components listed right now.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#181A1F]">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800 text-xs text-zinc-500 dark:text-zinc-400">
                  <th className="py-3.5 px-5 font-medium">Component</th>
                  <th className="py-3.5 px-4 font-medium">Category</th>
                  <th className="py-3.5 px-4 font-medium">Specification</th>
                  <th className="py-3.5 px-4 font-medium text-right">Unit Price</th>
                  <th className="py-3.5 px-4 font-medium">Stock</th>
                  <th className="py-3.5 px-5 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                {components.map((comp) => (
                  <tr key={comp.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/30 transition-colors">
                    <td className="py-3.5 px-5 font-medium text-zinc-900 dark:text-[#F0EFEA]">
                      {comp.name}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-zinc-600 dark:text-zinc-400">
                      {comp.category}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-zinc-600 dark:text-zinc-400">
                      {comp.specification || '—'}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-num text-xs text-zinc-900 dark:text-[#F0EFEA] whitespace-nowrap">
                      {formatPhpUnitPrice(comp.unitPrice, comp.currency)}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-zinc-600 dark:text-zinc-400 whitespace-nowrap">
                      {comp.stockStatus}
                      {comp.stockQty !== null && comp.stockQty !== undefined ? (
                        <span className="font-mono-num text-zinc-500 ml-1">({comp.stockQty})</span>
                      ) : null}
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onOpenInquiry('component', `Small Electronic Components — ${comp.name}`)}
                        className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                      >
                        Inquire
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
