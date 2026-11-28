import React, { useEffect, useState } from "react";
import { RxCross1 } from "react-icons/rx";
import apiClient from "../../api/apiClient";
import { toast } from "react-toastify";
import { extractErrorMessage } from "../../modules/helpers";
import LoadingOverlay from "../../mui/LoadingOverlay";
import { Checkbox, FormControlLabel, Tooltip } from "@mui/material";

const linkToOptions = [
  // { label: "App User", value: "app_user" },
  // { label: "App Usergroup", value: "app_usergroup" },
  // { label: "App Testmethod", value: "app_testmethod" },
  // { label: "App Analysis", value: "app_analysis" },
  // { label: "App Analysisattachment", value: "app_analysisattachment" },
  // { label: "App Component", value: "app_component" },
  // { label: "App Customfunction", value: "app_customfunction" },
  // { label: "App Instrument", value: "app_instrument" },
  // { label: "App Instrumenthistory", value: "app_instrumenthistory" },
  // { label: "App Unit", value: "app_unit" },
  // { label: "App Inventory", value: "app_inventory" },
  // { label: "App Stock", value: "app_stock" },
  // { label: "App List", value: "app_list" },
  // { label: "App Value", value: "app_value" },
  { label: "App Sampleform", value: "app_sampleform" },
  // { label: "App Samplefield", value: "app_samplefield" },
  // { label: "App Dynamicformentry", value: "app_dynamicformentry" },
  // { label: "App Customer", value: "app_customer" },
  { label: "App Requestform", value: "app_requestform" },
  // { label: "App Requestfield", value: "app_requestfield" },
  // { label: "App Dynamicrequestentry", value: "app_dynamicrequestentry" },
  // { label: "App Product", value: "app_product" },
  // { label: "App Productanalysis", value: "app_productanalysis" },
];

// Predefined fields for each table (local data)
const tableFields = {
  app_user: [
    { name: "ID", value: "id" },
    { name: "Superuser", value: "is_superuser" },
    { name: "First Name", value: "first_name" },
    { name: "Last Name", value: "last_name" },
    { name: "Date Joined", value: "date_joined" },
    // { name: "Created At", value: "created_at" },
    // { name: "Updated At", value: "updated_at" },
    // { name: "Is Deleted", value: "is_deleted" },
    { name: "Username", value: "username" },
    { name: "Email", value: "email" },
    { name: "Password", value: "password" },
    { name: "Name", value: "name" },
    { name: "Idle Time", value: "idle_time" },
    { name: "DOB", value: "dob" },
    { name: "Phone Number", value: "phone_number" },
    { name: "Address", value: "address" },
    { name: "Profile Picture", value: "profile_picture" },
    { name: "Role", value: "role" },
    { name: "Created By", value: "created_by" },
    { name: "Last Login", value: "last_login" },
    { name: "Active", value: "is_active" },
    { name: "Staff", value: "is_staff" },
    { name: "Failed Login Attempts", value: "failed_login_attempts" },
    { name: "Groups", value: "groups" },
    { name: "User Permissions", value: "user_permissions" },
  ],
  app_usergroup: [
    { name: "ID", value: "id" },
    { name: "Name", value: "name" },
    // { name: "Created At", value: "created_at" },
    // { name: "Updated At", value: "updated_at" },
    // { name: "Is Deleted", value: "is_deleted" },
    { name: "Users", value: "users" },
  ],
  app_testmethod: [
    { name: "ID", value: "id" },
    { name: "Name", value: "name" },
    { name: "Description", value: "description" },
    // { name: "Created At", value: "created_at" },
    // { name: "Updated At", value: "updated_at" },
    // { name: "Is Deleted", value: "is_deleted" },
    { name: "User Groups", value: "user_groups" },
  ],
  app_analysis: [
    { name: "ID", value: "id" },
    { name: "Name", value: "name" },
    // { name: "Created At", value: "created_at" },
    // { name: "Updated At", value: "updated_at" },
    // { name: "Is Deleted", value: "is_deleted" },
    { name: "Alias Name", value: "alias_name" },
    { name: "Version", value: "version" },
    { name: "Type", value: "type" },
    { name: "Test Method", value: "test_method" },
    { name: "Price", value: "price" },
    { name: "Description", value: "description" },
    { name: "User Groups", value: "user_groups" },
  ],
  app_analysisattachment: [
    { name: "ID", value: "id" },
    // { name: "Created At", value: "created_at" },
    // { name: "Updated At", value: "updated_at" },
    // { name: "Is Deleted", value: "is_deleted" },
    { name: "Analysis", value: "analysis" },
    { name: "File", value: "file" },
  ],
  app_component: [
    { name: "ID", value: "id" },
    // { name: "Created At", value: "created_at" },
    // { name: "Updated At", value: "updated_at" },
    // { name: "Is Deleted", value: "is_deleted" },
    { name: "Analysis", value: "analysis" },
    { name: "Name", value: "name" },
    { name: "Type", value: "type" },
    { name: "Unit", value: "unit" },
    { name: "Spec Limits", value: "spec_limits" },
    { name: "Description", value: "description" },
    { name: "Optional", value: "optional" },
    { name: "Calculated", value: "calculated" },
    { name: "Minimum", value: "minimum" },
    { name: "Maximum", value: "maximum" },
    { name: "Rounding", value: "rounding" },
    { name: "Decimal Places", value: "decimal_places" },
    { name: "Listname", value: "listname" },
    { name: "Custom Function", value: "custom_function" },
  ],
  app_customfunction: [
    { name: "ID", value: "id" },
    // { name: "Created At", value: "created_at" },
    // { name: "Updated At", value: "updated_at" },
    // { name: "Is Deleted", value: "is_deleted" },
    { name: "Name", value: "name" },
    { name: "Variables", value: "variables" },
    { name: "Script", value: "script" },
  ],
  app_instrument: [
    { name: "ID", value: "id" },
    // { name: "Created At", value: "created_at" },
    // { name: "Updated At", value: "updated_at" },
    // { name: "Is Deleted", value: "is_deleted" },
    { name: "Name", value: "name" },
    { name: "Vendor", value: "vendor" },
    { name: "Manufacturer", value: "manufacturer" },
    { name: "Serial No", value: "serial_no" },
    { name: "Model No", value: "model_no" },
    { name: "Description", value: "description" },
    { name: "Calibration Period", value: "calibration_period" },
    { name: "Next Calibration Date", value: "next_calibration_date" },
    { name: "Prevention Period", value: "prevention_period" },
    { name: "Next Prevention Date", value: "next_prevention_date" },
    { name: "User Groups", value: "user_groups" },
  ],
  app_instrumenthistory: [
    { name: "ID", value: "id" },
    // { name: "Created At", value: "created_at" },
    // { name: "Updated At", value: "updated_at" },
    // { name: "Is Deleted", value: "is_deleted" },
    { name: "Instrument", value: "instrument" },
    { name: "Action Type", value: "action_type" },
    { name: "Start Date", value: "start_date" },
  ],
  app_unit: [
    { name: "ID", value: "id" },
    // { name: "Created At", value: "created_at" },
    // { name: "Updated At", value: "updated_at" },
    // { name: "Is Deleted", value: "is_deleted" },
    { name: "Name", value: "name" },
    { name: "Symbol", value: "symbol" },
    { name: "Description", value: "description" },
    { name: "User Groups", value: "user_groups" },
  ],
  app_inventory: [
    { name: "ID", value: "id" },
    // { name: "Created At", value: "created_at" },
    // { name: "Updated At", value: "updated_at" },
    // { name: "Is Deleted", value: "is_deleted" },
    { name: "Name", value: "name" },
    { name: "Type", value: "type" },
    { name: "Location", value: "location" },
    { name: "Unit", value: "unit" },
    { name: "Total Quantity", value: "total_quantity" },
    { name: "Description", value: "description" },
    { name: "User Groups", value: "user_groups" },
  ],
  app_stock: [
    { name: "ID", value: "id" },
    // { name: "Created At", value: "created_at" },
    // { name: "Updated At", value: "updated_at" },
    // { name: "Is Deleted", value: "is_deleted" },
    { name: "Inventory", value: "inventory" },
    { name: "Stock Date", value: "stock_date" },
    { name: "Expiration Date", value: "expiration_date" },
    { name: "Notes", value: "notes" },
    { name: "Quantity", value: "quantity" },
  ],
  app_list: [
    { name: "ID", value: "id" },
    // { name: "Created At", value: "created_at" },
    // { name: "Updated At", value: "updated_at" },
    // { name: "Is Deleted", value: "is_deleted" },
    { name: "Name", value: "name" },
    { name: "Type", value: "type" },
    { name: "Description", value: "description" },
    { name: "User Groups", value: "user_groups" },
  ],
  app_value: [
    { name: "ID", value: "id" },
    // { name: "Created At", value: "created_at" },
    // { name: "Updated At", value: "updated_at" },
    // { name: "Is Deleted", value: "is_deleted" },
    { name: "List", value: "list" },
    { name: "Value", value: "value" },
  ],
  // app_sampleform: [
  //   { name: "ID", value: "id" },
  //   // { name: "Created At", value: "created_at" },
  //   // { name: "Updated At", value: "updated_at" },
  //   // { name: "Is Deleted", value: "is_deleted" },
  //   { name: "Sample Name", value: "sample_name" },
  //   { name: "Version", value: "version" },
  //   { name: "Description", value: "description" },
  //   { name: "Group Analysis List", value: "group_analysis_list" },
  //   { name: "User Groups", value: "user_groups" },
  // ],
  app_sampleform: [
  {name: "Entry ID", value: "id"},
  {name: "Form Name", value: "form.sample_name"},
  {name: "Form Version", value: "form.version"},
  {name: "Form Description", value: "form.description"},
  {name: "Form Group Analysis List", value: "form.group_analysis_list.name"},
  {name: "Form Group Analysis Version", value: "form.group_analysis_list.version"},
  {name: "Form Group Analysis Test Method", value: "form.group_analysis_list.test_method.name"},
  {name: "Form Group Analysis Components", value: "form.group_analysis_list.components.name"},
  {name: "Form Group Analysis Component Type", value: "form.group_analysis_list.components.type"},
  {name: "Form Group Analysis Component Unit", value: "form.group_analysis_list.components.unit.name"},
  {name: "Form User Groups", value: "form.user_groups.name"},
  {name: "Form Fields", value: "form.fields.field_name"},
  {name: "Form Fields Type", value: "form.fields.field_property"},
  {name: "Form Fields List Reference", value: "form.fields.list_ref.name"},
  {name: "Form Fields Linked Table", value: "form.fields.link_to_table"},
  {name: "Form Fields Required", value: "form.fields.required"},
  {name: "Analyst Name", value: "analyst.name"},
  {name: "Analyst Email", value: "analyst.email"},
  {name: "Analyst Role", value: "analyst.role"},
  {name: "Analyst Phone", value: "analyst.phone_number"},
  {name: "Analyst DOB", value: "analyst.dob"},
  {name: "Analyst Address", value: "analyst.address"},
  {name: "Logged By Name", value: "logged_by.name"},
  {name: "Logged By Email", value: "logged_by.email"},
  {name: "Logged By Role", value: "logged_by.role"},
  {name: "Status", value: "status"},
  {name: "Comment", value: "comment"},
  {name: "Created At", value: "created_at"},
  {name: "Updated At", value: "updated_at"},
  {name: "Analyses Name", value: "analyses.name"},
  {name: "Analyses Alias Name", value: "analyses.alias_name"},
  {name: "Analyses Version", value: "analyses.version"},
  {name: "Analyses Type", value: "analyses.type"},
  {name: "Analyses Test Method", value: "analyses.test_method.name"},
  {name: "Analyses Test Method Description", value: "analyses.test_method.description"},
  {name: "Analyses User Groups", value: "analyses.user_groups.name"},
  {name: "Analyses Components", value: "analyses.components.name"},
  {name: "Analyses Component Type", value: "analyses.components.type"},
  {name: "Analyses Component Unit", value: "analyses.components.unit.name"},
  {name: "Analyses Component Unit Symbol", value: "analyses.components.unit.symbol"},
  {name: "Analyses Component Unit Description", value: "analyses.components.unit.description"},
  {name: "Analyses Component Function", value: "analyses.components.custom_function.name"},
  {name: "Analyses Component Function Script", value: "analyses.components.custom_function.script"},
  {name: "Analyses Component List", value: "analyses.components.listname.name"},
  {name: "Analyses Component List Type", value: "analyses.components.listname.type"},
  {name: "Analyses Component Min", value: "analyses.components.minimum"},
  {name: "Analyses Component Max", value: "analyses.components.maximum"},
  {name: "Analyses Component Decimal Places", value: "analyses.components.decimal_places"},
  {name: "Analyses Component Description", value: "analyses.components.description"},
  {name: "Analyses Attachments", value: "analyses.attachments.file"},
  {name: "Results Component Name", value: "results.component.name"},
  {name: "Results Component Type", value: "results.component.type"},
  {name: "Results Component Unit", value: "results.component.unit.name"},
  {name: "Results Component Unit Symbol", value: "results.component.unit.symbol"},
  {name: "Results Value", value: "results.value"},
  {name: "Results Numeric Value", value: "results.numeric_value"},
  {name: "Results Remarks", value: "results.remarks"},
  {name: "Results Authorization Flag", value: "results.authorization_flag"},
  {name: "Results Authorization Remark", value: "results.authorization_remark"},
  {name: "Results Created By", value: "results.created_by.name"},
  {name: "Attachments File", value: "attachments.file"},
  {name: "Attachments Field", value: "attachments.field.field_name"},
  {name: "Attachments Field Type", value: "attachments.field.field_property"},
  {name: "Attachments Uploaded At", value: "attachments.uploaded_at"}
],
  app_samplefield: [
    { name: "ID", value: "id" },
    // { name: "Created At", value: "created_at" },
    // { name: "Updated At", value: "updated_at" },
    // { name: "Is Deleted", value: "is_deleted" },
    { name: "Sample Form", value: "sample_form" },
    { name: "Field Name", value: "field_name" },
    { name: "Field Property", value: "field_property" },
    { name: "List Ref", value: "list_ref" },
    { name: "Link To Table", value: "link_to_table" },
    { name: "Order", value: "order" },
    { name: "Required", value: "required" },
  ],
  app_dynamicformentry: [
    { name: "ID", value: "id" },
    // { name: "Created At", value: "created_at" },
    // { name: "Updated At", value: "updated_at" },
    // { name: "Is Deleted", value: "is_deleted" },
    { name: "Form", value: "form" },
    { name: "Data", value: "data" },
    { name: "Status", value: "status" },
    { name: "Analyst", value: "analyst" },
    { name: "Logged By", value: "logged_by" },
    { name: "Comment", value: "comment" },
    { name: "Analyses", value: "analyses" },
  ],
  app_customer: [
    { name: "ID", value: "id" },
    // { name: "Created At", value: "created_at" },
    // { name: "Updated At", value: "updated_at" },
    // { name: "Is Deleted", value: "is_deleted" },
    { name: "Name", value: "name" },
    { name: "Email", value: "email" },
    { name: "Mobile", value: "mobile" },
    { name: "Company Name", value: "company_name" },
    { name: "Country", value: "country" },
    { name: "City", value: "city" },
    { name: "Address", value: "address" },
    { name: "Description", value: "description" },
  ],
  // app_requestform: [
  //   { name: "ID", value: "id" },
  //   // { name: "Created At", value: "created_at" },
  //   // { name: "Updated At", value: "updated_at" },
  //   // { name: "Is Deleted", value: "is_deleted" },
  //   { name: "Request Name", value: "request_name" },
  //   { name: "Version", value: "version" },
  //   { name: "Request Type", value: "request_type" },
  //   { name: "Customer Name", value: "customer_name" },
  //   { name: "Description", value: "description" },
  //   { name: "Sample Form", value: "sample_form" },
  //   { name: "User Groups", value: "user_groups" },
  // ],
  app_requestform: [
    { name: "Request ID", value: "id" },
    { name: "Status", value: "status" },
    { name: "Created At", value: "created_at" },

    { name: "Analyst Name", value: "analyst.name" },
    { name: "Analyst Email", value: "analyst.email" },
    { name: "Analyst Phone", value: "analyst.phone_number" },

    { name: "Logged By Name", value: "logged_by.name" },
    { name: "Logged By Email", value: "logged_by.email" },
    { name: "Logged By Phone", value: "logged_by.phone_number" },

    { name: "Request Name", value: "request_form.request_name" },
    { name: "Request Type", value: "request_form.request_type" },
    { name: "Request Version", value: "request_form.version" },
    { name: "Request Description", value: "request_form.description" },

    { name: "Customer Name", value: "request_form.customer_name.name" },
    { name: "Customer Email", value: "request_form.customer_name.email" },
    { name: "Customer Mobile", value: "request_form.customer_name.mobile" },
    { name: "Customer Company Name", value: "request_form.customer_name.company_name" },
    { name: "Customer Country", value: "request_form.customer_name.country" },
    { name: "Customer City", value: "request_form.customer_name.city" },
    { name: "Customer Address", value: "request_form.customer_name.address" },
    { name: "Customer Description", value: "request_form.customer_name.description" },

    { name: "Analyses", value: "analyses" },

    { name: "Attachments Count", value: "attachments.count" },
    { name: "First Attachment File", value: "attachments.first.file" },

    { name: "Request User Groups", value: "request_form.user_groups.name" },
    { name: "Request Samples", value: "request_form.sample_form.sample_name" }
  ],
  app_requestfield: [
    { name: "ID", value: "id" },
    // { name: "Created At", value: "created_at" },
    // { name: "Updated At", value: "updated_at" },
    // { name: "Is Deleted", value: "is_deleted" },
    { name: "Request Form", value: "request_form" },
    { name: "Field Name", value: "field_name" },
    { name: "Field Property", value: "field_property" },
    { name: "List Ref", value: "list_ref" },
    { name: "Link To Table", value: "link_to_table" },
    { name: "Order", value: "order" },
    { name: "Required", value: "required" },
  ],
  app_dynamicrequestentry: [
    { name: "ID", value: "id" },
    // { name: "Created At", value: "created_at" },
    // { name: "Updated At", value: "updated_at" },
    // { name: "Is Deleted", value: "is_deleted" },
    { name: "Request Form", value: "request_form" },
    { name: "Data", value: "data" },
    { name: "Status", value: "status" },
    { name: "Analyst", value: "analyst" },
    { name: "Logged By", value: "logged_by" },
    { name: "Analyses", value: "analyses" },
  ],
  app_product: [
    { name: "ID", value: "id" },
    // { name: "Created At", value: "created_at" },
    // { name: "Updated At", value: "updated_at" },
    // { name: "Is Deleted", value: "is_deleted" },
    { name: "Name", value: "name" },
    { name: "Version", value: "version" },
    { name: "Description", value: "description" },
    { name: "User Groups", value: "user_groups" },
    { name: "Analyses", value: "analyses" },
  ],
  app_productanalysis: [
    { name: "ID", value: "id" },
    // { name: "Created At", value: "created_at" },
    // { name: "Updated At", value: "updated_at" },
    // { name: "Is Deleted", value: "is_deleted" },
    { name: "Product", value: "product" },
    { name: "Analysis", value: "analysis" },
    { name: "Components", value: "components" },
  ],
};

const ReportTableModal = ({ show, onHide, onConfirm, setFields }) => {
  const [selectedTable, setSelectedTable] = useState("");
  const [selectedFields, setSelectedFields] = useState([]);
  const [selectedFieldsObjects, setSelectedFieldsObjects] = useState([]);
  const [availableFields, setAvailableFields] = useState([]);

  useEffect(() => {
    if (!show) {
      setSelectedTable("");
      setSelectedFields([]);
      setAvailableFields([]);
    }
  }, [show]);

  useEffect(() => {
    if (selectedTable) {
      // Set available fields from local tableFields when a table is selected
      setAvailableFields(tableFields[selectedTable] || []);
      setSelectedFields([]); // Reset selected fields when table changes
    }
  }, [selectedTable]);

  const toggleField = (field) => {
    console.log(field)
    setSelectedFields((prev) => {
      if (prev.includes(field)) return prev.filter((f) => f !== field);
      // if (prev.length >= 12) {
      //   toast.error("Maximum 12 fields allowed to ensure PDF compatibility.");
      //   return prev;
      // }
      return [...prev, field];
    });
    setSelectedFieldsObjects((prev) => {
      const fieldObj = availableFields.find((f) => f.value === field);
      if (prev.find((f) => f.value === field)) {
        return prev.filter((f) => f.value !== field);
      }
      return [...prev, fieldObj];
    });
  };
console.log('selectedFields', selectedFields);
  const singularize = (word) => {
    if (word.endsWith('ies')) {
      return word.slice(0, -3) + 'y';
    } else if (word.endsWith('s')) {
      return word.slice(0, -1);
    }
    return word;
  };
    const toSnakeCase = (str) => {
      if (!str) return "";
      return String(str)
        .replace(/([a-z])([A-Z])/g, "$1_$2") // camelCase -> camel_Case
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_") // non-alphanumerics -> _
        .replace(/^_+|_+$/g, ""); // trim underscores
    };
    
  const generateTableHTML = () => {
    if (selectedFields.length === 0)
      return `<p>No fields selected</p>`;

    // Build mapping of value -> name for quick lookup
    const valueToNameMap = {};
    availableFields.forEach((field) => {
      valueToNameMap[field.value] = field.name;
    });

    // Helper: convert display name to snake_case key


    const colWidth = Math.max(100 / selectedFields.length, 5);

    const headers = selectedFields
      .map((val) => {
        const displayName = valueToNameMap[val] || val;
        return `<th data-gjs-type="text" style="width: ${colWidth}%; word-wrap: break-word; overflow-wrap: break-word; white-space: normal;">${displayName}</th>`;
      })
      .join("");

    const row = `<tr>${selectedFields
      .map((val) => {
        const displayName = valueToNameMap[val] || val;
        const key = toSnakeCase(displayName);
        return `<td data-gjs-type="text" style="word-wrap: break-word; overflow-wrap: break-word; white-space: normal; font-size: 13px;">{{${key}}}</td>`;
      })
      .join("")}</tr>`;

    const rows = row;

    return `
      <table border="1" style="border-collapse: collapse; width: 100%; table-layout: fixed; margin-top: 10px; margin-bottom: 10px;">
        <thead><tr>${headers}</tr></thead>
        <tbody>${rows}</tbody>
      </table>
    `;
  };

  const handleConfirm = () => {
    if (selectedFields.length === 0) {
      toast.error("Please select at least one field.");
      return;
    }
    // setFields(prev => [
    //   ...prev,
    //   ...selectedFieldsObjects.map(field => ({
    //     label: field?.name,
    //     path: field?.value
    //   }))
    // ]);
    const html = generateTableHTML();
    onConfirm && onConfirm(html);
    onHide();
  };

  if (!show) return null;

  return (
    <div
      className="fixed inset-0 bg-gray-800/10 backdrop-blur-sm flex items-center justify-center z-1100"
      onClick={onHide}
    >
      <div
        className="bg-white rounded-lg shadow-lg w-full max-w-[500px] min-w-[320px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center bg_primary p-5 rounded-t-lg">
          <h2 className="text-white text-lg font-semibold">
            Select Table Data
          </h2>
          <RxCross1
            className="text-2xl cursor-pointer text-white"
            onClick={onHide}
          />
        </div>

        <div className="p-5">
          <select
            value={selectedTable}
            onChange={(e) => setSelectedTable(e.target.value)}
            className="border p-2 w-full rounded mb-4"
          >
            <option value="">-- Select Table --</option>
            {linkToOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          {availableFields.length > 0 && (
            <div className="max-h-60 overflow-y-auto border p-3 rounded mb-4">
              <h3 className="text-lg font-semibold mb-2">
                Select Fields
              </h3>
              {selectedFields.length >= 12 && (
                <p className="text-red-500 text-sm mb-2">
                  Maximum 12 fields reached.
                </p>
              )}
              {availableFields.map((field, i) => (
                <Tooltip key={i} title={toSnakeCase(field.name)} arrow>
                  <FormControlLabel
                  key={i}
                    control={
                      <Checkbox
                        checked={selectedFields.includes(field.value)}
                        onChange={() => toggleField(field.value)}
                        disabled={
                          selectedFields.length >= 12 &&
                          !selectedFields.includes(field.value)
                        }
                      />
                    }
                    label={field.name}
                  />
                </Tooltip>
              ))}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button
              disabled={selectedFields.length === 0}
              onClick={handleConfirm}
              className="btn btn_primary"
            >
              Confirm
            </button>
            <button onClick={onHide} className="btn btn_danger">
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReportTableModal;
