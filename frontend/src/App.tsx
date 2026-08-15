import { useEffect, useState } from "react";
import axios from "axios";
import {
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  Inbox,
  LogOut,
  Mail,
  Plus,
  Search,
  Send,
  Settings,
  User,
  X,
} from "lucide-react";
import "./App.css";
import Login from "./Login";

const API_URL = "http://localhost:5000/api";

type Tab = "scheduled" | "sent";

interface UserInfo {
  id: number;
  name: string;
  email: string;
  avatarUrl?: string | null;
}

interface EmailItem {
  id: number;
  recipient: string;
  subject: string;
  scheduledAt?: string;
  sentAt?: string;
  status: "SCHEDULED" | "SENT" | "FAILED";
  failureReason?: string;
}

function App() {
  const [user, setUser] = useState<UserInfo | null>(null);

  const [activeTab, setActiveTab] = useState<Tab>("scheduled");
  const [showCompose, setShowCompose] = useState(false);
  const [search, setSearch] = useState("");

  const [scheduledEmails, setScheduledEmails] = useState<EmailItem[]>([]);
  const [sentEmails, setSentEmails] = useState<EmailItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchEmails = async () => {
    try {
      setLoading(true);
      setError("");

      const [scheduled, sent] = await Promise.all([
        axios.get(`${API_URL}/emails/scheduled`, {
          withCredentials: true,
        }),
        axios.get(`${API_URL}/emails/sent`, {
          withCredentials: true,
        }),
      ]);

      setScheduledEmails(scheduled.data.data || []);
      setSentEmails(sent.data.data || []);
    } catch (err) {
      console.error(err);
      setError("Unable to load emails. Make sure the backend is running.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchEmails();
    }
  }, [user]);

  const handleLogout = async () => {
    try {
      await axios.post(
        `${API_URL}/auth/logout`,
        {},
        {
          withCredentials: true,
        },
      );
    } catch (err) {
      console.error("Logout error:", err);
    } finally {
      setUser(null);
      setScheduledEmails([]);
      setSentEmails([]);
    }
  };

  if (!user) {
    return <Login onLogin={setUser} />;
  }

  const emails =
    activeTab === "scheduled" ? scheduledEmails : sentEmails;

  const filteredEmails = emails.filter(
    (email) =>
      email.recipient.toLowerCase().includes(search.toLowerCase()) ||
      email.subject.toLowerCase().includes(search.toLowerCase()),
  );

  const sentCount = sentEmails.filter(
    (email) => email.status === "SENT",
  ).length;

  const successRate =
    sentEmails.length > 0
      ? `${Math.round((sentCount / sentEmails.length) * 100)}%`
      : "0%";

  return (
    <div className="min-h-screen bg-[#f7f8fc] text-[#172033]">
      <header className="border-b border-[#e8eaf0] bg-white">
        <div className="mx-auto flex h-18 max-w-[1440px] items-center justify-between px-6 lg:px-10">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#5b5ce2] text-white">
              <Mail size={19} />
            </div>

            <div>
              <h1 className="text-lg font-bold">ReachInbox</h1>
              <p className="text-[11px] text-gray-400">
                Email outreach workspace
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button
              className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
              title="Settings"
            >
              <Settings size={19} />
            </button>

            <div className="hidden h-8 w-px bg-gray-200 sm:block" />

            <div className="flex items-center gap-3 rounded-xl px-2 py-1.5">
              {user.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.name}
                  className="h-9 w-9 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#e7e7ff] text-sm font-semibold text-[#5556d6]">
                  {user.name.charAt(0).toUpperCase()}
                </div>
              )}

              <div className="hidden text-left sm:block">
                <p className="text-sm font-semibold">{user.name}</p>
                <p className="text-xs text-gray-400">{user.email}</p>
              </div>

              <ChevronDown size={15} className="text-gray-400" />
            </div>

            <button
              title="Logout"
              onClick={handleLogout}
              className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] px-6 py-8 lg:px-10">
        <div className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <p className="mb-2 text-sm font-medium text-[#6667db]">
              Email campaigns
            </p>

            <h2 className="text-3xl font-bold tracking-tight">
              Email Scheduler
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              Schedule, manage and track your outbound emails.
            </p>
          </div>

          <button
            onClick={() => setShowCompose(true)}
            className="flex items-center justify-center gap-2 rounded-xl bg-[#5b5ce2] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#4d4ecb]"
          >
            <Plus size={18} />
            Compose New Email
          </button>
        </div>

        <div className="mb-5 grid gap-4 sm:grid-cols-3">
          <StatCard
            icon={<CalendarClock size={19} />}
            label="Scheduled"
            value={String(scheduledEmails.length)}
          />

          <StatCard
            icon={<Send size={19} />}
            label="Sent"
            value={String(sentCount)}
          />

          <StatCard
            icon={<CheckCircle2 size={19} />}
            label="Success rate"
            value={successRate}
          />
        </div>

        <section className="overflow-hidden rounded-2xl border border-[#e7e9ef] bg-white shadow-sm">
          <div className="flex flex-col gap-4 border-b border-[#eceef3] px-5 py-4 md:flex-row md:items-center md:justify-between">
            <div className="flex gap-1 rounded-xl bg-[#f4f5f8] p-1">
              <TabButton
                active={activeTab === "scheduled"}
                onClick={() => setActiveTab("scheduled")}
                icon={<CalendarClock size={16} />}
              >
                Scheduled Emails
              </TabButton>

              <TabButton
                active={activeTab === "sent"}
                onClick={() => setActiveTab("sent")}
                icon={<Send size={16} />}
              >
                Sent Emails
              </TabButton>
            </div>

            <div className="relative w-full md:w-72">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search emails..."
                className="w-full rounded-xl border border-[#e4e6ec] py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#7778e6]"
              />
            </div>
          </div>

          {error && (
            <div className="m-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
              {error}
            </div>
          )}

          {loading ? (
            <div className="flex min-h-72 items-center justify-center">
              <div className="text-sm text-gray-500">
                Loading emails...
              </div>
            </div>
          ) : filteredEmails.length === 0 ? (
            <EmptyState
              message={
                activeTab === "scheduled"
                  ? "No scheduled emails"
                  : "No sent emails"
              }
            />
          ) : (
            <EmailTable
              emails={filteredEmails}
              scheduled={activeTab === "scheduled"}
            />
          )}
        </section>
      </main>

      {showCompose && (
        <ComposeModal
          userId={user.id}
          onClose={() => setShowCompose(false)}
          onScheduled={fetchEmails}
        />
      )}
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border border-[#e7e9ef] bg-white p-5 shadow-sm">
      <div className="mb-4 flex h-9 w-9 items-center justify-center rounded-lg bg-[#eeeefe] text-[#5b5ce2]">
        {icon}
      </div>

      <p className="text-sm text-gray-500">{label}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
    </div>
  );
}

function TabButton({
  children,
  active,
  onClick,
  icon,
}: {
  children: React.ReactNode;
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium ${
        active
          ? "bg-white text-[#5556d6] shadow-sm"
          : "text-gray-500 hover:text-gray-800"
      }`}
    >
      {icon}
      {children}
    </button>
  );
}

function EmailTable({
  emails,
  scheduled,
}: {
  emails: EmailItem[];
  scheduled: boolean;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] text-left">
        <thead>
          <tr className="border-b border-[#eceef3] bg-[#fafbfc] text-xs uppercase tracking-wide text-gray-400">
            <th className="px-6 py-4 font-semibold">Email</th>
            <th className="px-6 py-4 font-semibold">Subject</th>
            <th className="px-6 py-4 font-semibold">
              {scheduled ? "Scheduled time" : "Sent time"}
            </th>
            <th className="px-6 py-4 font-semibold">Status</th>
          </tr>
        </thead>

        <tbody>
          {emails.map((email) => (
            <tr
              key={email.id}
              className="border-b border-[#f0f1f4] last:border-0 hover:bg-[#fafaff]"
            >
              <td className="px-6 py-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f0f0ff] text-[#5b5ce2]">
                    <User size={16} />
                  </div>

                  <span className="text-sm font-medium">
                    {email.recipient}
                  </span>
                </div>
              </td>

              <td className="px-6 py-5 text-sm text-gray-600">
                {email.subject}
              </td>

              <td className="px-6 py-5 text-sm text-gray-500">
                {formatDate(
                  scheduled ? email.scheduledAt : email.sentAt,
                )}
              </td>

              <td className="px-6 py-5">
                <StatusBadge status={email.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function StatusBadge({
  status,
}: {
  status: EmailItem["status"];
}) {
  const styles = {
    SENT: "bg-green-50 text-green-700",
    SCHEDULED: "bg-blue-50 text-blue-700",
    FAILED: "bg-red-50 text-red-700",
  };

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${styles[status]}`}
    >
      {status}
    </span>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex min-h-72 flex-col items-center justify-center px-6 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#f0f0ff] text-[#5b5ce2]">
        <Inbox size={21} />
      </div>

      <h3 className="font-semibold">{message}</h3>

      <p className="mt-1 text-sm text-gray-400">
        Your emails will appear here.
      </p>
    </div>
  );
}

function ComposeModal({
  userId,
  onClose,
  onScheduled,
}: {
  userId: number;
  onClose: () => void;
  onScheduled: () => Promise<void>;
}) {
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [recipients, setRecipients] = useState<string[]>([]);
  const [fileName, setFileName] = useState("");
  const [startTime, setStartTime] = useState("");
  const [delayMs, setDelayMs] = useState("2000");
  const [hourlyLimit, setHourlyLimit] = useState("200");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");

  const handleFile = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setFileName(file.name);

    const text = await file.text();

    const emails =
      text.match(
        /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,
      ) || [];

    const uniqueEmails = [
      ...new Set(emails.map((email) => email.toLowerCase())),
    ];

    setRecipients(uniqueEmails);
  };

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    if (!recipients.length) {
      setMessage(
        "Please upload a CSV or TXT file containing email addresses.",
      );
      return;
    }

    if (!startTime) {
      setMessage("Please select a start time.");
      return;
    }

    try {
      setSubmitting(true);
      setMessage("");

      await axios.post(
        `${API_URL}/emails/schedule`,
        {
          userId,
          senderId: 1,
          subject,
          body,
          recipients,
          startTime: new Date(startTime).toISOString(),
          delayMs: Number(delayMs),
          hourlyLimit: Number(hourlyLimit),
        },
        {
          withCredentials: true,
        },
      );

      await onScheduled();
      onClose();
    } catch (error) {
      console.error(error);

      if (axios.isAxiosError(error)) {
        setMessage(
          error.response?.data?.message ||
            "Failed to schedule emails.",
        );
      } else {
        setMessage("Failed to schedule emails.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-5">
          <div>
            <h3 className="text-lg font-bold">Compose New Email</h3>
            <p className="mt-1 text-xs text-gray-400">
              Create and schedule an email campaign.
            </p>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-2 text-gray-400 hover:bg-gray-100"
          >
            <X size={19} />
          </button>
        </div>

        <form
          className="space-y-5 p-6"
          onSubmit={handleSubmit}
        >
          <div>
            <label className="mb-2 block text-sm font-medium">
              Subject
            </label>

            <input
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#6667db]"
              placeholder="Enter email subject"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Email body
            </label>

            <textarea
              required
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={6}
              className="w-full resize-none rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#6667db]"
              placeholder="Write your email..."
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Lead file
            </label>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-dashed border-gray-300 bg-gray-50 px-4 py-4 hover:bg-gray-100">
              <div>
                <p className="text-sm font-medium">
                  {fileName || "Upload CSV or TXT file"}
                </p>

                <p className="mt-1 text-xs text-gray-400">
                  {recipients.length > 0
                    ? `${recipients.length} email address${
                        recipients.length === 1 ? "" : "es"
                      } detected`
                    : "Email addresses will be detected automatically."}
                </p>
              </div>

              <span className="rounded-lg bg-white px-3 py-2 text-xs font-semibold shadow-sm">
                Choose file
              </span>

              <input
                type="file"
                accept=".csv,.txt"
                className="hidden"
                onChange={handleFile}
              />
            </label>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <label className="mb-2 block text-sm font-medium">
                Start time
              </label>

              <input
                required
                type="datetime-local"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-[#6667db]"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Delay (ms)
              </label>

              <input
                type="number"
                min="0"
                value={delayMs}
                onChange={(e) => setDelayMs(e.target.value)}
                className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-[#6667db]"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Hourly limit
              </label>

              <input
                type="number"
                min="1"
                value={hourlyLimit}
                onChange={(e) => setHourlyLimit(e.target.value)}
                className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-[#6667db]"
              />
            </div>
          </div>

          {message && (
            <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
              {message}
            </div>
          )}

          <div className="flex justify-end gap-3 border-t border-gray-100 pt-5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-gray-200 px-5 py-2.5 text-sm font-semibold"
            >
              Cancel
            </button>

            <button
              disabled={submitting}
              type="submit"
              className="rounded-xl bg-[#5b5ce2] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
            >
              {submitting
                ? "Scheduling..."
                : "Schedule Emails"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function formatDate(value?: string) {
  if (!value) return "-";

  return new Date(value).toLocaleString();
}

export default App;