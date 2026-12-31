import React from 'react';
import { ExportLineItem } from '../types';
import { formatQty, getTodayStamp } from '../utils/exportUtils';

interface PrintSheetProps {
  listTitle: string;
  items: ExportLineItem[];
}

export const PrintSheet: React.FC<PrintSheetProps> = ({ listTitle, items }) => {
  const { displayDate } = getTodayStamp();
  const totalUnits = items.reduce((acc, item) => acc + item.quantity, 0);

  return (
    <div className="hidden print-only p-4 text-black bg-white">
      <div className="border-b-2 border-black pb-3 mb-4 flex items-baseline justify-between">
        <div>
          <h1 className="text-xl font-bold">
            {listTitle.trim() || 'Lista de Supermercado'}
          </h1>
          <p className="text-xs text-neutral-700 mt-0.5">
            Fecha: {displayDate} · Productos: {items.length} · Total unidades:{' '}
            {formatQty(totalUnits)}
          </p>
        </div>
        <span className="text-xs font-semibold">Mi Super</span>
      </div>

      <table className="w-full border-collapse text-xs">
        <thead>
          <tr className="border-b border-black text-left">
            <th className="py-1.5 px-1 w-8 text-center">OK</th>
            <th className="py-1.5 px-1 w-10">ID</th>
            <th className="py-1.5 px-1">Categoría</th>
            <th className="py-1.5 px-1">Producto</th>
            <th className="py-1.5 px-1">Marca</th>
            <th className="py-1.5 px-1">Formato</th>
            <th className="py-1.5 px-1 text-right w-14">Cant.</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id} className="border-b border-neutral-300">
              <td className="py-1.5 px-1 text-center font-mono">[ ]</td>
              <td className="py-1.5 px-1 font-mono">{item.id}</td>
              <td className="py-1.5 px-1">{item.category}</td>
              <td className="py-1.5 px-1 font-semibold">
                {item.name}
                {item.note ? (
                  <span className="font-normal text-neutral-600">
                    {' '}
                    ({item.note})
                  </span>
                ) : null}
              </td>
              <td className="py-1.5 px-1">{item.brand}</td>
              <td className="py-1.5 px-1">{item.format}</td>
              <td className="py-1.5 px-1 text-right font-mono font-bold">
                {formatQty(item.quantity)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
