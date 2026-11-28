import React, { useEffect, useMemo, useState } from "react";
import {
    BarChart, Bar, PieChart, Pie, XAxis, YAxis, Tooltip,
    ResponsiveContainer, Cell, CartesianGrid, Legend,
    LineChart, Line, AreaChart, Area,
    ComposedChart, ScatterChart, Scatter, RadarChart, PolarGrid, PolarAngleAxis, Radar, ReferenceLine
} from "recharts";
import apiClient from "../../api/apiClient";
import { toast } from "react-toastify";
import { extractErrorMessage } from "../../modules/helpers";
import {
  FaArrowLeft,
  FaArrowRight,
  FaCheckSquare,
  FaUserAlt,
  FaWpforms,
} from "react-icons/fa";
import { LuComponent, LuTestTubeDiagonal } from "react-icons/lu";
import { AiFillProduct } from "react-icons/ai";
import { GrInProgress } from "react-icons/gr";
import PIEChart from "../../components/charts/PIEChart";
import BARChart from "../../components/charts/BARChart";
import { PiEyedropperSampleFill } from "react-icons/pi";
import TableMui from "../../mui/TableMui";
import CustomShapeBarChart from "../../components/charts/CirclePieChart";
import DatePicker from "react-datepicker";
import LoadingOverlay from "../../mui/LoadingOverlay";
import moment from "moment";
import GroupedBarChart from "../../components/charts/GroupedBarChart";
import { Autocomplete, Checkbox, Chip, TextField } from "@mui/material";
import { MdCheckBoxOutlineBlank } from "react-icons/md";

const BASE_URL = import.meta.env.VITE_BASE_URL;

const themeColors = [
  "#274b4a",
  "#526f6e",
  "#688d75",
  "#86a491",
  "#acd162",
  "#bdda81",
  "#f9b772",
  "#fac58e",
  "#274b4a",
  "#526f6e",
  "#688d75",
  "#86a491",
  "#acd162",
  "#bdda81",
  "#f9b772",
  "#fac58e"
];

const ControlDot = (props) => {
  const { cx, cy, payload, ucl, lcl } = props;
  if (payload.value == null) return null;
  const outOfControl = payload.value > ucl || payload.value < lcl;
  return (
    <circle
      cx={cx}
      cy={cy}
      r={outOfControl ? 6 : 4}
      fill={outOfControl ? "#ef4444" : themeColors[0]}
      stroke={outOfControl ? "#ef4444" : themeColors[0]}
      strokeWidth={outOfControl ? 2 : 1}
    />
  );
};

// Skeleton Loader Component
const SkeletonLoader = ({ height = "200px", width = "100%", borderRadius = "12px", count = 1 }) => {
    const skeletons = Array.from({ length: count }, (_, i) => i);
    return (
        <>
            {skeletons.map((i) => (
                <div
                    key={i}
                    style={{
                        height,
                        width,
                        borderRadius,
                        background: "linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%)",
                        backgroundSize: "200% 100%",
                        animation: "shimmer 1.5s infinite",
                        marginBottom: count > 1 ? "16px" : "0"
                    }}
                />
            ))}
        </>
    );
};

// Card Skeleton Component
const CardSkeleton = () => (
    <div style={{
        background: "#fff",
        border: "2px solid #e2e8f0",
        borderRadius: "12px",
        padding: "20px",
        height: "120px"
    }}>
        <SkeletonLoader height="20px" width="60%" borderRadius="6px" />
        <div style={{ marginTop: "16px" }}>
            <SkeletonLoader height="32px" width="40%" borderRadius="6px" />
        </div>
    </div>
);

// Chart Skeleton Component
const ChartSkeleton = ({ title }) => (
    <div style={{
        background: "#fff",
        border: "1px solid #f1f5f9",
        borderRadius: "24px",
        padding: "30px",
        boxShadow: "0 10px 15px -3px rgba(0,0,0,0.04)"
    }}>
        {title && <SkeletonLoader height="24px" width="50%" borderRadius="6px" />}
        <div style={{ marginTop: "24px" }}>
            <SkeletonLoader height="350px" width="100%" borderRadius="12px" />
        </div>
    </div>
);

const model_map = {
    "analyses": {
        label: "Analysis",
        dateField: "",
        themeColors: themeColors,
        charts: [
            { type: "bar", fields: ["type"], title: "Analysis Type Distribution" },
            { type: "pie", fields: ["type"], title: "Analysis Category Composition (%)" },
        ],
        description: "Comprehensive insights into system analyses, highlighting distribution by type and category composition."
    },
    "products": {
        label: "Products",
        dateField: "",
        themeColors: themeColors,
        charts: [
            { type: "bar", fields: ["product_type"], title: "Product Type Distribution" },
            { type: "pie", fields: ["product_type"], title: "Product Category Composition (%)" },
        ],
        description: "Detailed overview of products, illustrating distribution across types and category-wise composition."
    },
    "sample-entries": {
        label: "Sample",
        dateField: "created_at",
        themeColors: themeColors,
        charts: [
            { type: "line", fields: ["created_at"], title: "Sample Submission Trend Over Time" },
            { type: "bar", fields: ["status"], title: "Sample Status Distribution" },
            { type: "pie", fields: ["status"], title: "Sample Status Composition (%)" },
            { type: "pie", fields: ["form_name"], title: "Form Usage Composition (%)" },
        ],
        description: "Visual tracking of sample entries, highlighting submission trends, status composition, and form usage distribution."
    },
    "request-entries": {
        label: "Request",
        dateField: "created_at",
        themeColors: themeColors,
        charts: [
            { type: "line", fields: ["created_at"], title: "Request Submission Trend Over Time" },
            { type: "bar", fields: ["status"], title: "Request Status Distribution" },
            { type: "pie", fields: ["status"], title: "Request Status Composition (%)" },
            { type: "pie", fields: ["form_name"], title: "Request Form Composition (%)" },
        ],
        description: "Comprehensive view of requests over time, tracking submission trends, status composition, and form-level distribution."
    },
    "generated-reports": {
        label: "Generated Reports",
        dateField: "created_at",
        themeColors: themeColors,
        charts: [
            { type: "line", fields: ["created_at"], title: "Report Generation Trend Over Time" },
            { type: "bar", fields: ["template_name"], title: "Reports by Template" },
            { type: "pie", fields: ["template_name"], title: "Report Template Composition (%)" },
        ],
        description: "In-depth analysis of generated reports, including temporal trends and template-wise composition of report outputs."
    },
};


const PRODUCT_TYPE_CHOICES = [
  { value: "FINISHED_GOODS", label: "Finished Goods" },
  { value: "BLEND", label: "Blend" },
  { value: "RAW_MATERIALS", label: "Raw Materials" },
  { value: "PACKAGING_MATERIALS", label: "Packaging Materials" },
  { value: "FLAVOUR_MATERIALS", label: "Flavour Materials" },
];
const Dashboard = () => {
  const [activeTab, setActiveTab] = useState("overview");
  
  // Preload data for both tabs on mount
  const [overviewData, setOverviewData] = useState(null);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [analyticsData, setAnalyticsData] = useState({});
  const [analyticsLoading, setAnalyticsLoading] = useState({});
  const [qcData, setQCData] = useState({});
  const [qcLoading, setQCLoading] = useState({});
  
  const [dateRange, setDateRange] = useState([null, null]);
  const [productType, setProductType] = useState([]);
  const [currentMonth, setCurrentMonth] = useState(false);
  const [currentYear, setCurrentYear] = useState(false);

  // Fetch overview data on mount
  useEffect(() => {
    const fetchOverview = async () => {
      setOverviewLoading(true);
      try {
        const params = new URLSearchParams();
        if (!currentMonth && !currentYear) {
          if (dateRange[0]) {
            params.append("start_date", moment(dateRange[0]).format("YYYY-MM-DD"));
          }
          if (dateRange[1]) {
            params.append("end_date", moment(dateRange[1]).format("YYYY-MM-DD"));
          }
        }
        if (currentMonth) params.append("current_month", "true");
        if (currentYear) params.append("current_year", "true");
        if (productType && Array.isArray(productType) && productType.length > 0) {
          productType.forEach((pt) => params.append("product_type", pt));
        }
        const query = params.toString();
        const url = query ? `dashboard/?${query}` : "dashboard/";
        const response = await apiClient.get(url);
        if (response.ok) {
          setOverviewData(response.data);
        } else {
          const errorMessage = extractErrorMessage(response?.data);
          toast.error(errorMessage);
        }
      } catch (error) {
        const errMsg = error ? error.message : "Failed to fetch overview data";
        console.log(errMsg);
      } finally {
        setOverviewLoading(false);
      }
    };
    fetchOverview();
  }, [dateRange, productType, currentMonth, currentYear]);

  // Fetch all analytics data on mount
  useEffect(() => {
    const modelsToFetch = Object.keys(model_map);

    // Initialize all loading states
    const initialLoading = {};
    modelsToFetch.forEach(m => {
      initialLoading[m] = true;
    });
    setAnalyticsLoading(initialLoading);

    // Fetch each model independently and update state immediately
    modelsToFetch.forEach(async (m) => {
      try {
        const res = await apiClient.get(`${m}/`, { all: "true" });
        if (res.ok) {
          // Update this model's data immediately
          setAnalyticsData(prev => ({
            ...prev,
            [m]: res.data.results || res.data || []
          }));
          // Mark this model as loaded immediately
          setAnalyticsLoading(prev => ({
            ...prev,
            [m]: false
          }));
        } else {
          console.error(`Error fetching ${m}:`, res.problem);
          setAnalyticsData(prev => ({ ...prev, [m]: [] }));
          setAnalyticsLoading(prev => ({ ...prev, [m]: false }));
        }
      } catch (err) {
        console.error(`Exception fetching ${m}:`, err);
        setAnalyticsData(prev => ({ ...prev, [m]: [] }));
        setAnalyticsLoading(prev => ({ ...prev, [m]: false }));
      }
    });
  }, []);

  return (
    <div>
      {/* Shimmer Animation CSS */}
      <style>{`
        @keyframes shimmer {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
      
      {/* Tab Navigation */}
      <div style={{ marginBottom: "20px" }}>
        <div style={{ display: "flex", borderBottom: "2px solid #e2e8f0", gap: "10px" }}>
          <button
            onClick={() => setActiveTab("overview")}
            style={{
              padding: "12px 24px",
              border: "none",
              borderBottom: activeTab === "overview" ? "3px solid #274B4A" : "3px solid transparent",
              background: activeTab === "overview" ? "#f8fafc" : "transparent",
              color: activeTab === "overview" ? "#274B4A" : "#64748b",
              fontWeight: activeTab === "overview" ? "700" : "500",
              fontSize: "14px",
              cursor: "pointer",
              transition: "all 0.2s",
            }}
          >
            Overview Dashboard
          </button>
          <button
            onClick={() => setActiveTab("analytics")}
            style={{
              padding: "12px 24px",
              border: "none",
              borderBottom: activeTab === "analytics" ? "3px solid #274B4A" : "3px solid transparent",
              background: activeTab === "analytics" ? "#f8fafc" : "transparent",
              color: activeTab === "analytics" ? "#274B4A" : "#64748b",
              fontWeight: activeTab === "analytics" ? "700" : "500",
              fontSize: "14px",
              cursor: "pointer",
              transition: "all 0.2s",
            }}
          >
            Analytics Dashboard
          </button>
          <button
            onClick={() => setActiveTab("qc")}
            style={{
              padding: "12px 24px",
              border: "none",
              borderBottom: activeTab === "qc" ? "3px solid #274B4A" : "3px solid transparent",
              background: activeTab === "qc" ? "#f8fafc" : "transparent",
              color: activeTab === "qc" ? "#274B4A" : "#64748b",
              fontWeight: activeTab === "qc" ? "700" : "500",
              fontSize: "14px",
              cursor: "pointer",
              transition: "all 0.2s",
            }}
          >
            QC Dashboard
          </button>
        </div>
      </div>

     <div style={{zoom: 0.8}}>

      {/* Tab Content */}
      {activeTab === "overview" && (
        <OverviewDashboard 
          data={overviewData}
          loading={overviewLoading}
          dateRange={dateRange}
          setDateRange={setDateRange}
          productType={productType}
          setProductType={setProductType}
          currentMonth={currentMonth}
          setCurrentMonth={setCurrentMonth}
          currentYear={currentYear}
          setCurrentYear={setCurrentYear}
        />
      )}
      {activeTab === "analytics" && (
        <AnalyticsDashboard
          preloadedData={analyticsData}
          loadingStates={analyticsLoading}
        />
      )}
      {activeTab === "qc" && (
        <QCDashboard
          preloadedData={qcData}
          loadingStates={qcLoading}
        />
      )}
     </div>
    </div>
  );
};

// Original Dashboard Component (renamed)
const OverviewDashboard = ({ 
  data, 
  loading, 
  dateRange, 
  setDateRange, 
  productType, 
  setProductType, 
  currentMonth, 
  setCurrentMonth, 
  currentYear, 
  setCurrentYear 
}) => {
  const [startDate, endDate] = dateRange;
  const [sampleStats, setSampleStats] = useState([]);
  const [cards, setCards] = useState([]);

  const clearDateFilters = () => {
    setCurrentMonth(false);
    setCurrentYear(false);
    setDateRange([null, null]);
  };

  useMemo(() => {
    if (!data) return;
    
    let stats = [
      {
        title: "Total Users",
        value: data?.cards?.total_users || 0,
        icon: FaUserAlt,
      },
      {
        title: "Active Users",
        value: data?.cards?.active_users || 0,
        icon: FaUserAlt,
      },
      {
        title: "Total Analyses",
        value: data?.cards?.total_analyses || 0,
        icon: LuTestTubeDiagonal,
      },
      {
        title: "Total Products",
        value: data?.cards?.total_products || 0,
        icon: AiFillProduct,
      },
      {
        title: "Total Entries",
        value: data?.cards?.total_entries || 0,
        icon: FaWpforms,
      },
      {
        title: "Complete Entries",
        value: data?.cards?.completed_entries || 0,
        icon: FaWpforms,
      },
      {
        title: "Pending Entries",
        value: data?.cards?.pending_entries || 0,
        icon: FaWpforms,
      },
      {
        title: "Avg Components Per Analyses",
        value: data?.cards?.avg_components_per_analysis?.toFixed(2) + "%" || 0,
        icon: LuComponent,
      },
      {
        title: "Avg Completion Days",
        value: data?.cards?.avg_completion_days?.toFixed(2) + "%" || 0,
        icon: GrInProgress,
      },
    ];
    const sample = Object.keys(data?.charts?.status_distribution || {}).map(
      (key) => ({
        name: key.charAt(0).toUpperCase() + key.slice(1),
        value: data?.charts?.status_distribution[key],
      })
    );

    setSampleStats(sample);
    setCards(stats);
  }, [data]);

  const columns3 = [
    { field: "product", headerName: "Product", minWidth: 150, flex: 1 },
    {
      field: "analysis_count",
      headerName: "Analysis Count",
      minWidth: 150,
      flex: 1,
    },
  ];
  const columns4 = [
    { field: "name", headerName: "Name", minWidth: 150, flex: 1 },
    {
      field: "analyzed_count",
      headerName: "Analyzed Count",
      minWidth: 150,
      flex: 1,
    },
  ];
  return (
    <>
      {loading && <LoadingOverlay />}
      <div className="bg-white border border-gray-200 rounded-lg shadow-sm p-4 mb-6">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-5 flex-wrap">

          {/* Left side: Product Type + Presets */}
          <div className="flex flex-wrap items-end gap-4 md:gap-6">
            {/* Product Type Dropdown */}
            <div className="min-w-[200px] sm:min-w-[220px]">
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Product Type
              </label>
              <Autocomplete
                size="small"
                multiple
                options={PRODUCT_TYPE_CHOICES}
                disableCloseOnSelect
                getOptionLabel={(option) => option.label}
                value={PRODUCT_TYPE_CHOICES.filter((opt) => productType.includes(opt.value))}
                onChange={(event, newValue) => {
                  // newValue is array of option objects
                  setProductType(newValue.map((v) => v.value));
                }}
                renderOption={(props, option, { selected }) => (
                  <li {...props}>
                    <Checkbox
                      icon={<MdCheckBoxOutlineBlank fontSize="small" />}
                      checkedIcon={<FaCheckSquare fontSize="small" />}
                      style={{ marginRight: 8 }}
                      checked={selected}
                    />
                    {option.label}
                  </li>
                )}
                renderInput={(params) => (
                  <TextField {...params} variant="outlined" placeholder="All Types" />
                )}
                renderTags={(value, getTagProps) =>
                  value.map((option, index) => (
                    <Chip size="small" key={option.value} label={option.label} {...getTagProps({ index })} />
                  ))
                }
              />
            </div>

            {/* Date Presets – now as nice buttons */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Quick Range
              </label>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setCurrentMonth(!currentMonth);
                    setCurrentYear(false);
                  }}
                  className={`px-4 py-2.5 text-sm font-medium rounded-lg border transition-all
                    ${currentMonth
                      ? 'bg_warning text-white shadow-sm'
                      : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50 hover:border-gray-400'}`}
                >
                  This Month
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setCurrentYear(!currentYear);
                    setCurrentMonth(false);
                  }}
                  className={`px-4 py-2.5 text-sm font-medium rounded-lg border transition-all
                    ${currentYear
                      ? 'bg_warning text-white shadow-sm'
                      : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50 hover:border-gray-400'}`}
                >
                  This Year
                </button>
              </div>
            </div>
          </div>

          {/* Right side: Custom Date + Clear */}
          <div className="flex flex-wrap items-end gap-4 md:gap-6">
            <div className="min-w-[240px]">
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Custom Range
              </label>
              <DatePicker
                selectsRange
                startDate={startDate}
                endDate={endDate}
                onChange={(update) => setDateRange(update)}
                isClearable
                placeholderText="Select date range"
                className="w-full px-3 py-2.5 border border-gray-300 rounded-lg shadow-sm 
                           focus:border-blue-500 focus:ring-1 focus:ring-blue-500 bg-white"
                disabled={currentMonth || currentYear}
                popperClassName="z-50"
              />

              {(currentMonth || currentYear) && (
                <p className="mt-1.5 text-xs text-gray-500 italic">
                  Date picker disabled — using quick range
                </p>
              )}
            </div>

            {/* Clear button – very useful */}
            {((Array.isArray(productType) ? productType.length > 0 : !!productType) || currentMonth || currentYear || startDate || endDate) && (
              <button
                onClick={() => {
                  setProductType([]);
                  clearDateFilters();
                }}
                className="px-4 py-2.5 text-sm font-medium text-red-600 hover:text-red-700 
                           border border-red-200 hover:border-red-300 rounded-lg 
                           transition-colors bg-white shadow-sm"
              >
                Clear Filters
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4 py-5 border-t-[0.5px] border-[#CDCDCD]">
        {loading || !data ? (
          // Show 9 card skeletons while loading
          Array.from({ length: 9 }, (_, i) => <CardSkeleton key={i} />)
        ) : (
          cards.map((stat, index) => (
            <div
              key={index}
              className="flex flex-col justify-center p-5  bg-white border-2 rounded-xl lg:col-span-1 col-span-3"
            >
              <div className="flex justify-between">
                <h2 className=" font-sans font-normal text-lg leading-5 tracking-normal text-black">
                  {stat.title}
                </h2>
                <stat.icon className="text-2xl" color="var(--success-color)" />
              </div>
              <div className="flex justify-between mt-4">
                <p className=" font-semibold text-2xl ">{stat.value}</p>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="grid grid-cols-2 gap-4 py-5 border-t-[0.5px] border-[#CDCDCD]">
        <div className="bg-white border-2 rounded-xl lg:col-span-1 col-span-2">
          <div className="flex justify-between items-center p-3">
            <h3 className="text-xl font-semibold">Sample Entries By Status</h3>
            <PiEyedropperSampleFill className="text-xl text_success" />
          </div>

          <div className="flex justify-center align-items-center ">
            {loading || !data ? (
              <SkeletonLoader height="300px" />
            ) : (
              <PIEChart data={sampleStats} />
            )}
          </div>
        </div>
        <div className="bg-white border-2 rounded-xl lg:col-span-1 col-span-2">
          <div className="flex justify-between items-center p-3">
            <h3 className="text-xl font-semibold">Sample Entries By Months</h3>
            <PiEyedropperSampleFill className="text-xl text_success" />
          </div>

          <div className="flex justify-center align-items-center ">
            {loading || !data ? (
              <SkeletonLoader height="300px" />
            ) : (
              <BARChart data={data?.charts?.monthly_entries} />
            )}
          </div>
        </div>
        <div className="bg-white border-2 rounded-xl col-span-2">
          <div className="flex justify-between items-center p-3">
            <h3 className="text-xl font-semibold">Report Templates By Months</h3>
            <PiEyedropperSampleFill className="text-xl text_success" />
          </div>

          <div className="flex justify-center align-items-center ">
            {loading || !data ? (
              <SkeletonLoader height="300px" />
            ) : (
              <GroupedBarChart data={data?.charts?.monthly_report_templates} />
            )}
          </div>
        </div>
        <h4 className="col-span-2 text-3xl font-semibold text_success border-t-2 border-b-2 flex justify-center flex-wrap items-center gap-4">
          {" "}
          <small className="text-xl text-black">Top Analysis</small>
          <FaArrowLeft className="lg:flex hidden" />
          Leader Boards
          <FaArrowRight className="lg:flex hidden" />
          <small className="text-xl text-black">Top Components</small>
        </h4>

        <div className="bg-white border-2 rounded-xl lg:col-span-1 col-span-2">
          {loading || !data ? (
            <SkeletonLoader height="350px" />
          ) : (
            <CustomShapeBarChart data={data?.charts?.top_analyses} />
          )}
        </div>
        <div className="bg-white border-2 rounded-xl lg:col-span-1 col-span-2">
          {loading || !data ? (
            <SkeletonLoader height="350px" />
          ) : (
            <CustomShapeBarChart
              data={data?.charts?.top_components}
              dataKey="result_count"
            />
          )}
        </div>
        <h4 className="col-span-2 text-3xl font-semibold text_success border-t-2 border-b-2 flex justify-center flex-wrap items-center gap-4">
          {" "}
          <small className="text-xl text-black">Top Product Analysis</small>
          <FaArrowLeft className="lg:flex hidden" />
          Leader Boards
          <FaArrowRight className="lg:flex hidden" />
          <small className="text-xl text-black">Top Top Analysts</small>
        </h4>
        <div className=" lg:col-span-1 col-span-2">
          <TableMui
            loading={loading}
            rows={data?.leaderboards?.product_analysis_counts?.map(
              (row, index) => ({
                id: row.id || index + 1,
                ...row,
              })
            )}
            columns={columns3}
          />
        </div>
        <div className=" lg:col-span-1 col-span-2">
          <TableMui
            loading={loading}
            rows={data?.leaderboards?.top_analysts?.map((row, index) => ({
              id: row.id || index + 1,
              ...row,
            }))}
            columns={columns4}
          />
        </div>
      </div>
    </>
  );
};

// New Analytics Dashboard Component
const AnalyticsDashboard = ({ preloadedData, loadingStates }) => {
    const [model, setModel] = useState("");
    const [filters, setFilters] = useState({ startDate: "", endDate: "" });
    const [groupBy, setGroupBy] = useState("month");

    // Use preloaded data from parent
    const [masterData, setMasterData] = useState(preloadedData);

    // Update masterData when preloadedData changes
    useEffect(() => {
        setMasterData(preloadedData);
    }, [preloadedData]);

    // 2. LOCAL FILTERING
    const filteredData = useMemo(() => {
        const processed = {};
        Object.keys(masterData).forEach(mKey => {
            const config = model_map[mKey];
            if (!config.dateField) {
                processed[mKey] = masterData[mKey];
                return;
            }
            processed[mKey] = masterData[mKey].filter(item => {
                if (!filters.startDate && !filters.endDate) return true;
                const dateValue = item[config.dateField];
                if (!dateValue) return false;
                const d = new Date(dateValue);
                const start = filters.startDate ? d >= new Date(filters.startDate) : true;
                const end = filters.endDate ? d <= new Date(filters.endDate) : true;
                return start && end;
            });
        });
        return processed;
    }, [masterData, filters]);

    const handleReset = () => {
        setFilters({ startDate: "", endDate: "" });
        setModel("");
        setGroupBy("month");
    };

    const getProcessedChartData = (modelKey, fields) => {
        const source = filteredData[modelKey] || [];
        const config = model_map[modelKey];
        const dataMap = {};

        source.forEach(item => {
            let pVal = item[fields[0]];
            if (fields[0] === config.dateField && pVal) {
                const d = new Date(pVal);
                if (groupBy === "year") pVal = d.getFullYear().toString();
                else if (groupBy === "month") pVal = d.toISOString().substring(0, 7);
                else pVal = d.toISOString().split('T')[0];
            }
            if (pVal === undefined || pVal === null) pVal = "N/A";
            if (!dataMap[pVal]) dataMap[pVal] = { name: pVal, value: 0 };
            dataMap[pVal].value += 1;
        });

        return Object.values(dataMap).sort((a, b) => {
            return (config.dateField && fields[0] === config.dateField)
                ? new Date(a.name) - new Date(b.name)
                : String(a.name).localeCompare(String(b.name));
        });
    };

    const formatLabel = (val) => {
        if (!val || val === "N/A" || groupBy === "year") return val;

        if (/^\d{4}-\d{2}/.test(val)) {
            const d = new Date(val);

            if (groupBy === "month") {
                return d.toLocaleDateString('en-GB', { month: 'short', year: '2-digit' });
            }

            return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
        }
        return val;
    };

    const renderCharts = (modelKey) => {
        const config = model_map[modelKey];

        return config.charts.map((chart, idx) => {
            const chartData = getProcessedChartData(modelKey, chart.fields);
            const totalValue = chartData.reduce((sum, entry) => sum + entry.value, 0);
            const formatPercent = (v) => totalValue > 0 ? `${((v / totalValue) * 100).toFixed(1)}%` : "0%";

            const commonXAxis = (
                <XAxis
                    dataKey="name"
                    tick={{ fill: '#94a3b8', fontSize: 12 }}
                    tickFormatter={formatLabel}
                    minTickGap={20}
                    padding={{ left: 30, right: 30 }}
                    axisLine={{ stroke: '#e2e8f0' }}
                />
            );

            return (
                <div className="w-[50%]" key={idx} style={{ background: "#fff", padding: "30px", borderRadius: "24px", boxShadow: "0 10px 15px -3px rgba(0,0,0,0.04)", border: "1px solid #f1f5f9", marginBottom: "30px", position: 'relative' }}>
                    <h4 style={{ marginBottom: "25px", color: "#1e293b", fontWeight: "700", display: "flex", alignItems: "center", gap: "10px" }}>
                        <span style={{ width: "4px", height: "18px", background: config.themeColors[0], borderRadius: "10px" }}></span>
                        {chart.title}
                    </h4>
                    <div style={{ width: '100%', height: 400, position: 'relative' }}>
                        {chart.type === "pie" && (
                            <div style={{ position: 'absolute', top: '48%', left: '50%', transform: 'translate(-50%, -50%)', textAlign: 'center', zIndex: 1, pointerEvents: 'none' }}>
                                <div style={{ fontSize: '11px', color: '#94a3b8', fontWeight: '800', textTransform: 'uppercase' }}>Total</div>
                                <div style={{ fontSize: '24px', fontWeight: '900', color: '#1e293b' }}>{totalValue}</div>
                            </div>
                        )}
                        <ResponsiveContainer>
                            {(() => {
                                switch (chart.type) {
                                    case "bar":
                                        return (
                                            <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                                {commonXAxis}
                                                <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} />
                                                <Tooltip cursor={{ fill: '#f8fafc' }} labelFormatter={formatLabel} formatter={(v) => [`${v} (${formatPercent(v)})`, "Count"]} />
                                                <Bar dataKey="value" fill={config.themeColors[0]} radius={[6, 6, 0, 0]} barSize={40} />
                                            </BarChart>
                                        );
                                    case "line":
                                        return (
                                            <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                                {commonXAxis}
                                                <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} />
                                                <Tooltip labelFormatter={formatLabel} formatter={(v) => [`${v} (${formatPercent(v)})`, "Count"]} />
                                                <Line type="monotone" dataKey="value" stroke={config.themeColors[0]} strokeWidth={3} dot={{ r: 4, fill: config.themeColors[0] }} activeDot={{ r: 6 }} />
                                            </LineChart>
                                        );
                                    case "area":
                                        return (
                                            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                                {commonXAxis}
                                                <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} />
                                                <Tooltip labelFormatter={formatLabel} formatter={(v) => [`${v} (${formatPercent(v)})`, "Count"]} />
                                                <Area type="monotone" dataKey="value" stroke={config.themeColors[0]} fill={config.themeColors[0]} fillOpacity={0.1} strokeWidth={3} />
                                            </AreaChart>
                                        );
                                    case "composed":
                                        return (
                                            <ComposedChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                                {commonXAxis}
                                                <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} />
                                                <Tooltip labelFormatter={formatLabel} />
                                                <Bar dataKey="value" barSize={20} fill={config.themeColors[1]} radius={[4, 4, 0, 0]} />
                                                <Line type="monotone" dataKey="value" stroke={config.themeColors[0]} strokeWidth={2} />
                                            </ComposedChart>
                                        );
                                    case "scatter":
                                        return (
                                            <ScatterChart margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                                                <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 12 }} tickFormatter={formatLabel} />
                                                <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} />
                                                <Tooltip cursor={{ strokeDasharray: '3 3' }} labelFormatter={formatLabel} />
                                                <Scatter name="Points" data={chartData} fill={config.themeColors[0]} />
                                            </ScatterChart>
                                        );
                                    case "radar":
                                        return (
                                            <RadarChart cx="50%" cy="50%" outerRadius="80%" data={chartData}>
                                                <PolarGrid stroke="#f1f5f9" />
                                                <PolarAngleAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                                                <Radar name="Value" dataKey="value" stroke={config.themeColors[0]} fill={config.themeColors[0]} fillOpacity={0.6} />
                                                <Tooltip />
                                            </RadarChart>
                                        );
                                    case "pie":
                                        return (
                                            <PieChart>
                                                <Pie
                                                    data={chartData}
                                                    innerRadius={85}
                                                    outerRadius={120}
                                                    paddingAngle={8}
                                                    dataKey="value"
                                                    nameKey="name"
                                                    label={({ name, value }) => `${name}: ${formatPercent(value)}`}
                                                >
                                                    {chartData.map((_, i) => <Cell key={i} fill={config.themeColors[i % config.themeColors.length]} />)}
                                                </Pie>
                                                <Tooltip formatter={(v) => [`${v} (${formatPercent(v)})`, "Value"]} />
                                                <Legend verticalAlign="bottom" height={36} />
                                            </PieChart>
                                        );
                                    default:
                                        return null;
                                }
                            })()}
                        </ResponsiveContainer>
                    </div>
                </div>
            );
        });
    };

    return (
        <div style={{ padding: "40px 20px", backgroundColor: "#f8fafc", minHeight: "100vh", fontFamily: "'Inter', sans-serif" }}>
            <div style={{ margin: "0 auto" }}>
                {/* Header Section */}
                <div style={{
                    display: "flex",
                    alignItems: "flex-end",
                    gap: "20px",
                    background: "#fff",
                    padding: "24px",
                    borderRadius: "20px",
                    marginBottom: "40px",
                    border: "1px solid #e2e8f0",
                    position: "sticky",
                    top: "20px",
                    zIndex: 1000,
                    boxShadow: "0 10px 25px -5px rgba(0,0,0,0.1)"
                }}>

                    <div style={{ flex: 2 }}>
                        <label style={{ display: "block", fontSize: "11px", fontWeight: "800", color: "#94a3b8", marginBottom: "8px", textTransform: 'uppercase' }}>Select Module</label>
                        <select value={model} onChange={(e) => setModel(e.target.value)} style={{ width: "100%", padding: "12px", borderRadius: "10px", background: "#f8fafc", border: "1px solid #e2e8f0" }}>
                            <option value="">Full System Overview</option>
                            {Object.keys(model_map).map(mKey => (
                                <option key={mKey} value={mKey}>{model_map[mKey].label}</option>
                            ))}
                        </select>
                    </div>

                    <div style={{ flex: 1.5 }}>
                        <label style={{ display: "block", fontSize: "11px", fontWeight: "800", color: "#94a3b8", marginBottom: "8px", textTransform: 'uppercase' }}>Timeline</label>
                        <div style={{ display: 'flex', background: '#f1f5f9', padding: '4px', borderRadius: '10px' }}>
                            {["day", "month", "year"].map((mode) => (
                                <button key={mode} onClick={() => setGroupBy(mode)} style={{ flex: 1, padding: '8px 0', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: '700', background: groupBy === mode ? '#fff' : 'transparent', color: groupBy === mode ? '#274B4A' : '#64748b' }}>
                                    {mode}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div style={{ flex: 1 }}>
                        <label style={{ display: "block", fontSize: "11px", fontWeight: "800", color: "#94a3b8", marginBottom: "8px", textTransform: 'uppercase' }}>Start</label>
                        <input type="date" value={filters.startDate} onChange={(e) => setFilters({ ...filters, startDate: e.target.value })} style={{ width: "100%", padding: "11px", border: "1px solid #e2e8f0", borderRadius: "10px" }} />
                    </div>
                    <div style={{ flex: 1 }}>
                        <label style={{ display: "block", fontSize: "11px", fontWeight: "800", color: "#94a3b8", marginBottom: "8px", textTransform: 'uppercase' }}>End</label>
                        <input type="date" value={filters.endDate} onChange={(e) => setFilters({ ...filters, endDate: e.target.value })} style={{ width: "100%", padding: "11px", border: "1px solid #e2e8f0", borderRadius: "10px" }} />
                    </div>

                    <button onClick={handleReset} style={{ height: "46px", padding: "0 24px", borderRadius: "12px", border: "1px solid #e2e8f0", background: "#fff", cursor: "pointer", fontWeight: "700", color: "#ef4444" }}>
                        Reset
                    </button>
                </div>

                {/* Content Section */}
                {(model ? [model] : Object.keys(model_map)).map(mKey => {
                    const isLoading = loadingStates[mKey] || false;
                    const config = model_map[mKey];
                    const hasData = masterData[mKey] && masterData[mKey].length > 0;
                    const loadedCount = Object.values(loadingStates).filter(loaded => !loaded).length;
                    const totalCount = Object.keys(loadingStates).length;

                    return (
                        <div key={mKey} style={{ 
                            marginBottom: "80px", 
                            position: "relative",
                            opacity: isLoading ? 0.6 : 1,
                            transition: "opacity 0.3s ease-in-out"
                        }}>
                            {isLoading ? (
                                // Show skeleton for this specific model while others can display
                                <div>
                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: "30px" }}>
                                        <div style={{ flex: 1 }}>
                                            <SkeletonLoader height="32px" width="300px" borderRadius="8px" />
                                            <div style={{ marginTop: "12px" }}>
                                                <SkeletonLoader height="18px" width="400px" borderRadius="6px" />
                                            </div>
                                        </div>
                                        <SkeletonLoader height="70px" width="150px" borderRadius="24px" />
                                    </div>
                                    {/* Show skeleton charts */}
                                    {config.charts?.map((chart, idx) => (
                                        <ChartSkeleton key={idx} title={chart.title} />
                                    ))}
                                    <div style={{ 
                                        position: "absolute", 
                                        top: "20px", 
                                        right: "20px",
                                        background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                                        padding: "8px 16px",
                                        borderRadius: "20px",
                                        fontSize: "12px",
                                        fontWeight: "600",
                                        color: "#fff",
                                        boxShadow: "0 4px 6px rgba(0,0,0,0.1)"
                                    }}>
                                        ⏳ Loading... ({loadedCount}/{totalCount})
                                    </div>
                                </div>
                            ) : hasData ? (
                                <>
                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: "30px" }}>
                                        <div style={{ flex: 1 }}>
                                            <h2 style={{ fontSize: "28px", color: "#1e293b", fontWeight: "900", textTransform: "capitalize" }}>
                                                {config.label}
                                            </h2>
                                            <p style={{ color: "#64748b", fontSize: "15px" }}>{config.description}</p>
                                        </div>
                                        <div style={{ background: themeColors[0], color: "#fff", padding: "16px 32px", borderRadius: "24px", textAlign: "left" }}>
                                            <div style={{ fontSize: "11px", fontWeight: "700", textTransform: "uppercase" }}>Total</div>
                                            <div style={{ fontSize: "32px", fontWeight: "900" }}>{filteredData[mKey]?.length || 0}</div>
                                        </div>
                                    </div>
                                    <div className="flex flex-wrap">

                                    {renderCharts(mKey)}
                                    </div>
                                </>
                            ) : (
                                // No data state
                                <div style={{
                                    background: "#fff",
                                    padding: "60px",
                                    borderRadius: "20px",
                                    border: "1px solid #e2e8f0",
                                    textAlign: "center"
                                }}>
                                    <div style={{ color: '#64748b', fontWeight: '600', fontSize: '18px' }}>
                                        No data available for {config.label}
                                    </div>
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

const QCDashboard = ({ preloadedData, loadingStates }) => {
  const [filters, setFilters] = useState({ startDate: "", endDate: "" });
  const [groupBy, setGroupBy] = useState("month");
  const [products, setProducts] = useState([]);
  const [analyses, setAnalyses] = useState([]);
  const [components, setComponents] = useState([]);
  const [chartRecords, setChartRecords] = useState([]);
  const [chartMeta, setChartMeta] = useState({ ucl: 0, cl: 0, lcl: 0 });
  const [selectedProductType, setSelectedProductType] = useState("");
  const [selectedProduct, setSelectedProduct] = useState("");
  const [selectedAnalyses, setSelectedAnalyses] = useState("");
  const [selectedComponent, setSelectedComponent] = useState("");
  const [productsLoading, setProductsLoading] = useState(false);
  const [analysesLoading, setAnalysesLoading] = useState(false);
  const [componentsLoading, setComponentsLoading] = useState(false);
  const [controlLoading, setControlLoading] = useState(false);

  const resetControlFilters = () => {
    setSelectedProduct("");
    setSelectedAnalyses("");
    setSelectedComponent("");
    setAnalyses([]);
    setComponents([]);
    setChartRecords([]);
    setChartMeta({ ucl: 0, cl: 0, lcl: 0 });
  };

  const handleReset = () => {
    setFilters({ startDate: "", endDate: "" });
    setGroupBy("month");
    setSelectedProductType("");
    resetControlFilters();
    setProducts([]);
  };

  const formatLabel = (val) => {
    if (!val || val === "N/A" || groupBy === "year") return val;
    if (/^\d{4}-\d{2}/.test(val)) {
      const d = new Date(val);
      if (groupBy === "month") return d.toLocaleDateString('en-GB', { month: 'short', year: '2-digit' });
      return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
    }
    return val;
  };

  useEffect(() => {
    if (!selectedProductType) {
      setProducts([]);
      resetControlFilters();
      return;
    }

    const fetchProducts = async () => {
      setProductsLoading(true);
      try {
        const response = await apiClient.get("control-chart/products/", { product_type: selectedProductType });
        if (response.ok) {
          setProducts(response.data.products || response.data || []);
        } else {
          console.error("Failed to fetch QC products", response.problem);
          setProducts([]);
        }
      } catch (error) {
        console.error("Failed to fetch QC products", error);
        setProducts([]);
      } finally {
        setProductsLoading(false);
      }
    };

    fetchProducts();
  }, [selectedProductType]);

  useEffect(() => {
    if (!selectedProduct) {
      setAnalyses([]);
      setSelectedAnalyses("");
      setSelectedComponent("");
      setComponents([]);
      setChartRecords([]);
      setChartMeta({ ucl: 0, cl: 0, lcl: 0 });
      return;
    }

    const fetchAnalyses = async () => {
      setAnalysesLoading(true);
      try {
        const response = await apiClient.get("control-chart/analyses/", { product_id: selectedProduct });
        if (response.ok) {
          setAnalyses(response.data.analyses || response.data || []);
        } else {
          console.error("Failed to fetch QC analyses", response.problem);
          setAnalyses([]);
        }
      } catch (error) {
        console.error("Failed to fetch QC analyses", error);
        setAnalyses([]);
      } finally {
        setAnalysesLoading(false);
      }
    };

    fetchAnalyses();
  }, [selectedProduct]);

  useEffect(() => {
    if (!selectedAnalyses || !selectedProduct) {
      setComponents([]);
      setSelectedComponent("");
      setChartRecords([]);
      setChartMeta({ ucl: 0, cl: 0, lcl: 0 });
      return;
    }

    const fetchComponents = async () => {
      setComponentsLoading(true);
      try {
        const response = await apiClient.get("control-chart/components/", {
          product_id: selectedProduct,
          analysis_id: selectedAnalyses,
        });
        if (response.ok) {
          setComponents(response.data.components || response.data || []);
        } else {
          console.error("Failed to fetch QC components", response.problem);
          setComponents([]);
        }
      } catch (error) {
        console.error("Failed to fetch QC components", error);
        setComponents([]);
      } finally {
        setComponentsLoading(false);
      }
    };

    fetchComponents();
  }, [selectedAnalyses, selectedProduct]);

  useEffect(() => {
    if (!selectedComponent) {
      setChartRecords([]);
      setChartMeta({ ucl: 0, cl: 0, lcl: 0 });
      return;
    }

    const fetchControlChart = async () => {
      setControlLoading(true);
      try {
        const response = await apiClient.get("control-chart/chart/", {
          sample_component_id: selectedComponent,
        });
        if (response.ok) {
          const payload = response.data.results || response.data || {};

          const labels = Array.isArray(payload.labels) ? payload.labels : [];
          const values = Array.isArray(payload.values) ? payload.values : [];
          const points = labels.length && values.length
            ? labels.map((label, index) => ({
                date: label,
                value: Number(values[index] ?? 0),
              }))
            : Array.isArray(payload.points)
              ? payload.points
              : [];

          setChartRecords(points);
          setChartMeta({
            ucl: typeof payload.maximum === "number" ? payload.maximum : (Array.isArray(payload.max_line) && payload.max_line.length ? Number(payload.max_line[0]) : 0),
            cl: typeof payload.cl === "number" ? payload.cl : (points.length ? parseFloat((points.reduce((sum, p) => sum + (Number(p.value) || 0), 0) / points.length).toFixed(4)) : 0),
            lcl: typeof payload.minimum === "number" ? payload.minimum : (Array.isArray(payload.min_line) && payload.min_line.length ? Number(payload.min_line[0]) : 0),
          });
        } else {
          console.error("Failed to fetch QC chart", response.problem);
          setChartRecords([]);
          setChartMeta({ ucl: 0, cl: 0, lcl: 0 });
        }
      } catch (error) {
        console.error("Failed to fetch QC chart", error);
        setChartRecords([]);
        setChartMeta({ ucl: 0, cl: 0, lcl: 0 });
      } finally {
        setControlLoading(false);
      }
    };

    fetchControlChart();
  }, [selectedComponent]);

  const controlChartData = useMemo(() => {
    const source = Array.isArray(chartRecords) ? chartRecords : [];
    const filtered = source.filter(item => {
      if (!filters.startDate && !filters.endDate) return true;
      const createdAt = item.created_at || item.date || item.timestamp;
      if (!createdAt) return false;
      const d = new Date(createdAt);
      if (Number.isNaN(d.getTime())) return false;
      const start = filters.startDate ? d >= new Date(filters.startDate) : true;
      const end = filters.endDate ? d <= new Date(filters.endDate) : true;
      return start && end;
    });

    if (!filtered.length) {
      return {
        points: source,
        cl: chartMeta.cl,
        ucl: chartMeta.ucl,
        lcl: chartMeta.lcl,
      };
    }

    const firstItem = filtered[0] || {};
    const ucl = typeof chartMeta.ucl === "number" && chartMeta.ucl !== 0 ? chartMeta.ucl : firstItem.maximum ?? firstItem.ucl ?? 0;
    const lcl = typeof chartMeta.lcl === "number" && chartMeta.lcl !== 0 ? chartMeta.lcl : firstItem.minimum ?? firstItem.lcl ?? 0;
    const grouped = {};

    filtered.forEach(item => {
      let key = item.created_at || item.date || item.timestamp;
      if (key) {
        const d = new Date(key);
        if (!Number.isNaN(d.getTime())) {
          if (groupBy === "year") key = d.getFullYear().toString();
          else if (groupBy === "month") key = d.toISOString().substring(0, 7);
          else key = d.toISOString().split("T")[0];
        }
      }
      if (!grouped[key]) grouped[key] = [];
      grouped[key].push(Number(item.value) || 0);
    });

    const points = Object.entries(grouped)
      .sort(([a], [b]) => {
        const da = new Date(a);
        const db = new Date(b);
        if (!Number.isNaN(da.getTime()) && !Number.isNaN(db.getTime())) {
          return da - db;
        }
        return String(a).localeCompare(String(b));
      })
      .map(([date, vals]) => ({
        date,
        value: parseFloat((vals.reduce((s, v) => s + v, 0) / vals.length).toFixed(4)),
      }));

    const cl = typeof chartMeta.cl === "number" && chartMeta.cl !== 0
      ? chartMeta.cl
      : points.length
        ? parseFloat((points.reduce((s, p) => s + p.value, 0) / points.length).toFixed(4))
        : 0;

    return { points, cl, ucl, lcl };
  }, [chartRecords, chartMeta, filters, groupBy]);

  const renderControlChart = () => {
    const selected = components.find(t => String(t.sample_component_id) === String(selectedComponent))?.component_name || "—";
    const { points, cl, ucl, lcl } = controlChartData;

    return (
      <div style={{ background: "#fff", padding: "30px", borderRadius: "24px", boxShadow: "0 10px 15px -3px rgba(0,0,0,0.04)", border: "1px solid #f1f5f9", marginBottom: "30px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "24px", flexWrap: "wrap", gap: "12px" }}>
          <h4 style={{ margin: 0, color: "#1e293b", fontWeight: "700", display: "flex", alignItems: "center", gap: "10px" }}>
            <span style={{ width: "4px", height: "18px", background: themeColors[0], borderRadius: "10px" }}></span>
            Control Chart — {selected}
          </h4>
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            {[
              { label: "UCL", value: ucl, color: "#ef4444" },
              { label: "CL", value: cl, color: themeColors[2] },
              { label: "LCL", value: lcl, color: "#ef4444" },
            ].map(({ label, value, color }) => (
              <div key={label} style={{ display: "flex", alignItems: "center", gap: "6px", background: "#f8fafc", padding: "6px 14px", borderRadius: "20px", border: "1px solid #e2e8f0" }}>
                <span style={{ display: "inline-block", width: "10px", height: "3px", background: color, borderRadius: "2px", borderTop: `2px dashed ${color}` }}></span>
                <span style={{ fontSize: "12px", fontWeight: "800", color: "#64748b", textTransform: "uppercase" }}>{label}</span>
                <span style={{ fontSize: "13px", fontWeight: "700", color }}>{value}</span>
              </div>
            ))}
          </div>
        </div>
        <div style={{ width: "100%", height: 400 }}>
          {controlLoading ? (
            <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "#94a3b8", fontWeight: "600" }}>Loading control data…</div>
          ) : points.length === 0 ? (
            <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "#94a3b8", fontWeight: "600" }}>No data available for the selected test / date range.</div>
          ) : (
            <ResponsiveContainer>
              <LineChart data={points} margin={{ top: 20, right: 30, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="date" tick={{ fill: "#94a3b8", fontSize: 12 }} tickFormatter={formatLabel} minTickGap={20} padding={{ left: 30, right: 30 }} axisLine={{ stroke: "#e2e8f0" }} />
                <YAxis tick={{ fill: "#94a3b8", fontSize: 12 }} domain={["auto", "auto"]} />
                <ReferenceLine y={ucl} stroke="#ef4444" strokeDasharray="6 3" strokeWidth={1.5} label={(props) => {
                    const { viewBox } = props;
                    return (
                      <g>
                        <rect x={viewBox.x + 8} y={viewBox.y - 22} width={74} height={20} rx={5} fill="#fef2f2" stroke="#fecaca" strokeWidth={1} />
                        <text x={viewBox.x + 45} y={viewBox.y - 8} textAnchor="middle" fill="#ef4444" fontSize={11} fontWeight={800}>UCL · {ucl}</text>
                      </g>
                    );
                  }} />
                <ReferenceLine y={cl} stroke={themeColors[2]} strokeWidth={2} label={(props) => {
                    const { viewBox } = props;
                    return (
                      <g>
                        <rect x={viewBox.x + 8} y={viewBox.y - 22} width={74} height={20} rx={5} fill="#f0fdfa" stroke="#99f6e4" strokeWidth={1} />
                        <text x={viewBox.x + 45} y={viewBox.y - 8} textAnchor="middle" fill={themeColors[2]} fontSize={11} fontWeight={800}>CL · {cl}</text>
                      </g>
                    );
                  }} />
                <ReferenceLine y={lcl} stroke="#ef4444" strokeDasharray="6 3" strokeWidth={1.5} label={(props) => {
                    const { viewBox } = props;
                    return (
                      <g>
                        <rect x={viewBox.x + 8} y={viewBox.y + 4} width={74} height={20} rx={5} fill="#fef2f2" stroke="#fecaca" strokeWidth={1} />
                        <text x={viewBox.x + 45} y={viewBox.y + 18} textAnchor="middle" fill="#ef4444" fontSize={11} fontWeight={800}>LCL · {lcl}</text>
                      </g>
                    );
                  }} />
                <Line type="monotone" dataKey="value" stroke={themeColors[0]} strokeWidth={2.5} dot={(dotProps) => <ControlDot {...dotProps} ucl={ucl} lcl={lcl} />} activeDot={{ r: 7 }} isAnimationActive={true} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    );
  };

  return (
    <div style={{ padding: "40px 20px", backgroundColor: "#f8fafc", minHeight: "100vh", fontFamily: "'Inter', sans-serif" }}>
      <div style={{ margin: "0 auto" }}>
        <div style={{ display: "flex", alignItems: "flex-end", gap: "20px", background: "#fff", padding: "24px", borderRadius: "20px", marginBottom: "40px", border: "1px solid #e2e8f0", position: "sticky", top: "20px", zIndex: 1000, boxShadow: "0 10px 25px -5px rgba(0,0,0,0.1)" }}>
          <div style={{ flex: 2 }}>
            <label style={{ display: "block", fontSize: "11px", fontWeight: "800", color: "#94a3b8", marginBottom: "8px", textTransform: 'uppercase' }}>Product Type</label>
            <select value={selectedProductType} onChange={(e) => { setSelectedProductType(e.target.value); resetControlFilters(); }} style={{ width: "100%", padding: "12px", borderRadius: "10px", background: "#f8fafc", border: "1px solid #e2e8f0" }}>
              <option value="">Select a Product Type</option>
              {PRODUCT_TYPE_CHOICES.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
            </select>
          </div>
          <div style={{ flex: 2 }}>
            <label style={{ display: "block", fontSize: "11px", fontWeight: "800", color: "#94a3b8", marginBottom: "8px", textTransform: 'uppercase' }}>Product</label>
            <select value={selectedProduct} onChange={(e) => { setSelectedProduct(e.target.value); setSelectedAnalyses(""); setSelectedComponent(""); setComponents([]); setChartRecords([]); setChartMeta({ ucl: 0, cl: 0, lcl: 0 }); }} disabled={!selectedProductType} style={{ width: "100%", padding: "12px", borderRadius: "10px", background: selectedProductType ? "#f8fafc" : "#f1f5f9", border: "1px solid #e2e8f0", cursor: selectedProductType ? "pointer" : "not-allowed" }}>
              <option value="">{productsLoading ? "Loading products..." : selectedProductType ? "Select a Product" : "Select a Type first"}</option>
              {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div style={{ flex: 2 }}>
            <label style={{ display: "block", fontSize: "11px", fontWeight: "800", color: "#94a3b8", marginBottom: "8px", textTransform: 'uppercase' }}>Analysis</label>
            <select value={selectedAnalyses} onChange={(e) => { setSelectedAnalyses(e.target.value); setSelectedComponent(""); setChartRecords([]); setChartMeta({ ucl: 0, cl: 0, lcl: 0 }); }} disabled={!selectedProduct} style={{ width: "100%", padding: "12px", borderRadius: "10px", background: selectedProduct ? "#f8fafc" : "#f1f5f9", border: "1px solid #e2e8f0", cursor: selectedProduct ? "pointer" : "not-allowed" }}>
              <option value="">{analysesLoading ? "Loading analyses..." : selectedProduct ? "Select Analysis" : "Choose Product first"}</option>
              {analyses.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </div>
          <div style={{ flex: 2 }}>
            <label style={{ display: "block", fontSize: "11px", fontWeight: "800", color: "#94a3b8", marginBottom: "8px", textTransform: 'uppercase' }}>Component</label>
            <select value={selectedComponent} onChange={(e) => setSelectedComponent(e.target.value)} disabled={!selectedAnalyses} style={{ width: "100%", padding: "12px", borderRadius: "10px", background: selectedAnalyses ? "#f8fafc" : "#f1f5f9", border: "1px solid #e2e8f0", cursor: selectedAnalyses ? "pointer" : "not-allowed" }}>
              <option value="">{componentsLoading ? "Loading components..." : selectedAnalyses ? "Select Component" : "Choose Analysis first"}</option>
              {components.map(a => <option key={a.sample_component_id} value={a.sample_component_id}>{a.component_name}</option>)}
            </select>
          </div>
          <div style={{ flex: 1.5 }}>
            <label style={{ display: "block", fontSize: "11px", fontWeight: "800", color: "#94a3b8", marginBottom: "8px", textTransform: 'uppercase' }}>Timeline</label>
            <div style={{ display: 'flex', background: '#f1f5f9', padding: '4px', borderRadius: '10px' }}>
              {["day", "month", "year"].map((mode) => <button key={mode} onClick={() => setGroupBy(mode)} style={{ flex: 1, padding: '8px 0', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: '700', background: groupBy === mode ? '#fff' : 'transparent', color: groupBy === mode ? '#274B4A' : '#64748b' }}>{mode}</button>)}
            </div>
          </div>
          <div style={{ flex: 1 }}>
            <label style={{ display: "block", fontSize: "11px", fontWeight: "800", color: "#94a3b8", marginBottom: "8px", textTransform: 'uppercase' }}>Start</label>
            <input type="date" value={filters.startDate} onChange={(e) => setFilters({ ...filters, startDate: e.target.value })} style={{ width: "100%", padding: "11px", border: "1px solid #e2e8f0", borderRadius: "10px" }} />
          </div>
          <div style={{ flex: 1 }}>
            <label style={{ display: "block", fontSize: "11px", fontWeight: "800", color: "#94a3b8", marginBottom: "8px", textTransform: 'uppercase' }}>End</label>
            <input type="date" value={filters.endDate} onChange={(e) => setFilters({ ...filters, endDate: e.target.value })} style={{ width: "100%", padding: "11px", border: "1px solid #e2e8f0", borderRadius: "10px" }} />
          </div>
          <button onClick={handleReset} style={{ height: "46px", padding: "0 24px", borderRadius: "12px", border: "1px solid #e2e8f0", background: "#fff", cursor: "pointer", fontWeight: "700", color: "#ef4444" }}>Reset</button>
        </div>
        <div style={{ marginBottom: "80px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: "30px" }}>
            <div>
              <h2 style={{ fontSize: "28px", color: "#1e293b", fontWeight: "900" }}>Control Chart</h2>
              <p style={{ color: "#64748b", fontSize: "15px" }}>Statistical process control — tracking measurement stability with UCL, CL, and LCL limits.</p>
            </div>
          </div>
          {renderControlChart()}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
