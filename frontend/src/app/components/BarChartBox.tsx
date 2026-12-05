import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { palette } from "@/app/theme";

type ChartData = {
  name: string;
  value: number;
}[];

type BarChartBoxProps = {
  title: string;
  data: ChartData;
  height?: number;
  barColor?: string;
  valueLabel?: string;
};

// Bendra stulpelinė diagrama naudojama dashboard puslapyje; numatytoji šviesiai mėlyna barColor spalva išlaiko stulpelius aiškiai matomus tamsiame fone.
export default function BarChartBox({
  title,
  data,
  height = 200,
  barColor = palette.sky,
  valueLabel = "Kiekis",
}: BarChartBoxProps) {
  return (
    <div className="bg-s1 p-6 rounded shadow text-fg">
      <h2 className="text-sm font-semibold text-fg  mb-4">{title}</h2>
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke={palette.line} />
          <XAxis dataKey="name" stroke={palette.muted} tick={{ fontSize: 12 }} />
          <YAxis allowDecimals={false} stroke={palette.muted} tick={{ fontSize: 12 }} width={36} />
          <Tooltip
            cursor={{ fill: "rgba(255,255,255,0.06)" }}
            contentStyle={{
              backgroundColor: palette.s2,
              border: `1px solid ${palette.line}`,
              borderRadius: "8px",
            }}
            labelStyle={{ color: palette.fg, fontWeight: 600 }}
            itemStyle={{ color: palette.muted }}
            formatter={(value: number) => [value, valueLabel]}
          />
          <Bar dataKey="value" fill={barColor} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
