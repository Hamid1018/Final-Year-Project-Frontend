import IngestionLogsPage from "./pages/IngestionLogsPage";
import { useEffect, useState } from "react";



import "./App.css";
import { Routes, Route } from "react-router-dom";
import Login from "./pages/Login";
import AdminLayout from "./layout/AdminLayout";
import Dashboard from "./pages/developer/Dashboard";
import ManageSamples from "./pages/developer/ManageSamples";
import ManageRequests from "./pages/developer/ManageRequests";
import ManageUsers from "./pages/developer/ManageUsers";
import SampleLog from "./pages/developer/SampleLog";
import RequestLog from "./pages/developer/RequestLog";
import Reports from "./pages/developer/Reports";
import Customers from "./pages/developer/Customers";
import Setup from "./pages/developer/Setup";
import System from "./pages/developer/System";
import Investigations from "./pages/developer/Investigations";
import Preparations from "./pages/developer/Preparations";
import Resources from "./pages/developer/Resources";
import PreparationModal from "./components/modals/PreparationModal";
import Inspections from "./pages/developer/Inspections";
import InspectionDetails from "./pages/developer/InspectionDetails";
import InspectionModal from "./components/modals/InspectionModal";
import InstrumentIntegrations from "./components/setup/InstrumentIntegrations";
import HelpCenter from "./pages/developer/HelpCenter";
import AccountSettings from "./pages/developer/AccountSettings";
import SampleDetails from "./pages/developer/SampleDetails";
import RequestDetails from "./pages/developer/RequestDetails";
import EditManageSample from "./pages/developer/EditManageSample";
import EditManageRequest from "./pages/developer/EditManageRequest";
import SetupModalPage from "./pages/developer/forms/SetupModalPage";
import ResourceModalPage from "./pages/developer/forms/ResourceModalPage";
import SystemModalPage from "./pages/developer/forms/SystemModalPage";
import AnalysisModal from "./components/modals/AnalysisModal";
import FunctionsModal from "./components/modals/FunctionsModal";
import InstrumentsModal from "./components/modals/InstrumentsModal";
import InventoriesModal from "./components/modals/InventoriesModal";
import ListsModal from "./components/modals/ListsModal";
import ProductsModal from "./components/modals/ProductsModal";
import SampleFormsModal from "./components/modals/SampleFormsModal";
import RequestFormsModal from "./components/modals/RequestFormsModal";
import TestMethodsModal from "./components/modals/TestMethodsModal";
import UnitsModal from "./components/modals/UnitsModal";
import InstrumentIntegrationModal from "./components/modals/InstrumentIntegrationModal";
import TrainingsModal from "./components/modals/TrainingsModal";
import TrainingViewModal from "./components/modals/TrainingViewModal";
import CustomersModal from "./components/modals/CustomersModal";
import ManageUsersModal from "./components/modals/ManageUsersModal";
import UserGroupsModal from "./components/modals/UserGroupsModal";
import UserRolesModal from "./components/modals/UserRolesModal";
import EntityModalPage from "./pages/developer/forms/EntityModalPage";
import { toast } from "react-toastify";
import ReportBuilder from "./pages/developer/ReportBuilder";

import CertificateUploadPage from "./pages/CertificateUploadPage";
import FileIngestionPage from "./pages/FileIngestionPage";



import OracleApi from "./pages/developer/OracleApi";
import CapaAssistant from "./pages/developer/CapaAssistant";
function App() {
  useEffect(() => {
    if (localStorage.getItem("sessionExpired") === "true") {
      toast.error("Session expired, please login again");
      localStorage.removeItem("sessionExpired"); // Clear it after showing
    }
  }, []);
  return (
    <Routes>
      <Route path="/" element={<Login />} />
      <Route element={<AdminLayout />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/capa-assistant" element={<CapaAssistant />} />
        <Route path="/manage-samples" element={<ManageSamples />} />
        <Route path="/manage-samples/edit/:id" element={<EditManageSample />} />
        <Route path="/sample-details/:id" element={<SampleDetails />} />
        <Route path="/manage-requests/edit/:id" element={<EditManageRequest />} />
        <Route path="/manage-requests" element={<ManageRequests />} />
        <Route path="/request-details/:id" element={<RequestDetails />} />
        <Route path="/sample-log" element={<SampleLog />} />
        <Route path="/oracle-api" element={<OracleApi />} />
        <Route path="/request-log" element={<RequestLog />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/report-builder" element={<ReportBuilder />} />
        <Route path="/report-builder/view" element={<ReportBuilder />} />
        <Route path="/manage-users" element={<ManageUsers />} />
        <Route path="/customers" element={<Customers />} />

        <Route path="/setup/:tab" element={<Setup />} />


        <Route path="/ai/certificates/upload" element={<CertificateUploadPage />} />
        <Route path="/setup/:tab" element={<Setup />} />


        {/* Setup section pages: reuse modal components rendered as full pages */}
        <Route path="/setup/analysis/new" element={<SetupModalPage ModalComponent={AnalysisModal} resource="analyses" tabIndex={0} />} />
        <Route path="/setup/analysis/:id/edit" element={<SetupModalPage ModalComponent={AnalysisModal} resource="analyses" tabIndex={0} />} />

        <Route path="/setup/functions/new" element={<SetupModalPage ModalComponent={FunctionsModal} resource="functions" tabIndex={1} />} />
        <Route path="/setup/functions/:id/edit" element={<SetupModalPage ModalComponent={FunctionsModal} resource="functions" tabIndex={1} />} />

        <Route path="/resources/instruments/new" element={<ResourceModalPage ModalComponent={InstrumentsModal} resource="instruments" tabIndex={0} />} />
        <Route path="/resources/instruments/:id/edit" element={<ResourceModalPage ModalComponent={InstrumentsModal} resource="instruments" tabIndex={0} />} />

        <Route path="/resources/inventories/new" element={<ResourceModalPage ModalComponent={InventoriesModal} resource="inventory" tabIndex={1} />} />
        <Route path="/resources/inventories/:id/edit" element={<ResourceModalPage ModalComponent={InventoriesModal} resource="inventory" tabIndex={1} />} />

        <Route path="/setup/lists/new" element={<SetupModalPage ModalComponent={ListsModal} resource="lists" tabIndex={2} />} />
        <Route path="/setup/lists/:id/edit" element={<SetupModalPage ModalComponent={ListsModal} resource="lists" tabIndex={2} />} />

        <Route path="/setup/products/new" element={<SetupModalPage ModalComponent={ProductsModal} resource="products" tabIndex={3} />} />
        <Route path="/setup/products/:id/edit" element={<SetupModalPage ModalComponent={ProductsModal} resource="products" tabIndex={3} />} />

        <Route path="/setup/sample-forms/new" element={<SetupModalPage ModalComponent={SampleFormsModal} resource="sample-forms" tabIndex={4} />} />
        <Route path="/setup/sample-forms/:id/edit" element={<SetupModalPage ModalComponent={SampleFormsModal} resource="sample-forms" tabIndex={4} />} />

        {/* <Route path="/setup/request-forms/new" element={<SetupModalPage ModalComponent={RequestFormsModal} resource="request-forms" tabIndex={5} />} />
        <Route path="/setup/request-forms/:id/edit" element={<SetupModalPage ModalComponent={RequestFormsModal} resource="request-forms" tabIndex={5} />} /> */}

        <Route path="/setup/test-methods/new" element={<SetupModalPage ModalComponent={TestMethodsModal} resource="test-methods" tabIndex={5} />} />
        <Route path="/setup/test-methods/:id/edit" element={<SetupModalPage ModalComponent={TestMethodsModal} resource="test-methods" tabIndex={5} />} />

        <Route path="/setup/units/new" element={<SetupModalPage ModalComponent={UnitsModal} resource="units" tabIndex={6} />} />
        <Route path="/setup/units/:id/edit" element={<SetupModalPage ModalComponent={UnitsModal} resource="units" tabIndex={6} />} />

        <Route path="/instrument-integration" element={<InstrumentIntegrations />} />
        <Route path="/instrument-integration/new" element={<InstrumentIntegrationModal/>}/>
        <Route path="/instrument-integration/:id/edit" element={<InstrumentIntegrationModal/>} />

        <Route path="/resources/trainings/new" element={<ResourceModalPage ModalComponent={TrainingsModal} resource="trainings" tabIndex={2} />} />
        <Route path="/resources/trainings/:id/edit" element={<ResourceModalPage ModalComponent={TrainingsModal} resource="trainings" tabIndex={2} />} />
        <Route path="/resources/trainings/:id/view" element={<ResourceModalPage ModalComponent={TrainingViewModal} resource="trainings" tabIndex={2} />} />

        {/* Customers pages */}
        <Route path="/customers/new" element={<EntityModalPage ModalComponent={CustomersModal} resource="customer" backPath="/customers" />} />
        <Route path="/customers/:id/edit" element={<EntityModalPage ModalComponent={CustomersModal} resource="customer" backPath="/customers" />} />

        {/* Manage Users pages: reuse modal component rendered as full page */}
        <Route path="/manage-users/new" element={<EntityModalPage ModalComponent={ManageUsersModal} resource="users" backPath="/manage-users" />} />
        <Route path="/manage-users/:id/edit" element={<EntityModalPage ModalComponent={ManageUsersModal} resource="users" backPath="/manage-users" />} />

        <Route path="/system/:tab?" element={<System />} />
        {/* System section pages */}
        <Route path="/system/user-groups/new" element={<SystemModalPage ModalComponent={UserGroupsModal} resource="user-groups" tabIndex={1} />} />
        <Route path="/system/user-groups/:id/edit" element={<SystemModalPage ModalComponent={UserGroupsModal} resource="user-groups" tabIndex={1} />} />

        <Route path="/system/user-roles/new" element={<SystemModalPage ModalComponent={UserRolesModal} resource="roles" tabIndex={2} />} />
        <Route path="/system/user-roles/:id/edit" element={<SystemModalPage ModalComponent={UserRolesModal} resource="roles" tabIndex={2} />} />

        <Route path="/system/users/new" element={<SystemModalPage ModalComponent={ManageUsersModal} resource="users" tabIndex={3} />} />
        <Route path="/system/users/:id/edit" element={<SystemModalPage ModalComponent={ManageUsersModal} resource="users" tabIndex={3} />} />

        <Route path="/resources" element={<Resources />} />
        <Route path="/resources/:tab" element={<Resources />} />
        <Route path="/preparations/new" element={<EntityModalPage ModalComponent={PreparationModal} resource="nicotine-assay" backPath="/resources/3" />} />
        <Route path="/preparations/:id/edit" element={<EntityModalPage ModalComponent={PreparationModal} resource="nicotine-assay" backPath="/resources/3" />} />
        <Route path="/inspections" element={<Inspections />} />
        <Route path="/inspections/:id" element={<InspectionDetails />} />
        <Route path="/inspections/new" element={<EntityModalPage ModalComponent={InspectionModal} resource="inspections" backPath="/inspections" />} />
        <Route path="/inspections/:id/edit" element={<EntityModalPage ModalComponent={InspectionModal} resource="inspections" backPath="/inspections" />} />
        <Route path="/help-center" element={<HelpCenter />} />
        <Route path="/account-settings" element={<AccountSettings />} />
        <Route path="/file-ingestion" element={<FileIngestionPage />} />
      </Route>
    </Routes>
  );
}

export default App;
