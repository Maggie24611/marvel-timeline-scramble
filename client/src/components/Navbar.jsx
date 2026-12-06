import { Link, useLocation } from 'react-router-dom';
import { Atom, ShieldAlert, Play, Radio, UserCheck } from 'lucide-react';

export default function Navbar({ connected, participant, eventStatus }) {
  const { pathname } = useLocation();

  const navItems = [
    { to: '/', label: 'Portal', icon: Atom },
    { to: participant ? '/play' : '/register', label: participant ? 'Timeline Arena' : 'Enter Event', icon: Play },
    { to: '/admin', label: 'TVA Admin', icon: ShieldAlert }
  ];

  const statusColors = {
    active: 'border-emerald-400/40 bg-emerald-500/10 text-emerald-300',
    lobby: 'border-amber-400/40 bg-amber-500/10 text-amber-300',
    paused: 'border-orange-400/40 bg-orange-500/10 text-orange-300',
    ended: 'border-red-400/40 bg-red-500/10 text-red-300'
  };

  return (
    <header className="sticky top-0 z-40 border-b border-purple-500/20 bg-[#070812]/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link to="/" className="group flex items-center gap-3">
          <div className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-purple-400/40 bg-gradient-to-br from-purple-600/30 via-sky-500/20 to-red-600/30 shadow-[0_0_20px_rgba(168,85,247,0.35)] transition group-hover:scale-105">
            <Atom className="h-5 w-5 text-purple-300 transition-transform duration-500 group-hover:rotate-90" />
          </div>
          <div className="leading-tight">
            <div className="font-display text-xs font-extrabold tracking-widest text-white sm:text-sm">
              MARVEL TIMELINE <span className="text-purple-400">SCRAMBLE</span>
            </div>
            <div className="font-hud text-[11px] font-semibold tracking-[0.22em] text-sky-300/80 uppercase">
              Rebuild The Multiverse
            </div>
          </div>
        </Link>

        <nav className="hidden items-center gap-1.5 md:flex">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.to || (item.to === '/play' && pathname === '/results');
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`font-hud flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold tracking-wider uppercase transition ${
                  active
                    ? 'border border-purple-400/50 bg-purple-500/20 text-white shadow-[0_0_18px_rgba(168,85,247,0.3)]'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          {participant && (
            <Link
              to="/play"
              className="hidden items-center gap-1.5 rounded-full border border-sky-400/35 bg-sky-500/10 px-3 py-1 text-xs font-medium text-sky-200 sm:flex"
            >
              <UserCheck className="h-3.5 w-3.5 text-sky-400" />
              <span className="max-w-[120px] truncate">{participant.full_name}</span>
            </Link>
          )}

          {eventStatus && (
            <span
              className={`font-hud hidden rounded-full border px-2.5 py-0.5 text-[11px] font-bold tracking-widest uppercase sm:inline-flex ${
                statusColors[eventStatus] || statusColors.active
              }`}
            >
              {eventStatus}
            </span>
          )}

          <div
            title={connected ? 'Live Multiverse Telemetry Connected' : 'Reconnecting...'}
            className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
              connected
                ? 'border-emerald-400/40 bg-emerald-500/10 text-emerald-300'
                : 'border-amber-400/40 bg-amber-500/10 text-amber-300'
            }`}
          >
            <Radio className={`h-3 w-3 ${connected ? 'animate-pulse' : ''}`} />
            <span className="hidden lg:inline">{connected ? 'LIVE' : 'SYNC'}</span>
          </div>
        </div>
      </div>

      {/* Mobile bottom quick nav */}
      <div className="flex items-center justify-around border-t border-white/5 px-2 py-1.5 md:hidden">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`font-hud flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold uppercase ${
                active ? 'bg-purple-500/20 text-purple-200' : 'text-slate-400'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label.split(' ')[0]}
            </Link>
          );
        })}
      </div>
    </header>
  );
}
