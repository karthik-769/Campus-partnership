import React from "react";
import { Area, AreaChart, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Empty } from "./ui.jsx";

export function TrendChart({ data }) {
  if (!data.length) return <Empty>No placement record has both eligible and placed counts yet.</Empty>;
  return (
    <div className="chart">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 24, right: 24, bottom: 0, left: 24 }}>
          <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#68718a" }} interval={0} />
          <YAxis hide domain={[0, 100]} />
          <Tooltip formatter={(value) => [`${value}%`, "Placement rate"]} />
          <Area type="linear" dataKey="rate" stroke="#4f6df5" strokeWidth={2.5} fill="#e9edff" dot={{ r: 4, fill: "#fff", stroke: "#4f6df5", strokeWidth: 2 }} isAnimationActive={false}>
            <LabelList dataKey="rate" position="top" offset={10} formatter={(value) => `${value}%`} style={{ fontSize: 11, fill: "#68718a" }} />
          </Area>
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function BranchBars({ data }) {
  if (!data.length) return <Empty>No branch placement data yet.</Empty>;
  return (
    <div className="bars">
      {data.map((item) => (
        <div key={item.name}>
          <div className="bar-label"><span>{item.name}</span><strong>{item.rate}%</strong></div>
          <div className="bar"><div style={{ width: `${item.rate}%` }} /></div>
        </div>
      ))}
    </div>
  );
}
