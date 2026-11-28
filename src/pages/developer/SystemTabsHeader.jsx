import React, { useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Tabs from "@mui/material/Tabs";
import Tab from "@mui/material/Tab";
import Box from "@mui/material/Box";

export const systemTabs = [
  { index: 0, label: "Audit Trail Logs", slug: "audit-trail-logs" },
  { index: 1, label: "User Groups", slug: "user-groups" },
  { index: 2, label: "User Roles", slug: "user-roles" },
  { index: 3, label: "Users", slug: "users" },
  { index: 4, label: "Configurations", slug: "configurations" },
];

export function getSystemTabIndexFromPath(pathname) {
  const found = systemTabs.find((t) => pathname.includes(`/system/${t.slug}`));
  if (found) return found.index;
  const match = pathname.match(/\/system\/(\d+)/);
  if (match) {
    const n = Number(match[1]);
    if (!Number.isNaN(n)) return n;
  }
  return 0;
}

export default function SystemTabsHeader({ activeIndex }) {
  const navigate = useNavigate();
  const location = useLocation();

  const value = useMemo(() => {
    if (typeof activeIndex === "number") return activeIndex;
    return getSystemTabIndexFromPath(location.pathname);
  }, [activeIndex, location.pathname]);

  const handleChange = (event, newValue) => {
    navigate(`/system/${newValue}`);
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
          aria-label="system tabs header"
        >
          {systemTabs.map((t) => (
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