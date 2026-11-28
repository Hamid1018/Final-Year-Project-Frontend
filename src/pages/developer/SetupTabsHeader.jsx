import React, { useMemo } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import Tabs from "@mui/material/Tabs";
import Tab from "@mui/material/Tab";
import Box from "@mui/material/Box";

// Central tab config to be reused by Setup main and all sub-pages
export const setupTabs = [
  { index: 0, label: "Analysis", slug: "analysis" },
  { index: 1, label: "Functions", slug: "functions" },
  { index: 2, label: "Lists", slug: "lists" },
  { index: 3, label: "Products", slug: "products" },
  { index: 4, label: "Sample Forms", slug: "sample-forms" },
  // { index: 5, label: "Request Forms", slug: "request-forms" },
  { index: 5, label: "Test Methods", slug: "test-methods" },
  { index: 6, label: "Units", slug: "units" },
];

export function getTabIndexFromPath(pathname) {
  // Determine the active tab index by checking if pathname contains a slug
  const found = setupTabs.find((t) => pathname.includes(`/setup/${t.slug}`));
  if (found) return found.index;
  // Fallback: match numeric /setup/:tab
  const match = pathname.match(/\/setup\/(\d+)/);
  if (match) {
    const n = Number(match[1]);
    if (!Number.isNaN(n)) return n;
  }
  return 0; // default to Analysis
}

export default function SetupTabsHeader({ activeIndex }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { tab } = useParams();

  const value = useMemo(() => {
    if (typeof activeIndex === "number") return activeIndex;
    return getTabIndexFromPath(location.pathname);
  }, [activeIndex, location.pathname]);

  const handleChange = (event, newValue) => {
    navigate(`/setup/${newValue}`);
  };

  return (
    <Box className="d-flex flex-column align-items-center">
      <Box className="d-md-flex justify-content-between p-1 mt-2 rounded-2 bg-white rounded py-2">
        <Tabs
          variant="scrollable"
          scrollButtons="auto"
          value={value}
          onChange={handleChange}
          TabIndicatorProps={{ style: { display: "none" } }}
          aria-label="setup tabs header"
        >
          {setupTabs.map((t) => (
            <Tab
              key={t.index}
              label={t.label}
              style={{
                backgroundColor: value === t.index ? "var(--primary-color)" : "transparent",
                color: value === t.index ? "white" : "black",
                borderRadius: "5px",
                width: "fit-content",
                textWrap: "nowrap",
              }}
            />
          ))}
        </Tabs>
      </Box>
    </Box>
  );
}
