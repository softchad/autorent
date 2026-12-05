import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import { palette } from "@/app/theme";

type ChartData = {
  name: string;
  value: number;
}[];

type PieChartBoxProps = {
  title: string;
  data: ChartData;
  height?: number;
  colors?: string[];
  radius?: number;
  valueLabel?: string;
};

// Skritulinė diagrama tamsiame stiliuje. Kortelės spalvos kraštas atskiria gretimas skiltis, net kai jų spalvos artimos.
export default function PieChartBox({
  title,
  data,
  height = 200,
  colors = [palette.sky, palette.muted, palette.fg, palette.lineStrong],
  radius = 70,
  valueLabel = "Kiekis",
}: PieChartBoxProps) {
  return (
    <div className="bg-s1 p-6 rounded shadow text-fg">
      <h2 className="text-sm font-semibold text-fg  mb-4">{title}</h2>
      <ResponsiveContainer width="100%" height={height}>
        <PieChart>
          <Pie
            dataKey="value"
            data={data}
            cx="50%"
            cy="50%"
            outerRadius={radius}
            stroke={palette.s1}
            label
          >
            {data.map((_, i) => (
              <Cell key={i} fill={colors[i % colors.length]} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              backgroundColor: palette.s2,
              border: `1px solid ${palette.line}`,
              borderRadius: "8px",
            }}
            labelStyle={{ color: palette.fg, fontWeight: 600 }}
            itemStyle={{ color: palette.muted }}
            formatter={(value: number, name: string) => [`${value} (${valueLabel})`, name]}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
