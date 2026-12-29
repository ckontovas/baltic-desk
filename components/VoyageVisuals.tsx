import React from 'react';
import { EstimateInputs, EstimateOutputs, VoyageScenario } from '../types/chartering';
import { calculateVoyageEstimate, formatNum, formatUsd } from '../utils/voyageMath';

interface VoyageTimelineProps {
  outputs: EstimateOutputs;
  scenario: VoyageScenario;
  includeCalendar: boolean;
}

export const VoyageTimelineSvg: React.FC<VoyageTimelineProps> = ({
  outputs,
  scenario,
  includeCalendar,
}) => {
  const total = Math.max(0.1, outputs.totalVoyageDays);
  const ballastPct = (outputs.ballastSeaDays / total) * 100;
  const loadPct =
    ((outputs.loadDaysBase + outputs.calendarPenaltyDays * 0.45 + 0.25) / total) * 100;
  const ladenPct = (outputs.ladenSeaDays / total) * 100;
  const dischPct = Math.max(4, 100 - ballastPct - loadPct - ladenPct);

  const segments = [
    {
      id: 'ballast',
      label: 'Ballast',
      sub: `${formatNum(outputs.ballastSeaDays, 1)} d`,
      pct: ballastPct,
      color: '#64748B',
    },
    {
      id: 'load',
      label: 'Load',
      sub: `${formatNum(outputs.loadDaysBase, 1)} d`,
      pct: loadPct,
      color: '#B45309',
    },
    {
      id: 'laden',
      label: 'Laden Passage',
      sub: `${formatNum(outputs.ladenSeaDays, 1)} d`,
      pct: ladenPct,
      color: '#0F3D5E',
    },
    {
      id: 'disch',
      label: 'Discharge + Wait',
      sub: `${formatNum(outputs.totalPortDays - outputs.loadDaysBase, 1)} d`,
      pct: dischPct,
      color: '#0F6E4E',
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-[#111827]">
            Voyage Leg Timeline ({formatNum(outputs.totalVoyageDays, 1)} total days)
          </h3>
          <p className="text-xs text-[#6B7280] mt-0.5">
            {scenario.currentPosition} <span aria-hidden="true">→</span> {scenario.loadPort}{' '}
            <span aria-hidden="true">→</span> {scenario.dischargePort}
          </p>
        </div>
        <p className="font-mono text-xs text-[#4B5563] tabular-nums">
          Sea: {formatNum(outputs.totalSeaDays, 1)}d <span aria-hidden="true">·</span> Port:{' '}
          {formatNum(outputs.totalPortDays, 1)}d
          {includeCalendar && outputs.calendarPenaltyDays > 0.05
            ? ` (incl. +${formatNum(outputs.calendarPenaltyDays, 1)}d cal.)`
            : ''}
        </p>
      </div>

      <div className="flex w-full h-9 rounded-md overflow-hidden border border-[#E2E6EC]">
        {segments.map((seg) => (
          <div
            key={seg.id}
            style={{ width: `${Math.max(seg.pct, 4)}%`, backgroundColor: seg.color }}
            className="flex items-center justify-center text-white text-[11px] font-mono tabular-nums px-1.5 transition-[width] duration-200 border-r border-white/25 last:border-r-0 overflow-hidden"
            title={`${seg.label}: ${seg.sub}`}
          >
            {seg.pct > 11 && <span className="truncate">{seg.sub}</span>}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        {segments.map((seg) => (
          <div key={seg.id} className="flex items-center gap-2 text-[#374151]">
            <span
              aria-hidden="true"
              className="w-2.5 h-2.5 rounded-[2px] shrink-0"
              style={{ backgroundColor: seg.color }}
            />
            <span className="truncate">{seg.label}</span>
            <span className="font-mono tabular-nums text-[#6B7280] ml-auto">{seg.sub}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

interface TceSensitivityChartProps {
  inputs: EstimateInputs;
  scenario: VoyageScenario;
  currentOutputs: EstimateOutputs;
}

export const TceSensitivityChart: React.FC<TceSensitivityChartProps> = ({
  inputs,
  scenario,
  currentOutputs,
}) => {
  const minRate = Math.max(8, Math.floor(Math.min(currentOutputs.breakevenFreightForOpex, scenario.chartererInitialFreight) - 4));
  const maxRate = Math.ceil(Math.max(scenario.ownerOpeningFreight, inputs.freightRate, currentOutputs.freightForTargetTce) + 4);

  const calcAt = (rate: number, bunkerDelta = 0) =>
    calculateVoyageEstimate(
      {
        ...inputs,
        freightRate: rate,
        vlsfoPricePerMt: Math.max(150, inputs.vlsfoPricePerMt + bunkerDelta),
      },
      scenario
    ).tcePerDay;

  const tceLowBase = calcAt(minRate, -100);
  const tceHighBase = calcAt(maxRate, -100);
  const tceMin = Math.min(0, calcAt(minRate, 100), scenario.dailyOpex - 2000);
  const tceMax = Math.max(tceHighBase, scenario.ownerTargetTce + 4000, currentOutputs.tcePerDay + 3000);

  const W = 680;
  const H = 260;
  const PAD = { top: 22, right: 24, bottom: 38, left: 68 };
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;

  const xScale = (rate: number) => PAD.left + ((rate - minRate) / (maxRate - minRate)) * plotW;
  const yScale = (tce: number) => PAD.top + plotH - ((tce - tceMin) / (tceMax - tceMin)) * plotH;

  const yTicks = 5;
  const yStep = (tceMax - tceMin) / yTicks;
  const xTicks = 5;
  const xStep = (maxRate - minRate) / xTicks;

  const baseLine = `M ${xScale(minRate)} ${yScale(calcAt(minRate, 0))} L ${xScale(maxRate)} ${yScale(calcAt(maxRate, 0))}`;
  const bandPath = [
    `M ${xScale(minRate)} ${yScale(tceLowBase)}`,
    `L ${xScale(maxRate)} ${yScale(tceHighBase)}`,
    `L ${xScale(maxRate)} ${yScale(calcAt(maxRate, 100))}`,
    `L ${xScale(minRate)} ${yScale(calcAt(minRate, 100))}`,
    'Z',
  ].join(' ');

  const currentX = xScale(Math.min(maxRate, Math.max(minRate, inputs.freightRate)));
  const currentY = yScale(Math.min(tceMax, Math.max(tceMin, currentOutputs.tcePerDay)));

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold text-[#111827]">
          Freight Rate vs Net TCE Sensitivity
        </h3>
        <p className="text-xs text-[#6B7280]">
          Shaded band: VLSFO bunker shock <span className="font-mono">±$100/mt</span>
        </p>
      </div>
      <div className="w-full overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto max-h-[270px]" role="img" aria-label="Freight rate to TCE sensitivity chart">
          {/* Grid lines */}
          {Array.from({ length: yTicks + 1 }).map((_, i) => {
            const val = tceMin + i * yStep;
            const y = yScale(val);
            return (
              <g key={`y-${i}`}>
                <line x1={PAD.left} x2={W - PAD.right} y1={y} y2={y} stroke="#E5E7EB" strokeWidth={1} />
                <text
                  x={PAD.left - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-[#6B7280] font-mono text-[10px]"
                >
                  {formatUsd(Math.round(val / 500) * 500)}
                </text>
              </g>
            );
          })}
          {Array.from({ length: xTicks + 1 }).map((_, i) => {
            const val = minRate + i * xStep;
            const x = xScale(val);
            return (
              <g key={`x-${i}`}>
                <line x1={x} x2={x} y1={PAD.top} y2={H - PAD.bottom} stroke="#F1F5F9" strokeWidth={1} />
                <text
                  x={x}
                  y={H - PAD.bottom + 16}
                  textAnchor="middle"
                  className="fill-[#6B7280] font-mono text-[10px]"
                >
                  ${val.toFixed(1)}
                </text>
              </g>
            );
          })}

          {/* Axis caption */}
          <text
            x={PAD.left + plotW / 2}
            y={H - 6}
            textAnchor="middle"
            className="fill-[#4B5563] text-[10px]"
          >
            Gross Freight Rate ($/mt)
          </text>

          {/* Reference horizontal lines */}
          <line
            x1={PAD.left}
            x2={W - PAD.right}
            y1={yScale(scenario.dailyOpex)}
            y2={yScale(scenario.dailyOpex)}
            stroke="#B91C1C"
            strokeWidth={1}
            strokeDasharray="4 4"
          />
          <text
            x={PAD.left + 6}
            y={yScale(scenario.dailyOpex) - 5}
            className="fill-[#B91C1C] text-[9.5px] font-medium"
          >
            OPEX {formatUsd(scenario.dailyOpex)}/d
          </text>

          <line
            x1={PAD.left}
            x2={W - PAD.right}
            y1={yScale(scenario.ownerTargetTce)}
            y2={yScale(scenario.ownerTargetTce)}
            stroke="#0F6E4E"
            strokeWidth={1}
            strokeDasharray="4 4"
          />
          <text
            x={W - PAD.right - 4}
            y={yScale(scenario.ownerTargetTce) - 5}
            textAnchor="end"
            className="fill-[#0F6E4E] text-[9.5px] font-medium"
          >
            Target {formatUsd(scenario.ownerTargetTce)}/d
          </text>

          {/* Bunker shock envelope */}
          <path d={bandPath} fill="#0F3D5E" fillOpacity={0.09} />

          {/* Main freight-to-TCE line */}
          <path d={baseLine} fill="none" stroke="#0F3D5E" strokeWidth={2.2} />

          {/* Charterer initial bid marker */}
          {scenario.chartererInitialFreight >= minRate && scenario.chartererInitialFreight <= maxRate && (
            <g>
              <circle
                cx={xScale(scenario.chartererInitialFreight)}
                cy={yScale(calcAt(scenario.chartererInitialFreight, 0))}
                r={4}
                fill="#B45309"
                stroke="#FFFFFF"
                strokeWidth={1.5}
              />
              <text
                x={xScale(scenario.chartererInitialFreight)}
                y={yScale(calcAt(scenario.chartererInitialFreight, 0)) + 14}
                textAnchor="middle"
                className="fill-[#B45309] text-[9.5px] font-medium"
              >
                Chtr Bid
              </text>
            </g>
          )}

          {/* Active Student Rate Marker */}
          <line
            x1={currentX}
            x2={currentX}
            y1={yScale(tceMin)}
            y2={currentY}
            stroke="#0F3D5E"
            strokeWidth={1}
            strokeDasharray="2 3"
          />
          <circle cx={currentX} cy={currentY} r={5.5} fill="#0F3D5E" stroke="#FFFFFF" strokeWidth={2} />
          <text
            x={currentX > W - 140 ? currentX - 8 : currentX + 8}
            y={Math.max(PAD.top + 12, currentY - 8)}
            textAnchor={currentX > W - 140 ? 'end' : 'start'}
            className="fill-[#0F3D5E] font-mono text-[10.5px] font-semibold"
          >
            ${inputs.freightRate.toFixed(2)} → {formatUsd(Math.round(currentOutputs.tcePerDay))}/d
          </text>
        </svg>
      </div>
    </div>
  );
};

export const RevenueAllocationBar: React.FC<{ outputs: EstimateOutputs; inputs: EstimateInputs }> = ({
  outputs,
  inputs,
}) => {
  const gross = Math.max(1, outputs.grossFreight);
  const commPct = ((outputs.addressCommUsd + outputs.brokerageUsd) / gross) * 100;
  const bunkerPct = (outputs.totalBunkerCost / gross) * 100;
  const portPct = (outputs.totalPortAndCanal / gross) * 100;
  const opexTotal = inputs.dailyOpex * outputs.totalVoyageDays;
  const opexPct = (opexTotal / gross) * 100;
  const profitPct = Math.max(0, 100 - commPct - bunkerPct - portPct - opexPct);

  const items = [
    { label: 'Commissions', val: outputs.addressCommUsd + outputs.brokerageUsd, pct: commPct, color: '#94A3B8' },
    { label: 'Bunkers', val: outputs.totalBunkerCost, pct: bunkerPct, color: '#B45309' },
    { label: 'Port D/A & Misc', val: outputs.totalPortAndCanal, pct: portPct, color: '#64748B' },
    { label: 'Vessel OPEX', val: opexTotal, pct: opexPct, color: '#0F3D5E' },
    { label: 'Voyage Surplus', val: outputs.totalNetProfitAfterOpex, pct: profitPct, color: '#0F6E4E' },
  ];

  return (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold text-[#111827]">Gross Freight Allocation</h3>
        <span className="font-mono text-xs text-[#4B5563] tabular-nums">
          Gross: {formatUsd(outputs.grossFreight)}
        </span>
      </div>
      <div className="flex h-6 w-full rounded-sm overflow-hidden border border-[#E2E6EC]">
        {items.map((item) =>
          item.pct > 0.3 ? (
            <div
              key={item.label}
              style={{ width: `${item.pct}%`, backgroundColor: item.color }}
              title={`${item.label}: ${formatUsd(item.val)} (${item.pct.toFixed(1)}%)`}
            />
          ) : null
        )}
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-[11.5px]">
        {items.map((item) => (
          <div key={item.label} className="space-y-0.5">
            <div className="flex items-center gap-1.5 text-[#4B5563]">
              <span className="w-2 h-2 rounded-[1px] shrink-0" style={{ backgroundColor: item.color }} />
              <span className="truncate">{item.label}</span>
            </div>
            <p className="font-mono tabular-nums font-medium text-[#111827]">
              {formatUsd(item.val)}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};
