import React from 'react'
import { Tooltip, TooltipProps } from 'recharts'

export const darkTooltipStyle = {
  backgroundColor: '#1f1f26',
  border: '1px solid #34343f',
  borderRadius: 8,
  padding: '10px 12px',
  color: '#e8e8ec',
  fontSize: 12,
}

export function formatYAxis(v: number): string {
  if (Math.abs(v) >= 1000) return '$' + (v / 1000).toFixed(1) + 'k'
  return '$' + v
}

export function formatTooltipValue(value: number): string {
  return '$' + Math.abs(value).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export const CHART_GRID_COLOR = '#1f1f26'
export const CHART_TICK_COLOR = '#8a8a96'
export const CHART_FONT = 'ui-monospace, Menlo, monospace'
