import {
  useEffect,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
} from "react";
import axios from "axios";
import {
  ChevronDown,
  ChevronLeft,
  Clock3,
  Inbox,
  LogOut,
  Paperclip,
  Plus,
  RefreshCw,
  Search,
  Send,
  Settings,
  SlidersHorizontal,
  Star,
  X,
} from "lucide-react";
import "./App.css";
import Login from "./Login";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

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

/* =========================================================
   APP
========================================================= */

function App() {
  const [user, setUser] =
    useState<UserInfo | null>(null);

  const [activeTab, setActiveTab] =
    useState<Tab>("scheduled");

  const [showCompose, setShowCompose] =
    useState(false);

  const [selectedEmail, setSelectedEmail] =
    useState<EmailItem | null>(null);

  const [search, setSearch] =
    useState("");

  const [scheduledEmails, setScheduledEmails] =
    useState<EmailItem[]>([]);

  const [sentEmails, setSentEmails] =
    useState<EmailItem[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  /* =======================================================
     FETCH EMAILS
  ======================================================= */

  const fetchEmails = async () => {
    try {
      setLoading(true);
      setError("");

      const [scheduled, sent] =
        await Promise.all([
          axios.get(
            `${API_URL}/emails/scheduled`,
            {
              withCredentials: true,
            },
          ),
          axios.get(
            `${API_URL}/emails/sent`,
            {
              withCredentials: true,
            },
          ),
        ]);

      setScheduledEmails(
        scheduled.data.data || [],
      );

      setSentEmails(
        sent.data.data || [],
      );
    } catch (err) {
      console.error(
        "Fetch emails error:",
        err,
      );

      setError(
        "Unable to load emails. Make sure the backend is running.",
      );
    } finally {
      setLoading(false);
    }
  };

  /* =======================================================
     LOAD AFTER LOGIN
  ======================================================= */

  useEffect(() => {
    if (user) {
      fetchEmails();
    }
  }, [user]);

  /* =======================================================
     LOGOUT
  ======================================================= */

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
      console.error(
        "Logout error:",
        err,
      );
    } finally {
      setUser(null);
      setSelectedEmail(null);
      setScheduledEmails([]);
      setSentEmails([]);
    }
  };

  /* =======================================================
     LOGIN
  ======================================================= */

  if (!user) {
    return (
      <Login
        onLogin={setUser}
      />
    );
  }

  /* =======================================================
     EMAIL DETAIL
  ======================================================= */

  if (selectedEmail) {
    return (
      <EmailDetail
        email={selectedEmail}
        onBack={() =>
          setSelectedEmail(null)
        }
      />
    );
  }

  /* =======================================================
     ACTIVE EMAILS
  ======================================================= */

  const emails =
    activeTab === "scheduled"
      ? scheduledEmails
      : sentEmails;

  /* =======================================================
     SEARCH
  ======================================================= */

  const filteredEmails =
    emails.filter((email) => {
      const query =
        search
          .toLowerCase()
          .trim();

      if (!query) {
        return true;
      }

      return (
        email.recipient
          .toLowerCase()
          .includes(query) ||
        email.subject
          .toLowerCase()
          .includes(query)
      );
    });

  /* =======================================================
     DASHBOARD
  ======================================================= */

  return (
    <div className="min-h-screen bg-white text-[#202124]">
      <div className="flex min-h-screen">

        {/* =================================================
            SIDEBAR
        ================================================= */}

        <aside className="flex w-[130px] shrink-0 flex-col border-r border-[#eeeeee] bg-white">

          {/* LOGO */}

          <div className="px-[10px] pt-[9px]">
            <div className="flex h-[38px] items-center px-[10px]">
              <div className="text-[19px] font-black tracking-[-1.8px] text-[#111111]">
                outbox
              </div>
            </div>
          </div>

          {/* USER */}

          <div className="px-[9px]">
            <div className="flex h-[42px] items-center justify-between rounded-[8px] bg-[#f3f7f5] px-[8px]">

              <div className="flex min-w-0 items-center gap-[7px]">

                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.name}
                    className="h-[27px] w-[27px] shrink-0 rounded-full object-cover"
                  />
                ) : (
                  <div className="flex h-[27px] w-[27px] shrink-0 items-center justify-center rounded-full bg-[#075ca8] text-[9px] text-white">
                    {user.name
                      .charAt(0)
                      .toUpperCase()}
                  </div>
                )}

                <div className="min-w-0">

                  <p className="max-w-[82px] truncate text-[8px] font-medium text-[#333333]">
                    {user.name}
                  </p>

                  <p className="max-w-[82px] truncate text-[5px] text-[#999999]">
                    {user.email}
                  </p>

                </div>
              </div>

              <ChevronDown
                size={10}
                className="text-[#888888]"
              />
            </div>
          </div>

          {/* COMPOSE */}

          <div className="px-[9px] pt-[8px]">
            <button
              type="button"
              onClick={() =>
                setShowCompose(true)
              }
              className="flex h-[30px] w-full items-center justify-center gap-[5px] rounded-[6px] border border-[#00a63c] bg-white text-[10px] font-medium text-[#00a63c] transition hover:bg-[#f0faf4]"
            >
              <Plus size={12} />
              Compose
            </button>
          </div>

          {/* CORE */}

          <div className="px-[20px] pt-[14px]">
            <p className="mb-[5px] text-[7px] uppercase tracking-[0.5px] text-[#999999]">
              Core
            </p>
          </div>

          {/* NAVIGATION */}

          <nav className="px-[5px]">

            <SidebarItem
              active={
                activeTab === "scheduled"
              }
              icon={
                <Clock3 size={12} />
              }
              label="Scheduled"
              count={
                scheduledEmails.length
              }
              onClick={() =>
                setActiveTab(
                  "scheduled",
                )
              }
            />

            <SidebarItem
              active={
                activeTab === "sent"
              }
              icon={
                <Send size={12} />
              }
              label="Sent"
              count={
                sentEmails.length
              }
              onClick={() =>
                setActiveTab("sent")
              }
            />

          </nav>

          {/* BOTTOM */}

          <div className="mt-auto border-t border-[#eeeeee] p-[8px]">

            <button
              type="button"
              className="flex h-[28px] w-full items-center gap-[7px] rounded-[5px] px-[8px] text-[8px] text-[#777777] hover:bg-[#f7f7f7]"
            >
              <Settings size={12} />
              Settings
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="mt-[2px] flex h-[28px] w-full items-center gap-[7px] rounded-[5px] px-[8px] text-[8px] text-[#777777] hover:bg-[#fff5f5]"
            >
              <LogOut size={12} />
              Logout
            </button>

          </div>
        </aside>

        {/* =================================================
            MAIN
        ================================================= */}

        <main className="min-w-0 flex-1 bg-white">

          {/* TOP BAR */}

          <header className="flex h-[44px] items-center border-b border-[#eeeeee] px-[14px]">

            <div className="relative w-[340px]">

              <Search
                size={12}
                className="absolute left-[10px] top-1/2 -translate-y-1/2 text-[#999999]"
              />

              <input
                value={search}
                onChange={(event) =>
                  setSearch(
                    event.target.value,
                  )
                }
                placeholder="Search"
                className="h-[27px] w-full rounded-[7px] bg-[#f5f7f6] pl-[29px] pr-[10px] text-[8px] text-[#333333] outline-none placeholder:text-[#a5a5a5] focus:bg-white focus:ring-1 focus:ring-[#dddddd]"
              />

            </div>

            <button
              type="button"
              title="Filter"
              className="ml-[12px] text-[#9b9b9b] hover:text-[#555555]"
            >
              <SlidersHorizontal
                size={11}
              />
            </button>

            <button
              type="button"
              title="Refresh"
              onClick={fetchEmails}
              className="ml-[10px] text-[#9b9b9b] hover:text-[#555555]"
            >
              <RefreshCw
                size={11}
              />
            </button>

            <div className="ml-auto flex items-center gap-[9px]">

              {user.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.name}
                  className="h-[31px] w-[31px] rounded-full object-cover"
                />
              ) : (
                <div className="flex h-[31px] w-[31px] items-center justify-center rounded-full bg-[#075ca8] text-[10px] text-white">
                  {user.name
                    .charAt(0)
                    .toUpperCase()}
                </div>
              )}

              <span className="max-w-[130px] truncate text-[9px] font-medium text-[#333333]">
                {user.name}
              </span>

              <button
                type="button"
                onClick={handleLogout}
                title="Logout"
                className="ml-[6px] p-[4px] text-[#999999] hover:text-[#555555]"
              >
                <LogOut size={12} />
              </button>

            </div>

          </header>

          {/* CONTENT */}

          <section className="px-[14px] pt-[10px]">

            <div className="mb-[6px]">

              <h1 className="text-[11px] font-medium text-[#222222]">
                {activeTab ===
                "scheduled"
                  ? "Scheduled"
                  : "Sent"}
              </h1>

              <p className="mt-[1px] text-[5px] text-[#999999]">
                {
                  filteredEmails.length
                }{" "}
                emails
              </p>

            </div>

            {error && (
              <div className="mb-[8px] rounded-[5px] bg-[#fff7f7] px-[10px] py-[8px] text-[8px] text-[#d64545]">
                {error}
              </div>
            )}

            {loading ? (
              <div className="flex min-h-[250px] items-center justify-center">
                <p className="text-[9px] text-[#999999]">
                  Loading emails...
                </p>
              </div>
            ) : filteredEmails.length ===
              0 ? (
              <EmptyState
                message={
                  activeTab ===
                  "scheduled"
                    ? "No scheduled emails"
                    : "No sent emails"
                }
              />
            ) : (
              <div className="w-full h-[60px] overflow-y-auto">
  {filteredEmails.map(
    (email) => (
      <EmailRow
        key={email.id}
        email={email}
        scheduled={
          activeTab === "scheduled"
        }
        onOpen={() =>
          setSelectedEmail(email)
        }
      />
    ),
  )}
</div>
            )}

          </section>
        </main>
      </div>

      {/* COMPOSE */}

      {showCompose && (
        <ComposeModal
          user={user}
          userId={user.id}
          onClose={() =>
            setShowCompose(false)
          }
          onScheduled={fetchEmails}
        />
      )}
    </div>
  );
}

/* =========================================================
   SIDEBAR ITEM
========================================================= */

function SidebarItem({
  active,
  icon,
  label,
  count,
  onClick,
}: {
  active: boolean;
  icon: ReactNode;
  label: string;
  count: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`mb-[2px] flex h-[31px] w-full items-center gap-[8px] rounded-[5px] px-[8px] ${
        active
          ? "bg-[#edf9f1] text-[#00a63c]"
          : "text-[#777777] hover:bg-[#f7f7f7]"
      }`}
    >
      {icon}

      <span className="flex-1 truncate text-left text-[8px] font-medium">
        {label}
      </span>

      <span className="text-[7px] text-[#777777]">
        {count}
      </span>
    </button>
  );
}

function EmailRow({
  email,
  scheduled,
  onOpen,
}: {
  email: EmailItem;
  scheduled: boolean;
  onOpen: () => void;
}) {
  const recipientName =
    getRecipientName(email.recipient);

  return (
    <div
      onClick={onOpen}
      className="group flex h-[30px] cursor-pointer items-center border-b border-[#eeeeee] px-[3px] hover:bg-[#fafafa]"
    >
      {/* Recipient */}
      <div className="flex w-[150px] shrink-0 items-center">
        <div className="flex h-[19px] w-[19px] shrink-0 items-center justify-center rounded-full bg-[#e8f6ed] text-[6px] font-medium text-[#00a63c]">
          {recipientName.charAt(0).toUpperCase()}
        </div>

        <div className="ml-[6px] min-w-0">
          <p className="truncate text-[6px] font-medium text-[#222222]">
            To: {recipientName}
          </p>

          <p className="truncate text-[5px] text-[#999999]">
            {email.recipient}
          </p>
        </div>
      </div>

      {/* Status */}
      <div className="w-[82px] shrink-0">
        <span
          className={`inline-flex items-center rounded-full px-[5px] py-[2px] text-[5px] font-medium ${
            scheduled
              ? "bg-[#fff0dc] text-[#f08b2d]"
              : "bg-[#f0f2f2] text-[#555555]"
          }`}
        >
          {scheduled ? (
            <>
              <Clock3
                size={5}
                className="mr-[2px]"
              />
              {formatDate(
                email.scheduledAt,
              )}
            </>
          ) : (
            <>
              <span className="mr-[2px] text-[5px]">
                ✓
              </span>
              Sent
            </>
          )}
        </span>
      </div>

      {/* Subject + preview */}
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-center">
          <span className="truncate text-[6px] font-medium text-[#222222]">
            {email.subject ||
              "No subject"}
          </span>

          <span className="mx-[3px] shrink-0 text-[5px] text-[#b5b5b5]">
            -
          </span>

          <span className="truncate text-[5px] text-[#a0a0a0]">
            {email.failureReason ||
              (scheduled
                ? "Hi John, just wanted to follow up on our meeting..."
                : "Thanks for the update, Sarah. Looks good!")}
          </span>
        </div>
      </div>

      {/* Star */}
      <button
        type="button"
        title="Star"
        onClick={(event) => {
          event.stopPropagation();
        }}
        className="ml-[4px] flex h-[17px] w-[17px] shrink-0 items-center justify-center text-[#c7c7c7] hover:text-[#999999]"
      >
        <Star size={8} />
      </button>
    </div>
  );
}

/* =========================================================
   EMPTY STATE
========================================================= */

function EmptyState({
  message,
}: {
  message: string;
}) {
  return (
    <div className="flex min-h-[280px] flex-col items-center justify-center text-center">

      <div className="mb-[8px] flex h-[36px] w-[38px] items-center justify-center rounded-full bg-[#f3f7f4] text-[#00a63c]">
        <Inbox size={16} />
      </div>

      <h3 className="text-[10px] font-semibold text-[#444444]">
        {message}
      </h3>

      <p className="mt-[4px] text-[8px] text-[#aaaaaa]">
        Your emails will appear here.
      </p>

    </div>
  );
}

/* =========================================================
   COMPOSE MODAL
========================================================= */

function ComposeModal({
  user,
  userId,
  onClose,
  onScheduled,
}: {
  user: UserInfo;
  userId: number;
  onClose: () => void;
  onScheduled: () => Promise<void>;
}) {
  const [subject, setSubject] =
    useState("");

  const [body, setBody] =
    useState("");

  const [recipients, setRecipients] =
    useState<string[]>([]);

  const [recipientInput, setRecipientInput] =
    useState("");

  const [fileName, setFileName] =
    useState("");

  const [startTime, setStartTime] =
    useState("");

  const [delayMs, setDelayMs] =
    useState("00");

  const [hourlyLimit, setHourlyLimit] =
    useState("00");

  const [showSendLater, setShowSendLater] =
    useState(false);

  const [submitting, setSubmitting] =
    useState(false);

  const [message, setMessage] =
    useState("");

  /* =======================================================
     ADD RECIPIENT
  ======================================================= */

  const addRecipient = () => {
    const email =
      recipientInput
        .trim()
        .toLowerCase();

    if (!email) {
      return;
    }

    const validEmail =
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!validEmail.test(email)) {
      setMessage(
        "Please enter a valid email address.",
      );
      return;
    }

    if (
      !recipients.includes(email)
    ) {
      setRecipients((current) => [
        ...current,
        email,
      ]);
    }

    setRecipientInput("");
    setMessage("");
  };

  /* =======================================================
     RECIPIENT KEYDOWN
  ======================================================= */

  const handleRecipientKeyDown =
    (
      event: React.KeyboardEvent<HTMLInputElement>,
    ) => {
      if (
        event.key === "Enter" ||
        event.key === "," ||
        event.key === " "
      ) {
        event.preventDefault();
        addRecipient();
      }
    };

  /* =======================================================
     CSV / TXT UPLOAD
  ======================================================= */

  const handleFile = async (
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const file =
      event.target.files?.[0];

    if (!file) {
      return;
    }

    setFileName(file.name);

    try {
      const text =
        await file.text();

      const emails =
        text.match(
          /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,
        ) || [];

      const uniqueEmails = [
        ...new Set(
          emails.map((email) =>
            email.toLowerCase(),
          ),
        ),
      ];

      setRecipients(
        uniqueEmails,
      );

      setMessage("");
    } catch (error) {
      console.error(
        "File reading error:",
        error,
      );

      setMessage(
        "Unable to read the selected file.",
      );
    }
  };

  /* =======================================================
     REMOVE RECIPIENT
  ======================================================= */

  const removeRecipient = (
    email: string,
  ) => {
    setRecipients(
      (current) =>
        current.filter(
          (item) =>
            item !== email,
        ),
    );
  };

  /* =======================================================
     SCHEDULE
  ======================================================= */

  const scheduleEmails = async (
    selectedTime?: string,
  ) => {
    if (
      recipients.length === 0
    ) {
      setMessage(
        "Please add at least one recipient or upload a list.",
      );
      return;
    }

    if (!subject.trim()) {
      setMessage(
        "Please enter a subject.",
      );
      return;
    }

    if (!body.trim()) {
      setMessage(
        "Please enter your email message.",
      );
      return;
    }

    const finalStartTime =
      selectedTime || startTime;

    if (!finalStartTime) {
      setMessage(
        "Please select a date and time.",
      );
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
          startTime:
            new Date(
              finalStartTime,
            ).toISOString(),
          delayMs:
            Number(delayMs),
          hourlyLimit:
            Number(hourlyLimit),
        },
        {
          withCredentials: true,
        },
      );

      await onScheduled();
      onClose();
    } catch (error) {
      console.error(
        "Schedule error:",
        error,
      );

      if (
        axios.isAxiosError(error)
      ) {
        setMessage(
          error.response?.data
            ?.message ||
            "Failed to schedule emails.",
        );
      } else {
        setMessage(
          "Failed to schedule emails.",
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  /* =======================================================
     FORM SUBMIT
  ======================================================= */

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    await scheduleEmails();
  };

  /* =======================================================
     SEND NOW
  ======================================================= */

  const handleSendNow = async () => {
    const now =
      new Date();

    const localDate =
      new Date(
        now.getTime() -
          now.getTimezoneOffset() *
            60000,
      )
        .toISOString()
        .slice(0, 16);

    await scheduleEmails(
      localDate,
    );
  };

  /* =======================================================
     SEND LATER QUICK TIME
  ======================================================= */

  const selectTomorrow = (
    hour: number,
  ) => {
    const date =
      new Date();

    date.setDate(
      date.getDate() + 1,
    );

    date.setHours(
      hour,
      0,
      0,
      0,
    );

    const localDate =
      new Date(
        date.getTime() -
          date.getTimezoneOffset() *
            60000,
      )
        .toISOString()
        .slice(0, 16);

    setStartTime(
      localDate,
    );

    setMessage("");
  };

  return (
    <div className="fixed inset-0 z-50 bg-white">

      <div className="flex h-full flex-col">

        {/* HEADER */}

        <div className="flex h-[45px] shrink-0 items-center justify-between border-b border-[#eeeeee] px-[14px]">

          <div className="flex items-center gap-[8px]">

            <button
              type="button"
              onClick={onClose}
              className="flex h-[28px] w-[28px] items-center justify-center rounded-[4px] text-[#555555] hover:bg-[#f5f5f5]"
            >
              <ChevronLeft
                size={15}
              />
            </button>

            <div>

              <h1 className="text-[12px] font-medium text-[#222222]">
                Compose New Email
              </h1>

              <p className="mt-[2px] text-[7px] text-[#aaaaaa]">
                Create and schedule an email campaign
              </p>

            </div>

          </div>
<div className="flex items-center gap-[14px]">

  {/* Attachment */}
  <button
    type="button"
    title="Attachments"
    className="flex items-center gap-[2px] text-[#00a63c] hover:text-[#009238]"
  >
    <Paperclip
      size={15}
      strokeWidth={1.8}
    />

    <span className="text-[6px] text-[#999999]">
      1
    </span>
  </button>

  {/* Send Later */}
  <button
    type="button"
    title="Send Later"
    onClick={() =>
      setShowSendLater((value) => !value)
    }
    className={`flex items-center justify-center ${
      showSendLater
        ? "text-[#00a63c]"
        : "text-[#00a63c]"
    }`}
  >
    <Clock3
      size={15}
      strokeWidth={1.8}
    />
  </button>

  {/* Send Later button */}
  <button
    type="button"
    onClick={() =>
      setShowSendLater(true)
    }
    className="h-[27px] rounded-full border border-[#00a63c] px-[14px] text-[8px] font-medium text-[#00a63c] hover:bg-[#f1faf4]"
  >
    Send Later
  </button>

</div>
        </div>

        {/* FORM */}

        <form
          onSubmit={handleSubmit}
          className="relative flex min-h-0 flex-1 flex-col"
        >

          <div
            className={`min-h-0 flex-1 overflow-y-auto ${
              showSendLater
                ? "pr-[310px]"
                : ""
            }`}
          >

            <div className="mx-auto w-full max-w-[730px] px-[20px] py-[8px]">

              {/* FROM */}

              <div className="flex h-[38px] items-center border-b border-[#eeeeee]">

                <span className="w-[58px] text-[8px] text-[#777777]">
                  From
                </span>

                <div className="flex items-center gap-[7px] text-[8px] text-[#333333]">

                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.name}
                      className="h-[19px] w-[19px] rounded-full object-cover"
                    />
                  ) : (
                    <div className="flex h-[19px] w-[19px] items-center justify-center rounded-full bg-[#e8f5ed] text-[7px] font-semibold text-[#00a63c]">
                      {user.name.charAt(0).toUpperCase()}
                    </div>
                  )}

                  {user.email}

                </div>
              </div>

              {/* TO */}

              <div className="flex min-h-[36px] items-center border-b border-[#eeeeee]">

                <span className="w-[58px] shrink-0 text-[8px] text-[#777777]">
                  To
                </span>

                <div className="flex flex-1 flex-wrap items-center gap-[5px]">

                  {recipients.map(
                    (email) => (
                      <span
                        key={email}
                        className="flex items-center gap-[4px] rounded-full border border-[#d6eadf] bg-[#f1faf4] px-[8px] py-[3px] text-[7px] text-[#27894e]"
                      >
                        {email}

                        <button
                          type="button"
                          onClick={() =>
                            removeRecipient(
                              email,
                            )
                          }
                          className="text-[#77a98a] hover:text-[#d64545]"
                        >
                          ×
                        </button>
                      </span>
                    ),
                  )}

                  <input
                    value={
                      recipientInput
                    }
                    onChange={(
                      event,
                    ) =>
                      setRecipientInput(
                        event.target.value,
                      )
                    }
                    onKeyDown={
                      handleRecipientKeyDown
                    }
                    onBlur={
                      addRecipient
                    }
                    placeholder={
                      recipients.length
                        ? "Add recipient"
                        : "recipient@example.com"
                    }
                    className="h-[28px] min-w-[180px] flex-1 bg-transparent text-[8px] text-[#333333] outline-none placeholder:text-[#aaaaaa]"
                  />

                  <label className="flex cursor-pointer items-center gap-[3px] text-[8px] font-medium text-[#00a63c]">

                    ↑ Upload List

                    <input
                      type="file"
                      accept=".csv,.txt"
                      className="hidden"
                      onChange={
                        handleFile
                      }
                    />

                  </label>

                </div>
              </div>

              {/* SUBJECT */}

              <div className="flex h-[36px] items-center border-b border-[#eeeeee]">

                <span className="w-[58px] text-[8px] text-[#777777]">
                  Subject
                </span>

                <input
                  required
                  value={
                    subject
                  }
                  onChange={(
                    event,
                  ) =>
                    setSubject(
                      event.target.value,
                    )
                  }
                  placeholder="Subject"
                  className="h-full flex-1 bg-transparent text-[10px] text-[#333333] outline-none placeholder:text-[#aaaaaa]"
                />

              </div>

              {/* SETTINGS */}

              <div className="flex h-[38px] items-center gap-[22px] border-b border-[#eeeeee]">

                <div className="flex items-center gap-[7px]">

                  <span className="text-[8px] text-[#777777]">
                    Delay between 2 emails
                  </span>

                  <input
                    type="text"
                    inputMode="numeric"
                    value={
                      delayMs
                    }
                    onChange={(
                      event,
                    ) => {
                      const value =
                        event.target.value.replace(
                          /\D/g,
                          "",
                        );

                      setDelayMs(
                        value,
                      );
                    }}
                    className="h-[24px] w-[42px] rounded-[3px] border border-[#dddddd] px-[4px] text-center text-[9px] outline-none focus:border-[#00a63c]"
                  />

                </div>

                <div className="flex items-center gap-[7px]">

                  <span className="text-[8px] text-[#777777]">
                    Hourly Limit
                  </span>

                  <input
                    type="text"
                    inputMode="numeric"
                    value={
                      hourlyLimit
                    }
                    onChange={(
                      event,
                    ) => {
                      const value =
                        event.target.value.replace(
                          /\D/g,
                          "",
                        );

                      setHourlyLimit(
                        value,
                      );
                    }}
                    className="h-[24px] w-[42px] rounded-[3px] border border-[#dddddd] px-[4px] text-center text-[9px] outline-none focus:border-[#00a63c]"
                  />

                </div>
              </div>

              {/* EDITOR */}

              <div className="mt-[12px] overflow-hidden rounded-[5px] border border-[#eeeeee]">

                <div className="flex h-[36px] items-center gap-[14px] border-b border-[#eeeeee] px-[12px] text-[10px] text-[#777777]">

                  <button
                    type="button"
                    title="Undo"
                  >
                    ↶
                  </button>

                  <button
                    type="button"
                    title="Redo"
                  >
                    ↷
                  </button>

                  <span className="h-[15px] w-px bg-[#eeeeee]" />

                  <button
                    type="button"
                    className="font-bold"
                  >
                    B
                  </button>

                  <button
                    type="button"
                    className="italic"
                  >
                    I
                  </button>

                  <button
                    type="button"
                    className="underline"
                  >
                    U
                  </button>

                  <span className="h-[15px] w-px bg-[#eeeeee]" />

                  <button
                    type="button"
                  >
                    ≡
                  </button>

                  <button
                    type="button"
                  >
                    ☷
                  </button>

                  <button
                    type="button"
                  >
                    🔗
                  </button>

                  <button
                    type="button"
                  >
                    🖼
                  </button>

                </div>

                <textarea
                  required
                  value={body}
                  onChange={(
                    event,
                  ) =>
                    setBody(
                      event.target.value,
                    )
                  }
                  placeholder="Type Your Reply..."
                 className="h-[250px] w-full resize-none border-0 px-[14px] py-[12px] text-[9px] leading-[1.6] text-[#333333] outline-none placeholder:text-[#aaaaaa]"
                />

              </div>

              {fileName && (
                <div className="mt-[6px] text-[7px] text-[#999999]">
                  Uploaded:{" "}
                  {fileName} ·{" "}
                  {recipients.length}{" "}
                  {recipients.length ===
                  1
                    ? "recipient"
                    : "recipients"}
                </div>
              )}

              {message && (
                <div className="mt-[8px] rounded-[4px] bg-[#fff5f5] px-[10px] py-[7px] text-[8px] text-[#d64545]">
                  {message}
                </div>
              )}

            </div>
          </div>

          {/* FOOTER */}

          <div className="flex h-[45px] shrink-0 items-center justify-between border-t border-[#eeeeee] bg-white px-[14px]">

            <span className="text-[8px] text-[#999999]">
              {recipients.length >
              0
                ? `${recipients.length} recipient${
                    recipients.length ===
                    1
                      ? ""
                      : "s"
                  }`
                : "No recipients added"}
            </span>

            <div className="flex items-center gap-[8px]">

              <button
                type="button"
                onClick={
                  handleSendNow
                }
                disabled={
                  submitting
                }
                className="flex h-[31px] items-center gap-[5px] rounded-[4px] border border-[#00a63c] bg-white px-[15px] text-[9px] font-medium text-[#00a63c] hover:bg-[#f1faf4] disabled:opacity-50"
              >
                <Send size={11} />

                {submitting
                  ? "Sending..."
                  : "Send"}
              </button>

              <button
                type="button"
                onClick={() =>
                  setShowSendLater(
                    (value) =>
                      !value,
                  )
                }
                className="flex h-[31px] items-center gap-[5px] rounded-[4px] bg-[#00a63c] px-[15px] text-[9px] font-medium text-white hover:bg-[#009238]"
              >
                <Clock3 size={11} />

                Send Later
              </button>

            </div>
          </div>

          {/* SEND LATER */}

          {showSendLater && (
            <div className="absolute bottom-[58px] right-0 top-0 w-[205px] border-l border-[#eeeeee] bg-white shadow-[-4px_0_15px_rgba(0,0,0,0.04)]">

              <div className="flex items-center justify-between border-b border-[#eeeeee] px-[15px] py-[12px]">

                <div>

                  <h3 className="text-[10px] font-medium text-[#333333]">
                    Send Later
                  </h3>

                  <p className="mt-[2px] text-[7px] text-[#999999]">
                    Pick date & time
                  </p>

                </div>

                <button
                  type="button"
                  onClick={() =>
                    setShowSendLater(
                      false,
                    )
                  }
                  className="text-[#999999]"
                >
                  <X size={14} />
                </button>

              </div>

              <div className="space-y-[7px] p-[15px]">

                <button
                  type="button"
                  onClick={() =>
                    selectTomorrow(
                      10,
                    )
                  }
                  className="flex h-[34px] w-full items-center justify-between rounded-[4px] border border-[#eeeeee] px-[10px] text-left hover:bg-[#f5fbf7]"
                >
                  <span className="text-[8px] text-[#444444]">
                    Tomorrow 10:00 AM
                  </span>

                  <span className="text-[7px] text-[#00a63c]">
                    Select
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    selectTomorrow(
                      12,
                    )
                  }
                  className="flex h-[34px] w-full items-center justify-between rounded-[4px] border border-[#eeeeee] px-[10px] text-left hover:bg-[#f5fbf7]"
                >
                  <span className="text-[8px] text-[#444444]">
                    Tomorrow 12:00 PM
                  </span>

                  <span className="text-[7px] text-[#00a63c]">
                    Select
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    selectTomorrow(
                      15,
                    )
                  }
                  className="flex h-[34px] w-full items-center justify-between rounded-[4px] border border-[#eeeeee] px-[10px] text-left hover:bg-[#f5fbf7]"
                >
                  <span className="text-[8px] text-[#444444]">
                    Tomorrow 3:00 PM
                  </span>

                  <span className="text-[7px] text-[#00a63c]">
                    Select
                  </span>
                </button>

                <div className="pt-[8px]">

                  <label className="mb-[5px] block text-[8px] text-[#777777]">
                    Custom date & time
                  </label>

                  <input
                    type="datetime-local"
                    value={
                      startTime
                    }
                    onChange={(
                      event,
                    ) => {
                      setStartTime(
                        event.target.value,
                      );
                      setMessage("");
                    }}
                    className="h-[31px] w-full rounded-[4px] border border-[#dddddd] px-[8px] text-[8px] outline-none focus:border-[#00a63c]"
                  />

                </div>
              </div>

              <div className="absolute bottom-0 left-0 right-0 flex justify-end gap-[6px] border-t border-[#eeeeee] p-[10px]">

                <button
                  type="button"
                  onClick={() =>
                    setShowSendLater(
                      false,
                    )
                  }
                  className="h-[28px] rounded-[4px] px-[11px] text-[8px] text-[#555555]"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  disabled={
                    submitting ||
                    !startTime
                  }
                  onClick={() =>
                    scheduleEmails()
                  }
                  className="h-[28px] rounded-[4px] bg-[#00a63c] px-[14px] text-[8px] font-medium text-white disabled:opacity-50"
                >
                  {submitting
                    ? "Sending..."
                    : "Done"}
                </button>

              </div>

            </div>
          )}

        </form>
      </div>
    </div>
  );
}

/* =========================================================
   EMAIL DETAIL
========================================================= */

function EmailDetail({
  email,
  onBack,
}: {
  email: EmailItem;
  onBack: () => void;
}) {
  const dateText =
    formatDate(
      email.scheduledAt ||
        email.sentAt,
    );

  return (
    <div className="min-h-screen bg-white text-[#333333]">

      {/* HEADER */}

      <header className="flex h-[44px] items-center border-b border-[#eeeeee] px-[8px]">

        <button
          type="button"
          onClick={onBack}
          title="Back"
          className="flex h-[26px] w-[26px] items-center justify-center text-[#555555] hover:bg-[#f5f5f5]"
        >
          <ChevronLeft size={14} />
        </button>

        <span className="ml-[4px] truncate text-[10px] font-medium text-[#333333]">
          {email.subject ||
            "No subject"}
        </span>

        <div className="ml-auto flex items-center gap-[10px] text-[#aaaaaa]">

          <button
            type="button"
            title="Star"
            className="hover:text-[#777777]"
          >
            <Star size={11} />
          </button>

          <button
            type="button"
            title="Archive"
            className="hover:text-[#777777]"
          >
            ▣
          </button>

          <button
            type="button"
            title="Delete"
            className="hover:text-[#777777]"
          >
            ♧
          </button>

          <div className="flex h-[22px] w-[22px] items-center justify-center rounded-full bg-[#e8eef5] text-[8px] font-medium text-[#4b6a89]">
            {email.recipient
              .charAt(0)
              .toUpperCase()}
          </div>

        </div>
      </header>

      {/* EMAIL */}

      <main className="mx-auto w-full max-w-[720px] px-[28px] py-[18px]">

        {/* SENDER */}

        <div className="flex items-start justify-between">

          <div className="flex items-start gap-[8px]">

            <div className="flex h-[22px] w-[22px] items-center justify-center rounded-full bg-[#08b66a] text-[8px] font-semibold text-white">
              A
            </div>

            <div>

              <div className="flex items-center gap-[5px]">

                <span className="text-[8px] font-semibold text-[#333333]">
                  Amanda Clark
                </span>

                <span className="text-[7px] text-[#999999]">
                  &lt;sender@example.com&gt;
                </span>

              </div>

              <p className="mt-[2px] text-[6px] text-[#999999]">
                to{" "}
                {email.recipient}
              </p>

            </div>
          </div>

          <span className="text-[6px] text-[#999999]">
            {dateText}
          </span>

        </div>

        {/* BODY */}

        <div className="ml-[30px] mt-[22px] text-[8px] leading-[1.8] text-[#555555]">

          <p>
            Hey Oliver,
          </p>

          <p className="mt-[11px]">
            You've just RECEIVED something
          </p>

          {/* HIGHLIGHT */}

          <div className="my-[12px] border-l-[2px] border-[#f2b300] bg-[#fffbe7] px-[9px] py-[7px] text-[7px] font-medium text-[#555555]">

            <p className="font-semibold">
              ⚡ Extremely Exclusive—Only 4 Spots Worldwide Per Year | $25,000 Investment
            </p>

            <p className="mt-[3px]">
              ⚡ To explore securing your private transformation,
              simply reply right now with "FLY OUT FX".
            </p>

          </div>

          <p>
            Your coach for world-class performance,
          </p>

          <p className="mt-[5px]">
            Grant
          </p>

          <p className="mt-[10px] italic">
            P.S. Always remember that you can develop world class technique! 🚀
          </p>

          {/* ATTACHMENTS */}

          <div className="mt-[10px] flex gap-[9px]">

            <AttachmentCard
              name="Tennis_Coach_Profile.png"
            />

            <AttachmentCard
              name="Tennis_Coach_Profile2.png"
            />

          </div>

        </div>
      </main>
    </div>
  );
}

/* =========================================================
   ATTACHMENT CARD
========================================================= */

function AttachmentCard({
  name,
}: {
  name: string;
}) {
  return (
    <div className="w-[82px]">

      <div className="flex h-[52px] items-center justify-center overflow-hidden rounded-[3px] bg-[#e7eef5]">
        <div className="text-[21px]">
          🎾
        </div>
      </div>

      <p className="mt-[3px] truncate text-[6px] text-[#555555]">
        {name}
      </p>

      <p className="text-[5px] text-[#999999]">
        1.2 MB
      </p>

    </div>
  );
}

/* =========================================================
   HELPERS
========================================================= */

function getRecipientName(
  email: string,
) {
  return email
    .split("@")[0]
    .replace(
      /[._-]/g,
      " ",
    )
    .replace(
      /\b\w/g,
      (letter) =>
        letter.toUpperCase(),
    );
}

function formatDate(
  value?: string,
) {
  if (!value) {
    return "-";
  }

  return new Date(
    value,
  ).toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default App;