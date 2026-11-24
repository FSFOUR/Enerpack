/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import {
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  Calendar,
  Eye,
  Layers,
  Search,
  TrendingUp,
  X
} from 'lucide-react';

export interface DailyConsumptionPoint {
  dateKey: string;
  date: Date;
  label: string;
  fastRaw: number;
  slowRaw: number;
  totalRaw: number;
  selectedRaw: number;
  fastMovingAvg: number;
  slowMovingAvg: number;
  totalMovingAvg: number;
  selectedMovingAvg: number;
  topItems: {
    key: string;
    size: string;
    gsm: string;
    qty: number;
    tier: 'fast' | 'slow';
  }[];
}

export interface SkuVelocityItem {
  key: string;
  size: string;
  gsm: string;
  total30d: number;
  dailyRate: number;
  activeDays: number;
  currentStock: number;
  daysOfCover: number | null;
  tier: 'fast' | 'slow';
  dailySeries: number[];
}

export interface VelocityTrendDataset {
  startDate: Date;
  endDate: Date;
  dateKeys: string[];
  dailyPoints: DailyConsumptionPoint[];
  fastSkus: SkuVelocityItem[];
  slowSkus: SkuVelocityItem[];
  allSkus: SkuVelocityItem[];
  fastTotal30d: number;
  slowTotal30d: number;
  fastAvgDaily: number;
  slowAvgDaily: number;
  peakDay: { label: string; total: number } | null;
}

interface ConsumptionTrendD3ChartProps {
  stockOutLogs: any[];
  inventory: any[];
}

function toLocalDateKey(d: Date): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function parseLogDate(log: any): Date | null {
  const raw = log?.date || log?.deliveryDate;
  if (typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}/.test(raw.trim())) {
    const [y, m, day] = raw.trim().slice(0, 10).split('-').map(Number);
    const parsed = new Date(y, m - 1, day);
    if (!isNaN(parsed.getTime())) return parsed;
  }
  if (raw) {
    const d = new Date(raw);
    if (!isNaN(d.getTime())) return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }
  if (log?.timestamp?.toDate) {
    const d = log.timestamp.toDate();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }
  if (log?.timestamp?.seconds) {
    const d = new Date(log.timestamp.seconds * 1000);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }
  return null;
}

function normalizeGsm(raw: any): string {
  return String(raw || '').replace(/GSM/gi, '').trim();
}

function roundMetric(val: number): number {
  return Math.round((Number(val) + Number.EPSILON) * 100) / 100;
}

export const ConsumptionTrendD3Chart: React.FC<ConsumptionTrendD3ChartProps> = ({
  stockOutLogs,
  inventory
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const [chartWidth, setChartWidth] = useState<number>(860);
  const [gsmFilter, setGsmFilter] = useState<'ALL' | '280' | '200'>('ALL');
  const [windowAnchor, setWindowAnchor] = useState<'auto' | 'today' | 'latest'>('auto');
  const [rateMode, setRateMode] = useState<'smoothed' | 'daily'>('smoothed');
  const [visibleSeries, setVisibleSeries] = useState({
    fast: true,
    slow: true,
    total: false
  });
  const [selectedSkuKey, setSelectedSkuKey] = useState<string | null>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [pinnedIdx, setPinnedIdx] = useState<number | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number } | null>(null);
  const [skuSearch, setSkuSearch] = useState<string>('');
  const [directoryTab, setDirectoryTab] = useState<'split' | 'fast' | 'slow'>('split');

  // Measure responsive container width
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateWidth = () => {
      const w = Math.floor(el.getBoundingClientRect().width);
      if (w > 240) setChartWidth(w);
    };
    updateWidth();
    const ro = new ResizeObserver(updateWidth);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Build 30-day consumption velocity dataset
  const dataset: VelocityTrendDataset = useMemo(() => {
    const stockMap = new Map<string, { size: string; gsm: string; stock: number }>();
    if (Array.isArray(inventory)) {
      inventory.forEach(section => {
        if (!section?.subSections) return;
        section.subSections.forEach((sub: any) => {
          if (!sub?.items) return;
          sub.items.forEach((item: any) => {
            const size = String(item.size || '').trim();
            const gsm = normalizeGsm(item.gsm);
            if (!size || !gsm) return;
            if (gsmFilter !== 'ALL' && gsm !== gsmFilter) return;
            const key = `${size}__${gsm}`;
            const prev = stockMap.get(key) || { size, gsm, stock: 0 };
            stockMap.set(key, {
              size,
              gsm,
              stock: prev.stock + (Number(item.stock) || 0)
            });
          });
        });
      });
    }

    const validLogs: {
      date: Date;
      dateKey: string;
      key: string;
      size: string;
      gsm: string;
      qty: number;
    }[] = [];

    let latestLogDate: Date | null = null;
    const today = new Date();
    const todayMidnight = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const todayStart = new Date(todayMidnight);
    todayStart.setDate(todayStart.getDate() - 29);
    let hasLogsInLast30FromToday = false;

    if (Array.isArray(stockOutLogs)) {
      stockOutLogs.forEach(log => {
        if (!log || log.isDeleted) return;
        const statusUpper = String(log.status || '').toUpperCase();
        if (statusUpper === 'CANCELLED' || statusUpper === 'VOID' || statusUpper === 'REVERSED') {
          return;
        }
        const qty = Number(log.out) || 0;
        if (qty <= 0) return;

        const size = String(log.size || '').trim();
        const gsm = normalizeGsm(log.gsm);
        if (!size) return;
        if (gsmFilter !== 'ALL' && gsm !== gsmFilter) return;

        const parsedDate = parseLogDate(log);
        if (!parsedDate) return;

        if (!latestLogDate || parsedDate > latestLogDate) {
          latestLogDate = parsedDate;
        }
        if (parsedDate >= todayStart && parsedDate <= todayMidnight) {
          hasLogsInLast30FromToday = true;
        }

        validLogs.push({
          date: parsedDate,
          dateKey: toLocalDateKey(parsedDate),
          key: `${size}__${gsm || 'NA'}`,
          size,
          gsm: gsm || '—',
          qty
        });
      });
    }

    let endDate = todayMidnight;
    if (windowAnchor === 'latest' && latestLogDate) {
      endDate = latestLogDate;
    } else if (windowAnchor === 'auto') {
      endDate = hasLogsInLast30FromToday || !latestLogDate ? todayMidnight : latestLogDate;
    }

    const startDate = new Date(endDate);
    startDate.setDate(startDate.getDate() - 29);

    const dateKeys: string[] = [];
    const dates: Date[] = [];
    const dateKeyIndex = new Map<string, number>();

    for (let i = 0; i < 30; i++) {
      const d = new Date(startDate);
      d.setDate(startDate.getDate() + i);
      const dk = toLocalDateKey(d);
      dateKeys.push(dk);
      dates.push(d);
      dateKeyIndex.set(dk, i);
    }

    // Aggregate per SKU over the 30-day window
    const skuTotals = new Map<
      string,
      {
        key: string;
        size: string;
        gsm: string;
        total30d: number;
        dailySeries: number[];
        activeDaysSet: Set<number>;
      }
    >();

    validLogs.forEach(entry => {
      const dayIdx = dateKeyIndex.get(entry.dateKey);
      if (dayIdx === undefined) return;
      let rec = skuTotals.get(entry.key);
      if (!rec) {
        rec = {
          key: entry.key,
          size: entry.size,
          gsm: entry.gsm,
          total30d: 0,
          dailySeries: new Array(30).fill(0),
          activeDaysSet: new Set<number>()
        };
        skuTotals.set(entry.key, rec);
      }
      rec.total30d += entry.qty;
      rec.dailySeries[dayIdx] += entry.qty;
      rec.activeDaysSet.add(dayIdx);
    });

    // Sort active SKUs descending by 30-day consumption to classify Fast-Moving vs Slow-Moving
    const activeEntries = Array.from(skuTotals.values()).sort((a, b) => b.total30d - a.total30d);
    const fastCutoffCount =
      activeEntries.length <= 1
        ? activeEntries.length
        : Math.max(1, Math.ceil(activeEntries.length * 0.35));

    const tierByKey = new Map<string, 'fast' | 'slow'>();
    const allSkus: SkuVelocityItem[] = [];

    activeEntries.forEach((rec, idx) => {
      const tier: 'fast' | 'slow' = idx < fastCutoffCount ? 'fast' : 'slow';
      tierByKey.set(rec.key, tier);
      const stockInfo = stockMap.get(rec.key);
      const currentStock = roundMetric(stockInfo?.stock || 0);
      const dailyRate = roundMetric(rec.total30d / 30);
      const daysOfCover = dailyRate > 0 ? Math.round((currentStock / dailyRate) * 10) / 10 : null;
      allSkus.push({
        key: rec.key,
        size: rec.size,
        gsm: rec.gsm,
        total30d: roundMetric(rec.total30d),
        dailyRate,
        activeDays: rec.activeDaysSet.size,
        currentStock,
        daysOfCover,
        tier,
        dailySeries: rec.dailySeries.map(roundMetric)
      });
    });

    // Include zero-movement inventory SKUs in slow-moving directory
    stockMap.forEach((info, key) => {
      if (tierByKey.has(key)) return;
      tierByKey.set(key, 'slow');
      allSkus.push({
        key,
        size: info.size,
        gsm: info.gsm,
        total30d: 0,
        dailyRate: 0,
        activeDays: 0,
        currentStock: roundMetric(info.stock),
        daysOfCover: null,
        tier: 'slow',
        dailySeries: new Array(30).fill(0)
      });
    });

    const selectedSku = selectedSkuKey ? allSkus.find(s => s.key === selectedSkuKey) || null : null;

    // Build daily series
    const rawDaily = dates.map((dateObj, dayIdx) => {
      let fastRaw = 0;
      let slowRaw = 0;
      const dayItems: { key: string; size: string; gsm: string; qty: number; tier: 'fast' | 'slow' }[] = [];

      activeEntries.forEach(rec => {
        const qty = rec.dailySeries[dayIdx];
        if (qty <= 0) return;
        const tier = tierByKey.get(rec.key) || 'slow';
        if (tier === 'fast') fastRaw += qty;
        else slowRaw += qty;
        dayItems.push({
          key: rec.key,
          size: rec.size,
          gsm: rec.gsm,
          qty: roundMetric(qty),
          tier
        });
      });

      dayItems.sort((a, b) => b.qty - a.qty);

      return {
        dateKey: dateKeys[dayIdx],
        date: dateObj,
        label: dateObj.toLocaleDateString('en-US', { month: 'short', day: '2-digit' }),
        fastRaw: roundMetric(fastRaw),
        slowRaw: roundMetric(slowRaw),
        totalRaw: roundMetric(fastRaw + slowRaw),
        selectedRaw: roundMetric(selectedSku ? selectedSku.dailySeries[dayIdx] || 0 : 0),
        topItems: dayItems.slice(0, 5)
      };
    });

    // Compute trailing 7-day moving average
    const dailyPoints: DailyConsumptionPoint[] = rawDaily.map((pt, idx) => {
      const winStart = Math.max(0, idx - 6);
      const winSlice = rawDaily.slice(winStart, idx + 1);
      const count = winSlice.length || 1;
      const fastMovingAvg = roundMetric(winSlice.reduce((s, d) => s + d.fastRaw, 0) / count);
      const slowMovingAvg = roundMetric(winSlice.reduce((s, d) => s + d.slowRaw, 0) / count);
      const totalMovingAvg = roundMetric(winSlice.reduce((s, d) => s + d.totalRaw, 0) / count);
      const selectedMovingAvg = roundMetric(winSlice.reduce((s, d) => s + d.selectedRaw, 0) / count);
      return {
        ...pt,
        fastMovingAvg,
        slowMovingAvg,
        totalMovingAvg,
        selectedMovingAvg
      };
    });

    const fastSkus = allSkus.filter(s => s.tier === 'fast');
    const slowSkus = allSkus.filter(s => s.tier === 'slow');
    const fastTotal30d = roundMetric(fastSkus.reduce((s, k) => s + k.total30d, 0));
    const slowTotal30d = roundMetric(slowSkus.reduce((s, k) => s + k.total30d, 0));

    let peakDay: { label: string; total: number } | null = null;
    dailyPoints.forEach(pt => {
      if (!peakDay || pt.totalRaw > peakDay.total) {
        peakDay = { label: pt.label, total: pt.totalRaw };
      }
    });
    if (peakDay && peakDay.total === 0) peakDay = null;

    return {
      startDate,
      endDate,
      dateKeys,
      dailyPoints,
      fastSkus,
      slowSkus,
      allSkus,
      fastTotal30d,
      slowTotal30d,
      fastAvgDaily: roundMetric(fastTotal30d / 30),
      slowAvgDaily: roundMetric(slowTotal30d / 30),
      peakDay
    };
  }, [stockOutLogs, inventory, gsmFilter, windowAnchor, selectedSkuKey]);

  const selectedSkuObj = useMemo(
    () => (selectedSkuKey ? dataset.allSkus.find(s => s.key === selectedSkuKey) || null : null),
    [dataset.allSkus, selectedSkuKey]
  );

  const activePointIdx = hoveredIdx !== null ? hoveredIdx : pinnedIdx;
  const activePoint = activePointIdx !== null ? dataset.dailyPoints[activePointIdx] || null : null;

  // Render D3 interactive line chart
  useEffect(() => {
    const svgNode = svgRef.current;
    if (!svgNode || dataset.dailyPoints.length === 0) return;

    const width = Math.max(320, chartWidth);
    const height = 340;
    const margin = { top: 20, right: 24, bottom: 38, left: 56 };
    const innerWidth = Math.max(100, width - margin.left - margin.right);
    const innerHeight = height - margin.top - margin.bottom;

    const svg = d3.select(svgNode);
    svg.selectAll('*').remove();

    svg.attr('viewBox', `0 0 ${width} ${height}`).attr('width', width).attr('height', height);

    const defs = svg.append('defs');

    const addGradient = (id: string, color: string, topOpacity: number) => {
      const grad = defs
        .append('linearGradient')
        .attr('id', id)
        .attr('x1', '0%')
        .attr('y1', '0%')
        .attr('x2', '0%')
        .attr('y2', '100%');
      grad.append('stop').attr('offset', '0%').attr('stop-color', color).attr('stop-opacity', topOpacity);
      grad.append('stop').attr('offset', '100%').attr('stop-color', color).attr('stop-opacity', 0.01);
    };

    addGradient('fastVelocityAreaGrad', '#e11d48', 0.22);
    addGradient('slowVelocityAreaGrad', '#0284c7', 0.18);
    addGradient('selectedSkuAreaGrad', '#059669', 0.18);

    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    const getFastVal = (d: DailyConsumptionPoint) =>
      rateMode === 'smoothed' ? d.fastMovingAvg : d.fastRaw;
    const getSlowVal = (d: DailyConsumptionPoint) =>
      rateMode === 'smoothed' ? d.slowMovingAvg : d.slowRaw;
    const getTotalVal = (d: DailyConsumptionPoint) =>
      rateMode === 'smoothed' ? d.totalMovingAvg : d.totalRaw;
    const getSelectedVal = (d: DailyConsumptionPoint) =>
      rateMode === 'smoothed' ? d.selectedMovingAvg : d.selectedRaw;

    const x = d3
      .scaleTime()
      .domain([dataset.dailyPoints[0].date, dataset.dailyPoints[dataset.dailyPoints.length - 1].date])
      .range([0, innerWidth]);

    const yMaxCandidate =
      d3.max(dataset.dailyPoints, d =>
        Math.max(
          visibleSeries.fast ? getFastVal(d) : 0,
          visibleSeries.slow ? getSlowVal(d) : 0,
          visibleSeries.total ? getTotalVal(d) : 0,
          selectedSkuObj ? getSelectedVal(d) : 0
        )
      ) || 0;

    const y = d3
      .scaleLinear()
      .domain([0, yMaxCandidate > 0 ? yMaxCandidate * 1.15 : 10])
      .nice()
      .range([innerHeight, 0]);

    // Horizontal grid lines
    g.append('g')
      .attr('class', 'd3-grid')
      .call(
        d3
          .axisLeft(y)
          .ticks(5)
          .tickSize(-innerWidth)
          .tickFormat(() => '')
      )
      .call(sel => sel.select('.domain').remove())
      .call(sel =>
        sel
          .selectAll('line')
          .attr('stroke', '#e2e8f0')
          .attr('stroke-dasharray', '3,3')
      );

    // X Axis
    const tickInterval = width < 520 ? 6 : width < 760 ? 5 : 4;
    const xTicks = dataset.dailyPoints
      .filter((_, idx) => idx === 0 || idx === dataset.dailyPoints.length - 1 || idx % tickInterval === 0)
      .map(d => d.date);

    g.append('g')
      .attr('transform', `translate(0,${innerHeight})`)
      .call(
        d3
          .axisBottom(x)
          .tickValues(xTicks)
          .tickFormat(d => d3.timeFormat('%b %d')(d as Date))
      )
      .call(sel => sel.select('.domain').attr('stroke', '#cbd5e1'))
      .call(sel => sel.selectAll('line').attr('stroke', '#cbd5e1'))
      .call(sel =>
        sel
          .selectAll('text')
          .attr('fill', '#64748b')
          .attr('font-size', '10px')
          .attr('font-weight', '600')
          .style('font-variant-numeric', 'tabular-nums')
      );

    // Y Axis
    g.append('g')
      .call(
        d3
          .axisLeft(y)
          .ticks(5)
          .tickFormat(d => {
            const num = Number(d);
            return num >= 1000 ? `${(num / 1000).toFixed(1)}k` : `${num}`;
          })
      )
      .call(sel => sel.select('.domain').remove())
      .call(sel => sel.selectAll('line').remove())
      .call(sel =>
        sel
          .selectAll('text')
          .attr('fill', '#64748b')
          .attr('font-size', '10px')
          .attr('font-weight', '600')
          .style('font-variant-numeric', 'tabular-nums')
      );

    const drawSeries = (
      accessor: (d: DailyConsumptionPoint) => number,
      strokeColor: string,
      areaFillId: string | null,
      strokeWidth: number,
      dashArray?: string
    ) => {
      if (areaFillId) {
        const areaGen = d3
          .area<DailyConsumptionPoint>()
          .x(d => x(d.date))
          .y0(innerHeight)
          .y1(d => y(accessor(d)))
          .curve(d3.curveMonotoneX);

        g.append('path')
          .datum(dataset.dailyPoints)
          .attr('fill', `url(#${areaFillId})`)
          .attr('d', areaGen);
      }

      const lineGen = d3
        .line<DailyConsumptionPoint>()
        .x(d => x(d.date))
        .y(d => y(accessor(d)))
        .curve(d3.curveMonotoneX);

      const path = g
        .append('path')
        .datum(dataset.dailyPoints)
        .attr('fill', 'none')
        .attr('stroke', strokeColor)
        .attr('stroke-width', strokeWidth)
        .attr('stroke-linecap', 'round')
        .attr('stroke-linejoin', 'round')
        .attr('d', lineGen);

      if (dashArray) {
        path.attr('stroke-dasharray', dashArray);
      } else if (typeof window !== 'undefined' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const totalLength = path.node()?.getTotalLength() || 0;
        if (totalLength > 0) {
          path
            .attr('stroke-dasharray', `${totalLength} ${totalLength}`)
            .attr('stroke-dashoffset', totalLength)
            .transition()
            .duration(450)
            .ease(d3.easeCubicOut)
            .attr('stroke-dashoffset', 0)
            .on('end', function () {
              d3.select(this).attr('stroke-dasharray', null);
            });
        }
      }

      // Data point dots
      g.selectAll(`circle.dot-${strokeColor.replace('#', '')}`)
        .data(dataset.dailyPoints)
        .enter()
        .append('circle')
        .attr('cx', d => x(d.date))
        .attr('cy', d => y(accessor(d)))
        .attr('r', d => (accessor(d) > 0 ? 2.5 : 0))
        .attr('fill', '#ffffff')
        .attr('stroke', strokeColor)
        .attr('stroke-width', 1.75);
    };

    if (visibleSeries.total) {
      drawSeries(getTotalVal, '#475569', null, 2, '5,4');
    }
    if (visibleSeries.slow) {
      drawSeries(getSlowVal, '#0284c7', 'slowVelocityAreaGrad', 2.5);
    }
    if (visibleSeries.fast) {
      drawSeries(getFastVal, '#e11d48', 'fastVelocityAreaGrad', 2.75);
    }
    if (selectedSkuObj) {
      drawSeries(getSelectedVal, '#059669', 'selectedSkuAreaGrad', 2.5);
    }

    // Active / Pinned Crosshair Layer
    const focusGroup = g.append('g').style('pointer-events', 'none');
    const crosshairLine = focusGroup
      .append('line')
      .attr('y1', 0)
      .attr('y2', innerHeight)
      .attr('stroke', '#94a3b8')
      .attr('stroke-width', 1)
      .attr('stroke-dasharray', '4,3')
      .style('opacity', 0);

    const fastFocusDot = focusGroup
      .append('circle')
      .attr('r', 5)
      .attr('fill', '#e11d48')
      .attr('stroke', '#ffffff')
      .attr('stroke-width', 2)
      .style('opacity', 0);

    const slowFocusDot = focusGroup
      .append('circle')
      .attr('r', 5)
      .attr('fill', '#0284c7')
      .attr('stroke', '#ffffff')
      .attr('stroke-width', 2)
      .style('opacity', 0);

    const totalFocusDot = focusGroup
      .append('circle')
      .attr('r', 4.5)
      .attr('fill', '#475569')
      .attr('stroke', '#ffffff')
      .attr('stroke-width', 2)
      .style('opacity', 0);

    const selectedFocusDot = focusGroup
      .append('circle')
      .attr('r', 5)
      .attr('fill', '#059669')
      .attr('stroke', '#ffffff')
      .attr('stroke-width', 2)
      .style('opacity', 0);

    const renderFocusAtIdx = (idx: number | null) => {
      if (idx === null || !dataset.dailyPoints[idx]) {
        crosshairLine.style('opacity', 0);
        fastFocusDot.style('opacity', 0);
        slowFocusDot.style('opacity', 0);
        totalFocusDot.style('opacity', 0);
        selectedFocusDot.style('opacity', 0);
        return;
      }
      const pt = dataset.dailyPoints[idx];
      const cx = x(pt.date);
      crosshairLine.attr('x1', cx).attr('x2', cx).style('opacity', 1);
      fastFocusDot.attr('cx', cx).attr('cy', y(getFastVal(pt))).style('opacity', visibleSeries.fast ? 1 : 0);
      slowFocusDot.attr('cx', cx).attr('cy', y(getSlowVal(pt))).style('opacity', visibleSeries.slow ? 1 : 0);
      totalFocusDot.attr('cx', cx).attr('cy', y(getTotalVal(pt))).style('opacity', visibleSeries.total ? 1 : 0);
      selectedFocusDot
        .attr('cx', cx)
        .attr('cy', y(getSelectedVal(pt)))
        .style('opacity', selectedSkuObj ? 1 : 0);
    };

    renderFocusAtIdx(pinnedIdx);

    const bisectDate = d3.bisector<DailyConsumptionPoint, Date>(d => d.date).center;

    g.append('rect')
      .attr('width', innerWidth)
      .attr('height', innerHeight)
      .attr('fill', 'transparent')
      .style('cursor', 'crosshair')
      .on('mousemove touchstart', function (event) {
        const [mx, my] = d3.pointer(event);
        const hoveredDate = x.invert(mx);
        const idx = Math.max(0, Math.min(dataset.dailyPoints.length - 1, bisectDate(dataset.dailyPoints, hoveredDate)));
        const pt = dataset.dailyPoints[idx];
        renderFocusAtIdx(idx);
        setHoveredIdx(idx);
        setTooltipPos({
          x: margin.left + x(pt.date),
          y: Math.max(margin.top + 8, Math.min(height - margin.bottom - 16, margin.top + my))
        });
      })
      .on('click', function (event) {
        const [mx] = d3.pointer(event);
        const clickedDate = x.invert(mx);
        const idx = Math.max(0, Math.min(dataset.dailyPoints.length - 1, bisectDate(dataset.dailyPoints, clickedDate)));
        setPinnedIdx(prev => (prev === idx ? null : idx));
      })
      .on('mouseleave', function () {
        setHoveredIdx(null);
        setTooltipPos(null);
        renderFocusAtIdx(pinnedIdx);
      });
  }, [chartWidth, dataset, rateMode, visibleSeries, selectedSkuObj, pinnedIdx]);

  const filteredFastSkus = useMemo(() => {
    const q = skuSearch.trim().toLowerCase();
    if (!q) return dataset.fastSkus;
    return dataset.fastSkus.filter(
      s => s.size.toLowerCase().includes(q) || s.gsm.toLowerCase().includes(q)
    );
  }, [dataset.fastSkus, skuSearch]);

  const filteredSlowSkus = useMemo(() => {
    const q = skuSearch.trim().toLowerCase();
    if (!q) return dataset.slowSkus;
    return dataset.slowSkus.filter(
      s => s.size.toLowerCase().includes(q) || s.gsm.toLowerCase().includes(q)
    );
  }, [dataset.slowSkus, skuSearch]);

  const velocityRatio = useMemo(() => {
    if (dataset.slowAvgDaily > 0) {
      return `${(dataset.fastAvgDaily / dataset.slowAvgDaily).toFixed(1)}x`;
    }
    return dataset.fastAvgDaily > 0 ? 'Max' : '0x';
  }, [dataset.fastAvgDaily, dataset.slowAvgDaily]);

  const rangeLabel = `${dataset.startDate.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric'
  })} – ${dataset.endDate.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  })}`;

  const renderSkuTable = (rows: SkuVelocityItem[], tier: 'fast' | 'slow') => {
    const isFast = tier === 'fast';
    return (
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              {isFast ? 'Fast-Moving Inventory' : 'Slow-Moving Inventory'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {isFast
                ? 'Top consumption tier driving primary outbound velocity'
                : 'Low-velocity & idle SKUs across the 30-day window'}
              {' · '}
              <span className="tabular-nums font-medium text-slate-700">{rows.length} SKUs</span>
            </p>
          </div>
          <span
            className={`text-xs font-semibold tabular-nums whitespace-nowrap ${
              isFast ? 'text-rose-600' : 'text-sky-600'
            }`}
          >
            {isFast ? `${dataset.fastAvgDaily} /day` : `${dataset.slowAvgDaily} /day`}
          </span>
        </div>

        <div className="overflow-x-auto max-h-[380px] overflow-y-auto">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 bg-slate-50 z-10 border-b border-slate-200">
              <tr className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                <th className="py-2.5 px-4">Size / GSM</th>
                <th className="py-2.5 px-3 text-right">30D Out</th>
                <th className="py-2.5 px-3 text-right">Rate / Day</th>
                <th className="py-2.5 px-3 text-right">In Stock</th>
                <th className="py-2.5 px-3 text-right">Cover</th>
                <th className="py-2.5 px-3 text-center">Plot</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    No matching SKUs found for this filter.
                  </td>
                </tr>
              ) : (
                rows.map(sku => {
                  const isSelected = selectedSkuKey === sku.key;
                  return (
                    <tr
                      key={sku.key}
                      onClick={() => setSelectedSkuKey(prev => (prev === sku.key ? null : sku.key))}
                      className={`transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-emerald-50/70'
                          : isFast
                          ? 'hover:bg-rose-50/40'
                          : 'hover:bg-sky-50/40'
                      }`}
                    >
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <div className="font-bold text-slate-900">{sku.size}</div>
                        <div className="text-[11px] text-slate-500 tabular-nums">
                          {sku.gsm} GSM · {sku.activeDays} active d
                        </div>
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-bold tabular-nums whitespace-nowrap ${
                          isFast ? 'text-rose-600' : 'text-sky-700'
                        }`}
                      >
                        {sku.total30d.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-right font-medium text-slate-700 tabular-nums whitespace-nowrap">
                        {sku.dailyRate.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-700 tabular-nums whitespace-nowrap">
                        {sku.currentStock.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums whitespace-nowrap">
                        {sku.daysOfCover !== null ? (
                          <span
                            className={`font-semibold ${
                              sku.daysOfCover < 15
                                ? 'text-rose-600'
                                : sku.daysOfCover > 90
                                ? 'text-slate-500'
                                : 'text-emerald-700'
                            }`}
                          >
                            {sku.daysOfCover}d
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            setSelectedSkuKey(prev => (prev === sku.key ? null : sku.key));
                          }}
                          className={`inline-flex items-center justify-center px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                            isSelected
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          }`}
                          title={isSelected ? 'Remove SKU overlay' : 'Plot SKU on 30-day D3 trend'}
                        >
                          {isSelected ? 'Pinned' : 'Compare'}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Summary Metric Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Fast-Moving Consumption</span>
            <ArrowUpRight size={16} className="text-rose-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 tabular-nums">
              {dataset.fastAvgDaily.toLocaleString()}
            </span>
            <span className="text-xs font-medium text-slate-500">units / day</span>
          </div>
          <div className="mt-2 text-xs text-slate-500 tabular-nums">
            <span>{dataset.fastTotal30d.toLocaleString()} total in 30d</span>
            <span aria-hidden="true"> · </span>
            <span className="font-medium text-rose-600">{dataset.fastSkus.length} SKUs</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Slow-Moving Consumption</span>
            <ArrowDownRight size={16} className="text-sky-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 tabular-nums">
              {dataset.slowAvgDaily.toLocaleString()}
            </span>
            <span className="text-xs font-medium text-slate-500">units / day</span>
          </div>
          <div className="mt-2 text-xs text-slate-500 tabular-nums">
            <span>{dataset.slowTotal30d.toLocaleString()} total in 30d</span>
            <span aria-hidden="true"> · </span>
            <span className="font-medium text-sky-600">{dataset.slowSkus.length} SKUs</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Velocity Spread &amp; Peak</span>
            <Activity size={16} className="text-slate-700" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 tabular-nums">{velocityRatio}</span>
            <span className="text-xs font-medium text-slate-500">fast vs. slow rate</span>
          </div>
          <div className="mt-2 text-xs text-slate-500 tabular-nums">
            {dataset.peakDay ? (
              <>
                <span>Peak {dataset.peakDay.label}</span>
                <span aria-hidden="true"> · </span>
                <span className="font-medium text-slate-700">
                  {dataset.peakDay.total.toLocaleString()} units
                </span>
              </>
            ) : (
              <span>No outbound activity in this window</span>
            )}
          </div>
        </div>
      </div>

      {/* Main Interactive D3 Trend Line Chart */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-5">
        {/* Controls Header */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <TrendingUp size={18} className="text-rose-600" />
              <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                30-Day Consumption Velocity Trend
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-1 tabular-nums">
              <span>{rangeLabel}</span>
              <span aria-hidden="true"> · </span>
              <span>{rateMode === 'smoothed' ? '7-Day Moving Average' : 'Daily Raw Outbound'}</span>
              <span aria-hidden="true"> · </span>
              <span>Hover to inspect or click a day to pin</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Smoothing Toggle */}
            <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setRateMode('smoothed')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  rateMode === 'smoothed'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                7-Day Avg
              </button>
              <button
                type="button"
                onClick={() => setRateMode('daily')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  rateMode === 'daily'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Daily Raw
              </button>
            </div>

            {/* GSM Filter */}
            <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg">
              {(['ALL', '280', '200'] as const).map(gsm => (
                <button
                  key={gsm}
                  type="button"
                  onClick={() => {
                    setGsmFilter(gsm);
                    setSelectedSkuKey(null);
                  }}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    gsmFilter === gsm
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {gsm === 'ALL' ? 'All GSM' : `${gsm} GSM`}
                </button>
              ))}
            </div>

            {/* 30-Day Window Anchor */}
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg">
              <Calendar size={13} className="text-slate-500 shrink-0" />
              <select
                value={windowAnchor}
                onChange={e => setWindowAnchor(e.target.value as 'auto' | 'today' | 'latest')}
                aria-label="30-day window anchor"
                className="bg-transparent text-xs font-semibold text-slate-700 outline-none cursor-pointer"
              >
                <option value="auto">Auto 30 Days</option>
                <option value="today">Ending Today</option>
                <option value="latest">Latest Log Window</option>
              </select>
            </div>
          </div>
        </div>

        {/* Interactive Legend Toggles */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setVisibleSeries(prev => ({ ...prev, fast: !prev.fast }))}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                visibleSeries.fast
                  ? 'border-rose-200 bg-rose-50/70 text-rose-800'
                  : 'border-slate-200 bg-white text-slate-400'
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-sm bg-rose-600 inline-block" />
              Fast-Moving ({dataset.fastSkus.length})
            </button>

            <button
              type="button"
              onClick={() => setVisibleSeries(prev => ({ ...prev, slow: !prev.slow }))}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                visibleSeries.slow
                  ? 'border-sky-200 bg-sky-50/70 text-sky-800'
                  : 'border-slate-200 bg-white text-slate-400'
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-sm bg-sky-600 inline-block" />
              Slow-Moving ({dataset.slowSkus.length})
            </button>

            <button
              type="button"
              onClick={() => setVisibleSeries(prev => ({ ...prev, total: !prev.total }))}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                visibleSeries.total
                  ? 'border-slate-300 bg-slate-100 text-slate-800'
                  : 'border-slate-200 bg-white text-slate-500 hover:text-slate-800'
              }`}
            >
              <span className="w-2.5 h-0.5 bg-slate-600 inline-block" />
              Combined Total
            </button>

            {selectedSkuObj && (
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border border-emerald-200 bg-emerald-50 text-emerald-800 whitespace-nowrap shrink-0">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600 inline-block" />
                <span>
                  {selectedSkuObj.size} ({selectedSkuObj.gsm} GSM)
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedSkuKey(null)}
                  className="hover:text-emerald-950 cursor-pointer"
                  title="Clear compared SKU"
                >
                  <X size={13} />
                </button>
              </div>
            )}
          </div>

          {pinnedIdx !== null && (
            <button
              type="button"
              onClick={() => setPinnedIdx(null)}
              className="text-xs font-semibold text-slate-500 hover:text-slate-900 flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <X size={13} /> Clear Pinned Day
            </button>
          )}
        </div>

        {/* D3 SVG Canvas */}
        <div ref={containerRef} className="relative w-full min-h-[340px]">
          {dataset.fastTotal30d === 0 && dataset.slowTotal30d === 0 ? (
            <div className="h-[340px] flex flex-col items-center justify-center text-center border border-dashed border-slate-200 rounded-xl bg-slate-50/50 p-6">
              <Layers size={28} className="text-slate-400 mb-3" />
              <p className="text-sm font-bold text-slate-700">No Consumption Data in This 30-Day Window</p>
              <p className="text-xs text-slate-500 mt-1 max-w-md">
                Try switching the window selector to &ldquo;Latest Log Window&rdquo; or broadening the GSM filter to inspect recorded stock-out trends.
              </p>
              <button
                type="button"
                onClick={() => {
                  setWindowAnchor('latest');
                  setGsmFilter('ALL');
                }}
                className="mt-4 px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Jump to Latest Log Window
              </button>
            </div>
          ) : (
            <>
              <svg
                ref={svgRef}
                className="w-full h-[340px] overflow-visible select-none"
                role="img"
                aria-label="30-day consumption trend line comparing fast-moving and slow-moving stock"
              />

              {/* Interactive Floating Tooltip */}
              {hoveredIdx !== null && tooltipPos && activePoint && (
                <div
                  className="pointer-events-none absolute z-20 bg-slate-900 text-white rounded-xl px-3.5 py-2.5 shadow-lg text-xs w-56 border border-slate-700"
                  style={{
                    left: tooltipPos.x > chartWidth - 250 ? Math.max(8, tooltipPos.x - 236) : tooltipPos.x + 14,
                    top: Math.max(8, Math.min(210, tooltipPos.y - 24))
                  }}
                >
                  <div className="font-bold text-slate-100 border-b border-slate-700 pb-1.5 mb-1.5 flex items-center justify-between">
                    <span>{activePoint.label}</span>
                    <span className="text-[10px] text-slate-400 tabular-nums">{activePoint.dateKey}</span>
                  </div>
                  <div className="space-y-1 tabular-nums">
                    {visibleSeries.fast && (
                      <div className="flex items-center justify-between">
                        <span className="text-rose-300 font-medium">Fast-Moving</span>
                        <span className="font-bold">
                          {(rateMode === 'smoothed' ? activePoint.fastMovingAvg : activePoint.fastRaw).toLocaleString()} /d
                        </span>
                      </div>
                    )}
                    {visibleSeries.slow && (
                      <div className="flex items-center justify-between">
                        <span className="text-sky-300 font-medium">Slow-Moving</span>
                        <span className="font-bold">
                          {(rateMode === 'smoothed' ? activePoint.slowMovingAvg : activePoint.slowRaw).toLocaleString()} /d
                        </span>
                      </div>
                    )}
                    {visibleSeries.total && (
                      <div className="flex items-center justify-between">
                        <span className="text-slate-300 font-medium">Combined Total</span>
                        <span className="font-bold">
                          {(rateMode === 'smoothed' ? activePoint.totalMovingAvg : activePoint.totalRaw).toLocaleString()} /d
                        </span>
                      </div>
                    )}
                    {selectedSkuObj && (
                      <div className="flex items-center justify-between pt-1 border-t border-slate-700">
                        <span className="text-emerald-300 font-medium truncate max-w-[115px]">
                          {selectedSkuObj.size}
                        </span>
                        <span className="font-bold">
                          {(rateMode === 'smoothed' ? activePoint.selectedMovingAvg : activePoint.selectedRaw).toLocaleString()} /d
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Selected / Hovered Day SKU Breakdown Bar */}
        {activePoint && (
          <div className="border-t border-slate-100 pt-4 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-slate-700 font-semibold">
              <Eye size={14} className="text-slate-500" />
              <span>
                {pinnedIdx !== null ? 'Pinned Day' : 'Focused Day'}: {activePoint.label} ({activePoint.dateKey})
              </span>
              <span className="text-slate-400 font-normal">·</span>
              <span className="tabular-nums text-slate-600">
                Raw Outbound: {activePoint.totalRaw.toLocaleString()} units
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-slate-600 tabular-nums">
              {activePoint.topItems.length === 0 ? (
                <span className="text-slate-400">No outbound dispatches on this date</span>
              ) : (
                activePoint.topItems.map((item, idx) => (
                  <span key={`${item.key}-${idx}`} className="inline-flex items-center gap-1">
                    <span
                      className={`font-semibold ${
                        item.tier === 'fast' ? 'text-rose-600' : 'text-sky-600'
                      }`}
                    >
                      {item.size}
                    </span>
                    <span className="text-slate-400">({item.gsm}):</span>
                    <span className="font-bold text-slate-800">{item.qty.toLocaleString()}</span>
                  </span>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Fast-Moving vs Slow-Moving Directory Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setDirectoryTab('split')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              directoryTab === 'split'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Side-by-Side Comparison
          </button>
          <button
            type="button"
            onClick={() => setDirectoryTab('fast')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              directoryTab === 'fast'
                ? 'bg-white text-rose-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Fast-Moving ({filteredFastSkus.length})
          </button>
          <button
            type="button"
            onClick={() => setDirectoryTab('slow')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              directoryTab === 'slow'
                ? 'bg-white text-sky-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Slow-Moving ({filteredSlowSkus.length})
          </button>
        </div>

        <div className="relative w-full sm:w-64">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={skuSearch}
            onChange={e => setSkuSearch(e.target.value)}
            placeholder="Search size or GSM..."
            className="w-full bg-white border border-slate-200 rounded-lg pl-9 pr-8 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
          />
          {skuSearch && (
            <button
              type="button"
              onClick={() => setSkuSearch('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      {/* SKU Classification Tables */}
      {directoryTab === 'split' && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {renderSkuTable(filteredFastSkus, 'fast')}
          {renderSkuTable(filteredSlowSkus, 'slow')}
        </div>
      )}
      {directoryTab === 'fast' && renderSkuTable(filteredFastSkus, 'fast')}
      {directoryTab === 'slow' && renderSkuTable(filteredSlowSkus, 'slow')}
    </div>
  );
};
