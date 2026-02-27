import React, { useState, useEffect, useRef } from 'react';
import { 
  Calendar as CalendarIcon, 
  Users, 
  MessageSquare, 
  LayoutDashboard, 
  Plus, 
  Trash2, 
  FileText, 
  Image as ImageIcon,
  ChevronRight,
  Search,
  Settings,
  LogOut,
  Bell,
  CheckCircle2,
  MapPin,
  Sun,
  Moon,
  Download,
  Clock,
  ClipboardList
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, addMonths, subMonths } from 'date-fns';
import { cn } from './lib/utils';
import { User, Event, ChatRoom, ChatMessage, Form, Album, MediaItem, Activity, RSVP, RideGroup } from './types';

// --- Components ---

const Sidebar = ({ activeTab, setActiveTab, currentUser, users, onSwitchUser, monoMode }: {
  activeTab: string,
  setActiveTab: (t: string) => void,
  currentUser: User | null,
  users: User[],
  onSwitchUser: (u: User) => void,
  monoMode: boolean
}) => {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'calendar', label: 'Calendar', icon: CalendarIcon },
    { id: 'roster', label: 'Roster', icon: Users },
    { id: 'chat', label: 'Chat', icon: MessageSquare },
    { id: 'forms', label: 'Forms', icon: FileText },
    { id: 'media', label: 'Media', icon: ImageIcon },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const [showUserSwitcher, setShowUserSwitcher] = useState(false);

  const s = monoMode
    ? { bg: 'bg-zinc-900', border: 'border-zinc-700', title: 'text-zinc-100', sub: 'text-zinc-400', active: 'bg-zinc-700 text-zinc-100', hover: 'hover:bg-zinc-800 hover:text-zinc-100', icon: 'text-zinc-100', popover: 'bg-zinc-800 border-zinc-700', popoverText: 'text-zinc-300', popoverBorder: 'border-zinc-700', userBtn: 'hover:bg-zinc-800 hover:border-zinc-700', avatar: 'bg-zinc-700 text-zinc-100', userName: 'text-zinc-100', userRole: 'text-zinc-400' }
    : { bg: 'bg-white', border: 'border-zinc-200', title: 'text-zinc-900', sub: 'text-zinc-500', active: 'bg-orange-50 text-orange-600', hover: 'hover:bg-zinc-50 hover:text-zinc-900', icon: 'text-orange-600', popover: 'bg-white border-zinc-200', popoverText: 'text-zinc-500', popoverBorder: 'border-zinc-100', userBtn: 'hover:bg-zinc-50 hover:border-zinc-200', avatar: 'bg-orange-100 text-orange-600', userName: 'text-zinc-900', userRole: 'text-zinc-500' };

  return (
    <div className={cn("w-64 h-screen flex flex-col border-r transition-colors duration-300", s.bg, s.border)}>
      <div className="p-6 flex flex-col min-w-0">
        <span className={cn("font-bold tracking-tight text-sm leading-tight", s.title)}>Petaluma Composite MTB Team</span>
        <span className={cn("text-[10px] uppercase tracking-wider font-medium truncate", s.sub)}>NORCAL · NICA</span>
      </div>

      <nav className="flex-1 px-4 py-4 space-y-1">
        {menuItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={cn(
              "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 group",
              activeTab === item.id ? s.active : cn(s.hover, monoMode ? 'text-zinc-400' : 'text-zinc-500')
            )}
          >
            <item.icon className={cn("w-5 h-5", activeTab === item.id ? s.icon : '')} />
            <span className="font-medium text-sm">{item.label}</span>
          </button>
        ))}
      </nav>

      <div className={cn("p-4 border-t relative", s.border)}>
        {showUserSwitcher && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={cn("absolute bottom-full left-4 right-4 border rounded-xl p-2 mb-2 shadow-2xl z-50 max-h-48 overflow-y-auto scrollbar-hide", s.popover)}
          >
            <p className={cn("text-[10px] font-bold uppercase px-2 py-1 border-b mb-1", s.popoverText, s.popoverBorder)}>Switch User</p>
            {users.map(u => (
              <button
                key={u.id}
                onClick={() => { onSwitchUser(u); setShowUserSwitcher(false); }}
                className={cn(
                  "w-full text-left px-2 py-1.5 rounded-lg text-xs transition-colors flex items-center justify-between",
                  currentUser?.id === u.id ? s.active : cn(s.hover, s.popoverText)
                )}
              >
                <span>{u.name}</span>
                <span className="text-[8px] uppercase font-bold opacity-50">{u.role}</span>
              </button>
            ))}
          </motion.div>
        )}
        <div
          onClick={() => setShowUserSwitcher(!showUserSwitcher)}
          className={cn("flex items-center gap-3 px-3 py-2 cursor-pointer rounded-xl transition-colors border border-transparent", s.userBtn)}
        >
          <div className={cn("w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold", s.avatar)}>
            {currentUser?.name ? currentUser.name.split(' ').map(n => n[0]).join('') : '??'}
          </div>
          <div className="flex-1 min-w-0">
            <p className={cn("text-sm font-bold truncate", s.userName)}>{currentUser?.name || 'Loading...'}</p>
            <p className={cn("text-[10px] truncate uppercase font-bold tracking-wider", s.userRole)}>{currentUser?.role || '...'}</p>
          </div>
          <ChevronRight className={cn("w-4 h-4 rotate-90", monoMode ? 'text-zinc-500' : 'text-zinc-400')} />
        </div>
      </div>
    </div>
  );
};

const Dashboard = ({ events, users, activities, onNavigateToEvent }: { events: Event[], users: User[], activities: Activity[], onNavigateToEvent: (e: Event) => void }) => {
  const upcomingEvents = events
    .filter(e => new Date(e.start_date) >= new Date())
    .sort((a, b) => new Date(a.start_date).getTime() - new Date(b.start_date).getTime())
    .slice(0, 5);

  const stats = [
    { label: 'Total Athletes', value: users.filter(u => u.role === 'athlete').length, icon: Users, color: 'text-orange-600', bg: 'bg-orange-50' },
    { label: 'Upcoming Events', value: events.filter(e => new Date(e.start_date) >= new Date()).length, icon: CalendarIcon, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Team Members', value: users.length, icon: MessageSquare, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { label: 'Forms Available', value: 5, icon: FileText, color: 'text-purple-600', bg: 'bg-purple-50' },
  ];

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold text-zinc-900 tracking-tight">Team Dashboard</h1>
        <p className="text-zinc-500 mt-1 font-medium">Welcome back. Here's what's happening with Petaluma Composite.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, i) => (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            key={stat.label} 
            className="bg-white border border-zinc-200 p-6 rounded-2xl shadow-sm hover:border-orange-200 transition-colors"
          >
            <div className="flex items-center justify-between mb-4">
              <div className={cn("p-2 rounded-xl", stat.bg, stat.color)}>
                <stat.icon className="w-5 h-5" />
              </div>
            </div>
            <p className="text-zinc-500 text-sm font-bold uppercase tracking-wider">{stat.label}</p>
            <p className="text-3xl font-bold text-zinc-900 mt-1">{stat.value}</p>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden shadow-sm">
            <div className="p-6 border-b border-zinc-100 flex items-center justify-between bg-zinc-50/50">
              <h2 className="text-xl font-bold text-zinc-900">Upcoming Schedule</h2>
              <span className="text-xs font-bold text-orange-600 bg-orange-50 px-2 py-1 rounded-full uppercase">Next 5 Events</span>
            </div>
            <div className="divide-y divide-zinc-100">
              {upcomingEvents.map((event) => (
                <button key={event.id} onClick={() => onNavigateToEvent(event)} className="w-full text-left p-4 flex items-center gap-4 group hover:bg-orange-50/50 transition-colors">
                  <div className="w-14 h-14 rounded-xl bg-white border border-zinc-200 flex flex-col items-center justify-center text-zinc-900 shadow-sm group-hover:border-orange-300 transition-colors flex-shrink-0">
                    <span className="text-[10px] font-black uppercase text-orange-600">{format(new Date(event.start_date), 'MMM')}</span>
                    <span className="text-xl font-black leading-none">{format(new Date(event.start_date), 'dd')}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-zinc-900 font-bold truncate">{event.title}</h3>
                      <span className={cn("text-[8px] font-black uppercase px-1.5 py-0.5 rounded border",
                        event.type === 'race' ? 'bg-orange-50 text-orange-600 border-orange-200' :
                        event.type === 'practice' ? 'bg-blue-50 text-blue-600 border-blue-200' :
                        'bg-zinc-100 text-zinc-500 border-zinc-200'
                      )}>{event.type}</span>
                    </div>
                    <div className="flex items-center gap-4 mt-1 text-xs text-zinc-500 font-medium">
                      <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5 text-orange-500" /> {format(new Date(event.start_date), 'h:mm a')}</span>
                      <span className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5 text-orange-500" /> {event.location}</span>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-zinc-300 group-hover:text-orange-500 transition-colors flex-shrink-0" />
                </button>
              ))}
              {upcomingEvents.length === 0 && (
                <div className="p-12 text-center text-zinc-400">
                  <CalendarIcon className="w-12 h-12 mx-auto mb-4 opacity-10" />
                  <p className="font-medium">No upcoming events scheduled.</p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden shadow-sm">
            <div className="p-6 border-b border-zinc-100 bg-zinc-50/50">
              <h2 className="text-xl font-bold text-zinc-900">Recent Activity</h2>
            </div>
            <div className="p-6 space-y-6">
              {activities.map((activity, i) => (
                <div key={activity.id} className="flex gap-4 relative">
                  {i !== activities.length - 1 && <div className="absolute left-[11px] top-7 bottom-[-24px] w-[2px] bg-zinc-100" />}
                  <div className="w-6 h-6 rounded-full bg-white border-2 border-orange-500 z-10 flex items-center justify-center shadow-sm">
                    <div className="w-1.5 h-1.5 rounded-full bg-orange-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-zinc-600 leading-snug">
                      <span className="font-bold text-zinc-900">{activity.user_name}</span> {activity.details}
                    </p>
                    <p className="text-[10px] font-bold text-zinc-400 mt-1 uppercase tracking-wider">{format(new Date(activity.timestamp), 'MMM d, h:mm a')}</p>
                  </div>
                </div>
              ))}
              {activities.length === 0 && (
                <p className="text-center text-zinc-400 text-sm py-4">No recent activity.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const Calendar = ({ events, onAddEvent, onUpdateEvent, currentUser, users, openEventId, onEventOpened }: {
  events: Event[],
  onAddEvent: (e: Partial<Event>) => void,
  onUpdateEvent: (id: number, e: Partial<Event>) => void,
  currentUser: User | null,
  users: User[],
  openEventId?: number | null,
  onEventOpened?: () => void,
}) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [isCustomType, setIsCustomType] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [rsvps, setRsvps] = useState<RSVP[]>([]);

  // Ride groups
  const [rideGroups, setRideGroups] = useState<RideGroup[]>([]);
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [expandedGroupId, setExpandedGroupId] = useState<number | null>(null);
  const [newGroup, setNewGroup] = useState({ name: '', description: '' });

  useEffect(() => {
    fetch('/api/ride-groups').then(r => r.json()).then(setRideGroups).catch(() => {});
  }, []);

  // Auto-open an event when navigated from Dashboard
  useEffect(() => {
    if (openEventId && events.length > 0) {
      const ev = events.find(e => e.id === openEventId);
      if (ev) {
        setSelectedEvent(ev);
        setCurrentDate(new Date(ev.start_date));
        onEventOpened?.();
      }
    }
  }, [openEventId, events]);
  
  // For dropdown selection
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedDay, setSelectedDay] = useState(new Date().getDate());
  const [selectedHour, setSelectedHour] = useState(12);
  const [selectedMinute, setSelectedMinute] = useState(0);
  const [selectedPeriod, setSelectedPeriod] = useState<'AM' | 'PM'>('PM');

  const [newEvent, setNewEvent] = useState<Partial<Event>>({
    title: '',
    description: '',
    type: 'practice',
    location: ''
  });

  useEffect(() => {
    if (selectedEvent) {
      fetch(`/api/events/rsvps/${selectedEvent.id}`).then(res => res.json()).then(setRsvps);
    }
  }, [selectedEvent]);

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });

  const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() + i);
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();
  const hours = Array.from({ length: 12 }, (_, i) => i + 1);
  const minutes = Array.from({ length: 60 }, (_, i) => i);

  const handleSaveEvent = () => {
    let hour = selectedHour;
    if (selectedPeriod === 'PM' && hour !== 12) hour += 12;
    if (selectedPeriod === 'AM' && hour === 12) hour = 0;
    
    const date = new Date(selectedYear, selectedMonth, selectedDay, hour, selectedMinute);
    const start_date = date.toISOString();
    
    if (isEditing && selectedEvent) {
      onUpdateEvent(selectedEvent.id, { ...newEvent, start_date });
    } else {
      onAddEvent({ ...newEvent, start_date });
    }
    
    setShowAddModal(false);
    setIsEditing(false);
    setIsCustomType(false);
    setNewEvent({ title: '', description: '', type: 'practice', location: '' });
  };

  const handleRSVP = async (status: 'yes' | 'no' | 'maybe') => {
    if (!selectedEvent || !currentUser) return;
    await fetch('/api/events/rsvp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ eventId: selectedEvent.id, userId: currentUser.id, status })
    });
    fetch(`/api/events/rsvps/${selectedEvent.id}`).then(res => res.json()).then(setRsvps);
  };

  const openEditModal = (event: Event) => {
    setSelectedEvent(null);
    setIsEditing(true);
    setNewEvent(event);
    const date = new Date(event.start_date);
    setSelectedYear(date.getFullYear());
    setSelectedMonth(date.getMonth());
    setSelectedDay(date.getDate());
    let h = date.getHours();
    setSelectedPeriod(h >= 12 ? 'PM' : 'AM');
    if (h > 12) h -= 12;
    if (h === 0) h = 12;
    setSelectedHour(h);
    setSelectedMinute(date.getMinutes());
    setShowAddModal(true);
  };

  const upcomingEvents = events
    .filter(e => new Date(e.start_date) >= new Date())
    .sort((a, b) => new Date(a.start_date).getTime() - new Date(b.start_date).getTime())
    .slice(0, 10);

  const handleCreateGroup = async () => {
    if (!newGroup.name) return;
    const res = await fetch('/api/ride-groups', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(newGroup) });
    const created = await res.json();
    setRideGroups(prev => [...prev, created]);
    setNewGroup({ name: '', description: '' });
    setShowGroupModal(false);
  };

  const handleDeleteGroup = async (id: number) => {
    await fetch(`/api/ride-groups/${id}`, { method: 'DELETE' });
    setRideGroups(prev => prev.filter(g => g.id !== id));
  };

  const handleToggleMember = async (groupId: number, userId: number, isMember: boolean) => {
    if (isMember) {
      await fetch(`/api/ride-groups/${groupId}/members/${userId}`, { method: 'DELETE' });
      setRideGroups(prev => prev.map(g => g.id === groupId ? { ...g, member_ids: g.member_ids.filter(id => id !== userId) } : g));
    } else {
      await fetch(`/api/ride-groups/${groupId}/members`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ userId }) });
      setRideGroups(prev => prev.map(g => g.id === groupId ? { ...g, member_ids: [...g.member_ids, userId] } : g));
    }
  };

  return (
    <div className="space-y-8">
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      <div className="lg:col-span-8 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-zinc-900 tracking-tight">{format(currentDate, 'MMMM yyyy')}</h1>
            <p className="text-zinc-500 mt-1 font-medium">Petaluma Composite Team Schedule</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center bg-white border border-zinc-200 rounded-lg p-1 shadow-sm">
              <button onClick={() => setCurrentDate(subMonths(currentDate, 1))} className="p-2 hover:bg-zinc-100 rounded-md text-zinc-500"><ChevronRight className="w-4 h-4 rotate-180" /></button>
              <button onClick={() => setCurrentDate(new Date())} className="px-3 py-1 text-xs font-bold text-zinc-600 hover:text-zinc-900">Today</button>
              <button onClick={() => setCurrentDate(addMonths(currentDate, 1))} className="p-2 hover:bg-zinc-100 rounded-md text-zinc-500"><ChevronRight className="w-4 h-4" /></button>
            </div>
            {currentUser?.role === 'admin' && (
              <button 
                onClick={() => {
                  setIsEditing(false);
                  setShowAddModal(true);
                }}
                className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-lg font-bold transition-colors shadow-sm"
              >
                <Plus className="w-4 h-4" /> Add Event
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-7 border-2 border-zinc-200 rounded-2xl overflow-hidden shadow-md">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, i) => (
            <div key={day} className={cn(
              "py-3 text-center text-[10px] font-black uppercase tracking-widest border-b-2 border-zinc-200",
              i === 0 || i === 6 ? "bg-zinc-100 text-zinc-400" : "bg-zinc-50 text-zinc-500"
            )}>{day}</div>
          ))}
          {Array.from({ length: monthStart.getDay() }).map((_, i) => (
            <div key={`empty-${i}`} className={cn(
              "h-40 border-b border-r border-zinc-100 bg-zinc-50/70",
              i === monthStart.getDay() - 1 && "border-r-0"
            )} />
          ))}
          {days.map((day, idx) => {
            const dayEvents = events.filter(e => isSameDay(new Date(e.start_date), day));
            const isToday = isSameDay(day, new Date());
            const col = (monthStart.getDay() + idx) % 7;
            const isWeekend = col === 0 || col === 6;
            return (
              <div key={day.toString()} className={cn(
                "h-40 p-2 border-b transition-colors overflow-hidden relative flex flex-col",
                col !== 6 && "border-r border-zinc-100",
                isToday ? "bg-orange-50 border-b-orange-200" : isWeekend ? "bg-zinc-50/80 hover:bg-zinc-100/60" : "bg-white hover:bg-zinc-50/70"
              )}>
                {/* Date number */}
                <div className="flex items-center justify-between mb-1.5 flex-shrink-0">
                  <span className={cn(
                    "text-xs font-black w-7 h-7 flex items-center justify-center rounded-full transition-all",
                    isToday
                      ? "bg-orange-500 text-white ring-2 ring-orange-300 ring-offset-1"
                      : isWeekend ? "text-zinc-400" : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800"
                  )}>{format(day, 'd')}</span>
                  {dayEvents.length > 2 && (
                    <span className="text-[9px] font-black text-white bg-zinc-400 rounded-full px-1.5 py-0.5 leading-none">+{dayEvents.length - 2}</span>
                  )}
                </div>
                {/* Event pills */}
                <div className="space-y-1 flex-1 overflow-hidden">
                  {dayEvents.slice(0, 3).map(event => (
                    <button
                      key={event.id}
                      onClick={() => setSelectedEvent(event)}
                      className={cn(
                        "w-full text-left flex items-center gap-1.5 px-2 py-1 rounded-md text-[10px] font-bold truncate transition-all active:scale-95",
                        event.type === 'practice'
                          ? "bg-blue-500 text-white hover:bg-blue-600"
                          : event.type === 'race'
                          ? "bg-orange-500 text-white hover:bg-orange-600"
                          : event.type === 'meeting'
                          ? "bg-violet-500 text-white hover:bg-violet-600"
                          : "bg-zinc-500 text-white hover:bg-zinc-600"
                      )}
                    >
                      <span className="truncate">{event.title}</span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="lg:col-span-4 space-y-6">
        {/* Upcoming Events */}
        <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden shadow-sm">
          <div className="p-6 border-b border-zinc-100 bg-zinc-50/50">
            <h2 className="text-xl font-bold text-zinc-900">Upcoming Events</h2>
          </div>
          <div className="p-4 space-y-2">
            {upcomingEvents.map(event => (
              <button
                key={event.id}
                onClick={() => setSelectedEvent(event)}
                className="w-full text-left flex gap-3 p-3 rounded-xl hover:bg-zinc-50 transition-colors border border-transparent hover:border-zinc-100 group"
              >
                <div className="w-11 h-11 rounded-xl bg-white border border-zinc-200 flex flex-col items-center justify-center text-zinc-900 shadow-sm group-hover:border-orange-200 transition-colors flex-shrink-0">
                  <span className="text-[7px] font-black uppercase text-orange-600">{format(new Date(event.start_date), 'MMM')}</span>
                  <span className="text-base font-black leading-none">{format(new Date(event.start_date), 'dd')}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-bold text-zinc-900 truncate">{event.title}</h3>
                  <p className="text-[10px] text-zinc-500 font-bold uppercase mt-0.5">{format(new Date(event.start_date), 'h:mm a')} · {event.location}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Ride Groups */}
        <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden shadow-sm">
          <div className="p-5 border-b border-zinc-100 bg-zinc-50/50 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-zinc-900">Ride Groups</h2>
              <p className="text-zinc-500 text-xs font-medium mt-0.5">Organized groups from the roster</p>
            </div>
            {currentUser?.role === 'admin' && (
              <button
                onClick={() => setShowGroupModal(true)}
                className="flex items-center gap-1 bg-orange-500 hover:bg-orange-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-colors"
              >
                <Plus className="w-3.5 h-3.5" /> New
              </button>
            )}
          </div>
          <div className="divide-y divide-zinc-100">
            {rideGroups.length === 0 && (
              <p className="text-zinc-400 text-sm text-center py-8 font-medium">No ride groups yet.</p>
            )}
            {rideGroups.map(group => {
              const members = users.filter(u => group.member_ids.includes(u.id));
              const isExpanded = expandedGroupId === group.id;
              return (
                <div key={group.id}>
                  <button
                    onClick={() => setExpandedGroupId(isExpanded ? null : group.id)}
                    className="w-full text-left p-4 flex items-center justify-between hover:bg-zinc-50 transition-colors"
                  >
                    <div>
                      <p className="text-sm font-bold text-zinc-900">{group.name}</p>
                      <p className="text-[10px] text-zinc-500 font-medium mt-0.5">{members.length} rider{members.length !== 1 ? 's' : ''} · {group.description}</p>
                    </div>
                    <ChevronRight className={cn("w-4 h-4 text-zinc-400 transition-transform", isExpanded && "rotate-90")} />
                  </button>
                  {isExpanded && (
                    <div className="px-4 pb-4 space-y-1">
                      {/* All roster members with toggle */}
                      {users.filter(u => u.role === 'athlete' || u.role === 'coach').map(u => {
                        const isMember = group.member_ids.includes(u.id);
                        return (
                          <div key={u.id} className="flex items-center justify-between py-1.5">
                            <div className="flex items-center gap-2">
                              <div className={cn("w-6 h-6 rounded-full flex items-center justify-center text-[9px] font-black", isMember ? "bg-orange-100 text-orange-600" : "bg-zinc-100 text-zinc-400")}>
                                {u.name.split(' ').map(n => n[0]).join('')}
                              </div>
                              <span className={cn("text-xs font-bold", isMember ? "text-zinc-900" : "text-zinc-400")}>{u.name}</span>
                              <span className="text-[9px] font-bold uppercase text-zinc-300">{u.category || u.role}</span>
                            </div>
                            {currentUser?.role === 'admin' && (
                              <button
                                onClick={() => handleToggleMember(group.id, u.id, isMember)}
                                className={cn("text-[9px] font-black uppercase px-2 py-0.5 rounded-full transition-colors", isMember ? "bg-rose-50 text-rose-500 hover:bg-rose-100" : "bg-emerald-50 text-emerald-600 hover:bg-emerald-100")}
                              >
                                {isMember ? 'Remove' : 'Add'}
                              </button>
                            )}
                          </div>
                        );
                      })}
                      {currentUser?.role === 'admin' && (
                        <button onClick={() => handleDeleteGroup(group.id)} className="mt-2 text-[10px] font-black text-rose-400 hover:text-rose-600 uppercase tracking-wider">Delete Group</button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>{/* end grid */}

    {/* Create Group Modal */}
    <AnimatePresence>
      {showGroupModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
            className="bg-white border border-zinc-200 rounded-2xl w-full max-w-md p-6 shadow-2xl"
          >
            <h2 className="text-xl font-bold text-zinc-900 mb-4">New Ride Group</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-zinc-400 uppercase mb-1">Group Name</label>
                <input type="text" value={newGroup.name} onChange={e => setNewGroup({ ...newGroup, name: e.target.value })}
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-2 text-zinc-900 focus:outline-none focus:border-orange-400"
                  placeholder="e.g. A Group — Varsity" />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-400 uppercase mb-1">Description</label>
                <input type="text" value={newGroup.description} onChange={e => setNewGroup({ ...newGroup, description: e.target.value })}
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-2 text-zinc-900 focus:outline-none focus:border-orange-400"
                  placeholder="e.g. Advanced riders, ridge trails" />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setShowGroupModal(false)} className="flex-1 px-4 py-2 rounded-lg border border-zinc-200 text-zinc-500 font-bold hover:bg-zinc-100 transition-colors">Cancel</button>
              <button onClick={handleCreateGroup} className="flex-1 px-4 py-2 rounded-lg bg-orange-500 text-white font-bold hover:bg-orange-600 transition-colors">Create Group</button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>

    <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white border border-zinc-200 rounded-2xl w-full max-w-2xl p-6 shadow-2xl"
            >
              <h2 className="text-xl font-bold text-zinc-900 mb-4">{isEditing ? 'Edit Event' : 'Add New Event'}</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-zinc-400 uppercase mb-1">Title</label>
                  <input 
                    type="text" 
                    value={newEvent.title}
                    onChange={e => setNewEvent({...newEvent, title: e.target.value})}
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-2 text-zinc-900 focus:outline-none focus:border-orange-400" 
                    placeholder="e.g. Trail Practice"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-zinc-400 uppercase mb-1">Type / Tag</label>
                    {!isCustomType ? (
                      <select 
                        value={newEvent.type}
                        onChange={e => {
                          if (e.target.value === 'custom') {
                            setIsCustomType(true);
                            setNewEvent({...newEvent, type: ''});
                          } else {
                            setNewEvent({...newEvent, type: e.target.value as any});
                          }
                        }}
                        className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-2 text-zinc-900 focus:outline-none"
                      >
                        <option value="practice">Practice</option>
                        <option value="race">Race</option>
                        <option value="meeting">Meeting</option>
                        <option value="social">Social</option>
                        <option value="custom">+ Custom Tag</option>
                      </select>
                    ) : (
                      <div className="flex gap-2">
                        <input 
                          type="text" 
                          value={newEvent.type}
                          autoFocus
                          onChange={e => setNewEvent({...newEvent, type: e.target.value as any})}
                          className="flex-1 bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-2 text-zinc-900 focus:outline-none focus:border-orange-400" 
                          placeholder="Tag name"
                        />
                        <button 
                          onClick={() => setIsCustomType(false)}
                          className="px-2 text-zinc-500 hover:text-orange-500 font-bold"
                        >
                          ×
                        </button>
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-zinc-400 uppercase mb-1">Location</label>
                    <input 
                      type="text" 
                      value={newEvent.location}
                      onChange={e => setNewEvent({...newEvent, location: e.target.value})}
                      className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-2 text-zinc-900 focus:outline-none focus:border-orange-400" 
                      placeholder="Trailhead name"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-bold text-zinc-400 uppercase mb-1">Date & Time Selection</label>
                  <div className="grid grid-cols-3 gap-2">
                    <select value={selectedMonth} onChange={e => setSelectedMonth(parseInt(e.target.value))} className="bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-2 text-sm text-zinc-900">
                      {months.map((m, i) => <option key={m} value={i}>{m}</option>)}
                    </select>
                    <select value={selectedDay} onChange={e => setSelectedDay(parseInt(e.target.value))} className="bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-2 text-sm text-zinc-900">
                      {Array.from({ length: daysInMonth }, (_, i) => <option key={i+1} value={i+1}>{i+1}</option>)}
                    </select>
                    <select value={selectedYear} onChange={e => setSelectedYear(parseInt(e.target.value))} className="bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-2 text-sm text-zinc-900">
                      {years.map(y => <option key={y} value={y}>{y}</option>)}
                    </select>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <select value={selectedHour} onChange={e => setSelectedHour(parseInt(e.target.value))} className="bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-2 text-sm text-zinc-900">
                      {hours.map(h => <option key={h} value={h}>{h}</option>)}
                    </select>
                    <select value={selectedMinute} onChange={e => setSelectedMinute(parseInt(e.target.value))} className="bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-2 text-sm text-zinc-900">
                      {minutes.map(m => <option key={m} value={m}>{m.toString().padStart(2, '0')}</option>)}
                    </select>
                    <select value={selectedPeriod} onChange={e => setSelectedPeriod(e.target.value as any)} className="bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-2 text-sm text-zinc-900">
                      <option value="AM">AM</option>
                      <option value="PM">PM</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-400 uppercase mb-1">Description</label>
                  <textarea 
                    value={newEvent.description}
                    onChange={e => setNewEvent({...newEvent, description: e.target.value})}
                    placeholder="Practice details, what to bring, etc."
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-2 text-zinc-900 focus:outline-none focus:border-orange-400 h-24 resize-none" 
                  />
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <button 
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 px-4 py-2 rounded-lg border border-zinc-200 text-zinc-500 font-bold hover:bg-zinc-100 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleSaveEvent}
                  className="flex-1 px-4 py-2 rounded-lg bg-orange-500 text-white font-bold hover:bg-orange-600 transition-colors"
                >
                  {isEditing ? 'Update Event' : 'Save Event'}
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {selectedEvent && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white border border-zinc-200 rounded-2xl w-full max-w-md p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between mb-4">
                <span className="px-2 py-1 rounded bg-orange-50 text-orange-600 text-[10px] font-black uppercase tracking-wider border border-orange-100">
                  {selectedEvent.type}
                </span>
                <div className="flex items-center gap-2">
                  {currentUser?.role === 'admin' && (
                    <button onClick={() => openEditModal(selectedEvent)} className="p-2 text-zinc-400 hover:text-orange-500 transition-colors">
                      <Settings className="w-4 h-4" />
                    </button>
                  )}
                  <button onClick={() => setSelectedEvent(null)} className="text-zinc-400 hover:text-zinc-600 transition-colors">
                    <Plus className="w-5 h-5 rotate-45" />
                  </button>
                </div>
              </div>
              <h2 className="text-2xl font-black text-zinc-900 tracking-tight">{selectedEvent.title}</h2>
              <div className="mt-4 space-y-4">
                <div className="flex items-center gap-3 text-zinc-600">
                  <div className="p-2 rounded-lg bg-zinc-100"><Clock className="w-4 h-4 text-orange-500" /></div>
                  <span className="text-sm font-bold">{format(new Date(selectedEvent.start_date), 'EEEE, MMMM do, h:mm a')}</span>
                </div>
                <div className="flex items-center gap-3 text-zinc-600">
                  <div className="p-2 rounded-lg bg-zinc-100"><MapPin className="w-4 h-4 text-orange-500" /></div>
                  <span className="text-sm font-bold">{selectedEvent.location}</span>
                </div>
                <div className="pt-4 border-t border-zinc-100">
                  <p className="text-sm text-zinc-500 font-medium leading-relaxed whitespace-pre-wrap">
                    {selectedEvent.description || 'No description provided.'}
                  </p>
                </div>

                {currentUser?.role === 'coach' && (
                  <div className="pt-4 border-t border-zinc-100">
                    <p className="text-xs font-black text-zinc-400 uppercase mb-3">Your RSVP</p>
                    <div className="grid grid-cols-3 gap-2">
                      <button 
                        onClick={() => handleRSVP('yes')}
                        className={cn(
                          "py-2 rounded-lg text-xs font-bold border transition-all",
                          rsvps.find(r => r.userId === currentUser.id)?.status === 'yes'
                            ? "bg-emerald-500 text-white border-emerald-600 shadow-sm"
                            : "bg-white text-zinc-500 border-zinc-200 hover:border-emerald-500"
                        )}
                      >
                        Yes
                      </button>
                      <button 
                        onClick={() => handleRSVP('maybe')}
                        className={cn(
                          "py-2 rounded-lg text-xs font-bold border transition-all",
                          rsvps.find(r => r.userId === currentUser.id)?.status === 'maybe'
                            ? "bg-amber-500 text-white border-amber-600 shadow-sm"
                            : "bg-white text-zinc-500 border-zinc-200 hover:border-amber-500"
                        )}
                      >
                        Maybe
                      </button>
                      <button 
                        onClick={() => handleRSVP('no')}
                        className={cn(
                          "py-2 rounded-lg text-xs font-bold border transition-all",
                          rsvps.find(r => r.userId === currentUser.id)?.status === 'no'
                            ? "bg-rose-500 text-white border-rose-600 shadow-sm"
                            : "bg-white text-zinc-500 border-zinc-200 hover:border-rose-500"
                        )}
                      >
                        No
                      </button>
                    </div>
                  </div>
                )}

                {rsvps.length > 0 && (
                  <div className="pt-4 border-t border-zinc-100">
                    <p className="text-xs font-black text-zinc-400 uppercase mb-2">Coach RSVPs</p>
                    <div className="flex flex-wrap gap-2">
                      {rsvps.map(r => (
                        <div key={r.id} className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-zinc-50 border border-zinc-100">
                          <div className={cn(
                            "w-1.5 h-1.5 rounded-full",
                            r.status === 'yes' ? "bg-emerald-500" : r.status === 'maybe' ? "bg-amber-500" : "bg-rose-500"
                          )} />
                          <span className="text-[10px] font-bold text-zinc-600">{r.user_name}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <button 
                onClick={() => setSelectedEvent(null)}
                className="w-full mt-8 px-4 py-2 rounded-lg bg-zinc-900 text-white font-bold hover:bg-zinc-800 transition-colors"
              >
                Close
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

const Roster = ({ users, onAddUser, onUpdateUser, currentUser }: { 
  users: User[], 
  onAddUser: (u: Partial<User>) => void,
  onUpdateUser: (id: number, u: Partial<User>) => void,
  currentUser: User | null
}) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [showPasteModal, setShowPasteModal] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [editingUserId, setEditingUserId] = useState<number | null>(null);
  const [newUser, setNewUser] = useState<Partial<User>>({
    name: '',
    role: 'athlete',
    email: '',
    category: 'Varsity',
    grade: '9th',
    isAdmin: false
  });

  const handlePasteImport = async () => {
    const names = pasteText.split('\n').map(n => n.trim()).filter(n => n !== '');
    if (names.length === 0) return;

    await fetch('/api/users/import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ names })
    });

    setPasteText('');
    setShowPasteModal(false);
    // The parent App will refresh users via its own effect
  };

  const startEdit = (user: User) => {
    setEditingUserId(user.id);
    setNewUser({
      ...user,
      isAdmin: user.role === 'admin'
    });
    setIsEditing(true);
    setShowAddModal(true);
  };

  const handleSave = () => {
    if (isEditing && editingUserId) {
      onUpdateUser(editingUserId, newUser);
    } else {
      onAddUser(newUser);
    }
    setShowAddModal(false);
    setIsEditing(false);
    setEditingUserId(null);
    setNewUser({ name: '', role: 'athlete', email: '', category: 'Varsity', grade: '9th', isAdmin: false });
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'admin': return 'bg-rose-50 text-rose-600 border-rose-100';
      case 'coach': return 'bg-blue-50 text-blue-600 border-blue-100';
      case 'parent': return 'bg-emerald-50 text-emerald-600 border-emerald-100';
      case 'athlete': return 'bg-orange-50 text-orange-600 border-orange-100';
      default: return 'bg-zinc-50 text-zinc-600 border-zinc-100';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-zinc-900 tracking-tight">Team Roster</h1>
          <p className="text-zinc-500 mt-1 font-medium">Manage athletes, coaches, and parents.</p>
        </div>
        {currentUser?.role === 'admin' && (
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setShowPasteModal(true)}
              className="flex items-center gap-2 bg-white border border-zinc-200 text-zinc-600 px-4 py-2 rounded-lg font-bold hover:bg-zinc-50 transition-colors shadow-sm"
            >
              <ClipboardList className="w-4 h-4" /> Paste Names
            </button>
            <button 
              onClick={() => {
                setIsEditing(false);
                setShowAddModal(true);
              }}
              className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-lg font-bold transition-colors shadow-sm"
            >
              <Plus className="w-4 h-4" /> Add Member
            </button>
          </div>
        )}
      </div>

      <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden shadow-sm">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-zinc-50 border-b border-zinc-200">
              <th className="px-6 py-4 text-[10px] font-black text-zinc-400 uppercase tracking-widest">Name</th>
              <th className="px-6 py-4 text-[10px] font-black text-zinc-400 uppercase tracking-widest">Role</th>
              <th className="px-6 py-4 text-[10px] font-black text-zinc-400 uppercase tracking-widest">Category / Grade</th>
              <th className="px-6 py-4 text-[10px] font-black text-zinc-400 uppercase tracking-widest">Contact</th>
              {currentUser?.role === 'admin' && <th className="px-6 py-4 text-[10px] font-black text-zinc-400 uppercase tracking-widest text-right">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {users.map((user) => (
              <tr key={user.id} className="group hover:bg-zinc-50/50 transition-colors">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className={cn("w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold", getRoleColor(user.role))}>
                      {user.name.split(' ').map(n => n[0]).join('')}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-zinc-900">{user.name}</p>
                      {user.parentId && (
                        <p className="text-[10px] text-zinc-400 font-bold uppercase">Linked to: {users.find(u => u.id === user.parentId)?.name}</p>
                      )}
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className={cn("px-2 py-1 rounded text-[10px] font-black uppercase tracking-wider border", getRoleColor(user.role))}>
                    {user.role}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-zinc-600">{user.category}</span>
                    {user.role === 'athlete' && <span className="text-[10px] text-zinc-400 font-bold uppercase">{user.grade}</span>}
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className="text-xs font-medium text-zinc-500">{user.email || '—'}</span>
                </td>
                {currentUser?.role === 'admin' && (
                  <td className="px-6 py-4 text-right">
                    <button 
                      onClick={() => startEdit(user)}
                      className="p-2 text-zinc-400 hover:text-orange-500 transition-colors"
                    >
                      <Settings className="w-4 h-4" />
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white border border-zinc-200 rounded-2xl w-full max-w-lg p-6 shadow-2xl"
            >
              <h2 className="text-xl font-bold text-zinc-900 mb-6">{isEditing ? 'Edit Team Member' : 'Add Team Member'}</h2>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-zinc-400 uppercase mb-1">Full Name</label>
                    <input 
                      type="text" 
                      value={newUser.name}
                      onChange={e => setNewUser({...newUser, name: e.target.value})}
                      className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-2 text-zinc-900 focus:outline-none focus:border-orange-400" 
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-zinc-400 uppercase mb-1">Role</label>
                    <select 
                      value={newUser.role}
                      onChange={e => setNewUser({...newUser, role: e.target.value as any})}
                      className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-2 text-zinc-900 focus:outline-none"
                    >
                      <option value="athlete">Athlete</option>
                      <option value="coach">Coach</option>
                      <option value="parent">Parent</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-400 uppercase mb-1">Email Address</label>
                  <input 
                    type="email" 
                    value={newUser.email}
                    onChange={e => setNewUser({...newUser, email: e.target.value})}
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-2 text-zinc-900 focus:outline-none focus:border-orange-400" 
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-zinc-400 uppercase mb-1">Category</label>
                    <select 
                      value={newUser.category}
                      onChange={e => setNewUser({...newUser, category: e.target.value})}
                      className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-2 text-zinc-900 focus:outline-none"
                    >
                      <option value="Varsity">Varsity</option>
                      <option value="JV">JV</option>
                      <option value="Sophomore">Sophomore</option>
                      <option value="Freshman">Freshman</option>
                      <option value="Staff">Staff</option>
                    </select>
                  </div>
                  {newUser.role === 'athlete' && (
                    <div>
                      <label className="block text-xs font-bold text-zinc-400 uppercase mb-1">Grade</label>
                      <select 
                        value={newUser.grade}
                        onChange={e => setNewUser({...newUser, grade: e.target.value})}
                        className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-2 text-zinc-900 focus:outline-none"
                      >
                        <option value="6th">6th Grade</option>
                        <option value="7th">7th Grade</option>
                        <option value="8th">8th Grade</option>
                        <option value="9th">9th Grade</option>
                        <option value="10th">10th Grade</option>
                        <option value="11th">11th Grade</option>
                        <option value="12th">12th Grade</option>
                      </select>
                    </div>
                  )}
                  {newUser.role === 'coach' && (
                    <div className="flex items-center gap-2 pt-6">
                      <input 
                        type="checkbox" 
                        id="isAdmin"
                        checked={newUser.isAdmin}
                        onChange={e => setNewUser({...newUser, isAdmin: e.target.checked})}
                        className="w-4 h-4 text-orange-500 border-zinc-300 rounded focus:ring-orange-500"
                      />
                      <label htmlFor="isAdmin" className="text-xs font-bold text-zinc-600 uppercase">Grant Admin Access</label>
                    </div>
                  )}
                </div>

                {(newUser.role === 'athlete' || newUser.role === 'parent') && (
                  <div>
                    <label className="block text-xs font-bold text-zinc-400 uppercase mb-1">
                      {newUser.role === 'athlete' ? 'Link to Parent' : 'Link to Athlete'}
                    </label>
                    <select 
                      value={newUser.parentId || ''}
                      onChange={e => setNewUser({...newUser, parentId: e.target.value ? parseInt(e.target.value) : undefined})}
                      className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-2 text-zinc-900 focus:outline-none"
                    >
                      <option value="">None</option>
                      {users
                        .filter(u => newUser.role === 'athlete' ? u.role === 'parent' : u.role === 'athlete')
                        .map(u => <option key={u.id} value={u.id}>{u.name}</option>)
                      }
                    </select>
                  </div>
                )}
              </div>
              <div className="flex gap-3 mt-8">
                <button 
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 px-4 py-2 rounded-lg border border-zinc-200 text-zinc-500 font-bold hover:bg-zinc-100 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleSave}
                  className="flex-1 px-4 py-2 rounded-lg bg-orange-500 text-white font-bold hover:bg-orange-600 transition-colors"
                >
                  {isEditing ? 'Update Member' : 'Add Member'}
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {showPasteModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white border border-zinc-200 rounded-2xl w-full max-w-lg p-6 shadow-2xl"
            >
              <h2 className="text-xl font-bold text-zinc-900 mb-2">Paste Names</h2>
              <p className="text-sm text-zinc-500 mb-4">Paste a list of names (one per line) to quickly import athletes.</p>
              <textarea 
                value={pasteText}
                onChange={e => setPasteText(e.target.value)}
                placeholder="John Doe&#10;Jane Smith&#10;Bob Johnson"
                className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-2 text-zinc-900 focus:outline-none focus:border-orange-400 h-64 resize-none font-mono text-sm" 
              />
              <div className="flex gap-3 mt-6">
                <button 
                  onClick={() => setShowPasteModal(false)}
                  className="flex-1 px-4 py-2 rounded-lg border border-zinc-200 text-zinc-500 font-bold hover:bg-zinc-100 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  onClick={handlePasteImport}
                  className="flex-1 px-4 py-2 rounded-lg bg-orange-500 text-white font-bold hover:bg-orange-600 transition-colors"
                >
                  Import Names
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

const Forms = ({ currentUser }: { currentUser: User | null }) => {
  const [forms, setForms] = useState<Form[]>([]);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [newForm, setNewForm] = useState({ title: '', description: '', file: null as File | null });

  useEffect(() => {
    fetch('/api/forms').then(res => res.json()).then(setForms);
  }, []);

  const handleUpload = async () => {
    if (!newForm.file || !newForm.title) return;
    
    const reader = new FileReader();
    reader.onload = async (e: any) => {
      const fileData = e.target.result; // base64 string
      const fileName = newForm.file?.name;

      await fetch('/api/forms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newForm.title,
          description: newForm.description,
          fileName,
          fileData,
          userId: currentUser?.id,
          userName: currentUser?.name
        })
      });
      
      setShowUploadModal(false);
      setNewForm({ title: '', description: '', file: null });
      fetch('/api/forms').then(res => res.json()).then(setForms);
    };
    reader.readAsDataURL(newForm.file);
  };

  const handleDownload = async (id: number) => {
    const res = await fetch(`/api/forms/download/${id}`);
    const data = await res.json();
    if (data.fileData) {
      const link = document.createElement('a');
      link.href = data.fileData;
      link.download = data.fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-zinc-900 tracking-tight">Forms & Documents</h1>
          <p className="text-zinc-500 mt-1 font-medium">Download waivers, registration forms, and team info.</p>
        </div>
        {currentUser?.role === 'admin' && (
          <button 
            onClick={() => setShowUploadModal(true)}
            className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-lg font-bold transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" /> Upload Form
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {forms.map(form => (
          <div key={form.id} className="bg-white border border-zinc-200 p-6 rounded-2xl flex items-start gap-4 group hover:border-orange-200 transition-colors shadow-sm">
            <div className="w-12 h-12 rounded-xl bg-zinc-100 flex items-center justify-center text-zinc-400 group-hover:text-orange-500 transition-colors">
              <FileText className="w-6 h-6" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-zinc-900 font-bold text-lg">{form.title}</h3>
              <p className="text-sm text-zinc-500 mt-1 line-clamp-2 font-medium">{form.description}</p>
              <div className="flex items-center gap-4 mt-4">
                <button 
                  onClick={() => handleDownload(form.id)}
                  className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-orange-600 hover:text-orange-700 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" /> Download PDF
                </button>
              </div>
            </div>
          </div>
        ))}
        {forms.length === 0 && (
          <div className="col-span-full py-12 text-center text-zinc-400 border-2 border-dashed border-zinc-200 rounded-2xl">
            <FileText className="w-12 h-12 mx-auto mb-4 opacity-10" />
            <p className="font-medium">No forms available yet.</p>
          </div>
        )}
      </div>

      <AnimatePresence>
        {showUploadModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white border border-zinc-200 rounded-2xl w-full max-w-md p-6 shadow-2xl"
            >
              <h2 className="text-xl font-bold text-zinc-900 mb-4">Upload New Form</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-zinc-400 uppercase mb-1">Title</label>
                  <input 
                    type="text" 
                    value={newForm.title}
                    onChange={e => setNewForm({...newForm, title: e.target.value})}
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-2 text-zinc-900 focus:outline-none focus:border-zinc-400" 
                    placeholder="e.g. 2025 Team Waiver"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-400 uppercase mb-1">Description</label>
                  <textarea 
                    value={newForm.description}
                    onChange={e => setNewForm({...newForm, description: e.target.value})}
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-2 text-zinc-900 focus:outline-none focus:border-zinc-400 h-24 resize-none" 
                    placeholder="Briefly describe what this form is for..."
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-400 uppercase mb-1">PDF File</label>
                  <input 
                    type="file" 
                    accept=".pdf"
                    onChange={e => setNewForm({...newForm, file: e.target.files?.[0] || null})}
                    className="w-full text-sm text-zinc-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-bold file:bg-zinc-100 file:text-zinc-700 hover:file:bg-zinc-200"
                  />
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <button 
                  onClick={() => setShowUploadModal(false)}
                  className="flex-1 px-4 py-2 rounded-lg border border-zinc-200 text-zinc-500 font-medium hover:bg-zinc-50 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleUpload}
                  className="flex-1 px-4 py-2 rounded-lg bg-zinc-900 text-white font-bold hover:bg-zinc-800 transition-colors"
                >
                  Upload
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

const Media = ({ currentUser }: { currentUser: User | null }) => {
  const [albums, setAlbums] = useState<Album[]>([]);
  const [activeAlbum, setActiveAlbum] = useState<number | null>(null);
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [showAlbumModal, setShowAlbumModal] = useState(false);
  const [newAlbum, setNewAlbum] = useState({ name: '', description: '' });

  useEffect(() => {
    fetch('/api/albums').then(res => res.json()).then(data => {
      setAlbums(data);
      if (data.length > 0 && !activeAlbum) {
        setActiveAlbum(data[0].id);
      }
    });
  }, []);

  useEffect(() => {
    if (activeAlbum) {
      fetch(`/api/media/${activeAlbum}`).then(res => res.json()).then(setMedia);
    }
  }, [activeAlbum]);

  const handleCreateAlbum = async () => {
    if (!newAlbum.name) return;
    await fetch('/api/albums', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newAlbum)
    });
    setShowAlbumModal(false);
    setNewAlbum({ name: '', description: '' });
    fetch('/api/albums').then(res => res.json()).then(setAlbums);
  };

  const handleUploadMedia = async () => {
    if (!activeAlbum || !currentUser) return;
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*,video/*';
    input.onchange = async (e: any) => {
      const file = e.target.files[0];
      
      const reader = new FileReader();
      reader.onload = async (event: any) => {
        const url = event.target.result;
        const type = file.type.startsWith('video') ? 'video' : 'image';

        await fetch('/api/media', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            albumId: activeAlbum,
            userId: currentUser?.id,
            userName: currentUser?.name,
            url,
            type
          })
        });
        fetch(`/api/media/items/${activeAlbum}`).then(res => res.json()).then(setMedia);
      };
      reader.readAsDataURL(file);
    };
    input.click();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-zinc-900 tracking-tight">Team Media</h1>
          <p className="text-zinc-500 mt-1">Photos and videos from practices and races.</p>
        </div>
        <div className="flex gap-3">
          {currentUser?.role === 'admin' && (
            <button 
              onClick={() => setShowAlbumModal(true)}
              className="px-4 py-2 rounded-lg border border-zinc-200 text-zinc-600 font-bold hover:bg-zinc-50 transition-colors shadow-sm"
            >
              New Album
            </button>
          )}
          <button 
            onClick={handleUploadMedia}
            className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-lg font-bold transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" /> Upload Media
          </button>
        </div>
      </div>

      <div className="flex gap-8">
        <div className="w-64 space-y-1">
          <p className="text-[10px] font-black text-zinc-400 uppercase tracking-widest px-3 mb-2">Albums</p>
          {albums.map(album => (
            <button
              key={album.id}
              onClick={() => setActiveAlbum(album.id)}
              className={cn(
                "w-full text-left px-3 py-2.5 rounded-xl text-sm font-bold transition-all",
                activeAlbum === album.id 
                  ? "bg-orange-50 text-orange-600 shadow-sm border border-orange-100" 
                  : "text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900 border border-transparent"
              )}
            >
              {album.name}
            </button>
          ))}
        </div>

        <div className="flex-1">
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {media.map(item => (
              <div key={item.id} className="group relative aspect-square bg-zinc-100 rounded-2xl overflow-hidden border border-zinc-200 shadow-sm hover:border-orange-300 transition-colors">
                {item.type === 'video' ? (
                  <video src={item.url} className="w-full h-full object-cover" />
                ) : (
                  <img src={item.url} className="w-full h-full object-cover" />
                )}
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-4">
                  <p className="text-white text-[10px] font-black uppercase tracking-wider opacity-60">Uploaded by</p>
                  <p className="text-white text-sm font-bold">{item.user_name}</p>
                </div>
              </div>
            ))}
            {media.length === 0 && (
              <div className="col-span-full flex flex-col items-center justify-center h-64 text-zinc-400 border-2 border-dashed border-zinc-200 rounded-2xl">
                <ImageIcon className="w-12 h-12 mb-4 opacity-10" />
                <p className="font-medium">No media in this album yet.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      <AnimatePresence>
        {showAlbumModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white border border-zinc-200 rounded-2xl w-full max-w-md p-6 shadow-2xl"
            >
              <h2 className="text-xl font-bold text-zinc-900 mb-4">Create New Album</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-zinc-400 uppercase mb-1">Album Name</label>
                  <input 
                    type="text" 
                    value={newAlbum.name}
                    onChange={e => setNewAlbum({...newAlbum, name: e.target.value})}
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-2 text-zinc-900 focus:outline-none focus:border-zinc-400" 
                    placeholder="e.g. 2025 Race Season"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-400 uppercase mb-1">Description</label>
                  <textarea 
                    value={newAlbum.description}
                    onChange={e => setNewAlbum({...newAlbum, description: e.target.value})}
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-2 text-zinc-900 focus:outline-none focus:border-zinc-400 h-24 resize-none" 
                    placeholder="Briefly describe what this album is for..."
                  />
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <button 
                  onClick={() => setShowAlbumModal(false)}
                  className="flex-1 px-4 py-2 rounded-lg border border-zinc-200 text-zinc-500 font-bold hover:bg-zinc-100 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleCreateAlbum}
                  className="flex-1 px-4 py-2 rounded-lg bg-orange-500 text-white font-bold hover:bg-orange-600 transition-colors"
                >
                  Create Album
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

const Chat = ({ rooms, users, currentUser }: { rooms: ChatRoom[], users: User[], currentUser: User | null }) => {
  const [activeRoom, setActiveRoom] = useState<number | null>(rooms[0]?.id || null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const socketRef = useRef<WebSocket | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const socket = new WebSocket(`${protocol}//${window.location.host}`);
    socketRef.current = socket;

    socket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'chat' && data.roomId === activeRoom) {
        setMessages(prev => [...prev, data]);
      }
    };

    return () => socket.close();
  }, [activeRoom]);

  useEffect(() => {
    if (activeRoom) {
      fetch(`/api/chat/messages/${activeRoom}`)
        .then(res => res.json())
        .then(setMessages);
    }
  }, [activeRoom]);

  useEffect(() => {
    scrollRef.current?.scrollTo(0, scrollRef.current.scrollHeight);
  }, [messages]);

  const sendMessage = () => {
    if (!newMessage.trim() || !activeRoom || !socketRef.current || !currentUser) return;
    
    const msg = {
      type: 'chat',
      roomId: activeRoom,
      userId: currentUser.id,
      userName: currentUser.name,
      text: newMessage
    };
    
    socketRef.current.send(JSON.stringify(msg));
    setNewMessage('');
  };

  return (
    <div className="h-[calc(100vh-8rem)] flex bg-white border border-zinc-200 rounded-2xl overflow-hidden shadow-sm">
      <div className="w-64 border-r border-zinc-200 flex flex-col bg-zinc-50/50">
        <div className="p-4 border-b border-zinc-200">
          <h2 className="text-sm font-bold text-zinc-400 uppercase tracking-widest">Channels</h2>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {rooms.map(room => (
            <button
              key={room.id}
              onClick={() => setActiveRoom(room.id)}
              className={cn(
                "w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                activeRoom === room.id ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
              )}
            >
              <span className="text-zinc-300">#</span> {room.name}
            </button>
          ))}
        </div>
        <button className="m-4 p-2 rounded-lg border border-zinc-200 text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100 flex items-center justify-center gap-2 text-xs font-bold uppercase">
          <Plus className="w-3 h-3" /> New Channel
        </button>
      </div>

      <div className="flex-1 flex flex-col bg-white">
        <div className="p-4 border-b border-zinc-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-zinc-300 text-xl">#</span>
            <h2 className="text-zinc-900 font-bold">{rooms.find(r => r.id === activeRoom)?.name}</h2>
          </div>
          <div className="flex items-center gap-4 text-zinc-400">
            <Search className="w-4 h-4 cursor-pointer hover:text-zinc-900" />
            <Bell className="w-4 h-4 cursor-pointer hover:text-zinc-900" />
            <Users className="w-4 h-4 cursor-pointer hover:text-zinc-900" />
          </div>
        </div>

        <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-6">
          {messages.map((msg, i) => (
            <div key={msg.id || i} className="flex gap-4 group">
              <div className="w-10 h-10 rounded-lg bg-zinc-100 flex items-center justify-center text-sm font-bold text-zinc-400">
                {msg.user_name.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline gap-2">
                  <span className="text-zinc-900 font-bold text-sm">{msg.user_name}</span>
                  <span className="text-[10px] text-zinc-400 font-medium">{format(new Date(msg.timestamp), 'h:mm a')}</span>
                </div>
                <p className="text-zinc-600 text-sm mt-1 leading-relaxed">{msg.message}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="p-4">
          <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-2 flex items-center gap-2 focus-within:border-zinc-300 transition-colors">
            <button className="p-2 text-zinc-400 hover:text-zinc-600"><Plus className="w-5 h-5" /></button>
            <input 
              type="text" 
              value={newMessage}
              onChange={e => setNewMessage(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && sendMessage()}
              placeholder={`Message #${rooms.find(r => r.id === activeRoom)?.name}`}
              className="flex-1 bg-transparent border-none focus:ring-0 text-zinc-900 text-sm py-2"
            />
            <button 
              onClick={sendMessage}
              className="p-2 text-zinc-900 hover:opacity-70 disabled:opacity-30"
              disabled={!newMessage.trim()}
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const SettingsComponent = ({ currentUser, darkMode, onToggleDarkMode }: { currentUser: User | null; darkMode: boolean; onToggleDarkMode: () => void }) => {
  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold text-zinc-900 tracking-tight">Settings</h1>
        <p className="text-zinc-500 mt-1">Manage your account and team preferences.</p>
      </header>

      <div className="max-w-2xl space-y-6">
        <section className="bg-white border border-zinc-200 rounded-2xl p-6 shadow-sm">
          <h2 className="text-lg font-bold text-zinc-900 mb-4">Profile Information</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-zinc-400 uppercase mb-1">Name</label>
              <input type="text" defaultValue={currentUser?.name} className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-2 text-zinc-900 focus:outline-none" />
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-400 uppercase mb-1">Email</label>
              <input type="email" defaultValue={currentUser?.email} className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-2 text-zinc-900 focus:outline-none" />
            </div>
          </div>
        </section>

        <section className="bg-white border border-zinc-200 rounded-2xl p-6 shadow-sm">
          <h2 className="text-lg font-bold text-zinc-900 mb-4">Security</h2>
          <div className="space-y-4">
            <button className="w-full text-left px-4 py-3 rounded-xl border border-zinc-200 hover:bg-zinc-50 transition-colors flex items-center justify-between group">
              <div>
                <p className="font-bold text-zinc-900">Reset Password</p>
                <p className="text-xs text-zinc-500">Receive a link to change your password</p>
              </div>
              <ChevronRight className="w-4 h-4 text-zinc-400 group-hover:text-zinc-600 transition-colors" />
            </button>
          </div>
        </section>

        <section className="bg-white border border-zinc-200 rounded-2xl p-6 shadow-sm">
          <h2 className="text-lg font-bold text-zinc-900 mb-4">Preferences</h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-bold text-zinc-900">Theme</p>
                <p className="text-xs text-zinc-500">Switch between full color and grayscale</p>
              </div>
              <div className="bg-zinc-100 p-1 rounded-lg flex gap-1">
                <button
                  onClick={() => darkMode && onToggleDarkMode()}
                  className={cn("px-3 py-1 text-xs font-bold rounded transition-all", !darkMode ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-400 hover:text-zinc-600")}
                >
                  <Sun className="w-3 h-3 inline mr-1" />Color
                </button>
                <button
                  onClick={() => !darkMode && onToggleDarkMode()}
                  className={cn("px-3 py-1 text-xs font-bold rounded transition-all", darkMode ? "bg-zinc-200 text-zinc-700 shadow-sm" : "text-zinc-400 hover:text-zinc-600")}
                >
                  <Moon className="w-3 h-3 inline mr-1" />Grayscale
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

// --- Main App ---

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [users, setUsers] = useState<User[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [rooms, setRooms] = useState<ChatRoom[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [monoMode, setMonoMode] = useState(false);
  const [openEventId, setOpenEventId] = useState<number | null>(null);

  const toggleMonoMode = () => {
    setMonoMode(prev => {
      const next = !prev;
      document.documentElement.classList.toggle('mono-theme', next);
      return next;
    });
  };

  useEffect(() => {
    document.documentElement.classList.remove('dark');

    const fetchData = async () => {
      try {
        const [uRes, eRes, rRes, aRes] = await Promise.all([
          fetch('/api/users'),
          fetch('/api/events'),
          fetch('/api/chat/rooms'),
          fetch('/api/activities')
        ]);
        if (!uRes.ok || !eRes.ok || !rRes.ok || !aRes.ok) {
          throw new Error('Server returned an error. Make sure the backend is running.');
        }
        const [uData, eData, rData, aData] = await Promise.all([
          uRes.json(),
          eRes.json(),
          rRes.json(),
          aRes.json()
        ]);
        setUsers(uData);
        setEvents(eData);
        setRooms(rData);
        setActivities(aData);
        if (uData.length > 0 && !currentUser) setCurrentUser(uData[0]);
      } catch (err) {
        setLoadError(err instanceof Error ? err.message : 'Failed to load data. Is the server running?');
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  const refreshEvents = async () => {
    try {
      const [evRes, acRes] = await Promise.all([fetch('/api/events'), fetch('/api/activities')]);
      setEvents(await evRes.json());
      setActivities(await acRes.json());
    } catch { /* silent — data will be stale but app stays usable */ }
  };

  const refreshUsers = async () => {
    try {
      const [usRes, acRes] = await Promise.all([fetch('/api/users'), fetch('/api/activities')]);
      setUsers(await usRes.json());
      setActivities(await acRes.json());
    } catch { /* silent */ }
  };

  const handleAddEvent = async (event: Partial<Event>) => {
    try {
      await fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...event, userName: currentUser?.name })
      });
      await refreshEvents();
    } catch (err) { console.error('Failed to add event:', err); }
  };

  const handleUpdateEvent = async (id: number, event: Partial<Event>) => {
    try {
      await fetch(`/api/events/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...event, userName: currentUser?.name })
      });
      await refreshEvents();
    } catch (err) { console.error('Failed to update event:', err); }
  };

  const handleAddUser = async (user: Partial<User>) => {
    try {
      await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...user, adminUserName: currentUser?.name })
      });
      await refreshUsers();
    } catch (err) { console.error('Failed to add user:', err); }
  };

  const handleUpdateUser = async (id: number, user: Partial<User>) => {
    try {
      await fetch(`/api/users/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...user, adminUserName: currentUser?.name })
      });
      await refreshUsers();
    } catch (err) { console.error('Failed to update user:', err); }
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard': return <Dashboard events={events} users={users} activities={activities} onNavigateToEvent={(e) => { setActiveTab('calendar'); setOpenEventId(e.id); }} />;
      case 'calendar': return <Calendar events={events} onAddEvent={handleAddEvent} onUpdateEvent={handleUpdateEvent} currentUser={currentUser} users={users} openEventId={openEventId} onEventOpened={() => setOpenEventId(null)} />;
      case 'roster': return <Roster users={users} onAddUser={handleAddUser} onUpdateUser={handleUpdateUser} currentUser={currentUser} />;
      case 'chat': return <Chat rooms={rooms} users={users} currentUser={currentUser} />;
      case 'forms': return <Forms currentUser={currentUser} />;
      case 'media': return <Media currentUser={currentUser} />;
      case 'settings': return <SettingsComponent currentUser={currentUser} darkMode={monoMode} onToggleDarkMode={toggleMonoMode} />;
      default: return <Dashboard events={events} users={users} activities={activities} onNavigateToEvent={(e) => { setActiveTab('calendar'); setOpenEventId(e.id); }} />;
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-white">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-zinc-500 font-medium text-sm">Loading Petaluma Composite…</p>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="flex h-screen items-center justify-center bg-white">
        <div className="text-center max-w-md px-6">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 flex items-center justify-center mx-auto mb-4">
            <span className="text-rose-500 text-2xl">!</span>
          </div>
          <h2 className="text-xl font-bold text-zinc-900 mb-2">Could not connect to server</h2>
          <p className="text-zinc-500 text-sm mb-6">{loadError}</p>
          <button
            onClick={() => { setIsLoading(true); setLoadError(null); window.location.reload(); }}
            className="px-4 py-2 rounded-lg bg-orange-500 text-white font-bold hover:bg-orange-600 transition-colors text-sm"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-white font-sans selection:bg-zinc-900/10 transition-colors duration-300">
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        currentUser={currentUser}
        users={users}
        onSwitchUser={setCurrentUser}
        monoMode={monoMode}
      />

      <main className="flex-1 overflow-y-auto p-8">
        <div className="max-w-6xl mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {renderContent()}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
