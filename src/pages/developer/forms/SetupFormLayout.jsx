import React from "react";
import SetupTabsHeader from "../SetupTabsHeader";

export default function SetupFormLayout({ children }) {
  return (
    <div>
      <SetupTabsHeader />
      <div className="mt-4 bg-white rounded-lg p-4">
        {children}
      </div>
    </div>
  );
}
