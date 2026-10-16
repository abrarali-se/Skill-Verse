const stats = [
  { label: "Total students", value: "1,248", change: "+12.4%", tone: "emerald" },
  { label: "Active mentors", value: "86", change: "+4.1%", tone: "sky" },
  { label: "Skills matched", value: "2,340", change: "+18.7%", tone: "violet" },
  { label: "Retention rate", value: "94.2%", change: "+2.3%", tone: "amber" },
];

const roster = [
  { name: "Abrar Ali", role: "Frontend Mentor", batch: "Batch 07", status: "Online", rating: "4.9" },
  { name: "Maya Chen", role: "Product Design", batch: "Batch 08", status: "In review", rating: "4.8" },
  { name: "Zain Malik", role: "Fullstack Coach", batch: "Batch 06", status: "Online", rating: "4.9" },
  { name: "Sara Nadeem", role: "AI Specialist", batch: "Batch 09", status: "Offline", rating: "4.7" },
  { name: "Hamza Khan", role: "Data Analyst", batch: "Batch 06", status: "In review", rating: "4.6" },
  { name: "Aisha Rahman", role: "Community Lead", batch: "Batch 07", status: "Online", rating: "5.0" },
];

const quickActions = [
  "Approve mentor applications",
  "Review upcoming sessions",
  "Verify student profiles",
  "Send launch reminders",
];

const skillGroups = [
  { title: "Frontend", members: 238, progress: 82 },
  { title: "Backend", members: 204, progress: 76 },
  { title: "AI / ML", members: 176, progress: 68 },
  { title: "Design", members: 154, progress: 88 },
];

const toneMap: Record<string, string> = {
  emerald: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  sky: "bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
  violet: "bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300",
  amber: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
};

const statusMap: Record<string, string> = {
  Online: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  "In review": "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  Offline: "bg-slate-200 text-slate-700 dark:bg-slate-700/70 dark:text-slate-200",
};

export default function AdminPanelPage() {
  return (
    <main className="min-h-screen bg-[#f5f8f6] px-4 py-6 text-[#17241e] md:px-6 lg:px-8 dark:bg-[#08130e] dark:text-[#edf5ef]">
      <div className="mx-auto max-w-7xl">
        <header className="mb-6 flex flex-col gap-4 rounded-[28px] border border-[#e4ece6] bg-white/80 p-4 shadow-[0_10px_30px_rgba(14,32,23,0.04)] backdrop-blur-sm dark:border-[#1d3128] dark:bg-[#0d1b16]/80 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#247b50] dark:text-[#8ed3ac]">
              Skillverse admin
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight md:text-3xl">Operations overview</h1>
          </div>

          <div className="flex items-center gap-3">
            <nav className="hidden items-center gap-2 rounded-full border border-[#e4ece6] bg-[#f6faf7] p-1 text-sm dark:border-[#1d3128] dark:bg-[#0f211a] md:flex">
              {['Overview', 'Roster', 'Mentors', 'Reports'].map((item, index) => (
                <button
                  key={item}
                  className={`rounded-full px-3 py-2 font-medium transition ${
                    index === 0
                      ? 'bg-white text-[#17241e] shadow-sm dark:bg-[#163128] dark:text-[#edf5ef]'
                      : 'text-[#66766e] hover:text-[#17241e] dark:text-[#9aada2] dark:hover:text-[#edf5ef]'
                  }`}
                  type="button"
                >
                  {item}
                </button>
              ))}
            </nav>

            <div className="flex items-center gap-3 rounded-full border border-[#e4ece6] bg-[#f6faf7] px-3 py-2 dark:border-[#1d3128] dark:bg-[#0f211a]">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#dfeee5] text-sm font-bold text-[#247b50] dark:bg-[#163128] dark:text-[#8ed3ac]">
                AA
              </div>
              <div className="hidden text-left sm:block">
                <p className="text-sm font-semibold">Abrar Ali</p>
                <p className="text-[11px] text-[#66766e] dark:text-[#9aada2]">Admin</p>
              </div>
            </div>
          </div>
        </header>

        <section className="mb-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => (
            <div key={stat.label} className="rounded-[24px] border border-[#e4ece6] bg-white p-5 shadow-[0_8px_24px_rgba(15,32,23,0.03)] dark:border-[#1d3128] dark:bg-[#0d1b16]">
              <div className="mb-4 flex items-center justify-between">
                <span className="text-sm font-medium text-[#66766e] dark:text-[#9aada2]">{stat.label}</span>
                <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${toneMap[stat.tone]}`}>
                  {stat.change}
                </span>
              </div>
              <p className="text-3xl font-bold tracking-tight">{stat.value}</p>
            </div>
          ))}
        </section>

        <section className="grid gap-6 xl:grid-cols-[1.6fr_0.9fr]">
          <div className="rounded-[28px] border border-[#e4ece6] bg-white p-5 shadow-[0_10px_30px_rgba(14,32,23,0.04)] dark:border-[#1d3128] dark:bg-[#0d1b16]">
            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#247b50] dark:text-[#8ed3ac]">
                  Roster
                </p>
                <h2 className="mt-2 text-xl font-bold">Community leaders</h2>
              </div>
              <button type="button" className="rounded-full bg-[#1d7d4b] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#186a42]">
                Export roster
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full border-separate border-spacing-y-2 text-left text-sm">
                <thead>
                  <tr className="text-[#66766e] dark:text-[#9aada2]">
                    <th className="px-3 py-2 font-medium">Name</th>
                    <th className="px-3 py-2 font-medium">Role</th>
                    <th className="px-3 py-2 font-medium">Batch</th>
                    <th className="px-3 py-2 font-medium">Status</th>
                    <th className="px-3 py-2 font-medium">Rating</th>
                  </tr>
                </thead>
                <tbody>
                  {roster.map((person) => (
                    <tr key={person.name} className="rounded-2xl bg-[#f7faf8] text-[#17241e] dark:bg-[#0f211a] dark:text-[#edf5ef]">
                      <td className="rounded-l-2xl px-3 py-3 font-semibold">{person.name}</td>
                      <td className="px-3 py-3 text-[#4a5d54] dark:text-[#b8c9be]">{person.role}</td>
                      <td className="px-3 py-3">{person.batch}</td>
                      <td className="px-3 py-3">
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusMap[person.status]}`}>
                          {person.status}
                        </span>
                      </td>
                      <td className="rounded-r-2xl px-3 py-3 text-[#247b50] dark:text-[#8ed3ac]">★ {person.rating}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <aside className="space-y-6">
            <div className="rounded-[28px] border border-[#e4ece6] bg-white p-5 shadow-[0_10px_30px_rgba(14,32,23,0.04)] dark:border-[#1d3128] dark:bg-[#0d1b16]">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#247b50] dark:text-[#8ed3ac]">
                Quick actions
              </p>
              <ul className="mt-4 space-y-3">
                {quickActions.map((action) => (
                  <li key={action} className="flex items-center gap-3 rounded-2xl bg-[#f7faf8] px-3 py-3 text-sm font-medium text-[#273a2f] dark:bg-[#0f211a] dark:text-[#edf5ef]">
                    <span className="inline-flex h-2.5 w-2.5 rounded-full bg-[#1d7d4b]" />
                    {action}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-[28px] border border-[#e4ece6] bg-white p-5 shadow-[0_10px_30px_rgba(14,32,23,0.04)] dark:border-[#1d3128] dark:bg-[#0d1b16]">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#247b50] dark:text-[#8ed3ac]">
                Skill demand
              </p>
              <div className="mt-5 space-y-4">
                {skillGroups.map((group) => (
                  <div key={group.title}>
                    <div className="mb-2 flex items-center justify-between text-sm">
                      <span className="font-medium">{group.title}</span>
                      <span className="text-[#66766e] dark:text-[#9aada2]">{group.members}</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-[#eaf0ec] dark:bg-[#132c23]">
                      <div
                        className="h-2.5 rounded-full bg-gradient-to-r from-[#1d7d4b] to-[#7ec49a]"
                        style={{ width: `${group.progress}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </section>
      </div>
    </main>
  );
}
