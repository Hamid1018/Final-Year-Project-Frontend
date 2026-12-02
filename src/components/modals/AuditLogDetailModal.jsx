import React from "react";
import { RxCross1 } from "react-icons/rx";
import { formatDate } from "../../modules/helpers";

const renderVal = (val) => {
  if (val === null || val === undefined || val === "") return "-";
  if (typeof val === "boolean") return val ? "Yes" : "No";
  return String(val);
};

const FieldRow = ({ label, value }) => (
  <div className="flex items-center gap-3 mb-2">
    <div className="font-semibold">{label}:</div>
    <div className="text-sm break-words">{renderVal(value)}</div>
  </div>
);

const AuditLogDetailModal = ({ show, onHide, log }) => {
  if (!show) return null;

  const { id, user_name, created_at, model_name, object_id, action, description, changes } = log || {};
  const oldData = changes?.old || null;
  const newData = changes?.new || null;

  return (
    <div
      className="fixed inset-0 bg-gray-800/10 backdrop-blur-sm flex items-center justify-center z-1100"
      onClick={onHide}
    >
      <div
        className="bg-white rounded-lg shadow-lg w-full max-w-[800px] min-w-[320px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center bg_primary p-5 rounded-t-lg">
          <h2 className="text-white text-lg font-semibold">Audit Log Details</h2>
          <RxCross1 className="text-2xl cursor-pointer text-white" onClick={onHide} />
        </div>

        <div className="p-5 flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <div><span className="font-semibold">ID:</span> {id}</div>
              <div><span className="font-semibold">User:</span> {user_name}</div>
              <div><span className="font-semibold">Date:</span> {created_at}</div>
            </div>
            <div>
              <div><span className="font-semibold">Model:</span> {model_name}</div>
              <div><span className="font-semibold">Object ID:</span> {object_id}</div>
              <div><span className="font-semibold">Action:</span> {action}</div>
            </div>
          </div>
          {description && (
            <div className="text-sm"><span className="font-semibold">Description:</span> {description}</div>
          )}

          <div className="grid grid-cols-2 gap-6 mt-2">
            <div>
              <h3 className="font-semibold mb-2">Old</h3>
              {!oldData ? (
                <div className="text-sm text-gray-500">No data</div>
              ) : (
                <div className="border rounded p-3 bg-gray-50 max-h-80 overflow-auto">
                  <FieldRow label="Id" value={oldData.id} />
                  <FieldRow label="Created At" value={formatDate(oldData.created_at, "MMM DD, YYYY HH:MM")} />
                  <FieldRow label="Updated At" value={formatDate(oldData.updated_at, "MMM DD, YYYY HH:MM")} />
                  <FieldRow label="Is Deleted" value={oldData.is_deleted} />
                  <FieldRow label="Name" value={oldData.name} />
                  <FieldRow label="Version" value={oldData.version} />
                  <FieldRow label="Description" value={oldData.description} />
                </div>
              )}
            </div>
            <div>
              <h3 className="font-semibold mb-2">New</h3>
              {!newData ? (
                <div className="text-sm text-gray-500">No data</div>
              ) : (
                <div className="border rounded p-3 bg-gray-50 max-h-80 overflow-auto">
                  <FieldRow label="Id" value={newData.id} />
                  <FieldRow label="Created At" value={formatDate(newData.created_at, "MMM DD, YYYY HH:MM")} />
                  <FieldRow label="Updated At" value={formatDate(newData.updated_at, "MMM DD, YYYY HH:MM")} />
                  <FieldRow label="Is Deleted" value={newData.is_deleted} />
                  <FieldRow label="Name" value={newData.name} />
                  <FieldRow label="Version" value={newData.version} />
                  <FieldRow label="Description" value={newData.description} />
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2 mt-4">
            <button onClick={onHide} className="btn btn_primary">Close</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuditLogDetailModal;
