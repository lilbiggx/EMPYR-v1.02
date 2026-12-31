import { Btn } from "../ui";
import { useGame, testToolsReady } from "../../../store/game";
import { toast } from "../../../lib/toastGate";

export const fmtN = (n) => Number(n || 0).toLocaleString();

export const dur = (s) => {
  const sec = Math.max(0, Math.floor(s));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const x = sec % 60;
  return h ? `${h}h ${m}m` : m ? `${m}m ${x}s` : `${x}s`;
};

export async function runTT(op, args = {}, okMsg) {
  await testToolsReady;
  return new Promise((resolve) => {
    let done = false;
    useGame.getState().act("test_tool", { op, ...args }, {
      onResult: (r) => {
        done = true;
        if (okMsg) toast.success(typeof okMsg === "function" ? okMsg(r) : okMsg);
        resolve(r);
      },
    });
    if (!done) resolve(null);
  });
}

export const Row = ({ children, className = "" }) => (
  <div className={`flex flex-wrap items-center gap-2 ${className}`}>{children}</div>
);

export const Label = ({ children }) => (
  <div className="mb-1 mt-3 text-[10px] font-bold uppercase tracking-wider text-zinc-400">{children}</div>
);

export const Box = ({ title, children, testid }) => (
  <div className="mt-3 border border-zinc-800 bg-surface2 p-3" data-testid={testid}>
    {title && <div className="mb-2 font-display text-sm uppercase text-gold">{title}</div>}
    {children}
  </div>
);

export const inputCls =
  "min-h-[40px] w-full border border-zinc-700 bg-ink px-2 text-sm text-zinc-100 focus:border-gold focus:outline-none";

export const Num = ({ value, onChange, placeholder, testid, className = "" }) => (
  <input
    type="number"
    inputMode="numeric"
    value={value}
    placeholder={placeholder}
    onChange={(e) => onChange(e.target.value)}
    className={`${inputCls} tabular-nums ${className}`}
    data-testid={testid}
  />
);

export const Sel = ({ value, onChange, options, testid, className = "" }) => (
  <select
    value={value}
    onChange={(e) => onChange(e.target.value)}
    className={`${inputCls} ${className}`}
    data-testid={testid}
  >
    {options.map(([v, l]) => (
      <option key={v} value={v}>
        {l}
      </option>
    ))}
  </select>
);

export const B = ({ children, variant = "ghost", className = "", ...p }) => (
  <Btn variant={variant} className={`min-h-[40px] ${className}`} {...p}>
    {children}
  </Btn>
);
