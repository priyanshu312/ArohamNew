import React, { useRef, useState } from "react";
import { X, FileSpreadsheet, Upload, AlertTriangle, CheckCircle2, Download, Loader2, Info } from "lucide-react";
import { adminFetch } from "../../services/apiClient";

interface RowIssue { column: string; message: string; }
interface CheckedRow {
  line: number;
  status: "ready" | "error" | "skipped";
  reason?: string;
  errors: RowIssue[];
  warnings: RowIssue[];
  product?: {
    name: string; product: string; option: string; category: string;
    price: number | null; mrp: number | null; photo: string; stock: number; stockFromFile: boolean;
  };
}
interface CheckResult {
  summary: { total: number; ready: number; withErrors: number; skipped: number };
  fileErrors: string[];
  rows: CheckedRow[];
}
interface ImportResult extends CheckResult {
  created: { id: number; name: string; variant_group: string | null; variant_label: string | null }[];
  failed: { line: number; name: string; message: string }[];
}

const TEMPLATE = [
  "product,category,option_type,option,price_inr,mrp_inr,photo_url,size,weight,material,short_desc,description,stock,display_order",
  'Baglamukhi Yantra,Yantra,Material & size,"Silver, 4 inch",2100,2100,https://ishavya.com/images/products/baglamukhi-yantra-silver-4-inch.webp,4 in,,Silver,,,5,20',
  'Baglamukhi Yantra,Yantra,Material & size,"Copper, 4 inch",350,350,https://ishavya.com/images/products/baglamukhi-yantra-copper-4-inch.webp,4 in,,Copper,,,5,20',
  "Rashi Mala,Mala,Bead,Sphatik,600,,https://ishavya.com/images/products/rashi-mala-sphatik.webp,,,Sphatik,For all poojas,,5,60",
].join("\r\n");

export const ImportCsvModal: React.FC<{ isOpen: boolean; onClose: () => void; onImported: () => void }> = ({ isOpen, onClose, onImported }) => {
  const [fileName, setFileName] = useState("");
  const [csv, setCsv] = useState("");
  const [check, setCheck] = useState<CheckResult | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [busy, setBusy] = useState<"" | "checking" | "importing">("");
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const reset = () => { setFileName(""); setCsv(""); setCheck(null); setResult(null); setError(""); setBusy(""); };
  const closeAll = () => { reset(); onClose(); };

  const handleFile = async (file?: File) => {
    if (!file) return;
    if (!/\.csv$/i.test(file.name) && file.type !== "text/csv") {
      setError("That is not a CSV file. Save your sheet as CSV and try again.");
      return;
    }
    setError(""); setResult(null); setCheck(null); setFileName(file.name);
    const text = await file.text();
    setCsv(text);
    setBusy("checking");
    try {
      const res = await adminFetch("/products/import/check", { method: "POST", body: JSON.stringify({ csv: text }) });
      setCheck(res);
    } catch (err: any) {
      setError(err.message || "The file could not be read.");
    } finally {
      setBusy("");
    }
  };

  const runImport = async () => {
    setBusy("importing"); setError("");
    try {
      const res = await adminFetch("/products/import", { method: "POST", body: JSON.stringify({ csv }) });
      setResult(res);
      onImported();
    } catch (err: any) {
      setError(err.message || "The import failed.");
    } finally {
      setBusy("");
    }
  };

  const downloadTemplate = () => {
    const url = URL.createObjectURL(new Blob([TEMPLATE], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "ishavya-products-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const problemRows = (check?.rows || []).filter(r => r.status === "error");
  const readyRows = (check?.rows || []).filter(r => r.status === "ready");
  const warnedRows = (check?.rows || []).filter(r => r.status === "ready" && r.warnings.length);

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-4xl max-h-[90vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <FileSpreadsheet size={18} className="text-[#5B1F24]" />
            <h3 className="text-sm font-bold text-[#5B1F24]" style={{ fontFamily: "Cinzel, serif" }}>Import products from a CSV</h3>
          </div>
          <button onClick={closeAll} className="p-1.5 rounded-lg hover:bg-gray-100" title="Close"><X size={16} /></button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {/* Step 1: the file */}
          {!result && (
            <div className="rounded-2xl border border-dashed border-[#5B1F24]/25 bg-[#FAF7F2] p-5 text-center">
              <input ref={fileInputRef} type="file" accept=".csv,text/csv" className="hidden" onChange={e => handleFile(e.target.files?.[0])} />
              <Upload size={22} className="mx-auto text-[#5B1F24] mb-2" />
              <p className="text-xs font-semibold text-gray-700">{fileName || "Choose a CSV of products"}</p>
              <p className="text-[11px] text-gray-500 mt-1">
                One row per option. Rows sharing a product name become one listing with a picker.
              </p>
              <div className="flex items-center justify-center gap-2 mt-3">
                <button onClick={() => fileInputRef.current?.click()} className="px-3.5 py-2 rounded-xl bg-[#5B1F24] hover:bg-[#7A2A30] text-white text-xs font-bold">
                  {fileName ? "Choose another file" : "Choose file"}
                </button>
                <button onClick={downloadTemplate} className="px-3.5 py-2 rounded-xl border border-gray-200 bg-white text-xs font-bold text-gray-700 flex items-center gap-1.5">
                  <Download size={13} /> Template
                </button>
              </div>
              <p className="text-[11px] text-gray-500 mt-3">
                Needs <b>product</b>, <b>category</b>, <b>price_inr</b> and <b>photo_url</b>. Optional: option, option_type, mrp_inr, size, weight, material, short_desc, description, stock, display_order.
              </p>
            </div>
          )}

          {busy === "checking" && (
            <p className="text-xs font-semibold text-gray-600 flex items-center gap-2"><Loader2 size={14} className="animate-spin" /> Checking every row…</p>
          )}

          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs font-semibold text-red-700 flex items-start gap-2">
              <AlertTriangle size={14} className="mt-0.5 shrink-0" /> <span>{error}</span>
            </div>
          )}

          {check && check.fileErrors.length > 0 && (
            <div className="rounded-xl bg-red-50 border border-red-200 p-3 space-y-1">
              {check.fileErrors.map((f, i) => <p key={i} className="text-xs font-semibold text-red-700">{f}</p>)}
            </div>
          )}

          {/* Step 2: what the file would do */}
          {check && !result && check.fileErrors.length === 0 && (
            <>
              <div className="grid grid-cols-3 gap-3">
                <Stat label="Ready to import" value={check.summary.ready} tone="good" />
                <Stat label="Rows with problems" value={check.summary.withErrors} tone={check.summary.withErrors ? "bad" : "plain"} />
                <Stat label="Rows skipped" value={check.summary.skipped} tone="plain" />
              </div>

              {problemRows.length > 0 && (
                <div className="rounded-2xl border border-red-200 overflow-hidden">
                  <div className="px-4 py-2.5 bg-red-50 text-xs font-bold text-red-800 flex items-center gap-2">
                    <AlertTriangle size={14} /> {problemRows.length} row(s) will be skipped — fix these and upload again
                  </div>
                  <div className="max-h-56 overflow-y-auto divide-y divide-gray-100">
                    {problemRows.map(r => (
                      <div key={r.line} className="px-4 py-2.5">
                        <p className="text-[11px] font-bold text-gray-700">
                          Line {r.line}{r.product?.name ? ` · ${r.product.name}` : ""}
                        </p>
                        {r.errors.map((e, i) => (
                          <p key={i} className="text-[11px] text-red-700 mt-0.5">
                            <span className="font-semibold">{e.column}</span>: {e.message}
                          </p>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {warnedRows.length > 0 && (
                <div className="rounded-2xl border border-amber-200 overflow-hidden">
                  <div className="px-4 py-2.5 bg-amber-50 text-xs font-bold text-amber-800 flex items-center gap-2">
                    <Info size={14} /> {warnedRows.length} row(s) will import, but check these
                  </div>
                  <div className="max-h-32 overflow-y-auto divide-y divide-gray-100">
                    {warnedRows.map(r => (
                      <div key={r.line} className="px-4 py-2">
                        <p className="text-[11px] text-amber-800">
                          <span className="font-bold">Line {r.line}</span> · {r.warnings.map(w => w.message).join(" ")}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {readyRows.length > 0 && (
                <div className="rounded-2xl border border-gray-200 overflow-hidden">
                  <div className="px-4 py-2.5 bg-emerald-50 text-xs font-bold text-emerald-800 flex items-center gap-2">
                    <CheckCircle2 size={14} /> {readyRows.length} product(s) ready
                  </div>
                  <div className="max-h-60 overflow-y-auto divide-y divide-gray-100">
                    {readyRows.map(r => (
                      <div key={r.line} className="px-4 py-2 flex items-center gap-3">
                        <img src={r.product?.photo} alt="" className="w-9 h-9 rounded-lg object-cover bg-gray-100 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-bold text-gray-800 truncate">{r.product?.name}</p>
                          <p className="text-[10px] text-gray-500 truncate">
                            {r.product?.category}
                            {r.product?.option ? ` · option: ${r.product.option}` : ""}
                            {!r.product?.stockFromFile ? " · stock 5 (default)" : ` · stock ${r.product?.stock}`}
                          </p>
                        </div>
                        <span className="text-[11px] font-bold text-[#5B1F24] shrink-0">₹{(r.product?.price ?? 0).toLocaleString("en-IN")}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {/* Step 3: what happened */}
          {result && (
            <div className="space-y-3">
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4">
                <p className="text-sm font-bold text-emerald-800 flex items-center gap-2">
                  <CheckCircle2 size={16} /> {result.created.length} product(s) imported
                </p>
                <p className="text-[11px] text-emerald-700 mt-1">
                  They are switched off, so nobody sees them on the shop until you turn them on.
                </p>
              </div>
              {result.failed.length > 0 && (
                <div className="rounded-xl bg-red-50 border border-red-200 p-3 space-y-1">
                  <p className="text-xs font-bold text-red-800">{result.failed.length} row(s) could not be saved</p>
                  {result.failed.map((f, i) => (
                    <p key={i} className="text-[11px] text-red-700">Line {f.line} · {f.name}: {f.message}</p>
                  ))}
                </div>
              )}
              {result.summary.withErrors > 0 && (
                <p className="text-[11px] text-gray-600">
                  {result.summary.withErrors} row(s) were skipped because of the problems listed before the import.
                </p>
              )}
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-gray-100 flex items-center justify-between gap-3">
          <p className="text-[11px] text-gray-500">
            {result ? "" : "Imported products arrive switched off and with no rating, so nothing false shows on the shop."}
          </p>
          <div className="flex items-center gap-2">
            <button onClick={closeAll} className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-bold text-gray-700">
              {result ? "Done" : "Cancel"}
            </button>
            {!result && (
              <button
                onClick={runImport}
                disabled={!check || check.summary.ready === 0 || busy !== ""}
                className="px-4 py-2 rounded-xl bg-[#5B1F24] hover:bg-[#7A2A30] disabled:opacity-40 text-white text-xs font-bold flex items-center gap-2"
              >
                {busy === "importing" ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                {check ? `Import ${check.summary.ready} product(s)` : "Import"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const Stat: React.FC<{ label: string; value: number; tone: "good" | "bad" | "plain" }> = ({ label, value, tone }) => (
  <div className={`rounded-2xl p-3 border ${tone === "good" ? "bg-emerald-50 border-emerald-200" : tone === "bad" ? "bg-red-50 border-red-200" : "bg-gray-50 border-gray-200"}`}>
    <p className={`text-lg font-bold ${tone === "good" ? "text-emerald-800" : tone === "bad" ? "text-red-800" : "text-gray-700"}`}>{value}</p>
    <p className="text-[11px] font-semibold text-gray-600">{label}</p>
  </div>
);
