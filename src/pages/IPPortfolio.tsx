import React from "react";

// This page renders all 20 core IP source code files for PDF export.
// Due to TypeScript generic syntax conflicts with TSX, code is loaded
// from a separate data module.
import { IP_FILES } from "@/lib/ipPortfolioData";

const CodeBlock: React.FC<{ file: { path: string; category: string; code: string }; index: number }> = ({ file, index }) => {
  const lines = file.code.split("\n");
  return (
    <div className="code-section" style={{ pageBreakBefore: "always" }}>
      <div style={{ backgroundColor: "#1a1a2e", color: "#e0e0e0", padding: "8px 16px", fontFamily: "monospace", fontSize: "11px", borderBottom: "2px solid #0f3460", display: "flex", justifyContent: "space-between" }}>
        <span style={{ fontWeight: "bold" }}>File {index + 1}: {file.path}</span>
        <span style={{ color: "#94a3b8", fontStyle: "italic" }}>{file.category}</span>
      </div>
      <pre style={{ margin: 0, padding: "8px 0", backgroundColor: "#0d1117", color: "#c9d1d9", fontFamily: "'Courier New', Courier, monospace", fontSize: "9px", lineHeight: "1.4", overflow: "visible", whiteSpace: "pre-wrap", wordBreak: "break-all" }}>
        {lines.map((line, i) => (
          <div key={i} style={{ display: "flex" }}>
            <span style={{ display: "inline-block", width: "40px", textAlign: "right", paddingRight: "12px", color: "#484f58", userSelect: "none", flexShrink: 0 }}>{i + 1}</span>
            <span style={{ flex: 1 }}>{line || " "}</span>
          </div>
        ))}
      </pre>
    </div>
  );
};

const CATEGORIES = [
  "Learning DNA Engine (Core IP)",
  "Drishti OCR & Analysis (Core IP)",
  "Socratic Teaching Protocol (Core IP)",
  "API Licensing Infrastructure",
];

const IPPortfolio: React.FC = () => {
  return (
    <>
      <style>{`
        @media print {
          body { background: white !important; }
          .no-print { display: none !important; }
          .code-section { page-break-inside: avoid; }
          pre { font-size: 8px !important; line-height: 1.3 !important; }
        }
        @page { margin: 1cm; size: A4; }
      `}</style>

      <div style={{ maxWidth: "210mm", margin: "0 auto", fontFamily: "Georgia, 'Times New Roman', serif", color: "#1a1a1a", backgroundColor: "#fff", padding: "20px" }}>
        {/* COVER */}
        <div style={{ textAlign: "center", padding: "80px 20px", pageBreakAfter: "always" }}>
          <h1 style={{ fontSize: "28px", fontWeight: "bold", marginBottom: "8px" }}>VidyaMitra</h1>
          <h2 style={{ fontSize: "18px", fontWeight: "normal", color: "#444", marginBottom: "40px" }}>Proprietary Source Code Portfolio</h2>
          <div style={{ borderTop: "2px solid #333", borderBottom: "2px solid #333", padding: "20px 0", margin: "0 60px" }}>
            <p style={{ fontSize: "14px", marginBottom: "8px" }}><strong>For IP &amp; Copyright Registration</strong></p>
            <p style={{ fontSize: "12px", color: "#666" }}>Generated: March 5, 2026</p>
            <p style={{ fontSize: "12px", color: "#666" }}>Total Files: {IP_FILES.length} | Categories: 4</p>
          </div>
          <p style={{ marginTop: "60px", fontSize: "11px", color: "#888" }}>
            © 2024–2026 VidyaMitra. All rights reserved.<br />
            This document contains proprietary source code.<br />
            Unauthorized reproduction or distribution is prohibited.
          </p>
        </div>

        {/* TABLE OF CONTENTS */}
        <div style={{ pageBreakAfter: "always" }}>
          <h2 style={{ fontSize: "20px", borderBottom: "1px solid #ccc", paddingBottom: "8px" }}>Table of Contents</h2>
          {CATEGORIES.map((cat, ci) => (
            <div key={ci} style={{ marginBottom: "20px" }}>
              <h3 style={{ fontSize: "14px", color: "#333", marginBottom: "6px" }}>Category {ci + 1}: {cat}</h3>
              <ol style={{ fontSize: "11px", fontFamily: "monospace", lineHeight: "1.8", paddingLeft: "20px" }}>
                {IP_FILES.filter(f => f.category === cat).map((f, fi) => (
                  <li key={fi}>{f.path}</li>
                ))}
              </ol>
            </div>
          ))}
        </div>

        {/* CODE SECTIONS */}
        {IP_FILES.map((file, i) => (
          <CodeBlock key={i} file={file} index={i} />
        ))}

        {/* FOOTER */}
        <div style={{ pageBreakBefore: "always", textAlign: "center", padding: "80px 20px" }}>
          <h2 style={{ fontSize: "18px" }}>End of Source Code Portfolio</h2>
          <p style={{ fontSize: "12px", color: "#666", marginTop: "20px" }}>
            This document contains {IP_FILES.length} proprietary source code files<br />
            comprising the core intellectual property of VidyaMitra.
          </p>
          <p style={{ fontSize: "11px", color: "#999", marginTop: "40px" }}>© 2024–2026 VidyaMitra. All rights reserved.</p>
        </div>

        {/* PRINT BUTTON */}
        <div className="no-print" style={{ position: "fixed", bottom: "20px", right: "20px", zIndex: 1000 }}>
          <button
            onClick={() => window.print()}
            style={{ padding: "12px 24px", backgroundColor: "#1a1a2e", color: "white", border: "none", borderRadius: "8px", fontSize: "14px", fontWeight: "bold", cursor: "pointer", boxShadow: "0 4px 12px rgba(0,0,0,0.3)" }}
          >
            🖨️ Print / Save as PDF
          </button>
        </div>
      </div>
    </>
  );
};

export default IPPortfolio;
