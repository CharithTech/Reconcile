import { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard,
  Files,
  ScanLine,
  Clock3,
  History,
  RotateCcw,
  Plus,
  ArrowRight,
  ArrowUpRight,
  Download,
  Search,
  Upload,
  Check,
  Copy,
  X,
  Layers2,
  FileText,
  Wallet,
  Hourglass,
  AlarmClock,
  ChevronRight,
  HardDrive,
} from "lucide-react";
import {
  demo,
  rows,
  key,
  day,
  paise,
  match,
  Book,
  Row,
  Payment,
} from "./ledger";
import "./style.css";
const pages = [
  "Overview",
  "Invoices",
  "Reconcile payment",
  "Outstanding payments",
  "Payment history",
];
const icons = [LayoutDashboard, Files, ScanLine, Clock3, History];
const money = (n: number) =>
  "₹" +
  (n / 100).toLocaleString("en-IN", {
    minimumFractionDigits: n % 100 ? 2 : 0,
    maximumFractionDigits: 2,
  });
const date = (s: string) =>
  new Date(s + "T00:00:00").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
const storage = "reconcile-v1";
const blank = () => ({
  name: "",
  ref: "",
  date: day(),
  note: "",
  image: "",
  id: "",
  sum: 0,
});
function csv(title: string, data: (string | number)[][]) {
  const cell = (x: string | number) =>
    typeof x === "number"
      ? (x / 100).toFixed(2)
      : '"' +
        (/^[\s]*[=+@-]/.test(x) ? "'" : "") +
        x.replaceAll('"', '""') +
        '"';
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(["\uFEFF" + data.map((r) => r.map(cell).join(",")).join("\r\n")], {
      type: "text/csv;charset=utf-8",
    }),
  );
  a.download = title + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function Dialog({
  close,
  children,
}: {
  close: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog ref={ref} onCancel={close}>
      <button className="close" aria-label="Close" onClick={close}>
        <X />
      </button>
      {children}
    </dialog>
  );
}
function App() {
  const [book, setBook] = useState<Book>(
    () => JSON.parse(localStorage.getItem(storage) || "null") || demo(),
  );
  useEffect(() => {
    try {
      if (!localStorage.getItem(storage))
        localStorage.setItem(storage, JSON.stringify(book));
    } catch {
      T("Storage unavailable");
    }
  }, []);
  const [page, setPage] = useState(0),
    [modal, setModal] = useState(""),
    [query, Q] = useState(""),
    [filter, F] = useState("All");
  const [p, P] = useState<Payment>(blank),
    [amount, A] = useState(""),
    [editing, E] = useState(""),
    [error, err] = useState(""),
    [toast, T] = useState("");
  const [reading, R] = useState(false),
    [proof, B] = useState<Payment | null>(null);
  const [, refresh] = useState(0);
  useEffect(() => {
    const t = setInterval(() => refresh(Date.now()), 60000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => T(""), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const all = rows(book),
    open = all.filter((i) => i.left).sort((a, b) => a.due.localeCompare(b.due));
  const payments = book.payments,
    pending = payments.filter((x) => !x.id);
  const total = all.reduce((s, i) => s + i.sum, 0),
    left = open.reduce((s, i) => s + i.left, 0),
    late = open.reduce((s, i) => s + (i.late ? i.left : 0), 0);
  const payment = {
    ...p,
    sum: paise(amount),
    name: p.name.trim(),
    ref: p.ref.trim(),
  };
  const duplicate = payments.find(
    (x) => x.ref !== editing && key(x.ref) === key(p.ref),
  );
  const selected = open.find((i) => i.id === p.id),
    detail = all.find((i) => "i:" + i.id === modal);
  const ranked = open
    .map((i) => match(i, payment))
    .sort((a, b) => b.score - a.score);
  const search = (s: string) =>
    s.toLowerCase().includes(query.trim().toLowerCase());
  const list = (page === 3 ? open : all).filter(
    (i) =>
      search(i.name + " " + i.id) &&
      (filter === "All" ||
        filter === i.status ||
        (filter === "Overdue" && i.late)),
  );
  const history = payments.filter(
    (x) =>
      search([x.name, x.ref, x.id].join(" ")) &&
      (filter === "All" || filter === (x.id ? "Matched" : "Unmatched")),
  );
  function go(n: number, x = blank(), edit = "") {
    setPage(n);
    setModal("");
    Q("");
    F("All");
    P(x);
    A(x.sum ? (x.sum / 100).toFixed(2) : "");
    E(edit);
    err("");
    window.scrollTo(0, 0);
  }
  function save(b: Book, msg: string, n = page) {
    try {
      localStorage.setItem(storage, JSON.stringify(b));
    } catch {
      return err(
        "Browser storage full or unavailable. Changes were not saved. Try a smaller image.",
      );
    }
    setBook(b);
    go(n);
    T(msg);
  }
  function exportData() {
    if (page === 4)
      csv("Payments", [
        ["Payer", "Reference", "Date", "Amount INR", "Invoice", "Notes"],
        ...history.map((x) => [
          x.name,
          x.ref,
          x.date,
          x.sum,
          x.id || "Unmatched",
          x.note,
        ]),
      ]);
    else
      csv(pages[page], [
        [
          "Customer",
          "Invoice",
          "Issued",
          "Due",
          "Amount INR",
          "Paid INR",
          "Outstanding INR",
          "Status",
          "Overdue",
          "Notes",
        ],
        ...list.map((i) => [
          i.name,
          i.id,
          i.date,
          i.due,
          i.sum,
          i.paid,
          i.left,
          i.status,
          i.late ? "Yes" : "No",
          i.note,
        ]),
      ]);
  }
  function create(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget),
      v = (k: string) => String(f.get(k)).trim();
    const i = {
      name: v("name"),
      id: v("id"),
      date: v("date"),
      due: v("due"),
      sum: paise(v("amount")),
      note: v("note"),
    };
    if (!i.name || !i.id || !i.sum || i.due < i.date)
      return err(
        "Enter a customer, invoice number, positive amount with up to two decimal places and a due date on or after issue.",
      );
    if (all.some((x) => key(x.id) === key(i.id)))
      return err("Invoice number already exists.");
    save(
      { ...book, invoices: [i, ...book.invoices] },
      "Invoice created",
      page === 0 ? 0 : 1,
    );
  }
  function record(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!payment.name || !payment.ref || !payment.sum)
      return err(
        "Enter payer, reference and a positive amount with up to two decimal places.",
      );
    if (
      duplicate ||
      reading ||
      (p.id && (!selected || payment.sum > selected.left))
    )
      return;
    save(
      {
        ...book,
        payments: [payment, ...payments.filter((x) => x.ref !== editing)],
      },
      p.id ? "Payment matched to " + p.id : "Saved as unmatched",
      4,
    );
  }
  function upload(file?: File) {
    if (!file) return;
    err("");
    P({ ...p, image: "" });
    if (!["image/png", "image/jpeg"].includes(file.type) || file.size > 1500000)
      return err("Choose a PNG or JPEG up to 1.5 MB.");
    R(true);
    const reader = new FileReader();
    reader.onerror = () => {
      R(false);
      err("Cannot read file.");
    };
    reader.onload = async () => {
      const img = new Image();
      img.src = String(reader.result);
      try {
        await img.decode();
        P((old) => ({ ...old, image: img.src }));
      } catch {
        err("Invalid image.");
      } finally {
        R(false);
      }
    };
    reader.readAsDataURL(file);
  }
  const warning = error && <p role="alert">{error}</p>;
  const newButton = (
    <button
      onClick={() => {
        err("");
        setModal("new");
      }}
    >
      <Plus />
      New invoice
    </button>
  );
  const action = (
    <button className="primary" onClick={() => go(2)}>
      <ScanLine />
      Reconcile payment
    </button>
  );
  const status = (i: Row) => (
    <>
      <span className={"badge " + i.status.split(" ")[0]}>{i.status}</span>
      {i.late && <small className="red">Overdue</small>}
    </>
  );
  const person = (name: string, sub: string) => (
    <div className="person">
      <span className={"avatar c" + (name.charCodeAt(0) % 4)}>
        {name
          .split(/\s+/)
          .map((w) => w[0])
          .join("")
          .slice(0, 2)
          .toUpperCase()}
      </span>
      <div>
        {name}
        <small>{sub}</small>
      </div>
    </div>
  );
  function table(data: Row[], compact = false) {
    return (
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>Customer / Invoice</th>
              <th>Due date</th>
              {!compact && (
                <>
                  <th>Invoiced</th>
                  <th>Paid</th>
                </>
              )}
              <th>Outstanding</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {data.map((i) => (
              <tr key={i.id} onClick={() => setModal("i:" + i.id)}>
                <td>
                  <button className="bare">{person(i.name, i.id)}</button>
                </td>
                <td className={i.late ? "red" : ""}>{date(i.due)}</td>
                {!compact && (
                  <>
                    <td>{money(i.sum)}</td>
                    <td>{money(i.paid)}</td>
                  </>
                )}
                <td>
                  <b>{money(i.left)}</b>
                </td>
                <td>{status(i)}</td>
                <td>
                  <ChevronRight />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!data.length && <p>No invoices to show.</p>}
      </div>
    );
  }
  const activity = (x: Payment) => (
    <button
      key={x.ref}
      className="activity"
      onClick={() => {
        B(x);
        setModal("proof");
      }}
    >
      {person(x.name, date(x.date) + " · " + x.ref)}
      <div>
        {money(x.sum)}
        <small className={x.id ? "green" : "red"}>{x.id || "Unmatched"}</small>
      </div>
    </button>
  );
  return (
    <>
      <aside>
        <div className="brand">
          <Layers2 />
          Reconcile
        </div>
        <small className="caption">WORKSPACE</small>
        <nav>
          {pages.map((title, n) => {
            const Icon = icons[n];
            return (
              <button
                key={n}
                className={page === n ? "active" : ""}
                onClick={() => n !== page && go(n)}
              >
                <Icon />
                {title}
              </button>
            );
          })}
        </nav>
        <footer>
          <span>
            <HardDrive />
            Stored in this browser
          </span>
          <button
            onClick={() => {
              err("");
              setModal("reset");
            }}
          >
            <RotateCcw />
            Reset demo data
          </button>
        </footer>
      </aside>
      <main>
        <header>
          <span>Payment workspace</span>
          <span className="demo">Demo data</span>
          <time>{date(day())}</time>
        </header>
        <article>
          <div className="line hero">
            <div>
              <h1>{pages[page]}</h1>
              <span>
                {
                  [
                    "From payment proof to organized records.",
                    "Review invoices and their payment history.",
                    "Enter the payment details, then confirm where to apply it.",
                    open.length +
                      " invoices awaiting payment · " +
                      money(left) +
                      " outstanding",
                    "Includes matched and unmatched records.",
                  ][page]
                }
              </span>
            </div>
            <div className="actions">
              {page !== 0 && page !== 2 && (
                <button onClick={exportData}>
                  <Download />
                  Export CSV
                </button>
              )}
              {page < 2 && newButton}
              {page !== 2 && page !== 1 && action}
            </div>
          </div>
          {page === 0 && (
            <>
              <section className="metrics">
                {[FileText, Wallet, Hourglass, AlarmClock].map((Icon, j) => (
                  <div key={j}>
                    <span>
                      <Icon />
                      {
                        [
                          "Total invoiced",
                          "Recorded payments",
                          "Outstanding",
                          "Overdue",
                        ][j]
                      }
                    </span>
                    <strong>
                      {money(
                        [
                          total,
                          payments.reduce((a, x) => a + x.sum, 0),
                          left,
                          late,
                        ][j],
                      )}
                    </strong>
                    <small>
                      {
                        [
                          all.length + " invoices",
                          money(total - left) + " applied",
                          open.length + " awaiting payment",
                          open.filter((i) => i.late).length + " past due",
                        ][j]
                      }
                    </small>
                  </div>
                ))}
              </section>
              {pending.length > 0 && (
                <button
                  className="notice"
                  onClick={() => {
                    go(4);
                    F("Unmatched");
                  }}
                >
                  <ScanLine />
                  {pending.length} unmatched payment
                  {pending.length > 1 ? "s" : ""} ·{" "}
                  {money(pending.reduce((a, x) => a + x.sum, 0))}
                  <b>
                    Review <ArrowRight />
                  </b>
                </button>
              )}
              <div className="split">
                <section>
                  <div className="line">
                    <h2>Needs attention</h2>
                    <button className="link" onClick={() => go(3)}>
                      View all <ArrowUpRight />
                    </button>
                  </div>
                  {table(open.slice(0, 5), true)}
                </section>
                <section>
                  <div className="line">
                    <h2>Recent payments</h2>
                    <button className="link" onClick={() => go(4)}>
                      View all <ArrowUpRight />
                    </button>
                  </div>
                  {payments.slice(0, 5).map(activity)}
                </section>
              </div>
            </>
          )}
          {[1, 3, 4].includes(page) && (
            <section>
              <div className="line">
                <label className="search">
                  <Search />
                  <input
                    aria-label="Search"
                    placeholder={
                      page === 4
                        ? "Search payer, invoice or UTR"
                        : "Search customer or invoice"
                    }
                    value={query}
                    onChange={(e) => Q(e.target.value)}
                  />
                </label>
                <select
                  aria-label="Status"
                  value={filter}
                  onChange={(e) => F(e.target.value)}
                >
                  {[
                    "All",
                    ...(page === 4
                      ? ["Matched", "Unmatched"]
                      : [
                          "Unpaid",
                          "Partially paid",
                          "Overdue",
                          ...(page === 1 ? ["Paid"] : []),
                        ]),
                  ].map((s) => (
                    <option value={s} key={s}>
                      {s === "All" ? "All statuses" : s}
                    </option>
                  ))}
                </select>
              </div>
              {page === 4 ? (
                history.length ? (
                  history.map(activity)
                ) : (
                  <p>No matching payments.</p>
                )
              ) : (
                table(list)
              )}
            </section>
          )}
          {page === 2 && (
            <form onSubmit={record} className="pair">
              <section className="pad">
                <h2>1 · Payment evidence</h2>
                <p>
                  Manual entry. A screenshot is evidence only. Check your bank
                  before confirming receipt.
                </p>
                {p.image ? (
                  <>
                    <a href={p.image} download="payment-proof">
                      <img src={p.image} alt="Payment proof" />
                    </a>
                    <button
                      type="button"
                      onClick={() => P({ ...p, image: "" })}
                    >
                      Remove image
                    </button>
                  </>
                ) : (
                  <label className="drop">
                    <Upload />
                    {reading ? "Reading…" : "Upload payment screenshot"}
                    <small>PNG or JPEG · up to 1.5 MB · optional</small>
                    <input
                      aria-label="Screenshot"
                      type="file"
                      disabled={reading}
                      accept=".png,.jpg,.jpeg"
                      onChange={(e) => {
                        upload(e.target.files?.[0]);
                        e.target.value = "";
                      }}
                    />
                  </label>
                )}
                <label>
                  Payer name
                  <input
                    required
                    value={p.name}
                    onChange={(e) => P({ ...p, name: e.target.value })}
                  />
                </label>
                <div className="two">
                  <label>
                    Amount (₹)
                    <input
                      inputMode="decimal"
                      required
                      value={amount}
                      onChange={(e) => A(e.target.value)}
                    />
                  </label>
                  <label>
                    Payment date
                    <input
                      required
                      type="date"
                      max={day()}
                      value={p.date}
                      onChange={(e) => P({ ...p, date: e.target.value })}
                    />
                  </label>
                </div>
                <label>
                  Transaction reference / UTR
                  <input
                    required
                    value={p.ref}
                    onChange={(e) => P({ ...p, ref: e.target.value })}
                  />
                </label>
                {duplicate && (
                  <p role="alert">
                    Duplicate reference · already recorded for {duplicate.name}{" "}
                    ({duplicate.id || "unmatched"}).
                  </p>
                )}
                <label>
                  Notes (optional)
                  <textarea
                    value={p.note}
                    onChange={(e) => P({ ...p, note: e.target.value })}
                  />
                </label>
                {warning}
              </section>
              <section className="pad">
                <h2>2 · Suggested invoices</h2>
                <p>
                  Ranked by name, balance, dates and reference. Choose one or
                  save for later.
                </p>
                <div className="choices">
                  {ranked.map(({ i, reasons }) => (
                    <label
                      key={i.id}
                      className={"choice " + (i.id === p.id ? "chosen" : "")}
                    >
                      <input
                        type="radio"
                        name="match"
                        checked={i.id === p.id}
                        onChange={() => P({ ...p, id: i.id })}
                      />
                      <div>
                        <b>{i.name}</b>
                        <small>
                          {i.id} · Due {date(i.due)}
                        </small>
                        <small className="green">{reasons.join(" · ")}</small>
                      </div>
                      <b>{money(i.left)}</b>
                    </label>
                  ))}
                </div>
                <label className="choice">
                  <input
                    type="radio"
                    name="match"
                    checked={!p.id}
                    onChange={() => P({ ...p, id: "" })}
                  />
                  Keep unmatched
                </label>
                {selected &&
                  (payment.sum > selected.left ? (
                    <p role="alert">
                      Exceeds outstanding balance by{" "}
                      {money(payment.sum - selected.left)}.
                    </p>
                  ) : (
                    <p>
                      {selected.id} · Remaining after payment{" "}
                      <b>{money(selected.left - payment.sum)}</b>
                    </p>
                  ))}
                <button
                  className="primary full"
                  disabled={
                    reading ||
                    !!duplicate ||
                    (!!selected && payment.sum > selected.left)
                  }
                >
                  <Check />
                  {selected ? "Confirm match" : "Save unmatched"}
                </button>
              </section>
            </form>
          )}
        </article>
      </main>
      {modal && (
        <Dialog
          close={() => {
            setModal("");
            err("");
          }}
        >
          {modal === "new" && (
            <form onSubmit={create}>
              <h2>New invoice</h2>
              <label>
                Customer name
                <input name="name" required />
              </label>
              <label>
                Invoice number
                <input name="id" required />
              </label>
              <div className="two">
                <label>
                  Invoice date
                  <input
                    name="date"
                    type="date"
                    defaultValue={day()}
                    required
                  />
                </label>
                <label>
                  Due date
                  <input
                    name="due"
                    type="date"
                    defaultValue={day(30)}
                    required
                  />
                </label>
              </div>
              <label>
                Amount (₹)
                <input inputMode="decimal" name="amount" required />
              </label>
              <label>
                Notes (optional)
                <textarea name="note" />
              </label>
              {warning}
              <button className="primary full">Create invoice</button>
            </form>
          )}
          {detail && (
            <>
              <h2>{detail.name}</h2>
              <p>
                {detail.id} · Issued {date(detail.date)} · Due{" "}
                {date(detail.due)}
              </p>
              {status(detail)}
              <p>
                Invoiced {money(detail.sum)} · Paid {money(detail.paid)}
              </p>
              <h2>{money(detail.left)} outstanding</h2>
              <p>{detail.note}</p>
              {!!detail.left && (
                <div className="actions">
                  <button
                    className="primary"
                    onClick={() =>
                      go(2, { ...blank(), id: detail.id, name: detail.name })
                    }
                  >
                    Record payment
                  </button>
                  <button
                    onClick={async () => {
                      const msg =
                        "Hello " +
                        detail.name +
                        ", a gentle reminder about " +
                        money(detail.left) +
                        " outstanding on invoice " +
                        detail.id +
                        ", due " +
                        date(detail.due) +
                        ". Please share an update when convenient. Thank you!";
                      try {
                        await navigator.clipboard.writeText(msg);
                        T("Reminder copied");
                        setModal("");
                      } catch {
                        window.prompt("Copy reminder", msg);
                      }
                    }}
                  >
                    <Copy />
                    Copy reminder
                  </button>
                </div>
              )}
              <h3>Payment history</h3>
              {detail.history.length
                ? detail.history.map(activity)
                : "No payments yet."}
            </>
          )}
          {modal === "proof" && proof && (
            <>
              <h2>{proof.name}</h2>
              <p>
                {proof.ref} · {date(proof.date)}
              </p>
              <h2>{money(proof.sum)}</h2>
              <p>{proof.note}</p>
              {proof.image && <img src={proof.image} alt="Reported payment" />}
              <p>Reported payment · No bank verification</p>
              {proof.id ? (
                <button onClick={() => setModal("i:" + proof.id)}>
                  View {proof.id}
                </button>
              ) : (
                <button
                  className="primary"
                  onClick={() => go(2, proof, proof.ref)}
                >
                  Resolve unmatched payment
                </button>
              )}
            </>
          )}
          {modal === "reset" && (
            <>
              <h2>Reset demo data?</h2>
              <p>
                This permanently replaces all local invoices, payments and
                screenshots with the synthetic examples.
              </p>
              {warning}
              <button
                className="primary"
                onClick={() => save(demo(), "Demo restored", 0)}
              >
                Reset all records
              </button>
            </>
          )}
        </Dialog>
      )}
      {toast && <div role="status">{toast}</div>}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
