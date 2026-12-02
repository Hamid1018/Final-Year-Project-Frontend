import React, { useRef, useEffect, useState } from "react";
import grapesjs from "grapesjs";
import "grapesjs/dist/css/grapes.min.css";
import gjsBlockBasic from "grapesjs-blocks-basic";
import gjsPresetWebpage from "grapesjs-preset-webpage";
import ReportTableModal from "../../components/modals/ReportTableModal";
import SqlQueryModal from "../../components/modals/SqlQueryModal";
import html2pdf from "html2pdf.js";
import pdfMake from "pdfmake/build/pdfmake";
import pdfFonts from "pdfmake/build/vfs_fonts";
import apiClient from "../../api/apiClient";
import { toast } from "react-toastify";
import { extractErrorMessage } from "../../modules/helpers";
import LoadingOverlay from "../../mui/LoadingOverlay";
import SaveTemplateModal from "../../components/modals/SaveTemplateModal";
import { useLocation } from "react-router-dom";
import usePermission from "../../hooks/usePermission";
import { Navigate } from "react-router-dom";
pdfMake.vfs = pdfFonts.vfs;
const tableIconSvg = `
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="100%" height="100%">
    <path fill="currentColor" d="M64 256V160H224v96H64zm0 64H224v96H64V320zm224 96V320H448v96H288zM448 256H288V160H448v96zM64 32C28.7 32 0 60.7 0 96V416c0 35.3 28.7 64 64 64H448c35.3 0 64-28.7 64-64V96c0-35.3-28.7-64-64-64H64z"/>
  </svg>
`;

const ReportBuilder = () => {
  const editorRef = useRef(null);
  const containerRef = useRef(null);
  const location = useLocation();
  const { canView } = usePermission("app_dynamicformentry");
  
  if (!canView) {
    return <Navigate to="/dashboard" replace />;
  }

  const [showTableModal, setShowTableModal] = useState(false);
  const [showSqlModal, setShowSqlModal] = useState(false);
  const [droppedComponent, setDroppedComponent] = useState(null);
  const [showSaveTemplateModal, setShowSaveTemplateModal] = useState(false);
  const [selectedFields, setSelectedFields] = useState([]);
  const [loading, setLoading] = useState(false);
  const [sqlQuery, setSqlQuery] = useState("");
  const [variables, setVariables] = useState([]);
  const variablesBlockIdsRef = useRef(new Set());

  // Init GrapesJS
  useEffect(() => {
    if (containerRef.current) {
      const editor = grapesjs.init({
        container: containerRef.current,
        height: "100vh",
        width: "100%",
        plugins: [gjsBlockBasic, gjsPresetWebpage],
        storageManager: { type: "local", autosave: true, autoload: false },
        canvas: {
          styles: [
            `.gjs-dashed .gjs-selected { padding: 10px; border: 2px solid black; }`,
            `table td, table th { word-wrap: break-word; overflow-wrap: break-word; white-space: normal; padding: 5px; font-size: 10pt; }`,
            `@media print { 
              body { font-size: 10pt; } 
              table { page-break-inside: auto; } 
              tr { page-break-inside: avoid; page-break-after: auto; } 
              @page { size: A4 portrait; margin: 1cm; }
            }`,
          ],
        },
        components: `
          <div style="width: calc(100% - 40px); min-height: 100vh; margin: 20px; padding: 10px; border: 2px solid transparent; text-align: center; padding-bottom: 90px;">
            <h1>Welcome to the Report Builder</h1>
            <p>Drag and drop components from the sidebar to start building your report.</p>
            <div class="placeholder-table" style="margin-top: 20px;">Drop & Select Table Here</div>
          </div>
        `,
        blockManager: {
          blocks: [
            {
              id: "table-block",
              label: "Dynamic Table",
              category: "Basic",
              media: tableIconSvg,
              content: `<div class="placeholder-table">Drop & Select Table</div>`,
            },
          ],
        },
      });

      // --- START: EDITABLE CODE WINDOW LOGIC ---
      const codeViewer = editor.CodeManager.getViewer("CodeMirror").clone();
      codeViewer.set({
        codeName: "htmlmixed",
        readOnly: 0,
        theme: "hopscotch",
        autoBeautify: true,
      });

      editor.Commands.add("open-code-editor", {
        run: (editor, sender) => {
          sender && sender.set("active", 0);
          const container = document.createElement("div");
          const btnEdit = document.createElement("button");
          btnEdit.innerHTML = "Apply Changes";
          btnEdit.className = "gjs-btn-prim";
          btnEdit.style.marginTop = "10px";
          btnEdit.style.width = "100%";

          btnEdit.onclick = () => {
            const newCode = codeViewer.editor.getValue();

            // Clear existing content first
            editor.DomComponents.clear();

            // Import as one raw component (no parsing)
            editor.DomComponents.addComponent({
              tagName: 'div',
              content: newCode,
              // Prevent GrapesJS from trying to split it into child components
              droppable: false,
              editable: false, // but you can still edit via code modal
            });

            editor.Modal.close();
          };

          const txtarea = document.createElement("textarea");
          container.appendChild(txtarea);
          container.appendChild(btnEdit);

          editor.Modal.setTitle("Edit HTML/CSS");
          editor.Modal.setContent(container);
          codeViewer.init(txtarea);
          codeViewer.setContent(editor.getHtml() + `<style>${editor.getCss()}</style>`);
          editor.Modal.open();
          codeViewer.editor.refresh();
        },
      });

      editor.Panels.addButton("options", {
        id: "edit-code",
        className: "fa fa-code",
        command: "open-code-editor",
        attributes: { title: "Edit Code" },
      });
      // --- END: EDITABLE CODE WINDOW LOGIC ---

      const report = location.state?.report;
      if (report) {
              // Clear any default components first
        editor.DomComponents.clear();

        // Add as ONE raw component → GrapesJS won't parse inside
        editor.DomComponents.addComponent({
          tagName: 'div',                       // or 'body' if you prefer
          attributes: {
            'data-raw-jinja': 'true',           // optional marker for CSS/debug
            class: 'raw-report-wrapper',
          },
          content: report.raw_html_content,     // your full <body>...</body><style>...</style>
          // IMPORTANT FLAGS: prevent parsing & UI interaction on children
          droppable: false,
          draggable: false,
          removable: false,
          editable: false,                      // no inline editing → forces code modal use
          // Optional: hide from Layers panel or mark as special
          // selectable: false,
        });
        editor.setStyle(report.css_content);
        setSelectedFields(report.fields);
        setSqlQuery(report.sql_query);
      } else {
        editor.load();
      }
      // editor.setDevice("Tablet");

      // Remove default device buttons
      editor.Panels.removeButton("devices-c", "set-device-desktop");
      editor.Panels.removeButton("devices-c", "set-device-tablet");
      editor.Panels.removeButton("devices-c", "set-device-mobile");

      editor.Panels.removeButton("options", "gjs-open-import-webpage");
      editor.Panels.removeButton("options", "canvas-clear");

      // Remove the default "View Code" button
      editor.Panels.removeButton("options", "export-template");


      // Remove Basic Blocks
      editor.BlockManager.remove("video");
      editor.BlockManager.remove("link-block");
      editor.BlockManager.remove("column3-7");

      // Handle table drop
      editor.on("block:drag:stop", (component, block) => {
        if (block && block.id === "table-block") {
          setDroppedComponent(component);
          setShowTableModal(true);
        }
      });

      editor.on("block:drag:stop", (component) => {
        const currentStyles = component.getStyle() || {};
        component.setStyle({
          ...currentStyles,
          "margin-top": "10px",
          "margin-bottom": "10px",
        });
      });

      // Reset/Delete Button
      editor.Panels.addButton("options", {
        id: "reset-editor",
        className: "fa fa-trash",
        attributes: { title: "Delete Everything" },
        command: () => {
          editor.setComponents(`
            <div style="width: calc(100% - 40px); min-height: 100vh; margin: 20px; padding: 10px; border: 2px solid transparent; text-align: center; padding-bottom: 90px;">
              <h1>Welcome to the Report Builder</h1>
              <p>Drag and drop components from the sidebar to start building your report.</p>
              <div class="placeholder-table" style="margin-top: 20px;">Drop & Select Table Here</div>
            </div>
          `);
        },
      });

      // SQL Modal Button
      editor.Panels.addButton("options", {
        id: "open-sql-editor",
        className: "fa fa-database",
        attributes: { title: "Open SQL Editor" },
        command: () => setShowSqlModal(true),
      });

      editor.Panels.addButton("options", {
        id: "save-html",
        className: "fa fa-floppy-o",
        attributes: { title: "Save PDF" },
        command: async () => {
          setShowSaveTemplateModal(true);
        },
      });

      // console.log(editor.Panels);
      editorRef.current = editor;

      return () => editor.destroy();
    }
  }, []);

  // Extract variables from SQL (removed broad identifier extraction; only keep Python-style params. Moved extraction logic to be triggered manually via modal to avoid auto-overrides)
  const extractVariables = (query) => {
    const vars = new Set();

    if (typeof query === "string" && query.length) {
      // Remove all zero-width characters
      const cleanQuery = query
        .normalize("NFKC")
        .replace(/[\u200B-\u200F\uFEFF]/g, "");

      // Extract only python-style %(variable)s
      const pythonFmtRe = /%\(\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*\)\s*s/g;
      let p;
      while ((p = pythonFmtRe.exec(cleanQuery)) !== null) {
        vars.add(p[1]);
      }
    }

    return Array.from(vars);
  };

  // Sync variables into GrapesJS BlockManager under a "Variables" category
  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    const bm = editor.BlockManager;

    // Remove previous variable blocks
    variablesBlockIdsRef.current.forEach((id) => bm.remove(id));
    variablesBlockIdsRef.current.clear();

    // Add current variable blocks
    variables.forEach((name) => {
      const id = `var-${name}`;
      bm.add(id, {
        label: name,
        category: "Variables",
        media: '<i class="fa fa-tag"></i>',
        content: `<span data-var="${name}" style="display:inline-block">{{${name}}}</span>`,
      });
      variablesBlockIdsRef.current.add(id);
    });
  }, [variables]);

  return (
    <div className="editor-wrapper">
      {loading && <LoadingOverlay />}
      {/* GrapesJS Editor */}
      <div ref={containerRef} id="gjs" />

      <ReportTableModal
        show={showTableModal}
        onHide={() => setShowTableModal(false)}
        setFields={setSelectedFields}
        onConfirm={(html) => {
          if (droppedComponent) {
            droppedComponent.replaceWith(html);
          }
          setShowTableModal(false);
          setDroppedComponent(null);
        }}
      />
      <SqlQueryModal
        show={showSqlModal}
        onHide={() => setShowSqlModal(false)}
        initialQuery={sqlQuery}
        onQueryChange={(q) => setSqlQuery(q)}
        onSaveVariables={(extractedVars) => {
          // Extract properly here on save (you can call extractVariables(sqlQuery) if the modal doesn't already provide extractedVars)
          const vars = extractedVars.length ? extractedVars : extractVariables(sqlQuery);
          setVariables(vars);
          toast.success(`Added ${vars.length} variable(s) to sidebar`);
        }}
      />

      {showSaveTemplateModal && (
        <SaveTemplateModal
          show={showSaveTemplateModal}
          onHide={() => setShowSaveTemplateModal(false)}
          html={editorRef.current ? editorRef.current.getHtml() : ""}
          css={editorRef.current ? editorRef.current.getCss() : ""}
          fields={selectedFields}
          sqlQuery={sqlQuery}
          reportNameAndId={{
            name: location?.state?.report ? location?.state?.report?.name : "",
            Id: location?.state?.report ? location?.state?.report?.id : null,
            description: location?.state?.report
              ? location?.state?.report?.description
              : "",
          }}
        />
      )}
    </div>
  );
};

export default ReportBuilder;