import React, { useEffect, useState } from "react";
import CustomTabs from "../../mui/CustomTabs";
import Analysis from "../../components/setup/Analysis";
import Functions from "../../components/setup/Functions";
import Lists from "../../components/setup/Lists";
import Products from "../../components/setup/Products";
import SampleForms from "../../components/setup/SampleForms";
import RequestForms from "../../components/setup/RequestForms";
import TestMethods from "../../components/setup/TestMethods";
import Units from "../../components/setup/Units";
import { useNavigate, useParams } from "react-router-dom";
import { hasModuleAccess } from "../../utils/permissions";
import { Typography, Box } from "@mui/material";

// Module mapping for setup tabs
const tabModuleMap = {
  0: "app_analysis", // Analysis
  1: "app_customfunction", // Functions
  2: "app_list", // Lists
  3: "app_product", // Products
  4: "app_sampleform", // Sample Forms
  5: "app_requestform", // Request Forms
  6: "app_testmethod", // Test Methods
  7: "app_unit", // Units
};

const Setup = () => {
    const { tab } = useParams();
  const navigate = useNavigate();

  const [value, setValue] = useState(Number(tab) || 0);

  // keep state in sync when URL param changes
  useEffect(() => {
    setValue(Number(tab) || 0);
  }, [tab]);

  const navigateToTab = (tabIndex) => {
    navigate(`/setup/${tabIndex}`); // update URL param
    setValue(tabIndex);
  };
  
  const allTabLabels = [
    "Analysis",
    "Functions",
    "Lists",
    "Products",
    "Sample Forms",
    // "Request Forms",
    "Test Methods",
    "Units",
  ];

  const allTabPanels = [
    <Analysis navigateToTab={navigateToTab} />,
    <Functions navigateToTab={navigateToTab} />,
    <Lists navigateToTab={navigateToTab} />,
    <Products navigateToTab={navigateToTab} />,
    <SampleForms navigateToTab={navigateToTab} />,
    // <RequestForms navigateToTab={navigateToTab} />,
    <TestMethods navigateToTab={navigateToTab} />,
    <Units navigateToTab={navigateToTab} />,
  ];

  // Filter tabs based on permissions
  const tabLabels = allTabLabels.filter((_, index) => {
    const module = tabModuleMap[index];
    if (!module) return true; // No module requirement
    return hasModuleAccess(module);
  });

  const tabPanels = allTabPanels.filter((_, index) => {
    const module = tabModuleMap[index];
    if (!module) return true;
    return hasModuleAccess(module);
  });

  // Adjust value if current tab is not accessible
  useEffect(() => {
    if (tabLabels.length === 0) {
      // No accessible tabs
      return;
    }
    
    // If current value is out of bounds or current tab is not accessible
    if (value >= tabLabels.length) {
      const currentModule = tabModuleMap[value];
      if (!currentModule || hasModuleAccess(currentModule)) {
        setValue(0);
      } else {
        const firstAccessibleIndex = allTabLabels.findIndex((_, index) => {
          const module = tabModuleMap[index];
          if (!module) return true;
          return hasModuleAccess(module);
        });
        if (firstAccessibleIndex !== -1) {
          navigateToTab(firstAccessibleIndex);
        }
      }
    }
  }, [value, tabLabels.length]);

  // Show message if user has no access to any setup tabs
  if (tabLabels.length === 0) {
    return (
      <Box display="flex" alignItems="center" justifyContent="center" minHeight="200px">
        <Typography color="text.secondary">
          You don't have access to any Setup modules.
        </Typography>
      </Box>
    );
  }

  return (
    <div>
      <CustomTabs
        tabs={tabLabels}
        panels={tabPanels}
        setValue={navigateToTab}
        value={value}
      />
    </div>
  );
};

export default Setup;
