import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

const COLORS = [
  "var(--success-color)",
  "var(--warning-color)",
  "var(--danger-color)",
  "#3b82f6",
  "#8b5cf6",
  "#ec4899",
  "#14b8a6",
  "#f59e0b",
];

const GroupedBarChart = ({ data }) => {
  // Transform data: flatten monthly reports into chart-friendly format
  const chartData = data?.map((monthData) => {
    const entry = {
      month: monthData.month,
    };
    
    // Add each report template count to the entry
    monthData.reports?.forEach((report) => {
      // Create a safe key from report template name
      const key = report.report_template
        .replace(/\s+/g, "_")
        .replace(/[^a-zA-Z0-9_]/g, "")
        .toLowerCase();
      entry[key] = report.count;
      // Store original name for legend
      entry[`${key}_name`] = report.report_template;
    });
    
    return entry;
  }) || [];

  // Extract unique report template names for legend
  const reportTemplates = data?.[0]?.reports?.map((r) => ({
    key: r.report_template
      .replace(/\s+/g, "_")
      .replace(/[^a-zA-Z0-9_]/g, "")
      .toLowerCase(),
    name: r.report_template,
  })) || [];

  return (
    <div style={{ width: "100%", height: 400 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          margin={{
            top: 25,
            right: 30,
            left: 20,
            bottom: 60,
          }}
        >
          <CartesianGrid strokeDasharray="3 0" />
          <XAxis 
            dataKey="month" 
            angle={-45}
            textAnchor="end"
            interval={0}
            height={80}
          />
          <YAxis />
          <Tooltip 
            formatter={(value, name, props) => {
              // Find the original report template name
              const fullName = reportTemplates.find(r => r.key === name)?.name || name;
              return [value, fullName];
            }}
          />
          <Legend wrapperStyle={{ paddingTop: "20px" }} />
          {reportTemplates.map((template, index) => (
            <Bar
              key={template.key}
              dataKey={template.key}
              fill={COLORS[index % COLORS.length]}
              name={template.name}
              background={{ fill: "#eee" }}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default GroupedBarChart;
