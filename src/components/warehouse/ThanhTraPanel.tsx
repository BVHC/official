import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  LocateFixed,
  Search,
  ShieldCheck,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import type { Vehicle } from "@/lib/warehouse/types";
import type { KIState } from "@/lib/warehouse/useKIState";

type InspectionResult = "KHOP" | "KHONG_KHOP";

interface InspectionRecord {
  vin: string;
  modelName: string;
  colorName: string;
  location: string;
  phieuNo: string | null;
  result: InspectionResult | null;
  note: string;
  checkedAt: string;
}

interface Props {
  kiState: KIState;
  vehiclesByVin: Map<string, Vehicle>;
  onLocateVin: (vin: string) => void;
  onOpenPhieu: (phieuNo: string) => void;
  onClose: () => void;
}

export function ThanhTraPanel({
  kiState,
  vehiclesByVin,
  onLocateVin,
  onOpenPhieu,
  onClose,
}: Props) {
  const [searchVin, setSearchVin] = useState("");
  const [records, setRecords] = useState<InspectionRecord[]>([]);
  const [activeView, setActiveView] = useState<"search" | "summary">("search");

  const normalizedVin = searchVin.trim().toUpperCase();
  const foundVehicle = normalizedVin
    ? (vehiclesByVin.get(normalizedVin) ?? null)
    : null;

  // Find which phieu(s) this VIN belongs to
  const matchingPhieu = normalizedVin
    ? kiState.phieuList.filter((p) =>
        p.frameRecords.some((fr) => fr.vin === normalizedVin),
      )
    : [];

  const alreadyAdded = normalizedVin
    ? records.some((r) => r.vin === normalizedVin)
    : false;

  const addRecord = () => {
    if (!normalizedVin || alreadyAdded) return;
    const firstPhieu = matchingPhieu.length > 0 ? matchingPhieu[0].phieuNo : null;
    setRecords((prev) => [
      ...prev,
      {
        vin: normalizedVin,
        modelName: foundVehicle?.modelName ?? "Không xác định",
        colorName: foundVehicle?.colorName ?? "—",
        location: foundVehicle?.zoneId
          ? `${foundVehicle.zoneId}/${foundVehicle.laneId?.split("-").pop() ?? ""}`
          : locationByStatus(foundVehicle?.status ?? ""),
        phieuNo: firstPhieu,
        result: null,
        note: "",
        checkedAt: new Date().toLocaleString("vi-VN"),
      },
    ]);
    setSearchVin("");
  };

  const updateResult = (vin: string, result: InspectionResult) => {
    setRecords((prev) =>
      prev.map((r) => (r.vin === vin ? { ...r, result } : r)),
    );
  };

  const updateNote = (vin: string, note: string) => {
    setRecords((prev) =>
      prev.map((r) => (r.vin === vin ? { ...r, note } : r)),
    );
  };

  const removeRecord = (vin: string) => {
    setRecords((prev) => prev.filter((r) => r.vin !== vin));
  };

  // Summary grouped by MTOC phieu
  const summaryByMtoc = () => {
    const grouped = new Map<string, InspectionRecord[]>();
    records.forEach((r) => {
      const key = r.phieuNo ?? "KHÔNG_XÁC_ĐỊNH";
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key)!.push(r);
    });
    return grouped;
  };

  const totalKhop = records.filter((r) => r.result === "KHOP").length;
  const totalKhongKhop = records.filter((r) => r.result === "KHONG_KHOP").length;
  const totalChua = records.filter((r) => r.result === null).length;

  return (
    <div className="fixed inset-0 z-40">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <aside className="absolute right-0 top-0 flex h-full w-full max-w-[860px] flex-col bg-card shadow-2xl">
        <header className="border-b p-4">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-100 text-orange-700">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-foreground">
                  Thanh tra kiểm tra VIN
                </h2>
                <p className="text-xs text-muted-foreground">
                  Tra cứu VIN trên toàn layout · Ghi nhận kết quả khớp/không khớp
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md p-1.5 hover:bg-muted"
              aria-label="Đóng"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Stats bar */}
          <div className="mt-3 grid grid-cols-4 gap-2">
            <MiniStat label="Đã kiểm" value={records.length} tone="text-foreground" />
            <MiniStat label="Khớp" value={totalKhop} tone="text-emerald-700" />
            <MiniStat label="Không khớp" value={totalKhongKhop} tone="text-red-600" />
            <MiniStat label="Chưa đánh dấu" value={totalChua} tone="text-amber-600" />
          </div>

          {/* Tab switch */}
          <div className="mt-3 flex gap-1 border-b">
            <TabBtn active={activeView === "search"} onClick={() => setActiveView("search")}>
              Tra cứu VIN
            </TabBtn>
            <TabBtn active={activeView === "summary"} onClick={() => setActiveView("summary")}>
              Tổng hợp kết quả ({records.length})
            </TabBtn>
          </div>
        </header>

        <div className="flex-1 overflow-auto p-4">
          {activeView === "search" ? (
            <SearchView
              searchVin={searchVin}
              onSearchChange={setSearchVin}
              normalizedVin={normalizedVin}
              foundVehicle={foundVehicle}
              matchingPhieu={matchingPhieu}
              alreadyAdded={alreadyAdded}
              onAdd={addRecord}
              onLocate={(vin) => {
                onClose();
                onLocateVin(vin);
              }}
              onOpenPhieu={(no) => {
                onClose();
                onOpenPhieu(no);
              }}
            />
          ) : (
            <SummaryView
              records={records}
              summaryByMtoc={summaryByMtoc()}
              onUpdateResult={updateResult}
              onUpdateNote={updateNote}
              onRemove={removeRecord}
              onLocate={(vin) => {
                onClose();
                onLocateVin(vin);
              }}
              onOpenPhieu={(no) => {
                onClose();
                onOpenPhieu(no);
              }}
            />
          )}
        </div>
      </aside>
    </div>
  );
}

/* ─── Search View ─── */
function SearchView({
  searchVin,
  onSearchChange,
  normalizedVin,
  foundVehicle,
  matchingPhieu,
  alreadyAdded,
  onAdd,
  onLocate,
  onOpenPhieu,
}: {
  searchVin: string;
  onSearchChange: (v: string) => void;
  normalizedVin: string;
  foundVehicle: Vehicle | null;
  matchingPhieu: { phieuNo: string; modelName: string; colorName: string; systemQty: number; status: string }[];
  alreadyAdded: boolean;
  onAdd: () => void;
  onLocate: (vin: string) => void;
  onOpenPhieu: (no: string) => void;
}) {
  return (
    <div className="space-y-4">
      {/* Search input */}
      <div className="rounded-xl border bg-muted/30 p-4">
        <h4 className="mb-2 text-sm font-semibold text-foreground">
          Nhập số VIN thanh tra nhìn thấy ngoài hiện trường
        </h4>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={searchVin}
              onChange={(e) => onSearchChange(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && onAdd()}
              placeholder="Nhập số VIN (ví dụ: RLHPC0050123)..."
              className="w-full rounded-md border bg-white py-2.5 pl-10 pr-3 text-sm outline-none transition-colors focus:border-primary"
            />
          </div>
          <button
            type="button"
            onClick={onAdd}
            disabled={!normalizedVin || alreadyAdded}
            className="rounded-md bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            Thêm vào DS
          </button>
        </div>
        {alreadyAdded && (
          <p className="mt-1.5 text-xs text-amber-600">VIN này đã có trong danh sách thanh tra.</p>
        )}
      </div>

      {/* Results */}
      {normalizedVin && (
        <>
          {/* Vehicle info card */}
          <div
            className={`rounded-xl border p-4 ${
              foundVehicle
                ? "border-emerald-200 bg-emerald-50/30"
                : "border-red-200 bg-red-50/30"
            }`}
          >
            <h4 className="mb-3 text-sm font-semibold text-foreground">
              Kết quả tra cứu VIN:{" "}
              <span className="font-mono">{normalizedVin}</span>
            </h4>

            {foundVehicle ? (
              <div className="space-y-2 text-sm">
                <InfoRow label="Trạng thái hệ thống" value="Tồn tại" tone="text-emerald-700" />
                <InfoRow label="Model" value={`${foundVehicle.modelName} (${foundVehicle.modelCode})`} />
                <InfoRow label="Màu" value={`${foundVehicle.colorCode} - ${foundVehicle.colorName}`} />
                <InfoRow label="Trạng thái xe" value={statusLabel(foundVehicle.status)} />
                <InfoRow
                  label="Vị trí hiện tại"
                  value={
                    foundVehicle.zoneId
                      ? `${foundVehicle.zoneId}/${foundVehicle.laneId?.split("-").pop() ?? ""}`
                      : locationByStatus(foundVehicle.status)
                  }
                />
                <InfoRow label="Nhập kho" value={foundVehicle.arrivedAt} />
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => onLocate(foundVehicle.vin)}
                    className="flex items-center gap-1.5 rounded-md bg-red-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-red-700"
                  >
                    <LocateFixed className="h-3.5 w-3.5" />
                    Định vị trên map (highlight đỏ)
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-sm font-semibold text-red-700">
                Không tìm thấy VIN này trên hệ thống
              </div>
            )}
          </div>

          {/* Matching phieu */}
          {foundVehicle && (
            <div className="rounded-xl border p-4">
              <h4 className="mb-2 text-sm font-semibold text-foreground">
                Phiếu MTOC chứa VIN này
              </h4>
              {matchingPhieu.length > 0 ? (
                <div className="space-y-2">
                  {matchingPhieu.map((p) => (
                    <button
                      key={p.phieuNo}
                      type="button"
                      onClick={() => onOpenPhieu(p.phieuNo)}
                      className="flex w-full items-center justify-between gap-3 rounded-lg border bg-background px-4 py-3 text-left transition-all hover:border-primary hover:shadow-sm"
                    >
                      <div>
                        <div className="text-sm font-semibold text-foreground">{p.phieuNo}</div>
                        <div className="mt-0.5 text-xs text-muted-foreground">
                          {p.modelName} - {p.colorName} · {p.systemQty} xe
                        </div>
                      </div>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                          p.status === "DA_CHOT"
                            ? "bg-emerald-100 text-emerald-700"
                            : p.status === "DANG_KIEM_TRA"
                              ? "bg-amber-100 text-amber-700"
                              : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {p.status === "DA_CHOT"
                          ? "Đã chốt"
                          : p.status === "DANG_KIEM_TRA"
                            ? "Đang kiểm tra"
                            : "Chờ kiểm tra"}
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="rounded-lg bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                  Không tìm thấy phiếu MTOC nào chứa VIN này.
                </div>
              )}
            </div>
          )}

          {/* History */}
          {foundVehicle && foundVehicle.history.length > 0 && (
            <div className="rounded-xl border p-4">
              <h4 className="mb-2 text-sm font-semibold text-foreground">Lịch sử di chuyển</h4>
              <div className="space-y-1.5">
                {foundVehicle.history.map((h, i) => (
                  <div key={i} className="flex items-start gap-3 rounded-lg bg-muted/30 px-3 py-2 text-xs">
                    <span className="shrink-0 text-muted-foreground">{h.ts}</span>
                    <span className="text-foreground">{h.from} → {h.to}</span>
                    <span className="truncate text-muted-foreground">{h.note}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* Empty state */}
      {!normalizedVin && (
        <div className="mt-8 text-center">
          <ShieldCheck className="mx-auto h-12 w-12 text-muted-foreground/30" />
          <p className="mt-3 text-sm text-muted-foreground">
            Nhập số VIN xe đang nhìn thấy ngoài hiện trường để tra cứu
          </p>
          <p className="mt-1 text-xs text-muted-foreground/60">
            Hệ thống sẽ kiểm tra VIN, vị trí, và phiếu MTOC liên quan. Bấm "Định vị" để highlight đỏ xe trên map.
          </p>
        </div>
      )}
    </div>
  );
}

/* ─── Summary View ─── */
function SummaryView({
  records,
  summaryByMtoc,
  onUpdateResult,
  onUpdateNote,
  onRemove,
  onLocate,
  onOpenPhieu,
}: {
  records: InspectionRecord[];
  summaryByMtoc: Map<string, InspectionRecord[]>;
  onUpdateResult: (vin: string, result: InspectionResult) => void;
  onUpdateNote: (vin: string, note: string) => void;
  onRemove: (vin: string) => void;
  onLocate: (vin: string) => void;
  onOpenPhieu: (no: string) => void;
}) {
  if (records.length === 0) {
    return (
      <div className="mt-8 text-center">
        <ShieldCheck className="mx-auto h-12 w-12 text-muted-foreground/30" />
        <p className="mt-3 text-sm text-muted-foreground">
          Chưa có VIN nào được thanh tra. Quay lại tab "Tra cứu VIN" để bắt đầu.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {Array.from(summaryByMtoc.entries()).map(([phieuNo, items]) => {
        const khop = items.filter((r) => r.result === "KHOP").length;
        const ng = items.filter((r) => r.result === "KHONG_KHOP").length;
        const label = phieuNo === "KHÔNG_XÁC_ĐỊNH" ? "VIN không thuộc phiếu nào" : phieuNo;

        return (
          <div key={phieuNo} className="rounded-xl border p-4">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h4 className="text-sm font-semibold text-foreground">{label}</h4>
                <p className="text-xs text-muted-foreground">
                  {items.length} VIN · {khop} khớp · {ng} NG
                </p>
              </div>
              {phieuNo !== "KHÔNG_XÁC_ĐỊNH" && (
                <button
                  type="button"
                  onClick={() => onOpenPhieu(phieuNo)}
                  className="rounded-md border px-3 py-1.5 text-xs font-medium hover:bg-muted"
                >
                  Mở phiếu
                </button>
              )}
            </div>

            <div className="space-y-2">
              {items.map((rec) => (
                <div key={rec.vin} className={`rounded-lg border p-3 ${
                  rec.result === "KHONG_KHOP" ? "border-red-200 bg-red-50/30" :
                  rec.result === "KHOP" ? "border-emerald-200 bg-emerald-50/30" : "bg-background"
                }`}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-mono text-sm font-semibold text-foreground">{rec.vin}</div>
                      <div className="mt-0.5 text-xs text-muted-foreground">
                        {rec.modelName} · {rec.colorName} · {rec.location}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onLocate(rec.vin)}
                        className="rounded-md border px-2 py-1 text-[10px] font-medium hover:bg-muted"
                        title="Highlight đỏ trên map"
                      >
                        <LocateFixed className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemove(rec.vin)}
                        className="rounded-md border border-red-200 px-2 py-1 text-[10px] font-medium text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-2 flex items-center gap-2">
                    <ResultBtn
                      active={rec.result === "KHOP"}
                      tone="khop"
                      onClick={() => onUpdateResult(rec.vin, "KHOP")}
                    >
                      <CheckCircle2 className="h-3 w-3" /> Khớp
                    </ResultBtn>
                    <ResultBtn
                      active={rec.result === "KHONG_KHOP"}
                      tone="ng"
                      onClick={() => onUpdateResult(rec.vin, "KHONG_KHOP")}
                    >
                      <XCircle className="h-3 w-3" /> Không khớp
                    </ResultBtn>
                  </div>

                  {rec.result === "KHONG_KHOP" && (
                    <div className="mt-2">
                      <textarea
                        value={rec.note}
                        onChange={(e) => onUpdateNote(rec.vin, e.target.value)}
                        rows={2}
                        placeholder="Ghi chú lỗi: sai vị trí, thiếu xe, sai MTOC..."
                        className="w-full rounded-md border bg-white px-3 py-2 text-xs outline-none transition-colors focus:border-primary"
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>

            {ng > 0 && (
              <div className="mt-3 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                {ng} VIN không khớp — cần ghi nhận xử lý
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ─── Small components ─── */

function InfoRow({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-muted-foreground">{label}</span>
      <span className={`font-medium ${tone ?? "text-foreground"}`}>{value}</span>
    </div>
  );
}

function MiniStat({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div className="rounded-lg border bg-background p-2 text-center">
      <div className={`text-lg font-bold ${tone}`}>{value}</div>
      <div className="text-[9px] font-medium uppercase text-muted-foreground">{label}</div>
    </div>
  );
}

function TabBtn({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`border-b-2 px-3 py-1.5 text-xs font-medium transition-colors ${
        active ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
      }`}
    >
      {children}
    </button>
  );
}

function ResultBtn({
  active,
  tone,
  onClick,
  children,
}: {
  active: boolean;
  tone: "khop" | "ng";
  onClick: () => void;
  children: React.ReactNode;
}) {
  const cls =
    tone === "khop"
      ? active
        ? "bg-emerald-600 text-white border-emerald-600"
        : "bg-white text-emerald-700 border-emerald-200"
      : active
        ? "bg-red-600 text-white border-red-600"
        : "bg-white text-red-700 border-red-200";

  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center gap-1 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors ${cls}`}
    >
      {children}
    </button>
  );
}

function statusLabel(status: string): string {
  switch (status) {
    case "in_zone": return "Trong layout";
    case "in_ng": return "Kho Check (NG)";
    case "in_maintenance": return "Bảo dưỡng";
    case "in_receiving": return "Receiving";
    case "picked": return "Đã xuất";
    default: return status;
  }
}

function locationByStatus(status: string): string {
  switch (status) {
    case "in_ng": return "Kho Check (NG)";
    case "in_maintenance": return "Nhà máy bảo dưỡng";
    case "in_receiving": return "Receiving";
    case "picked": return "Đã xuất kho";
    default: return "Không xác định";
  }
}
