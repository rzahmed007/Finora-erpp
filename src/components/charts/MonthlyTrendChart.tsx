import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { MonthlyTrendPoint } from '../../types/finance';
import { formatCurrency } from '../../utils/format';

interface MonthlyTrendChartProps {
  data: MonthlyTrendPoint[];
  color: string;
  label: string;
}

export const MonthlyTrendChart: React.FC<MonthlyTrendChartProps> = ({
  data,
  color,
  label,
}) => {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#EAEAEA" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: '#666666', fontSize: 12 }}
            axisLine={{ stroke: '#EAEAEA' }}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: '#666666', fontSize: 12 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(val) =>
              val >= 1000 ? `₹${Math.round(val / 1000)}k` : `₹${val}`
            }
            width={52}
          />
          <Tooltip
            cursor={{ fill: '#F5F5F5' }}
            contentStyle={{
              backgroundColor: '#FFFFFF',
              border: '1px solid #EAEAEA',
              borderRadius: '10px',
              fontSize: '12px',
              boxShadow: '0 4px 12px rgba(37,35,35,0.08)',
            }}
            formatter={(value) => [formatCurrency(Number(value ?? 0)), label]}
          />
          <Bar
            dataKey="total"
            fill={color}
            radius={[6, 6, 0, 0]}
            maxBarSize={42}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};
