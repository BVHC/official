import {
  CheckCircle2,
  FileText,
  LocateFixed,
  Lock,
  MapPin,
  X,
} from "lucide-react";
import type { PhieuKiemKe, KIFrameRecord } from "@/lib/warehouse/types";
import type { KIState } from "@/lib/warehouse/useKIState";
import { PhieuPrintView } from "./PhieuPrintView";

interface Props {
  phieu: PhieuKiemKe | null;
  kiState: KIState;
  onClose: () => void;
  onLocateAll?: (phieu: PhieuKiemKe) => void;
  onLocateVin?: (vin: string) => void;
}

export function PhieuDetailPanel({
  phieu,
  kiState,
  onClose,
  onLocateAll,
  onLocateVin,
}: Props) {
  if (!phieu) return null;

  const isLocked = phieu.status === "DA_CHOT";

  return (
    <div className="fixed inset-0 z-40">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <aside className="absolute right-0 top-0 flex h-full w-full max-w-[1120px] flex-col bg-card shadow-2xl">
        <header className="border-b p-4">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                  isLocked ? "bg-emerald-100 text-emerald-700" : "bg-orange-100 text-orange-700"
                }`}
              >
                {isLocked ? <Lock className="h-4 w-4" /> : <FileText className="h-4 w-4" />}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-semibold text-foreground">{phieu.phieuNo}</h2>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                      isLocked ? "bg-emerald-100 text-emerald-700" : "bg-orange-100 text-orange-700"
                    }`}
                  >
                    {statusLabel(phieu)}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">
                  {phieu.modelName} · {phieu.colorCode} - {phieu.colorName} · Block {phieu.maBlock}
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
        </header>

        <div className="flex-1 overflow-auto p-4">
          <PhieuInfoTab
            phieu={phieu}
            kiState={kiState}
            onLocateAll={onLocateAll}
            onLocateVin={onLocateVin}
          />
        </div>

        <footer className="border-t p-4">
          <div className="flex flex-wrap items-center gap-2">
            <PhieuPrintView phieu={phieu} />
            {!isLocked && (
              <button
                type="button"
                onClick={() => {
                  if (
                    window.confirm(
                      `Chốt biên bản ${phieu.phieuNo}? Snapshot đã chốt vẫn giữ nguyên.`,
                    )
                  ) {
                    kiState.confirmPhieu(phieu.phieuNo);
                  }
                }}
                className="flex items-center gap-1.5 rounded-md bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
              >
                <CheckCircle2 className="h-4 w-4" />
                Chốt biên bản
              </button>
            )}
            <div className="text-xs text-muted-foreground">
              {isLocked
                ? `Biên bản đã chốt lúc ${phieu.confirmedAt}.`
                : "Điền thông tin phiếu, sau đó bấm \"In phiếu\" để in hoặc \"Chốt biên bản\" để xác nhận."}
            </div>
          </div>
        </footer>
      </aside>
    </div>
  );
}

function PhieuInfoTab({
  phieu,
  kiState,
  onLocateAll,
  onLocateVin,
}: {
  phieu: PhieuKiemKe;
  kiState: KIState;
  onLocateAll?: (phieu: PhieuKiemKe) => void;
  onLocateVin?: (vin: string) => void;
}) {
  const isLocked = phieu.status === "DA_CHOT";

  return (
    <div className="space-y-4">
      {/* Row 1: Mã Block | Người phụ trách | Xác nhận | Auditor */}
      <div className="rounded-xl border p-4">
        <h4 className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Thông tin ký xác nhận
        </h4>
        <div className="grid grid-cols-4 gap-3">
          <InfoField label="①  Mã Block" value={<strong>{phieu.maBlock}</strong>} />
          <InputField
            label="②  Người phụ trách"
            value={phieu.nguoiPhuTrach}
            disabled={isLocked}
            onChange={(value) => kiState.updatePhieuField(phieu.phieuNo, { nguoiPhuTrach: value })}
          />
          <InputField
            label="③  Xác nhận"
            value={phieu.nguoiXacNhan}
            disabled={isLocked}
            onChange={(value) => kiState.updatePhieuField(phieu.phieuNo, { nguoiXacNhan: value })}
          />
          <InputField
            label="④  Auditor"
            value={phieu.auditorName}
            disabled={isLocked}
            onChange={(value) => kiState.updatePhieuField(phieu.phieuNo, { auditorName: value })}
          />
        </div>
      </div>

      {/* Row 2: Mã P/L | Mã P/N | Mã quản lý | Phân loại PT | Cấp độ giá trị PT */}
      <div className="rounded-xl border bg-muted/30 p-4">
        <h4 className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Thông tin quản lý
        </h4>
        <div className="grid grid-cols-5 gap-3 text-sm">
          <InfoField label="⑤  Mã P/L" value={phieu.modelCode} />
          <InfoField label="⑥  Mã P/N" value={phieu.typeCode || "—"} />
          <InfoField label="⑦  Mã quản lý" value={phieu.mtocKey} />
          <InfoField label="⑧  Phân loại PT" value={phieu.optionCode ? "Comp" : "Incomp"} />
          <InfoField label="⑨  Cấp độ giá trị" value="MTOC" />
        </div>
      </div>

      {/* Row 3: Mã phụ tùng + Màu sắc */}
      <div className="rounded-xl border p-4">
        <div className="grid grid-cols-[1.8fr_1fr] gap-4">
          <div>
            <div className="text-[10px] font-medium uppercase text-muted-foreground">⑩  Mã phụ tùng</div>
            <div className="mt-1 flex flex-wrap gap-0.5 font-mono text-lg font-bold tracking-wider text-foreground">
              {phieu.mtocKey.split("").map((char, i) => (
                <span key={i} className="inline-block min-w-[16px] border-l border-dotted border-muted-foreground/30 pl-1 first:border-0 first:pl-0">
                  {char === "|" ? " " : char}
                </span>
              ))}
            </div>
            <div className="mt-2 border-t pt-2 text-sm font-semibold text-foreground">
              Tên phụ tùng: {phieu.modelName}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-medium uppercase text-muted-foreground">⑪  Màu phụ tùng</div>
            <div className="mt-1 flex items-center gap-2">
              <span
                className="inline-block h-5 w-5 rounded-full border"
                style={{ backgroundColor: phieu.colorHex }}
              />
              <span className="text-sm font-semibold text-foreground">
                {phieu.colorCode} - {phieu.colorName}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom: Số phiếu kiểm kê | Số lượng thực đếm | Sửa lại | Số lượng sửa lại | Auditing Q'ty */}
      <div className="rounded-xl border border-blue-200 bg-blue-50/30 p-4">
        <h4 className="mb-3 text-xs font-semibold uppercase tracking-wide text-blue-700">
          Số lượng kiểm kê
        </h4>
        <div className="grid grid-cols-[180px_1fr] gap-4">
          {/* Số phiếu kiểm kê = ticket number/serial */}
          <div className="rounded-lg border bg-white p-3 text-center">
            <div className="text-[10px] font-medium uppercase text-muted-foreground">⑫  Số phiếu kiểm kê</div>
            <div className="mt-2 text-3xl font-bold text-foreground">{phieu.phieuNo.split("-").pop() ?? phieu.phieuNo}</div>
          </div>

          {/* Qty table */}
          <div className="overflow-hidden rounded-lg border">
            <table className="w-full text-center text-sm">
              <thead>
                <tr className="bg-muted/50">
                  <th className="border-r px-3 py-2 text-[10px] font-medium uppercase text-muted-foreground">⑬  SL thực đếm</th>
                  <th className="border-r px-3 py-2 text-[10px] font-medium uppercase text-muted-foreground">Sửa lại</th>
                  <th className="border-r px-3 py-2 text-[10px] font-medium uppercase text-muted-foreground">⑭  SL sửa lại</th>
                  <th className="px-3 py-2 text-[10px] font-medium uppercase text-muted-foreground">⑮  Auditing Q'ty</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border-r px-3 py-3">
                    <span className="text-2xl font-bold text-foreground">{phieu.systemQty}</span>
                  </td>
                  <td className="border-r px-3 py-3">
                    <span className="text-lg text-muted-foreground">
                      {phieu.adjustmentAppendix ? "X" : "—"}
                    </span>
                  </td>
                  <td className="border-r px-3 py-3">
                    <span className="text-2xl font-bold text-foreground">
                      {phieu.adjustmentAppendix?.soLuongSauDieuChinh ?? "—"}
                    </span>
                  </td>
                  <td className="px-3 py-3">
                    <span className="text-2xl font-bold text-muted-foreground">—</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ── Định vị trên map ── */}
      <div className="rounded-xl border border-red-200 bg-red-50/30 p-4">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="text-sm font-semibold text-foreground">Định vị trên Map</h4>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Hiển thị tất cả {phieu.systemQty} xe thuộc MTOC này trên bản đồ kho (zone → làn → xe)
            </p>
          </div>
          <button
            type="button"
            onClick={() => onLocateAll?.(phieu)}
            className="flex items-center gap-1.5 rounded-md bg-red-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-red-700"
          >
            <LocateFixed className="h-3.5 w-3.5" />
            Định vị tất cả ({phieu.systemQty} xe)
          </button>
        </div>
      </div>

      {/* ── Vị trí phân bổ + danh sách xe ── */}
      <div className="rounded-xl border p-4">
        <h4 className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Chi tiết vị trí phân bổ · {phieu.frameRecords.length} xe
        </h4>

        {/* Summary by location */}
        <div className="mb-3 grid grid-cols-2 gap-2">
          {phieu.locationCounts.map((loc) => (
            <div
              key={loc.location}
              className="flex items-center justify-between rounded-lg bg-muted/40 px-3 py-2 text-sm"
            >
              <span className="flex min-w-0 items-center gap-1.5 truncate">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                {loc.location}
              </span>
              <strong>{loc.qty} xe</strong>
            </div>
          ))}
        </div>

        {/* Individual vehicle list */}
        {phieu.frameRecords.length > 0 && (
          <div className="space-y-1">
            <div className="mb-1 grid grid-cols-[1fr_120px_100px_80px_40px] gap-2 px-3 text-[10px] font-medium uppercase text-muted-foreground">
              <span>VIN</span>
              <span>Vị trí</span>
              <span>Trạng thái</span>
              <span>Nhập kho</span>
              <span />
            </div>
            <div className="max-h-[300px] space-y-1 overflow-y-auto">
              {phieu.frameRecords.map((fr) => (
                <VehicleRow
                  key={fr.vin}
                  frame={fr}
                  onLocate={() => onLocateVin?.(fr.vin)}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Ghi chú */}
      <div className="rounded-xl border p-4">
        <TextAreaField
          label="⑯  Ghi chú"
          value={phieu.note}
          disabled={isLocked}
          onChange={(value) => kiState.updatePhieuField(phieu.phieuNo, { note: value })}
          placeholder="Ghi chú bổ sung..."
        />
        <ol className="mt-3 list-inside list-decimal space-y-0.5 text-[11px] text-muted-foreground">
          <li>Sử dụng bút bi, không viết ra ngoài các ô.</li>
          <li>Ghi số lượng chính xác, rõ ràng.</li>
          <li>Trong trường hợp viết sai, đánh dấu "X" và viết sang ô bên cạnh.</li>
          <li>Bảo quản phiếu kiểm kê cẩn thận, không gấp phiếu.</li>
          <li>Không sử dụng loại phiếu khác, hoặc phiếu kiểm kê của block khác.</li>
        </ol>
      </div>
    </div>
  );
}

/* ─── Vehicle Row ─── */
function VehicleRow({ frame, onLocate }: { frame: KIFrameRecord; onLocate: () => void }) {
  const loc = frame.zoneId
    ? `${frame.zoneId}/${frame.laneId?.split("-").pop() ?? ""}`
    : frame.location;

  return (
    <div className="group grid grid-cols-[1fr_120px_100px_80px_40px] items-center gap-2 rounded-lg px-3 py-1.5 text-xs transition-colors hover:bg-muted/50">
      <span className="truncate font-mono font-medium text-foreground">{frame.vin}</span>
      <span className="truncate text-muted-foreground">{loc}</span>
      <span className="text-muted-foreground">{statusValueLabel(frame.status)}</span>
      <span className="truncate text-muted-foreground">{frame.arrivedAt.split(" ")[0]}</span>
      <button
        type="button"
        onClick={onLocate}
        className="flex h-6 w-6 items-center justify-center rounded-md border opacity-0 transition-opacity hover:bg-red-50 hover:text-red-600 group-hover:opacity-100"
        title="Định vị xe này trên map"
      >
        <LocateFixed className="h-3 w-3" />
      </button>
    </div>
  );
}

/* ─── Helpers ─── */

function statusLabel(phieu: PhieuKiemKe): string {
  if (phieu.status === "DA_CHOT") return "Đã chốt biên bản";
  if (phieu.status === "DANG_KIEM_TRA") return "Đang kiểm tra";
  return "Chờ kiểm tra";
}

function statusValueLabel(status: string): string {
  switch (status) {
    case "in_zone": return "Trong layout";
    case "in_ng": return "Kho NG";
    case "in_maintenance": return "Bảo dưỡng";
    case "in_receiving": return "Receiving";
    case "picked": return "Đã xuất";
    default: return status;
  }
}

function InfoField({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <div className="text-[10px] font-medium uppercase text-muted-foreground">{label}</div>
      <div className="mt-0.5 text-sm text-foreground">{value}</div>
    </div>
  );
}

function InputField({
  label,
  value,
  disabled,
  onChange,
  type = "text",
  placeholder,
}: {
  label: string;
  value: string;
  disabled?: boolean;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="mb-1 block text-[10px] font-medium uppercase text-muted-foreground">{label}</label>
      <input
        type={type}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-md border bg-white px-3 py-2 text-sm outline-none transition-colors focus:border-primary disabled:bg-muted disabled:text-muted-foreground"
      />
    </div>
  );
}

function TextAreaField({
  label,
  value,
  disabled,
  onChange,
  rows = 3,
  placeholder,
}: {
  label: string;
  value: string;
  disabled?: boolean;
  onChange: (value: string) => void;
  rows?: number;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="mb-1 block text-[10px] font-medium uppercase text-muted-foreground">{label}</label>
      <textarea
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        rows={rows}
        placeholder={placeholder}
        className="w-full rounded-md border bg-white px-3 py-2 text-sm outline-none transition-colors focus:border-primary disabled:bg-muted disabled:text-muted-foreground"
      />
    </div>
  );
}
